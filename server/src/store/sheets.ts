import { readFileSync } from "node:fs"
import { google } from "googleapis"
import { config } from "../config.ts"

const keyJson = config.googleKeyFile
  ? readFileSync(config.googleKeyFile, "utf8")
  : config.googleKeyJson

function readGoogleKey() {
  try {
    return JSON.parse(keyJson ?? "")
  } catch {
    throw new Error("Invalid Google service account JSON")
  }
}

const key = readGoogleKey()

const auth = new google.auth.JWT({
  email: key.client_email,
  key: key.private_key,
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
})

const sheets = google.sheets({ version: "v4", auth })

// Reads one tab: the column names (row 1) and the other rows as objects.
async function getTable(name: string) {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: config.sheetId,
    range: `${name}!A1:Z`,
    valueRenderOption: "UNFORMATTED_VALUE",
  })

  const values = res.data.values ?? []
  const header = values[0] ?? []
  const lines = values.slice(1)
  if (name === "role") header[1] = "name"

  const rows = []
  for (const line of lines) {
    const row: Record<string, any> = {}
    header.forEach((col, i) => {
      row[col] = line[i] ?? null
    })
    rows.push(row)
  }
  return { header, rows }
}

// shortcut: Sheets allows 60 reads/min, so reads are cached 10 s (cleared on our writes); edits made by hand in the sheet show up after 10 s
const CACHE_MS = 10_000
const cache = new Map<string, { time: number; rows: any[] }>()

// fresh: skip the cache, to see at once what the other process (site or bot) wrote
export async function readTable<T>(name: string, fresh = false): Promise<T[]> {
  const cached = cache.get(name)
  if (!fresh && cached && Date.now() - cached.time < CACHE_MS) {
    return cached.rows
  }
  const { rows } = await getTable(name)
  cache.set(name, { time: Date.now(), rows })
  return rows as T[]
}

const tabIds = new Map<string, number>()

async function getTabId(name: string) {
  if (!tabIds.has(name)) {
    const res = await sheets.spreadsheets.get({
      spreadsheetId: config.sheetId,
      fields: "sheets.properties(sheetId,title)",
    })
    for (const { properties } of res.data.sheets ?? []) {
      if (properties?.title && properties.sheetId != null) {
        tabIds.set(properties.title, properties.sheetId)
      }
    }
  }
  return tabIds.get(name)
}

async function formatDates(name: string, header: string[]) {
  const col = header.findIndex((title) => title.startsWith("date_"))
  if (col === -1) return

  const sheetId = await getTabId(name)
  if (sheetId === undefined) return // without an id, Google would format the first tab

  const numberFormat = { type: "DATE_TIME", pattern: "dd/MM/yyyy HH:mm:ss" }
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: config.sheetId,
    requestBody: {
      requests: [
        {
          repeatCell: {
            range: {
              sheetId,
              startRowIndex: 1,
              startColumnIndex: col,
              endColumnIndex: col + 1,
            },
            cell: { userEnteredFormat: { numberFormat } },
            fields: "userEnteredFormat.numberFormat",
          },
        },
      ],
    },
  })
}

// Reads the tab (never from the cache), lets `change` edit the rows, and writes them all back in one call.
async function writeTable<T>(name: string, change: (rows: T[]) => T[]) {
  const { header, rows } = await getTable(name)
  const before = JSON.stringify(rows)
  const newRows: any[] = change(rows as T[])
  if (JSON.stringify(newRows) === before) return // nothing changed

  const values = []
  for (const row of newRows) {
    values.push(header.map((col) => row[col] ?? ""))
  }
  // the table got shorter: blank out the old rows left at the bottom
  while (values.length < rows.length) {
    values.push(header.map(() => ""))
  }

  await sheets.spreadsheets.values.update({
    spreadsheetId: config.sheetId,
    range: `${name}!A2`,
    valueInputOption: "RAW", // keeps Discord IDs as text
    requestBody: { values },
  })
  cache.delete(name)

  await formatDates(name, header).catch((err) =>
    console.error(`Could not format the dates of "${name}":`, err.message),
  )
}

// Writes run one after another, so two requests never overwrite each other's changes.
let lastWrite: Promise<void> = Promise.resolve()

export function modifyTable<T>(name: string, change: (rows: T[]) => T[]) {
  const write = lastWrite.then(() => writeTable(name, change))
  lastWrite = write.catch(() => {}) // a failed write must not block the next ones
  return write
}

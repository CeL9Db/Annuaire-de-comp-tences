import path from "node:path"

export function required(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing ${name} in .env`)
  return value
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  sessionHours: Number(process.env.SESSION_DURATION_HOURS ?? 24),
  discordClientId: required("DISCORD_CLIENT_ID"),
  discordClientSecret: required("DISCORD_CLIENT_SECRET"),
  discordRedirectUri: required("DISCORD_REDIRECT_URI"),
  googleKeyJson: process.env.GOOGLE_KEY_JSON,
  // Le chemin local reste relatif à la racine du projet.
  googleKeyFile: process.env.GOOGLE_KEY_JSON
    ? undefined
    : path.resolve(import.meta.dirname, "../..", required("GOOGLE_KEY_FILE")),
  sheetId: required("SHEET_ID"),
}

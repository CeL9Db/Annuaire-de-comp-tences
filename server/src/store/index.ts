// What the app does with the sheet. Shared by the API routes and the Discord bot.
import crypto from "node:crypto"
import { readTable, modifyTable } from "./sheets.ts"
import { serialToDate, dateToSerial } from "./dates.ts"
import { config } from "../config.ts"
import { ROLE } from "../../../shared/constants.ts"
import type {
  User,
  Session,
  Skill,
  Technologie,
  Student,
} from "../../../shared/types.ts"

// Biggest id in the table + 1.
function nextId(rows: { id: number }[]) {
  let max = 0
  for (const row of rows) {
    if (row.id > max) max = row.id
  }
  return max + 1
}

// --- users and sessions
export const listUsers = () => readTable<User>("user")

export async function setUserRole(
  id: string,
  role: typeof ROLE.ADMIN | typeof ROLE.STUDENT,
): Promise<User | undefined> {
  let user: User | undefined

  await modifyTable<User>("user", (users) => {
    user = users.find((entry) => entry.id === id)
    if (
      user &&
      (user.id_role === ROLE.ADMIN || user.id_role === ROLE.STUDENT)
    ) {
      user.id_role = role
    }
    return users
  })

  return user
}

export async function getUser(id: string, fresh = false) {
  const users = await readTable<User>("user", fresh)
  return users.find((u) => u.id === id)
}

// Adds the user on first login, keeps nickname and role if they already exist.
export async function addUserIfMissing(id: string, nickname: string) {
  await modifyTable<User>("user", (users) => {
    if (users.find((u) => u.id === id)) return users
    users.push({ id, nickname, id_role: ROLE.STUDENT })
    return users
  })
}

// A missing or unreadable date counts as expired.
const isValid = (session: Session) =>
  serialToDate(session.date_expire) > new Date()

// Also removes the expired sessions, which nobody will use again.
export async function createSession(id_user: string) {
  const token = crypto.randomBytes(32).toString("hex")
  const expires = new Date(Date.now() + config.sessionHours * 3_600_000)
  await modifyTable<Session>("session", (sessions) => {
    const valid = sessions.filter(isValid)
    valid.push({ token, date_expire: dateToSerial(expires), id_user })
    return valid
  })
  return { token, expires }
}

// The user behind a token, or undefined if the token is unknown or expired.
export async function getSessionUser(token: string | undefined) {
  if (!token) return undefined

  const sessions = await readTable<Session>("session")
  const session = sessions.find((s) => s.token === token)
  if (!session || !isValid(session)) return undefined

  return getUser(session.id_user)
}

// For the bot. The site writes sessions and users from another process, so read them fresh.
export async function getLoggedInUser(id_user: string) {
  const sessions = await readTable<Session>("session", true)
  const loggedIn = sessions.some((s) => s.id_user === id_user && isValid(s))
  return loggedIn ? getUser(id_user, true) : undefined
}

export async function deleteUserSessions(id_user: string) {
  await modifyTable<Session>("session", (sessions) =>
    sessions.filter((s) => s.id_user !== id_user),
  )
}

// Ends all the user's sessions, not just this browser's: the bot accepts any valid one.
export async function logout(token: string | undefined) {
  const user = await getSessionUser(token)
  if (user) await deleteUserSessions(user.id)
}

// --- directory

export async function listTechnologies() {
  return readTable<Technologie>("technologie")
}

export async function listStudents() {
  const users = await readTable<User>("user")
  const skills = await readTable<Skill>("skill")
  const techs = await listTechnologies()

  const students: Student[] = []
  for (const user of users) {
    const student: Student = {
      id: user.id,
      nickname: user.nickname,
      skills: [],
      last_update: null,
    }
    let lastUpdate = user.date_update || 0 // last removal

    for (const skill of skills) {
      if (skill.id_user !== user.id) continue
      const tech = techs.find((t) => t.id === skill.id_technologie)
      student.skills.push({
        id_technologie: skill.id_technologie,
        name: tech ? tech.name : "?",
        level: skill.level,
      })
      if (skill.date_update > lastUpdate) lastUpdate = skill.date_update
    }

    if (lastUpdate) {
      student.last_update = serialToDate(lastUpdate).toISOString()
    }
    students.push(student)
  }
  return students
}

export async function getStudent(id: string) {
  const students = await listStudents()
  return students.find((s) => s.id === id)
}

// --- skills (one row per user + technology)

export async function setSkill(
  id_user: string,
  id_technologie: number,
  level: number,
) {
  const now = dateToSerial(new Date())
  await modifyTable<Skill>("skill", (skills) => {
    const existing = skills.find(
      (s) => s.id_user === id_user && s.id_technologie === id_technologie,
    )
    if (existing) {
      existing.level = level
      existing.date_update = now
    } else {
      skills.push({
        id: nextId(skills),
        level,
        date_update: now,
        id_user,
        id_technologie,
      })
    }
    return skills
  })
}

// The removed row takes its date with it, so the removal is dated on the user.
export async function deleteSkill(id_user: string, id_technologie: number) {
  let removed = false
  await modifyTable<Skill>("skill", (skills) => {
    const kept = skills.filter(
      (s) => !(s.id_user === id_user && s.id_technologie === id_technologie),
    )
    removed = kept.length < skills.length
    return kept
  })
  if (!removed) return

  await modifyTable<User>("user", (users) => {
    const user = users.find((u) => u.id === id_user)
    if (user) user.date_update = dateToSerial(new Date())
    return users
  })
}

// --- technologies (admin)

export async function addTechnology(name: string) {
  const tech = { id: 0, name }
  await modifyTable<Technologie>("technologie", (techs) => {
    tech.id = nextId(techs)
    techs.push(tech)
    return techs
  })
  return tech
}

export async function renameTechnology(id: number, name: string) {
  await modifyTable<Technologie>("technologie", (techs) => {
    const tech = techs.find((t) => t.id === id)
    if (tech) tech.name = name
    return techs
  })
}

// Returns false, and deletes nothing, if a student still has this technology.
export async function deleteTechnology(id: number) {
  const skills = await readTable<Skill>("skill", true) // the bot writes here too
  if (skills.some((s) => s.id_technologie === id)) return false
  await modifyTable<Technologie>("technologie", (techs) =>
    techs.filter((t) => t.id !== id),
  )
  return true
}

// Moves every skill of `id` to `into`, then deletes `id`.
// A student who has both keeps the higher level. Assumption: replace with the merge rule handed out in class.
export async function mergeTechnology(id: number, into: number) {
  await modifyTable<Skill>("skill", (skills) => {
    const result: Skill[] = []
    for (const skill of skills) {
      if (skill.id_technologie !== id) {
        result.push(skill)
        continue
      }

      const existing = skills.find(
        (s) => s.id_user === skill.id_user && s.id_technologie === into,
      )
      if (!existing) {
        skill.id_technologie = into
        result.push(skill)
      } else {
        // the duplicate row is dropped: keep the higher level and the newer date
        existing.level = Math.max(existing.level, skill.level)
        existing.date_update = Math.max(existing.date_update, skill.date_update)
      }
    }
    return result
  })

  // skills first: if this second write fails, only an unused technology is left behind
  await modifyTable<Technologie>("technologie", (techs) =>
    techs.filter((t) => t.id !== id),
  )
}

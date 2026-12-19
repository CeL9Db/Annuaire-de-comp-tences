import { useEffect, useState } from "react"
import { apiPath } from "../../../shared/apiPaths.ts"
import type { Student } from "../../../shared/types.ts"

const levels = [1, 2, 3, 4, 5]

export function MesCompetencesPage({ userId }: { userId: string }) {
  const [student, setStudent] = useState<Student | null>(null)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch(apiPath.student(userId))
      .then((res) => {
        if (!res.ok) throw new Error()
        return res.json()
      })
      .then(setStudent)
      .catch(() => setError("Impossible de charger vos compétences. Rechargez la page."))
  }, [userId])

  // PUT et DELETE renvoient la fiche à jour
  async function save(techId: number | string, level?: number) {
    setSaving(true)
    setError("")
    try {
      const res = await fetch(apiPath.skill(userId, techId), {
        method: level ? "PUT" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: level ? JSON.stringify({ level }) : undefined,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setStudent(data)
      return true
    } catch (e) {
      setError((e as Error).message || "Impossible d'enregistrer la modification.")
      return false
    } finally {
      setSaving(false)
    }
  }

  if (!student) {
    return (
      <main>
        <h1>Mes compétences</h1>
        {error ? <p role="alert">{error}</p> : <p className="muted">Chargement…</p>}
      </main>
    )
  }

  return (
    <main>
      <h1>Mes compétences</h1>
      <p className="profile-updated">
        Niveau de 1 (débutant) à 5 (expert). Les autres étudiants voient ces
        compétences dans l'annuaire.
      </p>

      {error && <p role="alert">{error}</p>}

      {student.skills.length === 0 ? (
        <p>Vous n'avez encore aucune compétence. Ajoutez-en une ci-dessous.</p>
      ) : (
        <ul className="rows">
          {student.skills.map((skill) => (
            <li key={skill.id_technologie}>
              <span>{skill.name}</span>
              <select
                aria-label={`Niveau en ${skill.name}`}
                value={skill.level}
                disabled={saving}
                onChange={(e) => save(skill.id_technologie, Number(e.target.value))}
              >
                {levels.map((level) => (
                  <option key={level} value={level}>
                    Niveau {level}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

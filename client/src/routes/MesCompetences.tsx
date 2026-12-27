import { useEffect, useState, type FormEvent } from "react"
import { Link, useParams } from "react-router-dom"
import { apiPath } from "../../../shared/apiPaths.ts"
import type { Student, Technologie } from "../../../shared/types.ts"

const levels = [1, 2, 3, 4, 5]

// Admin : le même éditeur, pour un autre étudiant
export function ModifierEtudiantPage() {
  const { id = "" } = useParams()
  return <MesCompetencesPage key={id} userId={id} asAdmin />
}

export function MesCompetencesPage({
  userId,
  asAdmin = false,
}: {
  userId: string
  asAdmin?: boolean
}) {
  const [student, setStudent] = useState<Student | null>(null)
  const [technologies, setTechnologies] = useState<Technologie[]>([])
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const [newTech, setNewTech] = useState("")
  const [newLevel, setNewLevel] = useState(1)

  useEffect(() => {
    fetch(apiPath.student(userId))
      .then((res) => {
        if (!res.ok) throw new Error()
        return res.json()
      })
      .then(setStudent)
      .catch(() => setError("Impossible de charger les compétences. Rechargez la page."))
    fetch(apiPath.technologies)
      .then((res) => (res.ok ? res.json() : []))
      .then(setTechnologies)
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

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (await save(newTech, newLevel)) {
      setNewTech("")
      setNewLevel(1)
    }
  }

  if (!student) {
    return (
      <main>
        <h1>{asAdmin ? "Modifier les compétences" : "Mes compétences"}</h1>
        {error ? <p role="alert">{error}</p> : <p className="muted">Chargement…</p>}
      </main>
    )
  }

  const available = technologies.filter(
    (tech) => !student.skills.some((s) => s.id_technologie === tech.id),
  )

  return (
    <main>
      {asAdmin && (
        <Link to={`/etudiants/${userId}`} className="back-link">
          Retour à la fiche
        </Link>
      )}
      <h1>
        {asAdmin ? `Compétences de ${student.nickname}` : "Mes compétences"}
      </h1>
      <p className="profile-updated">
        Niveau de 1 (débutant) à 5 (expert). Les autres étudiants voient ces
        compétences dans l'annuaire.
      </p>

      {error && <p role="alert">{error}</p>}

      {student.skills.length === 0 ? (
        <p>Aucune compétence pour l'instant. Ajoutez-en une ci-dessous.</p>
      ) : (
        <ul className="rows">
          {student.skills.map((skill) => (
            <li key={skill.id_technologie}>
              <span>{skill.name}</span>
              <span className="row-actions">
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
                <button
                  className="button-quiet"
                  disabled={saving}
                  onClick={() => save(skill.id_technologie)}
                >
                  Retirer
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {available.length > 0 && (
        <form onSubmit={add}>
          <label className="field">
            Technologie
            <select
              value={newTech}
              onChange={(e) => setNewTech(e.target.value)}
              disabled={saving}
              required
            >
              <option value="">Choisir</option>
              {available.map((tech) => (
                <option key={tech.id} value={tech.id}>
                  {tech.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Niveau
            <select
              value={newLevel}
              onChange={(e) => setNewLevel(Number(e.target.value))}
              disabled={saving}
            >
              {levels.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>
          <button disabled={saving || !newTech}>Ajouter</button>
        </form>
      )}
    </main>
  )
}

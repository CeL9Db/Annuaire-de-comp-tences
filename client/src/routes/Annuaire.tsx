import { useEffect, useState } from "react"
import { apiPath } from "../../../shared/apiPaths"
import type { Student, Technologie } from "../../../shared/types"
import { StudentRow } from "../components/StudentRow.tsx"
import { ToolBar } from "../components/ToolBar.tsx"

export function AnnuairePage() {
  // get entities
  const [students, setStudents] = useState<Student[] | null>(null)
  const [err, setError] = useState("")

  const [technologies, setTechnologies] = useState<Technologie[] | null>(null)
  const [selectedTech, setSelectedTech] = useState(0)
  const [minLevel, setMinLevel] = useState(0) // à changer pour 1, afin de ne pas voir des comptes vides

  const isFiltered = selectedTech !== 0 || minLevel !== 0

  const [search, setSearch] = useState("")
  const [sortBy, setSortBy] = useState("name") //donc "name" ou "update" ou "level"

  // load students (re-runs when the filter changes)
  useEffect(() => {
    const params = new URLSearchParams() // prend params depuis l'url et vérifie s'il y'a quelques choses de choisi après
    if (selectedTech !== 0 || minLevel !== 0) {
      params.set("tech", String(selectedTech))
      params.set("minLevel", String(minLevel))
    }
    const url =
      params.size > 0 ? `${apiPath.students}?${params}` : apiPath.students

    setStudents(null) // pour recharger les étudiants
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error()
        return res.json()
      })
      .then(setStudents)
      .catch(() =>
        setError(
          "Impossible de charger l'annuaire. Vérifiez que le serveur est lancé, puis rechargez la page.",
        ),
      )
  }, [selectedTech, minLevel])

  // load technos
  useEffect(() => {
    fetch(apiPath.technologies)
      .then((res) => {
        if (!res.ok) throw new Error()
        return res.json()
      })
      .then(setTechnologies)
      .catch(() => setError("Impossible de charger la liste des technologies."))
  }, [])

  // level de l'étudiant pour son techno
  function levelIn(student: Student, techId: number) {
    const skill = student.skills.find((s) => s.id_technologie === techId)
    return skill ? skill.level : 0 // if none, then 0
  }

  // on filtre ceux qui nous intéressent
  const sortShown = (students ?? [])
    .filter((s) =>
      s.nickname.toLowerCase().includes(search.trim().toLowerCase()),
    )
    .sort((x, y) => {
      if (sortBy === "level" && selectedTech !== 0) {
        return levelIn(y, selectedTech) - levelIn(x, selectedTech)
      }
      if (sortBy === "update") {
        return (y.last_update ?? "").localeCompare(x.last_update ?? "")
      }
      return x.nickname.localeCompare(y.nickname)
    })

    function resetFiltres() {
      setSelectedTech(0)
      setMinLevel(0)
      setSortBy("name")
      setSearch("")
    }

  return (
    <main>
      <h1>Annuaire</h1>

      <ToolBar
        sortBy={sortBy}
        setSortBy={setSortBy}
        selectedTech={selectedTech}
        onResetFiltres={resetFiltres}
        search={search}
        setSearch={setSearch}
      >
        <label className="field">
          Technologie
          <select
            value={selectedTech}
            onChange={(e) => setSelectedTech(Number(e.target.value))}
          >
            <option value={0}>Toutes</option>
            {technologies?.map((tech) => (
              <option key={tech.id} value={tech.id}>
                {tech.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Niveau minimum
          <select
            value={minLevel}
            onChange={(e) => setMinLevel(Number(e.target.value))}
          >
            <option value={0}>Tous niveaux</option>
            {[1, 2, 3, 4, 5].map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </label>
      </ToolBar>

      {err && <p role="alert">{err}</p>}
      {students === null && !err && <p className="muted">Chargement…</p>}

      {students?.length === 0 && (
        <p>
          {isFiltered
            ? "Personne ne correspond à ce filtre. Essayez un niveau plus bas ou une autre technologie."
            : "Aucun étudiant inscrit pour l'instant."}
        </p>
      )}

      {students && students.length > 0 && sortShown.length === 0 && (
        <p>Aucun pseudo ne contient « {search} ».</p>
      )}

      {students && sortShown.length > 0 && (
        <>
          <p className="result-count">
            {sortShown.length} étudiant{sortShown.length > 1 ? "s" : ""}
          </p>
          <ul className="student-list">
            {sortShown.map((student) => (
              <StudentRow
                key={student.id}
                student={student}
                selectedTech={selectedTech}
              />
            ))}
          </ul>
        </>
      )}
    </main>
  )
}

import { Student } from "../../../shared/types.ts"
import { Link } from "react-router-dom"
import { LevelMeter } from "./LevelMeter.tsx"

type Props = {
  student: Student
  selectedTech: number
}

export function StudentRow({student, selectedTech} : Props) {
  return(
    <li key={student.id} className="student-row">
      <Link to={`/etudiants/${student.id}`} className="student-name">
        {student.nickname}
      </Link>

      {student.skills.length === 0 ? (
        <span className="muted">Aucune compétence renseignée</span>
      ) : (
      <ul className="skill-chips">
        {student.skills.map((skill) => (
            <li
              key={skill.id_technologie}
              className={
                skill.id_technologie === selectedTech
                  ? "skill-chip is-match"
                  : "skill-chip"
              }
            >
              {skill.name}
              <LevelMeter level={skill.level} />
            </li>
        ))}
    </ul>
      )}
    </li>
  )
}
import { useRef, useState, type FormEvent } from "react"
import { apiPath } from "../../../shared/apiPaths.ts"
import type { Technologie } from "../../../shared/types.ts"

type Props = {
  technologies: Technologie[]
  onSaved: (technology: Technologie) => void
}

export function TechnologyList({ technologies, onSaved }: Props) {
  const [newName, setNewName] = useState("")
  const [editing, setEditing] = useState<Technologie | null>(null)
  const [editedName, setEditedName] = useState("")
  const [message, setMessage] = useState("")
  const [saving, setSaving] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)

  function openRename(tech: Technologie) {
    setEditing(tech)
    setEditedName(String(tech.name))
    setMessage("")
    dialog.current?.showModal()
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setMessage("")

    try {
      const url = editing
        ? apiPath.admin.technology(editing.id)
        : apiPath.admin.technologies

      const response = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: (editing ? editedName : newName).trim() }),
      })

      const data = await response.json()
      if (!response.ok) {
        setMessage(data.error ?? "Impossible d’enregistrer la technologie.")
        return
      }

      onSaved(data)
      if (editing) dialog.current?.close()
      else setNewName("")
      setMessage(editing ? "Technologie renommée." : "Technologie ajoutée.")
    } catch {
      setMessage("Impossible d’enregistrer la technologie.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section>
      <h2>Technologies</h2>
      <form onSubmit={save}>
        <label className="field">
          Nouvelle technologie
          <input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            disabled={saving}
            required
          />
        </label>
        <button disabled={saving || !newName.trim()}>Ajouter</button>
      </form>
      {!editing && message && <p role="status">{message}</p>}

      <p className="muted">Cliquez sur une technologie pour la renommer.</p>
      <ul className="tech-list">
        {technologies.map((tech) => (
          <li key={tech.id}>
            <button
              className="button-quiet"
              aria-haspopup="dialog"
              onClick={() => openRename(tech)}
            >
              {tech.name}
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-labelledby="tech-title"
        onCancel={() => setMessage("")}
        onClose={() => setEditing(null)}
      >
        <h2 id="tech-title">{editing?.name}</h2>
        <form onSubmit={save}>
          <label className="field">
            Nom
            <input
              value={editedName}
              onChange={(event) => setEditedName(event.target.value)}
              disabled={saving}
              required
            />
          </label>
          <button disabled={saving || !editedName.trim()}>Renommer</button>
        </form>
        {editing && message && <p role="alert">{message}</p>}
        <button
          className="button-quiet"
          disabled={saving}
          onClick={() => {
            setMessage("")
            dialog.current?.close()
          }}
        >
          Annuler
        </button>
      </dialog>
    </section>
  )
}

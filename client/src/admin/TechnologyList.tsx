import { useRef, useState, type FormEvent } from "react"
import { apiPath } from "../../../shared/apiPaths.ts"
import type { Technologie } from "../../../shared/types.ts"

type Props = {
  technologies: Technologie[]
  onSaved: (technology: Technologie) => void
  onRemoved: (id: number) => void // merged or deleted
}

export function TechnologyList({ technologies, onSaved, onRemoved }: Props) {
  const [newName, setNewName] = useState("")
  const [editing, setEditing] = useState<Technologie | null>(null)
  const [editedName, setEditedName] = useState("")
  const [mergeInto, setMergeInto] = useState("")
  const [message, setMessage] = useState("")
  const [saving, setSaving] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)

  function openRename(tech: Technologie) {
    setEditing(tech)
    setEditedName(String(tech.name))
    setMergeInto("")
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

  async function merge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const target = technologies.find((tech) => String(tech.id) === mergeInto)
    if (!editing || !target) return
    const confirmed = window.confirm(
      `Fusionner ${editing.name} dans ${target.name} ? Les compétences seront transférées et ${editing.name} sera supprimée définitivement.`,
    )
    if (!confirmed) return

    setSaving(true)
    setMessage("")
    try {
      const response = await fetch(apiPath.admin.merge(editing.id), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ into: target.id }),
      })
      if (!response.ok) {
        const data = await response.json()
        setMessage(data.error ?? "Impossible de fusionner les technologies.")
        return
      }

      onRemoved(editing.id)
      dialog.current?.close()
      setMessage(`${editing.name} a été fusionnée dans ${target.name}.`)
    } catch {
      setMessage("Impossible de fusionner les technologies.")
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!editing) return
    if (!window.confirm(`Supprimer ${editing.name} définitivement ?`)) return

    setSaving(true)
    setMessage("")
    try {
      const response = await fetch(apiPath.admin.technology(editing.id), {
        method: "DELETE",
      })
      if (!response.ok) {
        const data = await response.json()
        setMessage(data.error ?? "Impossible de supprimer la technologie.")
        return
      }

      onRemoved(editing.id)
      dialog.current?.close()
      setMessage(`${editing.name} a été supprimée.`)
    } catch {
      setMessage("Impossible de supprimer la technologie.")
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

      <p className="muted">
        Cliquez sur une technologie pour la renommer, la fusionner ou la
        supprimer.
      </p>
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
        {technologies.length > 1 && (
          <form onSubmit={merge}>
            <label className="field">
              C’est un doublon de
              <select
                value={mergeInto}
                onChange={(event) => setMergeInto(event.target.value)}
                disabled={saving}
                required
              >
                <option value="">Choisir</option>
                {technologies
                  .filter((tech) => tech.id !== editing?.id)
                  .map((tech) => (
                    <option key={tech.id} value={tech.id}>
                      {tech.name}
                    </option>
                  ))}
              </select>
            </label>
            <button disabled={saving || !mergeInto}>Fusionner</button>
          </form>
        )}
        {editing && message && <p role="alert">{message}</p>}
        <p className="row-actions">
          <button
            className="button-quiet button-danger"
            disabled={saving}
            onClick={remove}
          >
            Supprimer
          </button>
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
        </p>
      </dialog>
    </section>
  )
}

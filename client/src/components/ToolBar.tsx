import type { ReactNode } from "react"

type Props = {
  sortBy: string
  setSortBy: (value: string) => void
  selectedTech: number
  onResetFiltres: () => void
  search: string
  setSearch: (value: string) => void
  children?: ReactNode // filtres affichés entre la recherche et le tri
}

export function ToolBar({sortBy, setSortBy, selectedTech, onResetFiltres, search, setSearch, children} : Props) {
  return (
      <div className="toolbar">
        <label className="field field-search">
          Rechercher
          <input
            type="search"
            placeholder="Pseudo"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {children}
        <label className="field">
          Trier par
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="name">nom</option>
            <option value="update">dernière mise à jour</option>
            {selectedTech !== 0 && <option value="level">niveau</option>}
          </select>
        </label>
        <button
          className="button-quiet"
          onClick={onResetFiltres}
        >
          Réinitialiser
        </button>
      </div>
    )
}

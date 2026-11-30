type Props = {
  sortBy: string
  setSortBy: (value: string) => void
  selectedTech: number
  onResetFiltres: () => void
  search: string
  setSearch: (value: string) => void
}

export function ToolBar({sortBy, setSortBy, selectedTech, onResetFiltres, search, setSearch} : Props) {
  return (
      <div className="toolbar">
        <input
          type="search"
          placeholder="Recherche par nickname"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label>
          Trier par{" "}
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="name">nom</option>
            <option value="update">dernière mise à jour</option>
            {selectedTech !== 0 && <option value="level">niveau</option>}
          </select>
        </label>
        <button
          onClick={onResetFiltres}
        >
          Reset filtres
        </button>
      </div>
    )
}
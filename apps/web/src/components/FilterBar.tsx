import {
  CATEGORY_LABELS,
  DISH_CATEGORIES,
  type DishCategory,
} from "@menu/shared";

interface FilterBarProps {
  categoria?: DishCategory;
  q: string;
  onCategoryChange: (next: DishCategory | undefined) => void;
  onQueryChange: (next: string) => void;
  onClear: () => void;
}

/**
 * Barra de búsqueda y filtro por categoría.
 * Todo control tiene su <label> asociado y soporte completo de teclado.
 */
export function FilterBar({
  categoria,
  q,
  onCategoryChange,
  onQueryChange,
  onClear,
}: FilterBarProps) {
  const hasFilters = Boolean(categoria) || q.trim().length > 0;

  return (
    <section className="filter-bar" aria-label="Filtros del menú">
      <div className="search-group">
        <label htmlFor="dish-search" className="field-label">
          Buscar plato
        </label>
        <input
          id="dish-search"
          type="search"
          className="text-input"
          placeholder="Ej: Flat White, Palta, Brownie..."
          value={q}
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </div>

      <div className="category-group" role="group" aria-label="Categorías">
        <button
          type="button"
          className={`chip ${categoria === undefined ? "chip-active" : ""}`}
          aria-pressed={categoria === undefined}
          onClick={() => onCategoryChange(undefined)}
        >
          Todas
        </button>

        {DISH_CATEGORIES.map((item) => {
          const isActive = categoria === item;
          return (
            <button
              key={item}
              type="button"
              className={`chip ${isActive ? "chip-active" : ""}`}
              aria-pressed={isActive}
              onClick={() => onCategoryChange(isActive ? undefined : item)}
            >
              {CATEGORY_LABELS[item]}
            </button>
          );
        })}

        {hasFilters && (
          <button
            type="button"
            className="btn-link clear-btn"
            onClick={onClear}
          >
            Limpiar filtros
          </button>
        )}
      </div>
    </section>
  );
}

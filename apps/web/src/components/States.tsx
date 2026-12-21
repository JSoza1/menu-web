/**
 * Esqueleto de carga que comunica visualmente y vía aria-busy
 * que el listado del menú se está obteniendo.
 */
export function LoadingSkeleton() {
  return (
    <div
      className="dish-grid"
      aria-busy="true"
      aria-label="Cargando platos del menú"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="dish-card skeleton-card">
          <div className="skeleton-line skeleton-short" />
          <div className="skeleton-line skeleton-title" />
          <div className="skeleton-line" />
          <div className="skeleton-line skeleton-medium" />
          <div className="skeleton-line skeleton-short" />
        </div>
      ))}
    </div>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

/**
 * Estado de error con botón explícito para reintentar la carga.
 */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="state-box state-error" role="alert">
      <h2>No pudimos cargar el menú</h2>
      <p>{message}</p>
      <button type="button" className="btn-primary" onClick={onRetry}>
        Reintentar
      </button>
    </div>
  );
}

interface EmptyStateProps {
  hasFilters: boolean;
  onClearFilters: () => void;
}

/**
 * Estado vacío contextual cuando una categoría o búsqueda no tiene platos.
 */
export function EmptyState({ hasFilters, onClearFilters }: EmptyStateProps) {
  return (
    <div className="state-box" role="status">
      <h2>No encontramos platos</h2>
      <p>
        {hasFilters
          ? "Probá con otra búsqueda o quitá los filtros activos para ver todo el menú."
          : "Todavía no hay platos cargados en el menú."}
      </p>
      {hasFilters && (
        <button
          type="button"
          className="btn-secondary"
          onClick={onClearFilters}
        >
          Limpiar filtros
        </button>
      )}
    </div>
  );
}

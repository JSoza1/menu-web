import { CATEGORY_LABELS, type Dish } from "@menu/shared";

interface DishCardProps {
  dish: Dish;
  isAdmin: boolean;
  isPending: boolean;
  onToggleAvailability: (dish: Dish) => void;
  onEdit: (dish: Dish) => void;
  onDelete: (dish: Dish) => void;
}

const currencyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

/**
 * Tarjeta de un plato del menú.
 * En modo administrador expone el switch optimista (role="switch")
 * y los botones de edición y eliminación.
 */
export function DishCard({
  dish,
  isAdmin,
  isPending,
  onToggleAvailability,
  onEdit,
  onDelete,
}: DishCardProps) {
  return (
    <article
      className={`dish-card ${dish.available ? "" : "dish-card-unavailable"}`}
    >
      <div className="dish-card-header">
        <span className="dish-category">{CATEGORY_LABELS[dish.category]}</span>
        <span
          className={`status-badge ${
            dish.available ? "status-available" : "status-soldout"
          }`}
        >
          {dish.available ? "Disponible" : "Agotado"}
        </span>
      </div>

      <h3 className="dish-title">{dish.name}</h3>
      <p className="dish-description">{dish.description}</p>

      <div className="dish-footer">
        <span className="dish-price">
          {currencyFormatter.format(dish.price)}
        </span>

        {isAdmin && (
          <div className="admin-controls">
            <button
              type="button"
              role="switch"
              aria-checked={dish.available}
              aria-label={`Disponibilidad de ${dish.name}`}
              className={`switch-btn ${dish.available ? "switch-on" : ""}`}
              disabled={isPending}
              onClick={() => onToggleAvailability(dish)}
            >
              <span className="switch-thumb" aria-hidden="true" />
              <span className="switch-text">
                {dish.available ? "Disponible" : "Agotado"}
              </span>
            </button>

            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => onEdit(dish)}
            >
              Editar
            </button>

            <button
              type="button"
              className="btn-danger btn-sm"
              onClick={() => onDelete(dish)}
            >
              Eliminar
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

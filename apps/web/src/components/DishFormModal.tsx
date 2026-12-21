import {
  CATEGORY_LABELS,
  DISH_CATEGORIES,
  dishCreateSchema,
  type Dish,
  type DishCategory,
  type DishCreateInput,
} from "@menu/shared";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApiError } from "../api/client.ts";

interface DishFormModalProps {
  dish: Dish | null;
  onClose: () => void;
  onSubmit: (input: DishCreateInput) => Promise<void>;
}

/**
 * Modal de alta/edición de platos.
 * Reutiliza exactamente `dishCreateSchema` de @menu/shared antes de llamar a la API,
 * mantiene labels asociados, foco inicial y cierre con la tecla Escape.
 */
export function DishFormModal({ dish, onClose, onSubmit }: DishFormModalProps) {
  const isEditing = dish !== null;
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(dish?.name ?? "");
  const [description, setDescription] = useState(dish?.description ?? "");
  const [price, setPrice] = useState(dish ? String(dish.price) : "");
  const [category, setCategory] = useState<DishCategory>(
    dish?.category ?? "cafeteria",
  );
  const [available, setAvailable] = useState(dish?.available ?? true);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Al abrir el modal enfoca el primer input y permite cerrar con Escape.
  useEffect(() => {
    nameInputRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const parsed = dishCreateSchema.safeParse({
      name,
      description,
      price,
      category,
      available,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(parsed.data);
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors);
        setFormError(error.message);
      } else {
        setFormError("No se pudo guardar el plato. Intentá nuevamente.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dish-modal-title"
      >
        <div className="modal-header">
          <h2 id="dish-modal-title">
            {isEditing ? "Editar plato" : "Nuevo plato"}
          </h2>
          <button
            type="button"
            className="btn-link"
            aria-label="Cerrar formulario"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="dish-form">
          {formError && (
            <div className="form-alert" role="alert">
              {formError}
            </div>
          )}

          <div className="form-field">
            <label htmlFor="dish-name" className="field-label">
              Nombre
            </label>
            <input
              ref={nameInputRef}
              id="dish-name"
              type="text"
              className="text-input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "dish-name-error" : undefined}
            />
            {fieldErrors.name && (
              <p id="dish-name-error" className="field-error">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="dish-description" className="field-label">
              Descripción
            </label>
            <textarea
              id="dish-description"
              rows={3}
              className="text-input"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={
                fieldErrors.description ? "dish-description-error" : undefined
              }
            />
            {fieldErrors.description && (
              <p id="dish-description-error" className="field-error">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="dish-price" className="field-label">
                Precio (ARS)
              </label>
              <input
                id="dish-price"
                type="number"
                min="1"
                step="100"
                className="text-input"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                aria-invalid={Boolean(fieldErrors.price)}
                aria-describedby={
                  fieldErrors.price ? "dish-price-error" : undefined
                }
              />
              {fieldErrors.price && (
                <p id="dish-price-error" className="field-error">
                  {fieldErrors.price}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="dish-category" className="field-label">
                Categoría
              </label>
              <select
                id="dish-category"
                className="text-input"
                value={category}
                onChange={(event) => {
                  const value = event.target.value;
                  const match = DISH_CATEGORIES.find((item) => item === value);
                  if (match) {
                    setCategory(match);
                  }
                }}
                aria-invalid={Boolean(fieldErrors.category)}
                aria-describedby={
                  fieldErrors.category ? "dish-category-error" : undefined
                }
              >
                {DISH_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {CATEGORY_LABELS[item]}
                  </option>
                ))}
              </select>
              {fieldErrors.category && (
                <p id="dish-category-error" className="field-error">
                  {fieldErrors.category}
                </p>
              )}
            </div>
          </div>

          <label className="checkbox-label" htmlFor="dish-available">
            <input
              id="dish-available"
              type="checkbox"
              checked={available}
              onChange={(event) => setAvailable(event.target.checked)}
            />
            Disponible para la venta
          </label>

          <div className="modal-actions">
            <button
              type="button"
              className="btn-secondary"
              disabled={submitting}
              onClick={onClose}
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting
                ? "Guardando..."
                : isEditing
                  ? "Guardar cambios"
                  : "Crear plato"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

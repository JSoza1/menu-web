import type { AuthUser, Dish, DishCreateInput } from "@menu/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiClient } from "../api/client.ts";
import { DishCard } from "../components/DishCard.tsx";
import { DishFormModal } from "../components/DishFormModal.tsx";
import { FilterBar } from "../components/FilterBar.tsx";
import { Pagination } from "../components/Pagination.tsx";
import { EmptyState, ErrorState, LoadingSkeleton } from "../components/States.tsx";
import { Toast, type ToastMessage } from "../components/Toast.tsx";
import { useDishes } from "../hooks/useDishes.ts";
import { useMenuParams } from "../hooks/useMenuParams.ts";

interface MenuPageProps {
  user: AuthUser | null;
  checkingSession: boolean;
  onLogout: () => Promise<void>;
}

/**
 * Icono SVG minimalista de usuario para el acceso al panel de administración.
 */
function UserIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </svg>
  );
}

/**
 * Página principal del menú.
 * Conecta los filtros sincronizados en URL, la carga cancelable (AbortController),
 * los estados de carga/error/vacío y, en modo admin, el CRUD + toggle optimista.
 */
export function MenuPage({ user, checkingSession, onLogout }: MenuPageProps) {
  const {
    categoria,
    q,
    page,
    simulateFail,
    setCategoria,
    setQuery,
    setPage,
    clearFilters,
  } = useMenuParams();

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastIdRef = useRef(0);

  const showToast = useCallback((kind: "error" | "success", text: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, kind, text });
  }, []);

  const handleErrorNotice = useCallback(
    (message: string) => {
      showToast("error", message);
    },
    [showToast],
  );

  // Cierra el toast automáticamente después de 4.5 segundos.
  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 4500);
    return () => {
      window.clearTimeout(timer);
    };
  }, [toast]);

  const { data, loading, error, pendingIds, refresh, toggleAvailability } =
    useDishes({
      categoria,
      q,
      page,
      simulateFail,
      onErrorNotice: handleErrorNotice,
    });

  // Estado del modal de alta/edición (null = cerrado).
  const [modalState, setModalState] = useState<
    { open: false } | { open: true; dish: Dish | null }
  >({ open: false });

  const isAdmin = user !== null;
  const hasFilters = Boolean(categoria) || q.trim().length > 0;

  async function handleSaveDish(input: DishCreateInput): Promise<void> {
    if (modalState.open && modalState.dish) {
      await apiClient.updateDish(modalState.dish.id, input);
      showToast("success", "Plato actualizado correctamente.");
    } else {
      await apiClient.createDish(input);
      showToast("success", "Plato creado correctamente.");
    }
    refresh();
  }

  async function handleDeleteDish(dish: Dish): Promise<void> {
    const confirmed = window.confirm(
      `¿Seguro que querés eliminar "${dish.name}" del menú?`,
    );
    if (!confirmed) {
      return;
    }

    try {
      await apiClient.deleteDish(dish.id);
      showToast("success", `"${dish.name}" fue eliminado.`);
      refresh();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "No se pudo eliminar el plato.";
      showToast("error", message);
    }
  }

  async function handleLogoutClick(): Promise<void> {
    try {
      await onLogout();
      showToast("success", "Cerraste sesión.");
    } catch {
      showToast("error", "No se pudo cerrar sesión.");
    }
  }

  return (
    <div className="page-shell">
      <header className="hero-header">
        <div className="hero-overlay" aria-hidden="true" />

        <div className="hero-topbar">
          <nav className="header-actions" aria-label="Acciones de cuenta">
            {checkingSession ? null : isAdmin ? (
              <>
                <span className="user-pill">Hola, {user.name}</span>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => setModalState({ open: true, dish: null })}
                >
                  + Nuevo plato
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => void handleLogoutClick()}
                >
                  Salir
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="icon-btn"
                aria-label="Administrar menú"
                title="Administrar menú"
              >
                <UserIcon />
              </Link>
            )}
          </nav>
        </div>

        <div className="container hero-content">
          <span className="eyebrow">Cafetería &amp; Cocina</span>
          <h1 className="brand-title">Carta de la Casa</h1>
          <p className="hero-tagline">
            Cocina de estación, café de especialidad y pastelería artesanal.
          </p>
        </div>
      </header>

      <main className="container main-content">
        {isAdmin && simulateFail && (
          <div className="fail-banner" role="status">
            <strong>Modo prueba activo (?fail=1):</strong> el próximo cambio de
            disponibilidad simulará un error 500 para comprobar el rollback
            optimista.
          </div>
        )}

        <FilterBar
          categoria={categoria}
          q={q}
          onCategoryChange={setCategoria}
          onQueryChange={setQuery}
          onClear={clearFilters}
        />

        {!loading && !error && data && data.items.length > 0 && (
          <p className="results-summary" role="status">
            Mostrando <strong>{data.items.length}</strong> de{" "}
            <strong>{data.total}</strong> platos
            {data.totalPages > 1
              ? ` · Página ${data.page} de ${data.totalPages}`
              : ""}
          </p>
        )}

        {loading && <LoadingSkeleton />}

        {!loading && error && <ErrorState message={error} onRetry={refresh} />}

        {!loading && !error && data && data.items.length === 0 && (
          <EmptyState hasFilters={hasFilters} onClearFilters={clearFilters} />
        )}

        {!loading && !error && data && data.items.length > 0 && (
          <>
            <section className="dish-grid" aria-label="Listado de platos">
              {data.items.map((dish) => (
                <DishCard
                  key={dish.id}
                  dish={dish}
                  isAdmin={isAdmin}
                  isPending={pendingIds.includes(dish.id)}
                  onToggleAvailability={(target) =>
                    void toggleAvailability(target)
                  }
                  onEdit={(target) =>
                    setModalState({ open: true, dish: target })
                  }
                  onDelete={(target) => void handleDeleteDish(target)}
                />
              ))}
            </section>

            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </main>

      {modalState.open && (
        <DishFormModal
          dish={modalState.dish}
          onClose={() => setModalState({ open: false })}
          onSubmit={handleSaveDish}
        />
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

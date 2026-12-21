import type { Dish, DishCategory, PaginatedDishes } from "@menu/shared";
import { useCallback, useEffect, useState } from "react";
import { apiClient } from "../api/client.ts";

interface UseDishesOptions {
  categoria?: DishCategory;
  q: string;
  page: number;
  simulateFail: boolean;
  onErrorNotice: (message: string) => void;
}

/**
 * Hook principal del listado de platos:
 * - Usa AbortController para descartar respuestas viejas al escribir rápido.
 * - Deriva el estado `loading` comparando la clave solicitada vs. la resuelta
 *   (evita setState síncrono dentro de useEffect y renders en cascada).
 * - Implementa toggle optimista de disponibilidad con rollback y aviso si falla.
 */
export function useDishes({
  categoria,
  q,
  page,
  simulateFail,
  onErrorNotice,
}: UseDishesOptions) {
  const [data, setData] = useState<PaginatedDishes | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resolvedKey, setResolvedKey] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [pendingIds, setPendingIds] = useState<number[]>([]);

  // Clave única que identifica la consulta actual.
  const requestKey = `${categoria ?? ""}|${q}|${page}|${reloadTick}`;
  const loading = resolvedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();

    apiClient
      .getDishes({
        categoria,
        q,
        page,
        signal: controller.signal,
      })
      .then((result) => {
        setData(result);
        setError(null);
        setResolvedKey(requestKey);
      })
      .catch((err: unknown) => {
        // Las peticiones canceladas por AbortController no son errores reales.
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : "No se pudo cargar el menú. Intentá nuevamente.";
        setError(message);
        setResolvedKey(requestKey);
      });

    // Al cambiar filtros/búsqueda/página se cancela el fetch anterior.
    return () => {
      controller.abort();
    };
  }, [categoria, q, page, requestKey]);

  const refresh = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  const toggleAvailability = useCallback(
    async (dish: Dish): Promise<void> => {
      const previousAvailable = dish.available;
      const nextAvailable = !previousAvailable;

      // 1. Actualización optimista: refleja el cambio al instante en la interfaz.
      setPendingIds((prev) =>
        prev.includes(dish.id) ? prev : [...prev, dish.id],
      );
      setData((prev) => {
        if (!prev) {
          return prev;
        }
        return {
          ...prev,
          items: prev.items.map((item) =>
            item.id === dish.id ? { ...item, available: nextAvailable } : item,
          ),
        };
      });

      try {
        const updated = await apiClient.toggleDishAvailability(
          dish.id,
          nextAvailable,
          simulateFail,
        );

        // Sincroniza el item con la versión confirmada por el servidor.
        setData((prev) => {
          if (!prev) {
            return prev;
          }
          return {
            ...prev,
            items: prev.items.map((item) =>
              item.id === updated.id ? updated : item,
            ),
          };
        });
      } catch (err: unknown) {
        // 2. Rollback: si la API falla (ej. 500 o ?fail=1), vuelve al estado anterior.
        setData((prev) => {
          if (!prev) {
            return prev;
          }
          return {
            ...prev,
            items: prev.items.map((item) =>
              item.id === dish.id
                ? { ...item, available: previousAvailable }
                : item,
            ),
          };
        });

        const message =
          err instanceof Error
            ? err.message
            : "No se pudo actualizar la disponibilidad.";
        onErrorNotice(message);
      } finally {
        setPendingIds((prev) => prev.filter((id) => id !== dish.id));
      }
    },
    [simulateFail, onErrorNotice],
  );

  return {
    data,
    loading,
    error,
    pendingIds,
    refresh,
    toggleAvailability,
  };
}

import { dishCategorySchema, type DishCategory } from "@menu/shared";
import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Sincroniza los filtros (?categoria=, ?q=), la paginación (?page=)
 * y el flag de prueba de fallo (?fail=1) directamente con la URL.
 *
 * Esto permite compartir enlaces filtrados y usar los botones Atrás/Adelante
 * del navegador sin perder el estado del menú.
 */
export function useMenuParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawCategory = searchParams.get("categoria");
  const parsedCategory = dishCategorySchema.safeParse(rawCategory);
  const categoria: DishCategory | undefined = parsedCategory.success
    ? parsedCategory.data
    : undefined;

  const q = searchParams.get("q") ?? "";

  const rawPage = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  // Permite probar el rollback optimista agregando ?fail=1 en la URL del navegador.
  const simulateFail = searchParams.get("fail") === "1";

  const setCategoria = useCallback(
    (nextCategory: DishCategory | undefined) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (nextCategory) {
          next.set("categoria", nextCategory);
        } else {
          next.delete("categoria");
        }
        // Al cambiar el filtro se reinicia a la primera página.
        next.delete("page");
        return next;
      });
    },
    [setSearchParams],
  );

  const setQuery = useCallback(
    (nextQuery: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextQuery.trim().length > 0) {
            next.set("q", nextQuery);
          } else {
            next.delete("q");
          }
          next.delete("page");
          return next;
        },
        // replace evita llenar el historial del navegador letra por letra al escribir.
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const setPage = useCallback(
    (nextPage: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (nextPage <= 1) {
          next.delete("page");
        } else {
          next.set("page", String(nextPage));
        }
        return next;
      });
    },
    [setSearchParams],
  );

  const clearFilters = useCallback(() => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("categoria");
      next.delete("q");
      next.delete("page");
      return next;
    });
  }, [setSearchParams]);

  return {
    categoria,
    q,
    page,
    simulateFail,
    setCategoria,
    setQuery,
    setPage,
    clearFilters,
  };
}

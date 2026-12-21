import {
  authUserSchema,
  dishSchema,
  paginatedDishesSchema,
  type AuthUser,
  type Dish,
  type DishCategory,
  type DishCreateInput,
  type DishUpdateInput,
  type LoginInput,
  type PaginatedDishes,
} from "@menu/shared";
import { z } from "zod";

/**
 * Error tipado para respuestas HTTP no exitosas provenientes de la API.
 * Expone el código HTTP y el mapa opcional de errores por campo (Zod).
 */
export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(
    message: string,
    status: number,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

// Esquema defensivo para leer el cuerpo JSON de respuestas de error.
const errorBodySchema = z.object({
  error: z.string().optional(),
  fieldErrors: z.record(z.string(), z.string()).optional(),
});

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

/**
 * Wrapper tipado sobre fetch:
 * - Incluye cookies automáticamente (credentials: "include").
 * - Reenvía AbortSignal para cancelar búsquedas obsoletas.
 * - Convierte errores HTTP en instancias de ApiError.
 */
async function requestJson(
  url: string,
  options: RequestOptions = {},
): Promise<unknown> {
  const { method = "GET", body, signal } = options;

  const headers: HeadersInit = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url, {
    method,
    headers,
    credentials: "include",
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  // 204 No Content (por ejemplo DELETE) no devuelve cuerpo JSON.
  if (response.status === 204) {
    return null;
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const parsedError = errorBodySchema.safeParse(data);
    const message =
      (parsedError.success && parsedError.data.error) ||
      `Error HTTP ${response.status}`;
    const fieldErrors =
      (parsedError.success && parsedError.data.fieldErrors) || {};

    throw new ApiError(message, response.status, fieldErrors);
  }

  return data;
}

const authResponseSchema = z.object({
  user: authUserSchema,
});

export interface FetchDishesParams {
  categoria?: DishCategory;
  q?: string;
  page: number;
  limit?: number;
  signal?: AbortSignal;
}

/**
 * Cliente de endpoints del menú y autenticación.
 * Valida las respuestas con los mismos esquemas Zod compartidos en @menu/shared.
 */
export const apiClient = {
  async getDishes(params: FetchDishesParams): Promise<PaginatedDishes> {
    const search = new URLSearchParams();
    if (params.categoria) {
      search.set("categoria", params.categoria);
    }
    if (params.q && params.q.trim().length > 0) {
      search.set("q", params.q.trim());
    }
    search.set("page", String(params.page));
    search.set("limit", String(params.limit ?? 6));

    const data = await requestJson(`/api/dishes?${search.toString()}`, {
      signal: params.signal,
    });
    return paginatedDishesSchema.parse(data);
  },

  async createDish(input: DishCreateInput): Promise<Dish> {
    const data = await requestJson("/api/dishes", {
      method: "POST",
      body: input,
    });
    return dishSchema.parse(data);
  },

  async updateDish(id: number, input: DishUpdateInput): Promise<Dish> {
    const data = await requestJson(`/api/dishes/${id}`, {
      method: "PUT",
      body: input,
    });
    return dishSchema.parse(data);
  },

  async deleteDish(id: number): Promise<void> {
    await requestJson(`/api/dishes/${id}`, {
      method: "DELETE",
    });
  },

  async toggleDishAvailability(
    id: number,
    available: boolean,
    simulateFail: boolean,
  ): Promise<Dish> {
    const failQuery = simulateFail ? "?fail=1" : "";
    const data = await requestJson(
      `/api/dishes/${id}/availability${failQuery}`,
      {
        method: "PATCH",
        body: { available },
      },
    );
    return dishSchema.parse(data);
  },

  async getCurrentUser(): Promise<AuthUser | null> {
    try {
      const data = await requestJson("/api/auth/me");
      return authResponseSchema.parse(data).user;
    } catch (error) {
      // 401 es el estado normal cuando el visitante aún no inició sesión.
      if (error instanceof ApiError && error.status === 401) {
        return null;
      }
      throw error;
    }
  },

  async login(input: LoginInput): Promise<AuthUser> {
    const data = await requestJson("/api/auth/login", {
      method: "POST",
      body: input,
    });
    return authResponseSchema.parse(data).user;
  },

  async logout(): Promise<void> {
    await requestJson("/api/auth/logout", {
      method: "POST",
    });
  },
};

import type { Response } from "express";
import type { z } from "zod";

export interface ValidationErrorResponse {
  error: string;
  fieldErrors: Record<string, string>;
}

/**
 * Convierte los errores de Zod en un mapa simple campo -> mensaje
 * para que el frontend pueda mostrar cada error junto a su input.
 */
function formatZodError(error: z.ZodError): ValidationErrorResponse {
  const fieldErrors: Record<string, string> = {};

  for (const issue of error.issues) {
    const field = issue.path.join(".");
    if (field && !fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }

  return {
    error: "Datos inválidos",
    fieldErrors,
  };
}

/**
 * Valida un payload arbitrario contra un esquema Zod compartido.
 * Si falla, responde HTTP 400 con el detalle estructurado y devuelve null.
 */
export function parseOrRespond<T>(
  schema: z.ZodType<T>,
  payload: unknown,
  res: Response,
): T | null {
  const result = schema.safeParse(payload);

  if (!result.success) {
    res.status(400).json(formatZodError(result.error));
    return null;
  }

  return result.data;
}

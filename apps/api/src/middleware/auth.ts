import { authUserSchema, type AuthUser } from "@menu/shared";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ENV } from "../config/env.ts";

// Almacén tipado por WeakMap para asociar el usuario autenticado a cada Response
// sin recurrir a `any` ni a mutaciones inseguras sobre el objeto Request.
const authenticatedUsers = new WeakMap<Response, AuthUser>();

/**
 * Firma un JWT con los datos públicos del usuario autenticado.
 */
export function signAuthToken(user: AuthUser): string {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
    },
    ENV.JWT_SECRET,
    { expiresIn: "8h" },
  );
}

/**
 * Lee el nombre de cookie de forma segura desde req.cookies sin usar `any`.
 */
function readSessionCookie(req: Request): string | null {
  const cookies: unknown = req.cookies;
  if (typeof cookies !== "object" || cookies === null) {
    return null;
  }

  const token = (cookies as Record<string, unknown>)[ENV.AUTH_COOKIE_NAME];
  return typeof token === "string" && token.length > 0 ? token : null;
}

/**
 * Middleware que exige una sesión válida en la cookie httpOnly.
 * Si el token falta, expiró o no es válido, responde HTTP 401.
 */
export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const token = readSessionCookie(req);

  if (!token) {
    res.status(401).json({ error: "Tenés que iniciar sesión para continuar" });
    return;
  }

  try {
    const decoded = jwt.verify(token, ENV.JWT_SECRET);
    const parsedUser = authUserSchema.safeParse(decoded);

    if (!parsedUser.success) {
      res.status(401).json({ error: "Sesión inválida" });
      return;
    }

    authenticatedUsers.set(res, parsedUser.data);
    next();
  } catch {
    res.status(401).json({ error: "Tu sesión expiró, volvé a iniciar sesión" });
  }
}

/**
 * Recupera el usuario autenticado asociado a la respuesta actual
 * (disponible solo en rutas protegidas por requireAuth).
 */
export function getAuthenticatedUser(res: Response): AuthUser | undefined {
  return authenticatedUsers.get(res);
}

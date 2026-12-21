import { loginSchema, type AuthUser } from "@menu/shared";
import { Router } from "express";
import { ENV } from "../config/env.ts";
import { db } from "../db/connection.ts";
import {
  getAuthenticatedUser,
  requireAuth,
  signAuthToken,
} from "../middleware/auth.ts";
import { parseOrRespond } from "../middleware/validate.ts";
import { verifyPassword } from "../utils/password.ts";

interface UserRow {
  id: number;
  email: string;
  name: string;
  password_hash: string;
}

// Convierte una fila cruda de SQLite en un objeto tipado validando sus campos.
function isUserRow(row: unknown): row is UserRow {
  if (typeof row !== "object" || row === null) {
    return false;
  }
  const candidate = row as Record<string, unknown>;
  return (
    typeof candidate.id === "number" &&
    typeof candidate.email === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.password_hash === "string"
  );
}

export const authRouter = Router();

// POST /api/auth/login — Verifica credenciales y emite el JWT en una cookie httpOnly.
authRouter.post("/login", (req, res) => {
  const credentials = parseOrRespond(loginSchema, req.body, res);
  if (!credentials) {
    return;
  }

  const rawRow = db
    .prepare(
      "SELECT id, email, name, password_hash FROM users WHERE LOWER(email) = ?",
    )
    .get(credentials.username);

  // Mensaje genérico para no filtrar si el email existe o no en la base.
  if (
    !isUserRow(rawRow) ||
    !verifyPassword(credentials.password, rawRow.password_hash)
  ) {
    res.status(401).json({ error: "Email o contraseña incorrectos" });
    return;
  }

  const user: AuthUser = {
    id: rawRow.id,
    email: rawRow.email,
    name: rawRow.name,
  };

  const token = signAuthToken(user);

  // httpOnly impide que JS del navegador lea la cookie (protección frente a XSS).
  res.cookie(ENV.AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: ENV.IS_PRODUCTION,
    maxAge: ENV.TOKEN_MAX_AGE_MS,
  });

  res.json({ user });
});

// POST /api/auth/logout — Elimina la cookie de sesión en el navegador.
authRouter.post("/logout", (_req, res) => {
  res.clearCookie(ENV.AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: ENV.IS_PRODUCTION,
  });

  res.json({ ok: true });
});

// GET /api/auth/me — Devuelve el usuario de la sesión activa (requiere cookie válida).
authRouter.get("/me", requireAuth, (_req, res) => {
  const user = getAuthenticatedUser(res);
  if (!user) {
    res.status(401).json({ error: "Sesión no encontrada" });
    return;
  }

  res.json({ user });
});

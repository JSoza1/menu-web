import { z } from "zod";

// Credenciales requeridas para iniciar sesión en el panel de administración.
export const loginSchema = z.object({
  email: z.email("Ingresá un email válido").trim().toLowerCase(),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .max(100),
});

// Datos públicos del usuario autenticado (nunca incluye password_hash).
export const authUserSchema = z.object({
  id: z.number().int().positive(),
  email: z.email(),
  name: z.string(),
});

// Tipos inferidos para compartir entre frontend y backend.
export type LoginInput = z.infer<typeof loginSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;

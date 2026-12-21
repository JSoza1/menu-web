import { z } from "zod";

// Credenciales requeridas para iniciar sesión en el panel de administración.
// Se usa `username` como campo genérico para no acoplar la interfaz a un formato de email.
export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Ingresá tu usuario")
    .max(80, "El usuario es demasiado largo")
    .toLowerCase(),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .max(100),
});

// Datos públicos del usuario autenticado (nunca incluye password_hash).
export const authUserSchema = z.object({
  id: z.number().int().positive(),
  email: z.string().min(3),
  name: z.string(),
});

// Tipos inferidos para compartir entre frontend y backend.
export type LoginInput = z.infer<typeof loginSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;

import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Ingresá un email válido").trim().toLowerCase(),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .max(100),
});

export const authUserSchema = z.object({
  id: z.number().int().positive(),
  email: z.email(),
  name: z.string(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;

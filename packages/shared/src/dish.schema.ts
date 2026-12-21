import { z } from "zod";
import { DISH_CATEGORIES } from "./categories.ts";

export const dishCategorySchema = z.enum(DISH_CATEGORIES, {
  error: "Elegí una categoría válida",
});

export const dishCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(80, "El nombre no puede superar los 80 caracteres"),
  description: z
    .string()
    .trim()
    .min(5, "La descripción debe tener al menos 5 caracteres")
    .max(300, "La descripción no puede superar los 300 caracteres"),
  price: z.coerce
    .number({ error: "El precio debe ser un número" })
    .finite("El precio debe ser un número válido")
    .positive("El precio debe ser mayor a 0")
    .max(1_000_000, "El precio es demasiado alto"),
  category: dishCategorySchema,
  available: z.boolean().default(true),
});

export const dishUpdateSchema = dishCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    error: "Tenés que enviar al menos un campo para actualizar",
  });

export const dishAvailabilitySchema = z.object({
  available: z.boolean({ error: "Indicá si está disponible o agotado" }),
});

export const dishQuerySchema = z.object({
  categoria: dishCategorySchema.optional(),
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(6),
});

export const dishSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  description: z.string(),
  price: z.number().positive(),
  category: dishCategorySchema,
  available: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const paginatedDishesSchema = z.object({
  items: z.array(dishSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  totalPages: z.number().int().positive(),
});

export type Dish = z.infer<typeof dishSchema>;
export type DishCreateInput = z.infer<typeof dishCreateSchema>;
export type DishUpdateInput = z.infer<typeof dishUpdateSchema>;
export type DishAvailabilityInput = z.infer<typeof dishAvailabilitySchema>;
export type DishQuery = z.infer<typeof dishQuerySchema>;
export type PaginatedDishes = z.infer<typeof paginatedDishesSchema>;

// Lista cerrada de categorías válidas para platos (fuente única para Zod, API y UI).
export const DISH_CATEGORIES = [
  "cafeteria",
  "desayunos",
  "principales",
  "postres",
  "bebidas",
] as const;

// Tipo unión derivado automáticamente de la tupla: "cafeteria" | "desayunos" | ...
export type DishCategory = (typeof DISH_CATEGORIES)[number];

// Etiquetas legibles para mostrar en filtros, formularios y tarjetas del menú.
export const CATEGORY_LABELS: Record<DishCategory, string> = {
  cafeteria: "Cafetería",
  desayunos: "Desayunos",
  principales: "Principales",
  postres: "Postres",
  bebidas: "Bebidas",
};

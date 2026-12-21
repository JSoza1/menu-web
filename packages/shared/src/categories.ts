export const DISH_CATEGORIES = [
  "cafeteria",
  "desayunos",
  "principales",
  "postres",
  "bebidas",
] as const;

export type DishCategory = (typeof DISH_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<DishCategory, string> = {
  cafeteria: "Cafetería",
  desayunos: "Desayunos",
  principales: "Principales",
  postres: "Postres",
  bebidas: "Bebidas",
};

import type { DishCategory } from "@menu/shared";
import { db } from "./connection.ts";
import { hashPassword } from "../utils/password.ts";

interface SeedDish {
  name: string;
  description: string;
  price: number;
  category: DishCategory;
  available: boolean;
}

// Credenciales del administrador inicial (sobreescribibles por variables de entorno).
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "admin@menu.local";
const ADMIN_NAME = process.env.ADMIN_NAME ?? "Administrador";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "admin123";

// Datos iniciales variados (18 platos) para probar paginación, búsqueda y filtros por categoría.
const INITIAL_DISHES: readonly SeedDish[] = [
  // Cafetería
  {
    name: "Espresso Doble",
    description: "Blend de especialidad tostado medio, extracción corta e intensa.",
    price: 3200,
    category: "cafeteria",
    available: true,
  },
  {
    name: "Flat White",
    description: "Doble shot de espresso con leche texturizada cremosa y microespuma.",
    price: 4200,
    category: "cafeteria",
    available: true,
  },
  {
    name: "Capuccino Italiano",
    description: "Espresso, leche vaporizada y espuma densa con cacao amargo.",
    price: 4500,
    category: "cafeteria",
    available: true,
  },
  {
    name: "Cold Brew Tónica",
    description: "Infusión en frío de 18 horas servida con agua tónica y rodaja de naranja.",
    price: 5100,
    category: "cafeteria",
    available: false,
  },

  // Desayunos
  {
    name: "Tostón de Palta y Huevo",
    description: "Pan de masa madre tostado, palta pisada, huevo poché y semillas.",
    price: 7800,
    category: "desayunos",
    available: true,
  },
  {
    name: "Medialunas de Manteca (x2)",
    description: "Hojaldre artesanal horneado en el día con almíbar suave.",
    price: 3100,
    category: "desayunos",
    available: true,
  },
  {
    name: "Bowl de Granola y Frutas",
    description: "Yogur natural, granola casera, frutos rojos frescos y miel orgánica.",
    price: 6900,
    category: "desayunos",
    available: true,
  },
  {
    name: "Tostado de Jamón y Queso",
    description: "En pan de miga artesanal, jamón cocido natural y queso danbo fundido.",
    price: 5900,
    category: "desayunos",
    available: true,
  },

  // Principales
  {
    name: "Sandwich de Pollo Crispy",
    description: "Pechuga rebozada, ensalada coleslaw, pepinillos y mayo de limón en brioche.",
    price: 12900,
    category: "principales",
    available: true,
  },
  {
    name: "Ensalada César con Pollo",
    description: "Mix de verdes, pollo grillado, croutons de masa madre, parmesano y aderezo.",
    price: 11800,
    category: "principales",
    available: true,
  },
  {
    name: "Focaccia de Mortadela y Pistacho",
    description: "Focaccia tibia con mortadela con pistacho, stracciatella y rúcula fresca.",
    price: 13200,
    category: "principales",
    available: false,
  },
  {
    name: "Quiche de Espinaca y Ricota",
    description: "Tarta salada casera en masa quebrada acompañada de ensalada verde.",
    price: 10500,
    category: "principales",
    available: true,
  },

  // Postres
  {
    name: "Cheesecake de Frutos Rojos",
    description: "Base crocante de galletitas, crema suave de queso y compota casera.",
    price: 6800,
    category: "postres",
    available: true,
  },
  {
    name: "Tiramisú Clásico",
    description: "Vainillas embebidas en espresso, crema de mascarpone y cacao puro.",
    price: 7200,
    category: "postres",
    available: true,
  },
  {
    name: "Brownie con Nueces",
    description: "Chocolate semiamargo húmedo servido tibio con nueces tostadas.",
    price: 5600,
    category: "postres",
    available: true,
  },

  // Bebidas
  {
    name: "Limonada de Menta y Jengibre",
    description: "Exprimido de limón fresco, jengibre rallado y hojas de menta (500 ml).",
    price: 3900,
    category: "bebidas",
    available: true,
  },
  {
    name: "Jugo de Naranja Exprimido",
    description: "Naranjas seleccionadas recién exprimidas sin azúcar agregada.",
    price: 4100,
    category: "bebidas",
    available: true,
  },
  {
    name: "Té Helado de Durazno",
    description: "Infusión natural de té negro con almíbar de durazno y rodajas de lima.",
    price: 4300,
    category: "bebidas",
    available: true,
  },
];

/**
 * Carga el usuario administrador y los platos iniciales de forma idempotente:
 * solo inserta si el admin no existe o si la tabla de platos está vacía.
 */
export function seedDatabase(): void {
  const existingAdmin = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(ADMIN_EMAIL);

  if (!existingAdmin) {
    db.prepare(
      "INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)",
    ).run(ADMIN_EMAIL, ADMIN_NAME, hashPassword(ADMIN_PASSWORD));
  }

  const countRow = db.prepare("SELECT COUNT(*) as total FROM dishes").get();
  const totalDishes =
    countRow && typeof countRow.total === "number" ? countRow.total : 0;

  if (totalDishes === 0) {
    const insertDish = db.prepare(
      `INSERT INTO dishes (name, description, price, category, available)
       VALUES (?, ?, ?, ?, ?)`,
    );

    // Transacción para insertar todos los platos de forma atómica (todo o nada).
    db.exec("BEGIN");
    try {
      for (const dish of INITIAL_DISHES) {
        insertDish.run(
          dish.name,
          dish.description,
          dish.price,
          dish.category,
          dish.available ? 1 : 0,
        );
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}

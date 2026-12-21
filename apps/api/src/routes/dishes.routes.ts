import {
  dishAvailabilitySchema,
  dishCategorySchema,
  dishCreateSchema,
  dishQuerySchema,
  dishUpdateSchema,
  type Dish,
  type PaginatedDishes,
} from "@menu/shared";
import { Router } from "express";
import type { SQLInputValue } from "node:sqlite";
import { db } from "../db/connection.ts";
import { requireAuth } from "../middleware/auth.ts";
import { parseOrRespond } from "../middleware/validate.ts";

interface DishRow {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  available: number;
  created_at: string;
  updated_at: string;
}

// Type guard para validar filas crudas provenientes de SQLite sin usar `any`.
function isDishRow(row: unknown): row is DishRow {
  if (typeof row !== "object" || row === null) {
    return false;
  }
  const c = row as Record<string, unknown>;
  return (
    typeof c.id === "number" &&
    typeof c.name === "string" &&
    typeof c.description === "string" &&
    typeof c.price === "number" &&
    typeof c.category === "string" &&
    typeof c.available === "number" &&
    typeof c.created_at === "string" &&
    typeof c.updated_at === "string"
  );
}

// Transforma una fila SQL (snake_case, available 0/1) al contrato público Dish (camelCase, boolean).
function mapDishRow(row: DishRow): Dish {
  const category = dishCategorySchema.parse(row.category);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: row.price,
    category,
    available: row.available === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Parsea el parámetro :id de la ruta garantizando un entero positivo.
function parseDishId(rawId: string | undefined): number | null {
  if (!rawId) {
    return null;
  }
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

export const dishesRouter = Router();

// GET /api/dishes — Listado público con filtro por categoría, búsqueda por texto y paginación.
dishesRouter.get("/", (req, res) => {
  const query = parseOrRespond(dishQuerySchema, req.query, res);
  if (!query) {
    return;
  }

  // Se construye el WHERE con parámetros (?) para prevenir inyección SQL.
  const conditions: string[] = [];
  const params: SQLInputValue[] = [];

  if (query.categoria) {
    conditions.push("category = ?");
    params.push(query.categoria);
  }

  if (query.q && query.q.length > 0) {
    conditions.push("(LOWER(name) LIKE ? OR LOWER(description) LIKE ?)");
    const pattern = `%${query.q.toLowerCase()}%`;
    params.push(pattern, pattern);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countRow = db
    .prepare(`SELECT COUNT(*) as total FROM dishes ${whereClause}`)
    .get(...params);

  const total =
    countRow && typeof countRow.total === "number" ? countRow.total : 0;
  const totalPages = Math.max(1, Math.ceil(total / query.limit));
  const offset = (query.page - 1) * query.limit;

  const rawRows = db
    .prepare(
      `SELECT id, name, description, price, category, available, created_at, updated_at
       FROM dishes
       ${whereClause}
       ORDER BY id DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, query.limit, offset);

  const items: Dish[] = rawRows.flatMap((row) =>
    isDishRow(row) ? [mapDishRow(row)] : [],
  );

  const response: PaginatedDishes = {
    items,
    total,
    page: query.page,
    limit: query.limit,
    totalPages,
  };

  res.json(response);
});

// POST /api/dishes — Alta de un nuevo plato (requiere sesión de administrador).
dishesRouter.post("/", requireAuth, (req, res) => {
  const input = parseOrRespond(dishCreateSchema, req.body, res);
  if (!input) {
    return;
  }

  const result = db
    .prepare(
      `INSERT INTO dishes (name, description, price, category, available)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(
      input.name,
      input.description,
      input.price,
      input.category,
      input.available ? 1 : 0,
    );

  const createdRow = db
    .prepare(
      `SELECT id, name, description, price, category, available, created_at, updated_at
       FROM dishes WHERE id = ?`,
    )
    .get(Number(result.lastInsertRowid));

  if (!isDishRow(createdRow)) {
    res.status(500).json({ error: "No se pudo recuperar el plato creado" });
    return;
  }

  res.status(201).json(mapDishRow(createdRow));
});

// PUT /api/dishes/:id — Edición parcial o total de un plato (requiere sesión).
dishesRouter.put("/:id", requireAuth, (req, res) => {
  const id = parseDishId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "ID de plato inválido" });
    return;
  }

  const input = parseOrRespond(dishUpdateSchema, req.body, res);
  if (!input) {
    return;
  }

  const existing = db.prepare("SELECT id FROM dishes WHERE id = ?").get(id);
  if (!existing) {
    res.status(404).json({ error: "Plato no encontrado" });
    return;
  }

  // Solo actualiza los campos efectivamente enviados por el cliente.
  const updates: string[] = [];
  const params: SQLInputValue[] = [];

  if (input.name !== undefined) {
    updates.push("name = ?");
    params.push(input.name);
  }
  if (input.description !== undefined) {
    updates.push("description = ?");
    params.push(input.description);
  }
  if (input.price !== undefined) {
    updates.push("price = ?");
    params.push(input.price);
  }
  if (input.category !== undefined) {
    updates.push("category = ?");
    params.push(input.category);
  }
  if (input.available !== undefined) {
    updates.push("available = ?");
    params.push(input.available ? 1 : 0);
  }

  updates.push("updated_at = datetime('now')");
  params.push(id);

  db.prepare(`UPDATE dishes SET ${updates.join(", ")} WHERE id = ?`).run(
    ...params,
  );

  const updatedRow = db
    .prepare(
      `SELECT id, name, description, price, category, available, created_at, updated_at
       FROM dishes WHERE id = ?`,
    )
    .get(id);

  if (!isDishRow(updatedRow)) {
    res.status(500).json({ error: "No se pudo recuperar el plato actualizado" });
    return;
  }

  res.json(mapDishRow(updatedRow));
});

// PATCH /api/dishes/:id/availability — Toggle rápido de disponible/agotado (requiere sesión).
// Soporta ?fail=1 para simular un error 500 y probar el rollback optimista del frontend.
dishesRouter.patch("/:id/availability", requireAuth, (req, res) => {
  if (req.query.fail === "1") {
    res.status(500).json({
      error: "Error simulado (?fail=1): no se pudo actualizar la disponibilidad",
    });
    return;
  }

  const id = parseDishId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "ID de plato inválido" });
    return;
  }

  const input = parseOrRespond(dishAvailabilitySchema, req.body, res);
  if (!input) {
    return;
  }

  const result = db
    .prepare(
      `UPDATE dishes
       SET available = ?, updated_at = datetime('now')
       WHERE id = ?`,
    )
    .run(input.available ? 1 : 0, id);

  if (result.changes === 0) {
    res.status(404).json({ error: "Plato no encontrado" });
    return;
  }

  const updatedRow = db
    .prepare(
      `SELECT id, name, description, price, category, available, created_at, updated_at
       FROM dishes WHERE id = ?`,
    )
    .get(id);

  if (!isDishRow(updatedRow)) {
    res.status(500).json({ error: "No se pudo recuperar el plato actualizado" });
    return;
  }

  res.json(mapDishRow(updatedRow));
});

// DELETE /api/dishes/:id — Elimina un plato existente (requiere sesión).
dishesRouter.delete("/:id", requireAuth, (req, res) => {
  const id = parseDishId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "ID de plato inválido" });
    return;
  }

  const result = db.prepare("DELETE FROM dishes WHERE id = ?").run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: "Plato no encontrado" });
    return;
  }

  res.status(204).send();
});

-- Usuarios con acceso al panel de administración del menú.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  -- Hash en formato "salt:hash" generado con scrypt (nunca texto plano).
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Platos publicados en el menú del restaurante/cafetería.
CREATE TABLE IF NOT EXISTS dishes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  -- Restricciones a nivel DB como segunda barrera además de la validación Zod.
  price REAL NOT NULL CHECK (price > 0),
  category TEXT NOT NULL CHECK (
    category IN ('cafeteria', 'desayunos', 'principales', 'postres', 'bebidas')
  ),
  -- SQLite no tiene tipo booleano nativo: 1 = disponible, 0 = agotado.
  available INTEGER NOT NULL DEFAULT 1 CHECK (available IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Índices para acelerar los filtros por categoría y disponibilidad.
CREATE INDEX IF NOT EXISTS idx_dishes_category ON dishes (category);
CREATE INDEX IF NOT EXISTS idx_dishes_available ON dishes (available);

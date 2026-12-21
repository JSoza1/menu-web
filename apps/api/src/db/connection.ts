import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

// Resuelve rutas absolutas respecto a este archivo (independiente del cwd donde se arranque Node).
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(currentDir, "../../data");
const dbPath = path.join(dataDir, "menu.db");
const schemaPath = path.join(currentDir, "schema.sql");

// Asegura que exista la carpeta data/ antes de abrir el archivo SQLite.
mkdirSync(dataDir, { recursive: true });

// Instancia única de conexión usando el driver nativo de Node.js (sin dependencias C++ externas).
export const db = new DatabaseSync(dbPath);

// WAL mejora la concurrencia entre lecturas y escrituras en SQLite.
db.exec("PRAGMA journal_mode = WAL;");
// Activa la verificación de claves foráneas (viene desactivada por defecto en SQLite).
db.exec("PRAGMA foreign_keys = ON;");

// Inicializa el esquema de forma idempotente (CREATE TABLE IF NOT EXISTS).
const schemaSql = readFileSync(schemaPath, "utf-8");
db.exec(schemaSql);

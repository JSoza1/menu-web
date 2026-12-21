import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// Longitud en bytes de la clave derivada por scrypt.
const KEY_LENGTH = 64;

/**
 * Genera un hash seguro de una contraseña usando scrypt y un salt aleatorio.
 * Devuelve el string en formato "salt:hash" para almacenarlo en la base de datos.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `${salt}:${derived}`;
}

/**
 * Verifica una contraseña en texto plano contra un hash almacenado.
 * Usa timingSafeEqual para comparar buffers en tiempo constante y evitar ataques de timing.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, originalHex] = storedHash.split(":");
  if (!salt || !originalHex) {
    return false;
  }

  const derived = scryptSync(password, salt, KEY_LENGTH);
  const original = Buffer.from(originalHex, "hex");

  // timingSafeEqual requiere que ambos buffers tengan exactamente la misma longitud.
  if (derived.length !== original.length) {
    return false;
  }

  return timingSafeEqual(derived, original);
}

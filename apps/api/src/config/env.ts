// Configuración centralizada leída desde variables de entorno,
// con valores por defecto seguros para desarrollo local.
export const ENV = {
  PORT: Number(process.env.PORT ?? 3001),
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  JWT_SECRET: process.env.JWT_SECRET ?? "dev-only-secret-change-in-production",
  IS_PRODUCTION: process.env.NODE_ENV === "production",
  AUTH_COOKIE_NAME: "menu_session",
  TOKEN_MAX_AGE_MS: 1000 * 60 * 60 * 8, // 8 horas
} as const;

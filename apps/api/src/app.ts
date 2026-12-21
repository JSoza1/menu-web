import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { ENV } from "./config/env.ts";
import { authRouter } from "./routes/auth.routes.ts";
import { dishesRouter } from "./routes/dishes.routes.ts";

/**
 * Construye y configura la instancia de Express (separada de app.listen
 * para facilitar pruebas y mantener el punto de entrada minimalista).
 */
export function createApp() {
  const app = express();

  // Middlewares globales: CORS con credenciales (cookies), parseo de JSON y cookies.
  app.use(
    cors({
      origin: ENV.CORS_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(cookieParser());

  // Endpoint liviano para comprobar que la API está viva (útil para healthchecks/Playwright).
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Rutas principales de la API.
  app.use("/api/auth", authRouter);
  app.use("/api/dishes", dishesRouter);

  // Ruta no encontrada (404).
  app.use((_req, res) => {
    res.status(404).json({ error: "Endpoint no encontrado" });
  });

  // Middleware global de errores (4 parámetros): unifica respuestas 500
  // y evita filtrar detalles internos o stack traces al cliente.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error("[api error]", err);
    res.status(500).json({ error: "Error interno del servidor" });
  });

  return app;
}

import { createApp } from "./app.ts";
import { ENV } from "./config/env.ts";
import { seedDatabase } from "./db/seed.ts";

// Inicializa y siembra SQLite de forma idempotente antes de aceptar peticiones.
seedDatabase();

const app = createApp();

app.listen(ENV.PORT, () => {
  console.log(`API lista en http://localhost:${ENV.PORT}`);
});

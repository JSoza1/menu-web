import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Configuración de Vite con proxy de desarrollo hacia la API Express.
// De este modo el navegador hace requests al mismo origen y las cookies httpOnly
// funcionan de forma transparente sin problemas de CORS en desarrollo.
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },
});

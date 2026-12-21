# 🍽️ Carta de la Casa — Menú de Restaurante (MVP)

Aplicación full-stack (React + Vite + TypeScript y Node.js + Express + TypeScript + SQLite) organizada como monorepo con **npm workspaces** para compartir esquemas de validación Zod entre frontend y backend.

---

## 🛠️ Tecnologías utilizadas

- **Frontend:** React 19, Vite 8, TypeScript 6, CSS.
- **Backend:** Node.js (22.5+), Express 4, TypeScript 6, SQLite
- **Validación compartida:** Zod 4 (`@menu/shared`).
- **Calidad y testing:** ESLint, Playwright (E2E).

---

## 📋 Requisitos

- **Node.js 22.5 o superior** (usa `node:sqlite` nativo).
- **npm 10+**

---

## 🚀 Arranque único

```bash
npm install
npm run dev
```

Eso levanta ambos servicios en paralelo con `concurrently`:

- **Frontend:** `http://localhost:5173` (con proxy `/api` hacia el backend).
- **API:** `http://localhost:3001` (crea y siembra automáticamente `apps/api/data/menu.db` con 18 platos y el usuario administrador si no existe).

### Variables de entorno (opcional)

La API funciona con valores por defecto en desarrollo local. Si querés personalizarlos, copiá `.env.example` a `.env` y ajustá los valores.

### Ver desde el celular (mismo Wi-Fi)

En `apps/web/vite.config.ts`, agregá `host: true` dentro de `server` (o corré `npm run dev -w apps/web -- --host`) y abrí en el celular la URL `Network` que muestra Vite (`http://192.168.x.x:5173`).

---

## 🔐 Credenciales de administración (demo)

Hacé clic en el ícono de usuario en la esquina superior derecha del encabezado:

- **Usuario:** `admin@menu.local`
- **Contraseña:** `admin123`

*(Configurables mediante las variables de entorno `ADMIN_EMAIL`, `ADMIN_NAME` y `ADMIN_PASSWORD`.)*

---

## 📁 Estructura del monorepo

```text
menu-web/
├── packages/shared/   # Esquemas Zod 4, categorías y tipos inferidos (@menu/shared)
├── apps/api/          # Backend Express + node:sqlite + auth JWT en cookie httpOnly
├── apps/web/          # Frontend React + Vite + CSS puro responsive
├── e2e/               # Tests end-to-end con Playwright
├── .env.example       # Variables de entorno opcionales para la API
└── playwright.config.ts
```

---

## ✅ Puntos técnicos implementados

1. **TypeScript estricto sin `any` ni `@ts-ignore`:** `tsconfig.base.json` heredado por los tres workspaces + reglas `@typescript-eslint/no-explicit-any` y `@typescript-eslint/ban-ts-comment` en ESLint.
2. **Esquema Zod compartido (`@menu/shared`):** los mismos esquemas validan formularios en React y payloads/query params en Express.
3. **Toggle optimista con rollback y `?fail=1`:** en modo admin, al cambiar disponibilidad la UI responde al instante; agregando `?fail=1` a la URL del navegador (`http://localhost:5173/?fail=1`), `PATCH /api/dishes/:id/availability?fail=1` responde `500`, el estado vuelve atrás automáticamente y aparece un aviso accesible (`role="alert"`).
4. **Filtros y paginación en URL:** `?categoria=`, `?q=` y `?page=` sincronizados mediante `useSearchParams` (compartible y compatible con el botón Atrás/Adelante).
5. **`AbortController` en búsqueda:** cancela peticiones anteriores en `useDishes` para evitar que una respuesta tardía pise resultados más recientes.
6. **Estados explícitos de carga, error y vacío:** skeleton con `aria-busy`, vista de error con botón **Reintentar** y estado vacío contextual con **Limpiar filtros**.
7. **Accesibilidad básica:** HTML semántico, `<label htmlFor>` en cada input, `:focus-visible` nítido, `role="switch"` en disponibilidad y cierre del modal con `Escape`.
8. **E2E Playwright + arranque único:** suite que valida navegación pública, historial URL, estado vacío, validación Zod, CRUD completo y rollback con `?fail=1`.

---

## 🧪 Comandos útiles

```bash
npm run dev        # Levanta API + Web en un solo comando
npm run typecheck  # Chequea tipos estrictos en shared, api y web
npm run lint       # Ejecuta ESLint (incluye prohibición de any y @ts-ignore)
npm run test:e2e   # Ejecuta la suite E2E con Playwright
```

> Si es la primera vez que usás Playwright en tu máquina, instalá Chromium una vez con:
> ```bash
> npx playwright install chromium
> ```

---

Desarrollado por **Jsoza**
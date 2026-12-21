import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./hooks/useAuth.ts";
import { LoginPage } from "./pages/LoginPage.tsx";
import { MenuPage } from "./pages/MenuPage.tsx";

/**
 * Componente raíz: define el enrutamiento principal (/ y /login)
 * y comparte el estado de autenticación con ambas vistas.
 */
export function App() {
  const { user, checkingSession, login, logout } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <MenuPage
              user={user}
              checkingSession={checkingSession}
              onLogout={logout}
            />
          }
        />
        <Route
          path="/login"
          element={<LoginPage user={user} onLogin={login} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

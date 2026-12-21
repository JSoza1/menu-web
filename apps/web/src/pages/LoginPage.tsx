import { loginSchema, type AuthUser, type LoginInput } from "@menu/shared";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client.ts";

interface LoginPageProps {
  user: AuthUser | null;
  onLogin: (input: LoginInput) => Promise<AuthUser>;
}

/**
 * Pantalla de inicio de sesión para administrar el menú.
 * Valida las credenciales con el mismo `loginSchema` compartido en @menu/shared.
 * No expone credenciales hardcodeadas en la interfaz.
 */
export function LoginPage({ user, onLogin }: LoginPageProps) {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Si ya hay sesión activa, redirige directamente al menú.
  if (user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const parsed = loginSchema.safeParse({ username, password });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onLogin(parsed.data);
      navigate("/", { replace: true });
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors);
        setFormError(error.message);
      } else {
        setFormError("No se pudo iniciar sesión. Intentá nuevamente.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-layout">
      <div className="auth-card">
        <p className="eyebrow">Panel de administración</p>
        <h1 className="auth-title">Iniciar sesión</h1>
        <p className="auth-subtitle">
          Ingresá tus credenciales para gestionar los platos de la carta.
        </p>

        <form onSubmit={handleSubmit} noValidate className="dish-form">
          {formError && (
            <div className="form-alert" role="alert">
              {formError}
            </div>
          )}

          <div className="form-field">
            <label htmlFor="login-username" className="field-label">
              Usuario
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              className="text-input"
              placeholder="Ingresá tu usuario"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              aria-invalid={Boolean(fieldErrors.username)}
              aria-describedby={
                fieldErrors.username ? "login-username-error" : undefined
              }
            />
            {fieldErrors.username && (
              <p id="login-username-error" className="field-error">
                {fieldErrors.username}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="login-password" className="field-label">
              Contraseña
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              className="text-input"
              placeholder="Ingresá tu contraseña"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "login-password-error" : undefined
              }
            />
            {fieldErrors.password && (
              <p id="login-password-error" className="field-error">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Ingresando..." : "Entrar"}
          </button>
        </form>

        <Link to="/" className="btn-link auth-back">
          ← Volver a la carta
        </Link>
      </div>
    </main>
  );
}

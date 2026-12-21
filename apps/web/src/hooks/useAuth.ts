import type { AuthUser, LoginInput } from "@menu/shared";
import { useCallback, useEffect, useState } from "react";
import { apiClient } from "../api/client.ts";

/**
 * Gestiona el estado de sesión del administrador contra la API (/api/auth/*).
 * Al montar comprueba si existe una cookie httpOnly activa.
 */
export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;

    apiClient
      .getCurrentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
        }
      })
      .finally(() => {
        if (active) {
          setCheckingSession(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (input: LoginInput): Promise<AuthUser> => {
    const loggedUser = await apiClient.login(input);
    setUser(loggedUser);
    return loggedUser;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    await apiClient.logout();
    setUser(null);
  }, []);

  return {
    user,
    checkingSession,
    login,
    logout,
  };
}

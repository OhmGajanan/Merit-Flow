import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, clearToken, getToken, setToken } from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [oauthError, setOauthError] = useState("");
  const [loading, setLoading] = useState(Boolean(getToken()) || window.location.pathname === "/oauth/callback");

  useEffect(() => {
    let active = true;

    async function loadUser() {
      const params = new URLSearchParams(window.location.search);
      const callbackToken = window.location.pathname === "/oauth/callback" ? params.get("token") : null;
      const callbackError = window.location.pathname === "/oauth/callback" ? params.get("error") : null;

      if (callbackToken) {
        setToken(callbackToken);
        window.history.replaceState({}, "", "/");
      } else if (callbackError) {
        clearToken();
        setOauthError(callbackError);
        window.history.replaceState({}, "", "/");
      }

      if (!getToken()) {
        setLoading(false);
        return;
      }

      try {
        const result = await api.me();
        if (active) setUser(result.user);
      } catch {
        clearToken();
      } finally {
        if (active) setLoading(false);
      }
    }

    loadUser();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const result = await api.login(email, password);
    setToken(result.token);
    setUser(result.user);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout, oauthError }), [user, loading, login, logout, oauthError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

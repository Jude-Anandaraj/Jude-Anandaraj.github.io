import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../api/api.js";

/*
 * Authentication state for the whole app.
 * The JWT lives in an HttpOnly cookie that JavaScript cannot read, so the
 * session is restored after a refresh by asking the server: GET /auth/me.
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session once when the app starts
  useEffect(() => {
    let active = true;
    api.auth
      .me()
      .then((me) => active && setUser(me))
      .catch(() => active && setUser(null))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // If any API call returns 401, the session expired: drop the user
  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, []);

  const signin = useCallback(async (email, password) => {
    const result = await api.auth.signin({ email, password });
    setUser(result.data.user);
    return result.data.user;
  }, []);

  const signup = useCallback((data) => api.auth.signup(data), []);

  // The profile page saves changes, then updates the signed-in user everywhere (navbar, menus)
  const updateUser = useCallback((next) => setUser((u) => (u ? { ...u, ...next } : u)), []);

  const signout = useCallback(async () => {
    try {
      await api.auth.signout();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isSignedIn: Boolean(user),
      isAdmin: user?.role === "admin",
      signin,
      signup,
      signout,
      updateUser,
    }),
    [user, loading, signin, signup, signout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}

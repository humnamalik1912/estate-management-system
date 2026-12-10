import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  getCurrentDemoUser,
  loginDemoAccount,
  logoutDemoUser,
  registerDemoAccount,
  updateDemoProfile
} from "../services/authService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ user: null, storageError: "", authError: "", loading: true });

  useEffect(() => {
    let active = true;
    getCurrentDemoUser()
      .then((user) => {
        if (active) setAuth({ user, storageError: "", authError: "", loading: false });
      })
      .catch((error) => {
        if (active) setAuth({ user: null, storageError: "", authError: error.message, loading: false });
      });
    return () => { active = false; };
  }, []);

  async function register(details) {
    const user = await registerDemoAccount(details);
    setAuth((current) => ({ ...current, authError: "" }));
    return user;
  }

  async function login(credentials) {
    const user = await loginDemoAccount(credentials);
    setAuth({ user, storageError: "", authError: "", loading: false });
    return user;
  }

  async function logout() {
    await logoutDemoUser();
    setAuth({ user: null, storageError: "", authError: "", loading: false });
  }

  async function updateProfile(details) {
    if (!auth.user) throw new Error("Sign in to update your profile.");
    const user = await updateDemoProfile(auth.user.id, details);
    setAuth({ user, storageError: "", authError: "", loading: false });
    return user;
  }

  const value = useMemo(() => ({
    user: auth.user,
    storageError: auth.storageError,
    authError: auth.authError,
    loading: auth.loading,
    register,
    login,
    logout,
    updateProfile
  }), [auth]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}

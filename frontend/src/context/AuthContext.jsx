import { createContext, useCallback, useContext, useState } from 'react';

const AuthContext = createContext(null);

function loadInitialAuth() {
  try {
    const raw = localStorage.getItem('medislot_auth');
    if (!raw) return { user: null, token: null, role: null };
    const parsed = JSON.parse(raw);
    return {
      user: parsed.user || null,
      token: parsed.token || null,
      role: parsed.role || parsed.user?.role || null,
    };
  } catch {
    return { user: null, token: null, role: null };
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadInitialAuth);

  const login = useCallback((user, token) => {
    const nextAuth = {
      user,
      token,
      role: user?.role || null,
    };
    setAuth(nextAuth);
    localStorage.setItem('medislot_auth', JSON.stringify(nextAuth));
  }, []);

  const logout = useCallback(() => {
    setAuth({ user: null, token: null, role: null });
    localStorage.removeItem('medislot_auth');
  }, []);

  return (
    <AuthContext.Provider value={{ user: auth.user, token: auth.token, role: auth.role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

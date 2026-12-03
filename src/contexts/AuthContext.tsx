import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { AuthState, LoginCredentials, LoginResponse, NaturalPersonRegistration, User } from '../types/auth.ts';

interface AuthContextValue {
  state: AuthState;
  login: (credentials: LoginCredentials) => Promise<User>;
  registerNaturalPerson: (details: NaturalPersonRegistration) => Promise<User>;
  loginWithGoogle: (idToken: string) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredAuth(): AuthState {
  const rawUser = localStorage.getItem('inamoc_user');
  if (!rawUser) {
    return { user: null, isAuthenticated: false, isLoading: false, token: null };
  }
  try {
    const user = JSON.parse(rawUser) as User;
    return {
      user,
      isAuthenticated: false,
      isLoading: true,
      token: null,
    };
  } catch {
    localStorage.removeItem('inamoc_user');
    return { user: null, isAuthenticated: false, isLoading: false, token: null };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(loadStoredAuth);

  useEffect(() => {
    if (!state.user) return;
    let cancelled = false;
    fetch('/api/auth/session')
      .then(async (response) => {
        if (!response.ok) throw new Error('La sesión expiró');
        return (await response.json()) as { user: User };
      })
      .then(({ user }) => {
        if (!cancelled) {
          localStorage.setItem('inamoc_user', JSON.stringify(user));
          setState({ user, isAuthenticated: true, isLoading: false, token: null });
        }
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem('inamoc_token');
          localStorage.removeItem('inamoc_user');
          setState({ user: null, isAuthenticated: false, isLoading: false, token: null });
        }
      });
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const payload = (await response.json().catch(() => ({}))) as LoginResponse & { error?: string };
    if (!response.ok || !payload.user) {
      throw new Error(payload.error ?? 'No fue posible iniciar sesión. Revisa tus credenciales.');
    }

    localStorage.setItem('inamoc_user', JSON.stringify(payload.user));
    setState({ user: payload.user, isAuthenticated: true, isLoading: false, token: null });
    return payload.user;
  }, []);

  const registerNaturalPerson = useCallback(async (details: NaturalPersonRegistration) => {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
    });
    const payload = (await response.json().catch(() => ({}))) as LoginResponse & { error?: string };
    if (!response.ok || !payload.user) {
      throw new Error(payload.error ?? 'No fue posible crear la cuenta.');
    }
    localStorage.setItem('inamoc_user', JSON.stringify(payload.user));
    setState({ user: payload.user, isAuthenticated: true, isLoading: false, token: null });
    return payload.user;
  }, []);

  const loginWithGoogle = useCallback(async (accessToken: string) => {
    const response = await fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken }),
    });
    const payload = (await response.json().catch(() => ({}))) as LoginResponse & { error?: string };
    if (!response.ok || !payload.user) {
      throw new Error(payload.error ?? 'No fue posible validar tu cuenta de Google.');
    }
    localStorage.setItem('inamoc_user', JSON.stringify(payload.user));
    setState({ user: payload.user, isAuthenticated: true, isLoading: false, token: null });
    return payload.user;
  }, []);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('inamoc_user');
    setState({ user: null, isAuthenticated: false, isLoading: false, token: null });
  }, []);

  return (
    <AuthContext.Provider value={{ state, login, loginWithGoogle, registerNaturalPerson, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
}

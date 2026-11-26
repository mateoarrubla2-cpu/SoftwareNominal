// JSDoc conversion of AuthContext.tsx with role-based environments
import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';

/** @typedef {import('../types/auth').UserRole} UserRole */
/** @typedef {import('../types/auth').User} User */
/** @typedef {import('../types/auth').AuthState} AuthState */
/** @typedef {import('../types/auth').LoginCredentials} LoginCredentials */

/**
 * @typedef {Object} RoleEnvironment
 * @param {string} roleEnvironment.title - Title displayed in header
 * @param {string} roleEnvironment.welcomeMessage - Welcome message
 * @param {string[]} roleEnvironment.availableSections - Sections available for this role
 * @param {string} roleEnvironment.logoutText - Text for logout button
 */

/** @type {RoleEnvironment} */
const roleEnvironments = {
  ADMINISTRADOR: {
    title: 'Panel Administrativo',
    welcomeMessage: 'Bienvenido administrador',
    availableSections: [
      'dashboard',
      'empresa',
      'legislacion',
      'instructores',
      'fichas',
      'estudiantes',
      'espacios',
      'empleados',
      'beneficios',
      'periodos',
      'recibos',
      'vacaciones',
      'eventualidades',
      'liquidaciones',
      'auditorias'
    ],
    logoutText: 'Cerrar sesión'
  },
  INSTRUCTOR: {
    title: 'Panel Instructor',
    welcomeMessage: 'Bienvenido instructor',
    availableSections: [
      'dashboard',
      'fichas',
      'estudiantes',
      'vacaciones',
      'eventualidades',
      'liquidaciones'
    ],
    logoutText: 'Cerrar sesión'
  },
  ESTUDIANTE: {
    title: 'Panel Estudiante',
    welcomeMessage: 'Bienvenido estudiante',
    availableSections: [
      'dashboard',
      'vacaciones',
      'eventualidades'
    ],
    logoutText: 'Cerrar sesión'
  }
};

/**
 * @typedef {AuthState} AuthState
 */

/** @typedef {Object} LoginResponse */
@typedef {User} User;

/**
 * @param {LoginCredentials} credentials
 * @returns {Promise<void>}
 */
export function login(credentials) {
  /** @type {User} */
  let user;
  /** @type {string} */
  let token;

  // Demo credentials
  if (credentials.email === 'admin@inamoc.edu.co' && credentials.password === 'admin123') {
    user = {
      id: '1',
      email: credentials.email,
      full_name: 'Administrador del Sistema',
      role: 'ADMINISTRADOR',
    };
    token = 'demo_token_admin_' + Date.now();
  } else if (credentials.email === 'instructor@inamoc.edu.co' && credentials.password === 'inst123') {
    user = {
      id: '2',
      email: credentials.email,
      full_name: 'María González',
      role: 'INSTRUCTOR',
    };
    token = 'demo_token_instructor_' + Date.now();
  } else if (credentials.email === 'estudiante@inamoc.edu.co' && credentials.password === 'est123') {
    user = {
      id: '3',
      email: credentials.email,
      full_name: 'Carlos Rodríguez',
      role: 'ESTUDIANTE',
    };
    token = 'demo_token_student_' + Date.now();
  } else {
    throw new Error('Credenciales inválidas. Use: admin@inamoc.edu.co / admin123, instructor@inamoc.edu.co / inst123, o estudiante@inamoc.edu.co / est123');
  }

  /** @type {AuthState} */
  const authState = {
    user,
    isAuthenticated: true,
    isLoading: false,
    token,
  };

  // Store in localStorage
  localStorage.setItem('inamoc_token', token);
  localStorage.setItem('inamoc_user', JSON.stringify(user));

  return authState;
}

/**
 * @returns {AuthState}
 */
function loadAuthStateFromStorage() {
  const token = localStorage.getItem('inamoc_token');
  const userStr = localStorage.getItem('inamoc_user');

  if (token && userStr) {
    try {
      const user = JSON.parse(userStr) as User;
      return {
        user,
        isAuthenticated: true,
        isLoading: false,
        token,
      };
    } catch {
      localStorage.removeItem('inamoc_token');
      localStorage.removeItem('inamoc_user');
    }
  }

  return {
    user: null,
    isAuthenticated: false,
    isLoading: true,
    token: null,
  }
}

/**
 * @returns {void}
 */
export function logout() {
  localStorage.removeItem('inamoc_token');
  localStorage.removeItem('inamoc_user');
}

/**
 * @typedef {import('react').ReactElement} ReactElement
 */

/**
 * @param {ReactNode} children
 */
export function AuthProvider({ children }) {
  /** @type {AuthState} */
  const [state, setState] = useState(loadAuthStateFromStorage);

  /** @type {Function} */
  const login = React.useCallback((credentials) => {
    const authState = login(credentials);
    setState(authState);
  }, []);

  /** @type {Function} */
  const logout = React.useCallback(() => {
    logout();
  }, []);

  return (
    <AuthContext.Provider value={{
      state,
      login,
      logout,
      setUser: (user) => setState(prev => ({ ...prev, user })),
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
import type { UserRole } from './payroll.ts';
export type { UserRole } from './payroll.ts';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  token: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface NaturalPersonRegistration {
  fullName: string;
  documentId: string;
  email: string;
  phone: string;
  password: string;
  passwordConfirmation: string;
  acceptedTerms: boolean;
}

export interface LoginResponse {
  user: User;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMINISTRADOR: 'Administrador',
  INSTRUCTOR: 'Instructor',
  ESTUDIANTE: 'Estudiante',
  PERSONA_NATURAL: 'Persona natural',
};

export const ROLE_COLORS: Record<UserRole, string> = {
  ADMINISTRADOR: 'bg-emerald-500/10 text-emerald-700 border-emerald-200',
  INSTRUCTOR: 'bg-blue-500/10 text-blue-700 border-blue-200',
  ESTUDIANTE: 'bg-amber-500/10 text-amber-700 border-amber-200',
  PERSONA_NATURAL: 'bg-violet-500/10 text-violet-800 border-violet-200',
};

export const DEFAULT_USER: User = {
  id: '1',
  email: 'admin@inamoc.edu.co',
  full_name: 'Administrador del Sistema',
  role: 'ADMINISTRADOR',
  avatar: undefined,
};

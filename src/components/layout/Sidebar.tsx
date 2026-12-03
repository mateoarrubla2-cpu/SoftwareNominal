import * as React from 'react';
import { useState } from 'react';
import {
  Menu,
  X,
  Building2,
  GraduationCap,
  Layers,
  Users,
  HardDrive,
  Receipt,
  FileCheck2,
  CalendarDays,
  ClipboardList,
  UserMinus,
  ShieldAlert,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { ROLE_LABELS } from '@/types/auth';

interface SidebarProps {
  userRole: string;
  userName: string;
  onLogout: () => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

const navItems = [
  { id: 'dashboard', label: 'Panel principal', icon: LayoutDashboard, path: '/dashboard' },
  { id: 'empresa', label: 'Empresa', icon: Settings, path: '/empresa' },
  { id: 'legislacion', label: 'Legislación', icon: ClipboardList, path: '/legislacion' },
  { id: 'instructores', label: 'Instructores', icon: GraduationCap, path: '/instructores' },
  { id: 'fichas', label: 'Fichas', icon: Layers, path: '/fichas' },
  { id: 'estudiantes', label: 'Estudiantes', icon: Users, path: '/estudiantes' },
  { id: 'espacios', label: 'Espacios', icon: HardDrive, path: '/espacios' },
  { id: 'empleados', label: 'Empleados', icon: Users, path: '/empleados' },
  { id: 'beneficios', label: 'Beneficios', icon: Receipt, path: '/beneficios' },
  { id: 'periodos', label: 'Períodos', icon: CalendarDays, path: '/periodos' },
  { id: 'recibos', label: 'Recibos', icon: FileCheck2, path: '/recibos' },
  { id: 'vacaciones', label: 'Vacaciones', icon: CalendarDays, path: '/vacaciones' },
  { id: 'eventualidades', label: 'Eventualidades', icon: ClipboardList, path: '/eventualidades' },
  { id: 'liquidaciones', label: 'Liquidaciones', icon: UserMinus, path: '/liquidaciones' },
  { id: 'auditorias', label: 'Auditoría', icon: ShieldAlert, path: '/auditorias' },
];

export function Sidebar({ userRole, userName, onLogout, isCollapsed, setIsCollapsed }: SidebarProps) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleToggle = () => setIsCollapsed(!isCollapsed);

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 overflow-hidden bg-[#0f3d2e] text-white border-r border-[#1b5e4a] flex flex-col transition-all duration-300 shadow-[12px_0_32px_rgba(8,115,107,.15)] ${
          isCollapsed ? 'translate-x-[-100%]' : 'translate-x-0'
        } lg:static lg:translate-x-0`}
      >
        {/* Header */}
        <div className="relative h-[72px] flex items-center justify-between px-5 border-b border-[#1b5e4a] bg-gradient-to-b from-[#0f3d2e] to-[#0e3a2c]">
          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-transparent via-[#4ade80] to-transparent" />
          <button
            onClick={handleToggle}
            className="lg:hidden p-2.5 text-emerald-100 hover:text-white"
            aria-label="Menú"
          >
            {isCollapsed ? (
              <ChevronLeft className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#4ade80] to-[#08736b] shadow-[0_8px_20px_rgba(74,222,128,.35)] flex items-center justify-center text-white ring-2 ring-white/20">
              <Building2 className="w-5 h-5 text-[#064e3b]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold tracking-[0.06em] text-white block truncate leading-tight">INAMOC</h1>
              <p className="text-[10px] font-medium text-[#a7d7c5] block truncate leading-none">Nómina SENA</p>
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(true)}
            className="hidden lg:block p-2.5 text-emerald-200 hover:text-white"
            aria-label="Perfil"
          >
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-emerald-100 ring-1 ring-white/20">
              {userName.charAt(0).toUpperCase()}
            </div>
          </button>
        </div>

        {/* User Profile */}
        <div className="px-5 py-5 border-b border-[#1b5e4a] bg-[#0e3a2c]/80 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 shadow-sm flex items-center justify-center text-emerald-100 font-bold">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{userName}</p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80] ring-2 ring-[#0e3a2c]" />
                <p className="text-[11px] text-[#a7d7c5] font-medium">{ROLE_LABELS[userRole as keyof typeof ROLE_LABELS] || userRole}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 overflow-y-auto">
          <div className="px-4 space-y-0.5">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  className={`group relative flex items-center gap-3 mx-1 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-[#1b5e4a]/60 text-white shadow-[0_5px_18px_rgba(8,115,107,.25)] ring-1 ring-[#4ade80]/30'
                      : 'text-[#a7d7c5]/80 hover:bg-white/10 hover:text-white hover:translate-x-0.5'
                  }`}
                >
                  {isActive && <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#4ade80]" />}
                  <item.icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-105 ${isActive ? 'text-[#4ade80]' : 'text-[#94c7b3]'}`} />
                  <span className={isCollapsed ? 'hidden' : 'block'}>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Footer - Logout */}
        <div className="p-4 border-t border-[#1b5e4a] bg-[#0e3a2c]">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-emerald-100 hover:bg-white/10 hover:text-white transition-colors border-transparent"
          >
            <LogOut className="w-4 h-4 text-[#4ade80]" />
            <span className={isCollapsed ? 'hidden' : 'block'}>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-y-0 left-0 z-50 w-72 bg-[#0f3d2e] border-r border-[#1b5e4a] flex flex-col transform transition-transform duration-300 translate-x-0 shadow-[12px_0_32px_rgba(8,115,107,.20]]"
        >
          <div className="h-[72px] flex items-center justify-between px-5 border-b border-[#1b5e4a] bg-gradient-to-b from-[#0f3d2e] to-[#0e3a2c]">
            <div>
              <h1 className="text-sm font-bold tracking-[0.06em] text-white">INAMOC</h1>
              <p className="text-[10px] font-medium text-[#a7d7c5]">Nómina SENA</p>
            </div>
            <button
              onClick={() => setMobileOpen(false)}
              className="p-2.5 text-emerald-200 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <nav className="flex-1 py-4 overflow-y-auto">
            <div className="px-4 space-y-0.5">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.id}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={`group relative flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#1b5e4a]/60 text-white ring-1 ring-[#4ade80]/30 shadow-sm'
                        : 'text-[#a7d7c5]/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {isActive && <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#4ade80]" />}
                    <item.icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#4ade80]' : 'text-[#94c7b3]'}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </nav>
          <div className="p-4 border-t border-[#1b5e4a] bg-[#0e3a2c]">
            <button
              onClick={() => {
                onLogout();
                setMobileOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-emerald-100 hover:bg-white/10 hover:text-white transition-colors"
            >
              <LogOut className="w-4 h-4 text-[#4ade80]" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

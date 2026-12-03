import * as React from 'react';
import {
  Menu,
  X,
  Building2,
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
  FileText,
  CreditCard,
  Briefcase,
} from 'lucide-react';

interface SidebarProps {
  userRole: string;
  userName: string;
  onLogout: () => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const NAV_ITEMS = [
  { id: 'pagas-nomina', label: 'Pagas y Nómina', icon: LayoutDashboard, path: '/dashboard' },
  { id: 'desprendibles', label: 'Desprendibles PDF', icon: FileText, path: '/desprendibles' },
  { id: 'prestaciones', label: 'Prestaciones y Beneficios', icon: Briefcase, path: '/prestaciones' },
  { id: 'vacaciones', label: 'Vacaciones', icon: CalendarDays, path: '/vacaciones' },
  { id: 'eventualidades', label: 'Eventualidades', icon: ClipboardList, path: '/eventualidades' },
  { id: 'calendario', label: 'Calendario Laboral', icon: FileCheck2, path: '/calendario' },
  { id: 'trabajadores', label: 'Trabajadores', icon: Users, path: '/trabajadores' },
  { id: 'reportes', label: 'Reportes PDF / Excel', icon: Settings, path: '/reportes' },
];

const SIDEBAR_WIDTH = 'w-[276px]';
const SIDEBAR_WIDTH_COLLAPSED = 'w-20';

export function Sidebar({ userRole, userName, onLogout, isCollapsed, setIsCollapsed, activeTab, setActiveTab }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleToggle = () => setIsCollapsed(!isCollapsed);

  const isActive = (path: string) => {
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';
    return currentPath === path || currentPath.startsWith(path + '/');
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 ${isCollapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH} overflow-hidden bg-[#101B3A] text-white border-r border-[#17264A] flex flex-col transition-all duration-300 shadow-[12px_0_32px_rgba(16,27,58,.15)] lg:static lg:translate-x-0`}
      >
        {/* Header */}
        <div className="relative h-[72px] flex items-center justify-between px-5 border-b border-[#17264A] bg-[#101B3A]">
          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-transparent via-[#3425F5] to-transparent" />
          <button
            onClick={handleToggle}
            className="lg:hidden p-2.5 text-[#9AA5C0] hover:text-white"
            aria-label="Menú"
          >
            {isCollapsed ? (
              <ChevronLeft className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3425F5] to-[#4B5CFF] shadow-[0_8px_20px_rgba(52,37,245,.35)] flex items-center justify-center ring-2 ring-white/20">
              <Building2 className="w-5 h-5 text-[#101B3A]" />
            </div>
            <div className={isCollapsed ? 'hidden' : 'min-w-0'}>
              <h1 className="text-sm font-bold tracking-[0.06em] text-white block truncate leading-tight">SENA Nómina</h1>
              <p className="text-[10px] font-medium text-[#9AA5C0] block truncate leading-none">Formación en Gestión Humana</p>
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(true)}
            className="hidden lg:block p-2.5 text-[#9AA5C0] hover:text-white"
            aria-label="Perfil"
          >
            <div className="w-8 h-8 rounded-full bg-[#17264A] flex items-center justify-center text-white ring-1 ring-[#17264A]">
              {userName.charAt(0).toUpperCase()}
            </div>
          </button>
        </div>

        {/* User Profile */}
        <div className={isCollapsed ? 'hidden' : 'px-5 py-5 border-b border-[#17264A] bg-[#0F1836] flex items-center gap-3'}>
          <div className="w-10 h-10 rounded-full bg-[#17264A] border border-[#17264A]/50 shadow-sm flex items-center justify-center text-white font-bold">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{userName}</p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#18B99B] ring-2 ring-[#101B3A]" />
              <p className="text-[11px] text-[#9AA5C0] font-medium">Persona natural</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 overflow-y-auto">
          <div className={isCollapsed ? 'px-2 space-y-0.5' : 'px-4 space-y-0.5'}>
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.path);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileOpen(false);
                  }}
                  className={`group relative flex items-center gap-3 mx-1 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                    active
                      ? 'bg-[#3425F5] text-white shadow-[0_5px_18px_rgba(52,37,245,.25)] ring-1 ring-[#4B5CFF]/30'
                      : 'text-[#9AA5C0]/80 hover:bg-[#17264A]/40 hover:text-white hover:translate-x-0.5'
                  }`}
                >
                  {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-[999px] bg-[#4B5CFF]" />}
                  <item.icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-105 ${active ? 'text-white' : 'text-[#6E7EA8]'}`} />
                  <span className={isCollapsed ? 'hidden' : 'block'}>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Footer - Espacios y botones */}
        <div className={isCollapsed ? 'hidden' : 'px-5 py-4 border-t border-[#17264A] bg-[#0F1836] flex flex-col gap-3'}>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#17264A] flex items-center justify-center text-[10px] font-bold text-[#9AA5C0]">
              JS
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">Espacio personal</p>
              <p className="text-[10px] text-[#6E7EA8] truncate">Jesus Serpa · Persona natural</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold text-white bg-[#17264A] border border-[#17264A] hover:bg-[#3425F5]/10 hover:text-[#4B5CFF] transition-colors"
            >
              <Building2 className="w-3 h-3" />
              <span className={isCollapsed ? 'hidden' : 'block'}>Empresa</span>
            </button>
            <button
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#9AA5C0] bg-[#17264A] border border-[#17264A] hover:bg-[#3425F5]/10 hover:text-white transition-colors"
            >
              <Settings className="w-3 h-3" />
              <span className={isCollapsed ? 'hidden' : 'block'}>Limpiar</span>
            </button>
          </div>
          <button
            onClick={onLogout}
            className="flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold text-[#F45CA5] bg-[#17264A] border border-[#F45CA5]/20 hover:bg-[#F45CA5]/10 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className={isCollapsed ? 'hidden' : 'block'}>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-y-0 left-0 z-50 w-[276px] bg-[#101B3A] border-r border-[#17264A] flex flex-col transform transition-transform duration-300 translate-x-0 shadow-[12px_0_32px_rgba(16,27,58,.20]"
        >
          <div className="h-[72px] flex items-center justify-between px-5 border-b border-[#17264A] bg-[#101B3A]">
            <div>
              <h1 className="text-sm font-bold tracking-[0.06em] text-white">SENA Nómina</h1>
              <p className="text-[10px] font-medium text-[#9AA5C0]">Formación en Gestión Humana</p>
            </div>
            <button
              onClick={() => setMobileOpen(false)}
              className="p-2.5 text-[#9AA5C0] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <nav className="flex-1 py-4 overflow-y-auto">
            <div className="px-4 space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.path);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileOpen(false);
                    }}
                    className={`group relative flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#3425F5] text-white ring-1 ring-[#4B5CFF]/30 shadow-sm'
                        : 'text-[#9AA5C0]/80 hover:bg-[#17264A]/40 hover:text-white'
                    }`}
                  >
                    {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-[999px] bg-[#4B5CFF]" />}
                    <item.icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#6E7EA8]'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
          <div className="p-4 border-t border-[#17264A] bg-[#0F1836]">
            <button
              onClick={() => {
                onLogout();
                setMobileOpen(false);
              }}
              className="w-full flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold text-[#F45CA5] bg-[#17264A] border border-[#F45CA5]/20 hover:bg-[#F45CA5]/10 hover:text-white transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

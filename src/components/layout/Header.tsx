import * as React from 'react';
import {
  Search,
  Bell,
  Calendar,
  Maximize,
  ChevronDown,
  Menu,
  X,
  Building2,
} from 'lucide-react';

interface HeaderProps {
  userName: string;
  userRole: string;
  onNotificationClick: () => void;
  onProfileClick: () => void;
}

const BREADCRUMBS: Record<string, string> = {
  '/dashboard': 'Pagas y Nómina',
  '/desprendibles': 'Desprendibles PDF',
  '/prestaciones': 'Prestaciones y Beneficios',
  '/vacaciones': 'Vacaciones',
  '/eventualidades': 'Eventualidades',
  '/calendario': 'Calendario Laboral',
  '/trabajadores': 'Trabajadores',
  '/reportes': 'Reportes PDF / Excel',
};

export function Header({ userName, userRole, onNotificationClick, onProfileClick }: HeaderProps) {
  const [currentPath, setCurrentPath] = React.useState(
    typeof window !== 'undefined' ? window.location.pathname : '/dashboard'
  );

  React.useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const breadcrumb = BREADCRUMBS[currentPath] || 'Dashboard';

  return (
    <header className="h-[76px] bg-[#FFFFFF] border-b border-[#E1E6F5] px-4 sm:px-6 flex items-center justify-between shrink-0 sticky top-0 z-30 shadow-[0_1px_3px_rgba(20,32,68,.04)]">
      {/* Left: Logo + Breadcrumb */}
      <div className="flex items-center gap-4 lg:gap-6">
        <button
          className="lg:hidden p-2 text-[#68799E] hover:text-[#3425F5] rounded-lg hover:bg-[#E4F8F3] transition-colors"
          aria-label="Menú lateral"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 bg-[#F4F6FF] rounded-lg px-3 py-1.5 border border-[#E1E6F5]">
          <Building2 className="w-4 h-4 text-[#3425F5]" />
          <span className="text-xs font-semibold text-[#142044] uppercase tracking-tighter">SENA Nómina Lab</span>
        </div>

        <div className="hidden lg:flex items-center gap-1">
          <div className="w-[1px] h-3 bg-[#E1E6F5]" />
          <span className="text-[10px] font-medium text-[#68799E] uppercase tracking-tighter">{breadcrumb}</span>
        </div>
      </div>

      {/* Center: Search */}
      <div className="hidden lg:flex items-center gap-2 bg-[#F4F6FF] rounded-lg px-3 py-1.5 border border-[#E1E6F5] w-64">
        <Search className="w-4 h-4 text-[#68799E]" />
        <input
          type="text"
          placeholder="Buscar empleados, recibos..."
          className="w-full text-xs bg-transparent border-none outline-none focus:ring-0 text-[#142044] placeholder-[#68799E]"
        />
      </div>

      {/* Right: Controls + Profile */}
      <div className="flex items-center gap-3">
        {/* Period selector */}
        <div className="hidden lg:flex items-center gap-2 bg-[#FFFFFF] rounded-lg px-3 py-1.5 border border-[#E1E6F5] shadow-soft">
          <Calendar className="w-4 h-4 text-[#68799E]" />
          <span className="text-xs font-medium text-[#142044]">Noviembre 2026</span>
          <ChevronDown className="w-3 h-3 text-[#68799E]" />
        </div>

        {/* Appearance toggle */}
        <button
          className="p-2 text-[#68799E] hover:text-[#3425F5] hover:bg-[#E4F8F3] rounded-lg transition-colors"
          aria-label="Apariencia"
        >
          <Maximize className="w-4 h-4" />
        </button>

        {/* Full screen */}
        <button
          className="p-2 text-[#68799E] hover:text-[#3425F5] hover:bg-[#E4F8F3] rounded-lg transition-colors"
          aria-label="Pantalla completa"
        >
          <Maximize className="w-4 h-4" />
        </button>

        {/* Notifications */}
        <button
          onClick={onNotificationClick}
          className="relative p-2 text-[#68799E] hover:text-[#3425F5] hover:bg-[#E4F8F3] rounded-lg transition-colors"
          aria-label="Notificaciones"
        >
          <Bell className="w-4 h-4" />
        </button>

        {/* Profile */}
        <button
          onClick={onProfileClick}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[#142044] hover:bg-[#E4F8F3] transition-colors group"
          aria-label="Perfil de usuario"
        >
          <div className="w-8 h-8 rounded-full bg-[#3425F5] flex items-center justify-center text-white font-semibold text-xs">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="hidden sm:block">
            <span className="text-xs font-medium text-[#142044] block">{userName}</span>
            <span className="text-[10px] text-[#68799E] block">{userRole === 'ADMINISTRADOR' ? 'Administrador' : 'Persona natural'}</span>
          </div>
        </button>
      </div>
    </header>
  );
}

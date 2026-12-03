import * as React from 'react';
import {
  Search,
  Bell,
  Calendar,
  Maximize,
  ChevronDown,
  Menu,
  Building2,
} from 'lucide-react';

interface HeaderProps {
  userName: string;
  userRole: string;
  breadcrumb: string;
  onNotificationClick: () => void;
  onProfileClick: () => void;
}

export function Header({
  userName,
  userRole,
  breadcrumb,
  onNotificationClick,
  onProfileClick,
}: HeaderProps) {
  return (
    <header className="h-[72px] bg-[#FFFFFF] border-b border-[#E1E6F5] px-4 sm:px-6 flex items-center justify-between shrink-0 sticky top-0 z-30 shadow-[0_1px_3px_rgba(20,32,68,.04)]">
      <div className="flex items-center gap-4 lg:gap-6">
        <button
          className="lg:hidden p-2 text-[#68799E] hover:text-[#3425F5] rounded-lg hover:bg-[#E4F8F3] transition-colors"
          aria-label="Menú lateral"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 bg-[#F4F6FF] rounded-lg px-3 py-1.5 border border-[#E1E6F5]">
          <Building2 className="w-4 h-4 text-[#3425F5]" />
          <span className="text-xs font-semibold text-[#142044] uppercase tracking-tighter">
            SENA Nómina Lab
          </span>
        </div>

        <div className="hidden lg:flex items-center gap-1">
          <div className="w-[1px] h-3 bg-[#E1E6F5]" />
          <span className="text-[10px] font-medium text-[#68799E] uppercase tracking-tighter">
            {breadcrumb}
          </span>
        </div>
      </div>

      <div className="hidden lg:flex items-center gap-2 bg-[#F4F6FF] rounded-lg px-3 py-1.5 border border-[#E1E6F5] w-64">
        <Search className="w-4 h-4 text-[#68799E]" />
        <input
          type="text"
          placeholder="Buscar empleados, recibos..."
          className="w-full text-xs bg-transparent border-none outline-none focus:ring-0 text-[#142044] placeholder-[#68799E]"
        />
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden lg:flex items-center gap-2 bg-[#FFFFFF] rounded-lg px-3 py-1.5 border border-[#E1E6F5]">
          <Calendar className="w-4 h-4 text-[#68799E]" />
          <span className="text-xs font-medium text-[#142044]">Noviembre 2026</span>
          <ChevronDown className="w-3 h-3 text-[#68799E]" />
        </div>

        <button
          className="p-2 text-[#68799E] hover:text-[#3425F5] hover:bg-[#E4F8F3] rounded-lg transition-colors"
          aria-label="Apariencia"
        >
          <Maximize className="w-4 h-4" />
        </button>

        <button
          className="p-2 text-[#68799E] hover:text-[#3425F5] hover:bg-[#E4F8F3] rounded-lg transition-colors"
          aria-label="Pantalla completa"
        >
          <Maximize className="w-4 h-4" />
        </button>

        <button
          onClick={onNotificationClick}
          className="relative p-2 text-[#68799E] hover:text-[#3425F5] hover:bg-[#E4F8F3] rounded-lg transition-colors"
          aria-label="Notificaciones"
        >
          <Bell className="w-4 h-4" />
        </button>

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
            <span className="text-[10px] text-[#68799E] block">
              {userRole === 'ADMINISTRADOR'
                ? 'Administrador'
                : userRole === 'INSTRUCTOR'
                  ? 'Instructor'
                  : userRole === 'ESTUDIANTE'
                    ? 'Estudiante'
                    : 'Persona natural'}
            </span>
          </div>
        </button>
      </div>
    </header>
  );
}

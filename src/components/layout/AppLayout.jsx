// JSDoc conversion of AppLayout.tsx with role environments
/**
 * @import {import('react').FC, import('react').useState} from 'react'
 * @import {import('./Sidebar.jsx').Sidebar} from './Sidebar'
 * @import {import('./Header.jsx').Header} from './Header'
 * @import {useAuth} from '@/contexts/AuthContext'
 */

/**
 * @typedef {Object} AppLayoutProps
 */

/**
 * Main layout component with role-based environment
 * @param {AppLayoutProps} props - Layout properties
 * @returns {import('react').JSXElement} Layout JSX element
 */
export function AppLayout() {
  /** @type {import('react').useStateResult} */
  const { state, logout } = useAuth();
  /** @type {import('react').useStateResult} */
  const [isCollapsed, setIsCollapsed] = useState(false);

  /** @type {string} */
  const role = state.user?.role || 'ESTUDIANTE';

  /** @type {import('react').JSXElement} */
  const headerTitle = role === 'ADMINISTRADOR'
    ? 'Panel Administrativo'
    : role === 'INSTRUCTOR'
      ? 'Panel Instructor'
      : 'Panel Estudiante';

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_82%_8%,rgba(166,211,184,.22),transparent_24rem),linear-gradient(135deg,#f8faf9_0%,#f3f7f4_100%)] flex">
      <Sidebar
        userRole={role}
        userName={state.user?.full_name || 'Usuario'}
        onLogout={logout}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
      />

      <div className="flex-1 flex flex-col">
        <Header
          userName={state.user?.full_name || 'Usuario'}
          userRole={role}
          onNotificationClick={() => {}}
          onProfileClick={() => {}}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
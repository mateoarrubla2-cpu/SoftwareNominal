import * as React from 'react';
import { Sidebar, type SidebarNavItem } from './Sidebar';
import { Header } from './Header';
import { useAuth } from '../../contexts/AuthContext.tsx';

interface AppLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  navItems: SidebarNavItem[];
  breadcrumb: string;
}

export function AppLayout({
  children,
  activeTab,
  setActiveTab,
  navItems,
  breadcrumb,
}: AppLayoutProps) {
  const { state, logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = React.useState(false);

  if (!state) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F4F6FF] flex">
      <Sidebar
        userRole={state.user?.role || 'PERSONA_NATURAL'}
        userName={state.user?.full_name || 'Jesus Serpa'}
        onLogout={logout}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        navItems={navItems}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          userName={state.user?.full_name || 'Jesus Serpa'}
          userRole={state.user?.role || 'PERSONA_NATURAL'}
          breadcrumb={breadcrumb}
          onNotificationClick={() => {}}
          onProfileClick={() => {}}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full min-w-0">{children}</main>
      </div>
    </div>
  );
}

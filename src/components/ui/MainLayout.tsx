import React from 'react';
import type { NavSectionId } from '../../config/navigation';
import { MainNavigation } from './MainNavigation';
import { MobileNavigation } from './MobileNavigation';

interface MainLayoutProps {
  header: React.ReactNode;
  activeSection: NavSectionId;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onSelectSection: (section: NavSectionId) => void;
  badges?: Partial<Record<NavSectionId, number | string>>;
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  header,
  activeSection,
  sidebarCollapsed,
  onToggleSidebar,
  onSelectSection,
  badges,
  children,
}) => {
  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-[#0c0f12] text-[#ede4d3]">
      {header}

      <div className="mx-auto flex w-full max-w-[1400px] flex-1 gap-5 px-3 py-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:px-5 lg:gap-6 lg:px-6 lg:py-5 lg:pb-8">
        <MainNavigation
          activeSection={activeSection}
          collapsed={sidebarCollapsed}
          onToggleCollapse={onToggleSidebar}
          onSelectSection={onSelectSection}
          badges={badges}
        />

        <main className="min-w-0 flex-1 space-y-4 sm:space-y-5">{children}</main>
      </div>

      <MobileNavigation
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        badges={badges}
      />
    </div>
  );
};

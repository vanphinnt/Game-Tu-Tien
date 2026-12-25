import React from 'react';
import {
  Compass,
  Globe2,
  Map,
  PanelLeftClose,
  PanelLeftOpen,
  Swords,
  User,
} from 'lucide-react';
import { NAV_SECTIONS, type NavSectionId } from '../../config/navigation';
import { Tooltip } from './Tooltip';

const SECTION_ICONS: Record<NavSectionId, React.ReactNode> = {
  overview: <Compass className="h-[18px] w-[18px] shrink-0" />,
  character: <User className="h-[18px] w-[18px] shrink-0" />,
  world: <Globe2 className="h-[18px] w-[18px] shrink-0" />,
  combat: <Swords className="h-[18px] w-[18px] shrink-0" />,
  explore: <Map className="h-[18px] w-[18px] shrink-0" />,
};

interface MainNavigationProps {
  activeSection: NavSectionId;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectSection: (section: NavSectionId) => void;
  badges?: Partial<Record<NavSectionId, number | string>>;
}

export const MainNavigation: React.FC<MainNavigationProps> = ({
  activeSection,
  collapsed,
  onToggleCollapse,
  onSelectSection,
  badges = {},
}) => {
  return (
    <aside
      aria-label="Điều hướng chính"
      className={`hidden shrink-0 lg:block transition-[width] duration-200 ease-out ${
        collapsed ? 'w-[68px]' : 'w-56'
      }`}
    >
      <div className="sticky top-[4.5rem] flex flex-col gap-1 rounded-xl border border-[#2e3b46]/80 bg-[#12181d]/95 p-2">
        <nav className="space-y-1">
          {NAV_SECTIONS.map((sec) => {
            const active = activeSection === sec.id;
            const badge = badges[sec.id];
            return (
              <Tooltip key={sec.id} label={sec.label} enabled={collapsed}>
                <button
                  type="button"
                  onClick={() => onSelectSection(sec.id)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={sec.label}
                  className={`flex h-11 w-full items-center rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
                    collapsed ? 'justify-center px-0' : 'justify-between px-3'
                  } ${
                    active
                      ? 'bg-[#202b34] text-[#f2d99b] border border-[#a87f31]/45'
                      : 'text-[#c3cdd6] hover:bg-[#192229] hover:text-[#f4ecdd] border border-transparent'
                  }`}
                >
                  <span className={`inline-flex items-center ${collapsed ? 'justify-center' : 'gap-2.5'}`}>
                    <span className={active ? 'text-[#d4a853]' : 'text-[#8c9ba8]'}>
                      {SECTION_ICONS[sec.id]}
                    </span>
                    {!collapsed && <span>{sec.label}</span>}
                  </span>

                  {!collapsed && badge !== undefined && badge !== 0 && (
                    <span
                      className={`font-mono text-xs font-tabular ${
                        sec.id === 'combat' ? 'text-[#df6464]' : 'text-[#4fd1b0]'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              </Tooltip>
            );
          })}
        </nav>

        <div className="mt-1 border-t border-[#2e3b46]/70 pt-1.5">
          <Tooltip label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'} enabled={collapsed}>
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
              className={`flex h-9 w-full items-center rounded-lg text-xs text-[#8c9ba8] transition-colors hover:bg-[#192229] hover:text-[#ede4d3] whitespace-nowrap ${
                collapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
              }`}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4 shrink-0" />
              ) : (
                <>
                  <PanelLeftClose className="h-4 w-4 shrink-0" />
                  <span>Thu gọn</span>
                </>
              )}
            </button>
          </Tooltip>
        </div>
      </div>
    </aside>
  );
};

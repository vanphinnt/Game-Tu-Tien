import React from 'react';
import { Compass, Globe2, Map, Swords, User } from 'lucide-react';
import { NAV_SECTIONS, type NavSectionId } from '../../config/navigation';

const SECTION_ICONS: Record<NavSectionId, React.ReactNode> = {
  overview: <Compass className="h-5 w-5" />,
  character: <User className="h-5 w-5" />,
  world: <Globe2 className="h-5 w-5" />,
  combat: <Swords className="h-5 w-5" />,
  explore: <Map className="h-5 w-5" />,
};

interface MobileNavigationProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  badges?: Partial<Record<NavSectionId, number | string>>;
}

export const MobileNavigation: React.FC<MobileNavigationProps> = ({
  activeSection,
  onSelectSection,
  badges = {},
}) => {
  return (
    <nav
      aria-label="Điều hướng chính trên di động"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#2e3b46]/90 bg-[#12181d]/95 px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] backdrop-blur-sm lg:hidden"
    >
      {NAV_SECTIONS.map((sec) => {
        const active = activeSection === sec.id;
        const badge = badges[sec.id];
        return (
          <button
            key={sec.id}
            type="button"
            onClick={() => onSelectSection(sec.id)}
            aria-current={active ? 'page' : undefined}
            className={`relative flex min-h-[46px] flex-col items-center justify-center rounded-lg px-1 py-1 text-[10px] font-medium transition-colors duration-150 whitespace-nowrap ${
              active ? 'bg-[#202b34] text-[#f2d99b]' : 'text-[#9aa6b2] active:bg-[#192229]'
            }`}
          >
            <span className={active ? 'text-[#d4a853]' : 'text-[#8c9ba8]'}>
              {SECTION_ICONS[sec.id]}
            </span>
            <span className="mt-0.5 truncate max-w-full">{sec.shortLabel}</span>
            {badge !== undefined && badge !== 0 && (
              <span
                className={`absolute right-2 top-1 font-mono text-[9px] font-semibold font-tabular ${
                  sec.id === 'combat' ? 'text-[#df6464]' : 'text-[#4fd1b0]'
                }`}
              >
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};

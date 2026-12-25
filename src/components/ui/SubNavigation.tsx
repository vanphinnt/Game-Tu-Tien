import React from 'react';

export interface SubNavItem {
  id: string;
  label: string;
  count?: number;
}

interface SubNavigationProps {
  items: SubNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
  ariaLabel?: string;
}

export const SubNavigation: React.FC<SubNavigationProps> = ({
  items,
  activeId,
  onSelect,
  ariaLabel = 'Điều hướng phụ',
}) => {
  if (items.length === 0) return null;
  return (
    <nav
      role="tablist"
      aria-label={ariaLabel}
      className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-[#2e3b46]/80 bg-[#12181d] p-1"
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(item.id)}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap sm:text-sm ${
              active
                ? 'bg-[#202b34] text-[#f2d99b] shadow-sm'
                : 'text-[#9aa6b2] hover:bg-[#182128] hover:text-[#ede4d3]'
            }`}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && item.count > 0 && (
              <span
                className={`font-mono text-[11px] font-tabular ${
                  active ? 'text-[#4fd1b0]' : 'text-[#7f8c98]'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};

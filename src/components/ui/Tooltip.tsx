import React from 'react';

interface TooltipProps {
  label: string;
  enabled?: boolean;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ label, enabled = true, children }) => {
  if (!enabled) return <>{children}</>;
  return (
    <div className="group/tooltip relative flex w-full">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute left-full top-1/2 z-50 ml-2.5 -translate-y-1/2 whitespace-nowrap rounded-md border border-[#a87f31]/45 bg-[#151c22] px-2.5 py-1.5 text-xs font-medium text-[#f4ecdd] opacity-0 shadow-lg transition-opacity duration-150 group-hover/tooltip:visible group-hover/tooltip:opacity-100 group-focus-within/tooltip:visible group-focus-within/tooltip:opacity-100"
      >
        {label}
      </span>
    </div>
  );
};

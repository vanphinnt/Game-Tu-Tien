import React from 'react';

interface ContentPanelProps {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}

export const ContentPanel: React.FC<ContentPanelProps> = ({
  children,
  className = '',
  padded = true,
}) => {
  return (
    <div
      className={`surface-panel rounded-xl ${padded ? 'p-4 sm:p-5' : ''} ${className}`.trim()}
    >
      {children}
    </div>
  );
};

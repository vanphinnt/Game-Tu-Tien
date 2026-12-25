import React from 'react';
import type { ElementType } from '../../../types/game';
import { ELEMENT_VFX_REGISTRY } from '../../../data/visualRegistry';

/**
 * Multi-layered 40x40 HD Pixel Art elemental burst visuals for all 11 elements.
 */
export const ElementalBurstArt: React.FC<{ element: ElementType }> = ({ element }) => {
  const meta = ELEMENT_VFX_REGISTRY[element] ?? ELEMENT_VFX_REGISTRY.Vô;
  const el = meta.palette;

  switch (element) {
    case 'Hỏa':
      return (
        <svg viewBox="0 0 40 40" className="pixel-art h-full w-full animate-elem-fire">
          <rect x="6" y="24" width="6" height="14" fill={el.shadow} />
          <rect x="10" y="18" width="20" height="20" fill={el.deep} />
          <rect x="12" y="10" width="16" height="26" fill={el.primary} />
          <rect x="15" y="4" width="10" height="28" fill={el.bright} />
          <rect x="17" y="10" width="6" height="18" fill="#fffbe6" />
          <rect x="7" y="16" width="5" height="12" fill={el.primary} />
          <rect x="8" y="12" width="3" height="6" fill={el.bright} />
          <rect x="27" y="15" width="6" height="14" fill={el.primary} />
          <rect x="28" y="10" width="4" height="7" fill={el.bright} />
          <rect x="12" y="2" width="2" height="3" fill={el.bright} />
          <rect x="24" y="4" width="2" height="3" fill="#fffbe6" />
          <rect x="19" y="0" width="2" height="2" fill="#fffbe6" />
        </svg>
      );
    case 'Thủy':
      return (
        <svg viewBox="0 0 40 40" className="pixel-art h-full w-full animate-elem-water">
          <rect x="2" y="26" width="36" height="6" fill={el.shadow} />
          <rect x="3" y="22" width="34" height="5" fill={el.deep} />
          <rect x="5" y="16" width="28" height="7" fill={el.primary} />
          <rect x="10" y="10" width="20" height="7" fill={el.primary} />
          <rect x="16" y="6" width="13" height="6" fill={el.bright} />
          <rect x="23" y="8" width="8" height="4" fill="#ffffff" />
          <rect x="7" y="13" width="6" height="3" fill={el.bright} />
          <rect x="9" y="12" width="3" height="2" fill="#ffffff" />
          <rect x="30" y="14" width="4" height="3" fill={el.bright} />
          <rect x="13" y="3" width="3" height="2" fill="#ffffff" />
          <rect x="27" y="4" width="2" height="2" fill={el.bright} />
        </svg>
      );
    case 'Lôi':
      return (
        <svg viewBox="0 0 40 40" className="pixel-art h-full w-full animate-elem-lightning">
          <rect x="18" y="0" width="6" height="10" fill={el.deep} />
          <rect x="19" y="0" width="4" height="10" fill={el.primary} />
          <rect x="20" y="0" width="2" height="10" fill="#ffffff" />
          <rect x="13" y="9" width="12" height="5" fill={el.primary} />
          <rect x="15" y="10" width="8" height="3" fill="#ffffff" />
          <rect x="15" y="14" width="7" height="7" fill={el.primary} />
          <rect x="17" y="14" width="3" height="7" fill="#ffffff" />
          <rect x="11" y="20" width="13" height="5" fill={el.primary} />
          <rect x="13" y="21" width="9" height="3" fill="#ffffff" />
          <rect x="15" y="25" width="5" height="13" fill={el.bright} />
          <rect x="16" y="25" width="3" height="13" fill="#ffffff" />
          {/* Secondary fork arcs */}
          <rect x="6" y="12" width="5" height="2" fill={el.bright} />
          <rect x="4" y="14" width="3" height="4" fill={el.primary} />
          <rect x="27" y="16" width="6" height="2" fill={el.bright} />
          <rect x="31" y="18" width="3" height="5" fill={el.primary} />
          <rect x="8" y="29" width="6" height="2" fill={el.bright} />
          <rect x="24" y="31" width="6" height="2" fill={el.bright} />
        </svg>
      );
    case 'Kim':
      return (
        <svg viewBox="0 0 40 40" className="pixel-art h-full w-full animate-elem-burst">
          <path d="M4 36 L36 4" stroke={el.deep} strokeWidth="6" strokeLinecap="square" />
          <path d="M4 36 L36 4" stroke={el.primary} strokeWidth="3.5" strokeLinecap="square" />
          <path d="M4 36 L36 4" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="square" />
          <path d="M7 7 L33 33" stroke={el.primary} strokeWidth="3.2" strokeLinecap="square" />
          <path d="M7 7 L33 33" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="square" />
          <rect x="1" y="19" width="38" height="2" fill={el.bright} opacity="0.9" />
          <rect x="16" y="16" width="8" height="8" fill={el.bright} />
          <rect x="18" y="18" width="4" height="4" fill="#ffffff" />
        </svg>
      );
    case 'Mộc':
      return (
        <svg viewBox="0 0 40 40" className="pixel-art h-full w-full animate-elem-spiral">
          <rect x="17" y="2" width="6" height="6" fill={el.bright} />
          <rect x="28" y="10" width="6" height="5" fill={el.primary} />
          <rect x="31" y="23" width="5" height="6" fill={el.bright} />
          <rect x="17" y="31" width="6" height="6" fill={el.primary} />
          <rect x="5" y="22" width="6" height="5" fill={el.bright} />
          <rect x="6" y="9" width="5" height="6" fill={el.primary} />
          <rect x="11" y="11" width="18" height="18" fill="none" stroke={el.deep} strokeWidth="3" />
          <rect x="12" y="12" width="16" height="16" fill="none" stroke={el.primary} strokeWidth="2" />
          <rect x="16" y="16" width="8" height="8" fill={el.bright} opacity="0.8" />
          <rect x="18" y="18" width="4" height="4" fill="#ffffff" />
        </svg>
      );
    case 'Thổ':
      return (
        <svg viewBox="0 0 40 40" className="pixel-art h-full w-full animate-elem-spike">
          <rect x="2" y="33" width="36" height="5" fill={el.shadow} />
          <rect x="4" y="24" width="7" height="11" fill={el.deep} />
          <rect x="5" y="18" width="5" height="10" fill={el.primary} />
          <rect x="6" y="15" width="3" height="5" fill={el.bright} />
          <rect x="14" y="11" width="12" height="24" fill={el.deep} />
          <rect x="16" y="6" width="8" height="24" fill={el.primary} />
          <rect x="18" y="4" width="4" height="16" fill={el.bright} />
          <rect x="19" y="4" width="2" height="8" fill="#ffffff" opacity="0.7" />
          <rect x="28" y="20" width="7" height="15" fill={el.deep} />
          <rect x="29" y="14" width="5" height="12" fill={el.primary} />
          <rect x="30" y="11" width="3" height="5" fill={el.bright} />
        </svg>
      );
    case 'Phong':
      return (
        <svg viewBox="0 0 40 40" className="pixel-art h-full w-full animate-elem-spiral">
          <rect x="5" y="8" width="24" height="3" fill={el.primary} />
          <rect x="9" y="9" width="16" height="1.5" fill="#ffffff" />
          <rect x="11" y="17" width="26" height="4" fill={el.bright} />
          <rect x="14" y="18" width="20" height="2" fill="#ffffff" />
          <rect x="2" y="26" width="28" height="3" fill={el.primary} />
          <rect x="6" y="27" width="20" height="1.5" fill="#ffffff" />
          <rect x="13" y="13" width="14" height="2" fill={el.deep} />
          <rect x="10" y="22" width="18" height="2" fill={el.deep} />
        </svg>
      );
    case 'Băng':
      return (
        <svg viewBox="0 0 40 40" className="pixel-art h-full w-full animate-elem-burst">
          <rect x="17" y="2" width="6" height="36" fill={el.deep} />
          <rect x="18" y="2" width="4" height="36" fill={el.primary} />
          <rect x="19" y="2" width="2" height="36" fill="#ffffff" />
          <rect x="2" y="17" width="36" height="6" fill={el.deep} />
          <rect x="2" y="18" width="36" height="4" fill={el.primary} />
          <rect x="2" y="19" width="36" height="2" fill="#ffffff" />
          <rect x="8" y="8" width="6" height="6" fill={el.bright} />
          <rect x="26" y="8" width="6" height="6" fill={el.bright} />
          <rect x="8" y="26" width="6" height="6" fill={el.bright} />
          <rect x="26" y="26" width="6" height="6" fill={el.bright} />
          <rect x="16" y="16" width="8" height="8" fill="#ffffff" opacity="0.85" />
        </svg>
      );
    case 'Quang':
      return (
        <svg viewBox="0 0 40 40" className="pixel-art h-full w-full animate-elem-beam">
          <rect x="10" y="0" width="20" height="40" fill={el.deep} opacity="0.5" />
          <rect x="12" y="0" width="16" height="40" fill={el.primary} opacity="0.78" />
          <rect x="15" y="0" width="10" height="40" fill={el.bright} />
          <rect x="18" y="0" width="4" height="40" fill="#ffffff" />
          <rect x="4" y="28" width="32" height="4" fill={el.bright} opacity="0.9" />
          <rect x="9" y="16" width="22" height="2" fill="#ffffff" />
          <rect x="14" y="6" width="12" height="2" fill="#ffffff" opacity="0.85" />
        </svg>
      );
    case 'Ám':
      return (
        <svg viewBox="0 0 40 40" className="pixel-art h-full w-full animate-elem-burst">
          <rect x="6" y="5" width="28" height="30" fill={el.shadow} opacity="0.7" />
          <path d="M5 34 L35 6" stroke={el.primary} strokeWidth="6" strokeLinecap="square" />
          <path d="M6 34 L34 6" stroke="#10051f" strokeWidth="3" strokeLinecap="square" />
          <rect x="12" y="12" width="16" height="16" fill="none" stroke={el.bright} strokeWidth="2" />
          <rect x="17" y="17" width="6" height="6" fill={el.bright} />
          <rect x="18" y="18" width="4" height="4" fill="#10051f" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 40 40" className="pixel-art h-full w-full animate-elem-burst">
          <rect x="8" y="8" width="24" height="24" fill="none" stroke={el.deep} strokeWidth="4" />
          <rect x="10" y="10" width="20" height="20" fill="none" stroke={el.primary} strokeWidth="2.5" />
          <path d="M8 32 L32 8" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="square" />
          <rect x="16" y="16" width="8" height="8" fill={el.bright} />
        </svg>
      );
  }
};

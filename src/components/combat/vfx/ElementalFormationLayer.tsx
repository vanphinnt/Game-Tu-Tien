import React from 'react';
import { ELEMENT_VFX_REGISTRY } from '../../../data/visualRegistry';
import type { ElementType } from '../../../types/game';

/**
 * Layer 3 — Elemental & Formation VFX Layer (Pixel-crisp geometry per element).
 * Every single one of the 11 game elements has its own distinct geometric formation & aura motif.
 */
export const ElementalFormationLayer: React.FC<{
  element: ElementType;
  secondaryElement?: ElementType;
  isCombo?: boolean;
  isUltimate?: boolean;
  isPoisonFlavored?: boolean;
  className?: string;
}> = React.memo(({
  element,
  secondaryElement,
  isCombo = false,
  isUltimate = false,
  isPoisonFlavored = false,
  className = 'h-32 w-32 sm:h-44 sm:w-44',
}) => {
  const pal = (ELEMENT_VFX_REGISTRY[element] ?? ELEMENT_VFX_REGISTRY.Vô).palette;
  const sec = secondaryElement
    ? (ELEMENT_VFX_REGISTRY[secondaryElement] ?? ELEMENT_VFX_REGISTRY.Vô).palette
    : pal;

  const renderElementSigil = () => {
    switch (element) {
      case 'Kim':
        // Octagonal Bagua sword formation
        return (
          <>
            <polygon points="60,8 96,24 112,60 96,96 60,112 24,96 8,60 24,24" fill="none" stroke={pal.primary} strokeWidth="2.5" />
            <polygon points="60,20 88,60 60,100 32,60" fill="none" stroke={pal.bright} strokeWidth="2" />
            <line x1="60" y1="12" x2="60" y2="108" stroke="#ffffff" strokeWidth="1.8" opacity="0.8" />
            <line x1="12" y1="60" x2="108" y2="60" stroke="#ffffff" strokeWidth="1.8" opacity="0.8" />
          </>
        );
      case 'Mộc':
        // Interlaced lotus petals & spirit vine ring
        return (
          <>
            <circle cx="60" cy="60" r="50" fill="none" stroke={pal.primary} strokeWidth="2.5" strokeDasharray="10 4" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <ellipse
                key={deg}
                cx="60"
                cy="26"
                rx="8"
                ry="18"
                fill={pal.glow}
                stroke={pal.bright}
                strokeWidth="1.4"
                transform={`rotate(${deg} 60 60)`}
              />
            ))}
          </>
        );
      case 'Thủy':
        // Concentric surging tidal ripple & wave crescents
        return (
          <>
            <circle cx="60" cy="60" r="52" fill="none" stroke={pal.primary} strokeWidth="2" />
            <circle cx="60" cy="60" r="38" fill="none" stroke={pal.bright} strokeWidth="2.2" strokeDasharray="14 6" />
            <path d="M18,62 Q39,40 60,60 T102,58" fill="none" stroke="#ffffff" strokeWidth="2.4" />
            <path d="M22,74 Q42,54 60,72 T98,70" fill="none" stroke={pal.bright} strokeWidth="1.8" />
          </>
        );
      case 'Hỏa':
        // Blazing crimson lotus flame wheel
        return (
          <>
            <circle cx="60" cy="60" r="46" fill="none" stroke={pal.primary} strokeWidth="2.5" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <polygon
                key={deg}
                points="60,8 67,26 60,22 53,26"
                fill={deg % 90 === 0 ? pal.bright : pal.primary}
                transform={`rotate(${deg} 60 60)`}
              />
            ))}
            <circle cx="60" cy="60" r="22" fill={pal.glow} stroke="#ffffff" strokeWidth="1.8" />
          </>
        );
      case 'Thổ':
        // Square tectonic seal & mountain bastion diamond
        return (
          <>
            <rect x="16" y="16" width="88" height="88" fill="none" stroke={pal.primary} strokeWidth="3" />
            <polygon points="60,10 110,60 60,110 10,60" fill="none" stroke={pal.bright} strokeWidth="2.2" />
            <rect x="40" y="40" width="40" height="40" fill={pal.glow} stroke={pal.trim} strokeWidth="1.8" />
          </>
        );
      case 'Lôi':
        // Jagged thunder hexagram with branching lightning bolts
        return (
          <>
            <circle cx="60" cy="60" r="50" fill="none" stroke={pal.primary} strokeWidth="2" strokeDasharray="6 4" />
            <polygon points="60,12 102,84 18,84" fill="none" stroke={pal.bright} strokeWidth="2" />
            <polygon points="60,108 18,36 102,36" fill="none" stroke={pal.primary} strokeWidth="2" />
            <polyline points="56,16 66,44 52,58 68,104" fill="none" stroke="#ffffff" strokeWidth="2.6" />
          </>
        );
      case 'Phong':
        // Cyclone crescent blades spinning in 3 arcs
        return (
          <>
            {[0, 120, 240].map((deg) => (
              <path
                key={deg}
                d="M60,12 A48,48 0 0,1 104,74 A36,36 0 0,0 60,24 Z"
                fill={pal.bright}
                opacity="0.82"
                transform={`rotate(${deg} 60 60)`}
              />
            ))}
            <circle cx="60" cy="60" r="18" fill="none" stroke="#ffffff" strokeWidth="2" strokeDasharray="5 4" />
          </>
        );
      case 'Băng':
        // Six-pointed hexagonal frost snowflake crystal
        return (
          <>
            <polygon points="60,12 102,36 102,84 60,108 18,84 18,36" fill={pal.glow} stroke={pal.bright} strokeWidth="2.2" />
            {[0, 60, 120].map((deg) => (
              <g key={deg} transform={`rotate(${deg} 60 60)`}>
                <line x1="60" y1="14" x2="60" y2="106" stroke="#ffffff" strokeWidth="1.8" />
                <polyline points="52,26 60,34 68,26" fill="none" stroke={pal.bright} strokeWidth="1.6" />
                <polyline points="52,94 60,86 68,94" fill="none" stroke={pal.bright} strokeWidth="1.6" />
              </g>
            ))}
          </>
        );
      case 'Quang':
        // Solar radiance halo with 12 rays
        return (
          <>
            <circle cx="60" cy="60" r="34" fill={pal.glow} stroke="#ffffff" strokeWidth="2.5" />
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <line
                key={deg}
                x1="60"
                y1="8"
                x2="60"
                y2={deg % 60 === 0 ? '24' : '18'}
                stroke={deg % 60 === 0 ? '#ffffff' : pal.bright}
                strokeWidth="2.2"
                transform={`rotate(${deg} 60 60)`}
              />
            ))}
          </>
        );
      case 'Ám':
        // Inverted eclipse sigil & abyssal shadow shards
        return (
          <>
            <circle cx="60" cy="60" r="46" fill="rgba(12,6,24,0.6)" stroke={pal.primary} strokeWidth="2.4" strokeDasharray="9 5" />
            <circle cx="66" cy="56" r="24" fill="#090512" stroke={pal.bright} strokeWidth="2" />
            <polygon points="60,6 66,22 54,22" fill={pal.bright} />
            <polygon points="60,114 66,98 54,98" fill={pal.bright} />
            <polygon points="6,60 22,66 22,54" fill={pal.primary} />
            <polygon points="114,60 98,66 98,54" fill={pal.primary} />
          </>
        );
      default:
        // Vô — Pure Taiji Yin-Yang / Primordial Qi Ring
        return (
          <>
            <circle cx="60" cy="60" r="48" fill="none" stroke={pal.primary} strokeWidth="2.2" />
            <circle cx="60" cy="60" r="34" fill="none" stroke={pal.bright} strokeWidth="1.6" strokeDasharray="8 6" />
            <path d="M60,26 A34,34 0 0,1 60,94 A17,17 0 0,0 60,60 A17,17 0 0,1 60,26 Z" fill={pal.bright} opacity="0.5" />
            <circle cx="60" cy="60" r="6" fill="#ffffff" />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 120 120"
      shapeRendering="crispEdges"
      className={`pixel-art ${className}`}
      style={{
        filter: `drop-shadow(0 0 ${isUltimate ? 18 : 12}px ${pal.primary})`,
      }}
      aria-hidden="true"
    >
      {renderElementSigil()}
      {isCombo && (
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke={sec.bright}
          strokeWidth="2.4"
          strokeDasharray="10 5"
        />
      )}
      {isPoisonFlavored && (
        <circle
          cx="60"
          cy="60"
          r="42"
          fill="none"
          stroke="#72f09a"
          strokeWidth="2"
          strokeDasharray="4 4"
        />
      )}
    </svg>
  );
});

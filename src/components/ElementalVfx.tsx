import React from 'react';
import type { ElementRelationResult, ElementType } from '../types/game';
import {
  ELEMENT_VFX_REGISTRY,
  RELATION_CALLOUT_META,
} from '../data/visualRegistry';
import { ElementalBurstArt } from './combat/vfx/ElementalBurstArt';
import {
  AMBIENT_QI_MOTES,
  FIGHTER_AURA_WISPS,
  HD_BURST_PARTICLES,
  PROJECTILE_TRAIL_PARTICLES,
  SUPPORT_AURA_PARTICLES,
  type QiParticleShape,
} from './combat/vfx/vfxConstants';

function particleShapeClass(shape?: QiParticleShape): string {
  if (shape === 'orb') return 'rounded-full';
  if (shape === 'diamond') return 'rotate-45 rounded-[1px]';
  return 'rounded-none';
}

/**
 * Floating ambient spirit-qi dust motes drifting across the battle arena,
 * subtly tinted by the player's and enemy's primary elements.
 */
export const AmbientQiField: React.FC<{
  playerElement: ElementType;
  enemyElement: ElementType;
  intensity?: 'normal' | 'boss' | 'tribulation';
}> = React.memo(({ playerElement, enemyElement, intensity = 'normal' }) => {
  const pPal = (ELEMENT_VFX_REGISTRY[playerElement] ?? ELEMENT_VFX_REGISTRY.Vô).palette;
  const ePal = (ELEMENT_VFX_REGISTRY[enemyElement] ?? ELEMENT_VFX_REGISTRY.Vô).palette;
  const motes = intensity === 'normal' ? AMBIENT_QI_MOTES.slice(0, 10) : AMBIENT_QI_MOTES;

  return (
    <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden" aria-hidden="true">
      {motes.map((m, i) => {
        const color =
          m.side === 'player'
            ? pPal.bright
            : m.side === 'enemy'
              ? ePal.bright
              : '#f2d99b';
        const glow =
          m.side === 'player'
            ? pPal.primary
            : m.side === 'enemy'
              ? ePal.primary
              : '#d4a853';
        return (
          <span
            key={`am-${i}`}
            className={`animate-qi-ambient absolute ${particleShapeClass(m.shape)}`}
            style={
              {
                left: m.left,
                bottom: m.bottom,
                width: m.size,
                height: m.size,
                backgroundColor: color,
                boxShadow: `0 0 ${m.size * 2 + 4}px ${glow}`,
                animationDelay: m.delay,
                '--qi-dur': m.duration,
                '--dx': m.driftX,
                '--dy': m.driftY,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
});

/**
 * Orbiting spirit-qi wisps around an active fighter (shielded, defending, countering, or lunging).
 */
export const FighterQiAura: React.FC<{
  element: ElementType;
  variant: 'shield' | 'defend' | 'counter' | 'charge';
}> = React.memo(({ element, variant }) => {
  const el = (ELEMENT_VFX_REGISTRY[element] ?? ELEMENT_VFX_REGISTRY.Vô).palette;
  const primaryColor =
    variant === 'shield'
      ? '#7ee3c7'
      : variant === 'defend'
        ? '#60b5f5'
        : variant === 'counter'
          ? '#ffe88a'
          : el.bright;
  const glowColor =
    variant === 'shield'
      ? 'rgba(79,209,176,0.55)'
      : variant === 'defend'
        ? 'rgba(96,181,245,0.55)'
        : variant === 'counter'
          ? 'rgba(242,217,155,0.6)'
          : el.glow;

  return (
    <div className="pointer-events-none absolute -inset-3 z-[12] overflow-visible" aria-hidden="true">
      <div
        className="absolute inset-x-2 bottom-0 h-1/3 rounded-full opacity-55 blur-md"
        style={{ background: `radial-gradient(ellipse, ${glowColor} 0%, transparent 72%)` }}
      />
      {FIGHTER_AURA_WISPS.map((w, i) => (
        <span
          key={`fw-${variant}-${i}`}
          className={`animate-qi-wisp absolute ${particleShapeClass(w.shape)}`}
          style={
            {
              left: w.x,
              top: w.y,
              width: w.size,
              height: w.size,
              backgroundColor: w.bright ? '#ffffff' : primaryColor,
              boxShadow: `0 0 10px ${primaryColor}, 0 0 4px #ffffff`,
              animationDelay: w.delay,
              '--qi-dur': w.duration,
              '--dx': w.driftX,
              '--dy': w.riseY,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
});

/**
 * Rising spiral spirit-qi aura for healing, pills, buffs, and shield activation.
 */
export const SupportQiAuraVfx: React.FC<{
  fxKey: number;
  element: ElementType;
  label?: string;
}> = ({ fxKey, element, label }) => {
  const el = (ELEMENT_VFX_REGISTRY[element] ?? ELEMENT_VFX_REGISTRY.Mộc).palette;
  const isShieldLabel = Boolean(
    label && (label.includes('Thuẫn') || label.includes('Khiên') || label.includes('Đỡ'))
  );
  const auraColor = isShieldLabel ? '#60b5f5' : '#4fd1b0';
  const brightColor = isShieldLabel ? '#d6f0ff' : '#c8fff0';

  return (
    <div
      key={`supfx-${fxKey}`}
      className="pointer-events-none absolute -inset-4 z-20 flex items-center justify-center overflow-visible"
      aria-hidden="true"
    >
      <div
        className="animate-qi-core-flash absolute inset-4 rounded-full blur-lg"
        style={{ background: `radial-gradient(circle, ${el.glow} 0%, ${auraColor}44 45%, transparent 72%)` }}
      />
      <div
        className="animate-qi-shock-ring absolute inset-4 rounded-full border-2"
        style={{
          borderColor: auraColor,
          boxShadow: `0 0 18px ${auraColor}`,
        }}
      />
      {SUPPORT_AURA_PARTICLES.map((p, i) => (
        <span
          key={`sp-${i}`}
          className={`animate-qi-aura-rise absolute ${particleShapeClass(p.shape)}`}
          style={
            {
              left: p.x,
              top: p.y,
              width: p.size,
              height: p.size,
              backgroundColor: p.bright ? brightColor : auraColor,
              boxShadow: `0 0 10px ${auraColor}`,
              animationDelay: p.delay,
              '--qi-dur': p.duration,
              '--dx': p.driftX,
              '--dy': p.riseY,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

import type { SkillImpactKind } from '../data/visualRegistry';

/**
 * Layer 2 — Target Impact Layer:
 * Renders HD pixel art elemental impact VFX, ground shockwaves, block shield sparks,
 * multi-shape scatter particles, diagonal qi slash streak, and matchup/combo callouts.
 */
export const ElementalImpactVfx: React.FC<{
  fxKey: number;
  element: ElementType;
  impactKind?: SkillImpactKind;
  isCrit?: boolean;
  isCombo?: boolean;
  isBlocked?: boolean;
  relation?: ElementRelationResult['relation'];
}> = ({
  fxKey,
  element,
  impactKind = 'elemental_burst',
  isCrit = false,
  isCombo = false,
  isBlocked = false,
  relation,
}) => {
  const meta = ELEMENT_VFX_REGISTRY[element] ?? ELEMENT_VFX_REGISTRY.Vô;
  const el = meta.palette;
  const relMeta = relation ? RELATION_CALLOUT_META[relation] : null;
  const particles = isCrit || isCombo ? HD_BURST_PARTICLES : HD_BURST_PARTICLES.slice(0, 14);
  const isGroundImpact = impactKind === 'ground_slam';

  return (
    <div
      key={`eimp-${meta.vfxId}-${fxKey}`}
      data-impact-kind={impactKind}
      className={`pointer-events-none absolute -inset-6 z-20 flex justify-center overflow-visible ${
        isGroundImpact ? 'items-end pb-2' : 'items-center'
      }`}
      aria-hidden="true"
    >
      {/* Core luminous flash bloom */}
      <div
        className="animate-qi-core-flash absolute inset-1 rounded-full blur-md"
        style={{
          background: isBlocked
            ? 'radial-gradient(circle, #ffffff 0%, #9ed0fa 32%, rgba(96,181,245,0.45) 62%, transparent 80%)'
            : `radial-gradient(circle, #ffffff 0%, ${el.bright}cc 28%, ${el.glow} 58%, transparent 78%)`,
        }}
      />

      {/* Block Impact Shield Spark Arc */}
      {isBlocked && (
        <div
          className="animate-qi-shock-ring absolute inset-1 rounded-full border-4 border-[#9ed0fa]"
          style={{
            boxShadow: '0 0 22px rgba(96,181,245,0.85), inset 0 0 14px rgba(255,255,255,0.55)',
          }}
        />
      )}

      {/* Sweeping diagonal spirit-qi slash streak */}
      {!isGroundImpact && (
        <div
          className="animate-qi-slash-streak absolute left-1/2 top-1/2 h-1.5 w-[135%] -translate-x-1/2 -translate-y-1/2 rounded-none"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${el.primary} 22%, #ffffff 50%, ${el.bright} 78%, transparent 100%)`,
            boxShadow: `0 0 16px ${el.primary}, 0 0 6px #ffffff`,
          }}
        />
      )}

      {/* Ground Impact Dust & Fracture Plate */}
      {isGroundImpact && (
        <div
          className="animate-qi-shock-ring absolute bottom-1 left-1/2 h-6 w-[115%] -translate-x-1/2 rounded-full border-2"
          style={{
            borderColor: el.bright,
            background: `radial-gradient(ellipse, ${el.glow} 0%, transparent 72%)`,
          }}
        />
      )}

      {/* Primary HD 40x40 elemental burst artwork */}
      <ElementalBurstArt element={element} />

      {/* Expanding crisp shockwave ring (every hit gets 1; Crit/Combo gets double + vortex) */}
      <div
        className="animate-qi-shock-ring absolute inset-2 rounded-full border-2"
        style={{
          borderColor: isCombo ? '#ffe88a' : isBlocked ? '#9ed0fa' : el.bright,
          boxShadow: `0 0 20px ${isCombo ? 'rgba(255,232,138,0.85)' : el.glow}`,
        }}
      />

      {(isCrit || isCombo) && (
        <>
          <div
            className="animate-qi-shock-ring absolute inset-0 rounded-full border"
            style={{
              borderColor: '#ffffff',
              animationDelay: '75ms',
            }}
          />
          <div
            className="animate-qi-vortex absolute inset-1 rounded-full border-2 border-dashed"
            style={{
              borderColor: isCombo ? '#ffe88a' : el.bright,
              boxShadow: `inset 0 0 18px ${el.glow}`,
            }}
          />
        </>
      )}

      {/* Multi-shape spirit-qi burst particles */}
      {particles.map((pt, i) => (
        <span
          key={i}
          className={`animate-elem-particle absolute ${particleShapeClass(pt.shape)}`}
          style={
            {
              left: pt.x,
              top: pt.y,
              width: pt.size,
              height: pt.size,
              backgroundColor: pt.bright ? '#ffffff' : el.primary,
              boxShadow: `0 0 ${pt.bright ? 12 : 8}px ${pt.bright ? el.bright : el.primary}`,
              animationDelay: pt.delay,
              '--dx': pt.dx,
              '--dy': pt.dy,
            } as React.CSSProperties
          }
        />
      ))}

      {/* Elemental Matchup / Combo Callout */}
      {(isCombo || relMeta) && (
        <div
          className="animate-relation-pop absolute -top-8 left-1/2 z-30 whitespace-nowrap font-mono text-[10px] font-bold tracking-wider drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] sm:text-xs"
          style={{ color: isCombo ? '#ffe88a' : relMeta!.color }}
        >
          {isCombo ? 'HỢP KÍCH!' : relMeta!.label}
        </div>
      )}
    </div>
  );
};

/**
 * Full-stage elemental flash overlay, directional energy comet projectile,
 * and streaming trailing spirit-qi particles across the battle stage.
 */
export const ElementalStageFx: React.FC<{
  fxKey: number;
  element: ElementType;
  direction: 'right' | 'left';
  isCrit?: boolean;
  isCombo?: boolean;
}> = ({ fxKey, element, direction, isCrit = false, isCombo = false }) => {
  const meta = ELEMENT_VFX_REGISTRY[element] ?? ELEMENT_VFX_REGISTRY.Vô;
  const el = meta.palette;
  const isRight = direction === 'right';
  const trailClass = isRight ? 'animate-qi-trail-right' : 'animate-qi-trail-left';

  return (
    <div
      key={`stagefx-${meta.vfxId}-${fxKey}`}
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      {/* Stage atmospheric radial flash */}
      <div
        className="animate-elem-flash absolute inset-0"
        style={{
          background:
            isCrit || isCombo
              ? `radial-gradient(circle at ${isRight ? '74%' : '26%'} 62%, ${el.glow} 0%, transparent 66%)`
              : `linear-gradient(${isRight ? '90deg' : '270deg'}, transparent 26%, ${el.glow} 100%)`,
        }}
      />

      {/* Glowing spirit-qi comet energy wave */}
      <div
        className={`absolute top-[58%] h-8 w-28 sm:w-36 ${
          isRight ? 'left-[22%] animate-projectile-right' : 'right-[22%] animate-projectile-left'
        }`}
      >
        <div
          className="absolute inset-0 rounded-full blur-md opacity-75"
          style={{
            background: `linear-gradient(${isRight ? '90deg' : '270deg'}, transparent 0%, ${el.primary} 55%, #ffffff 100%)`,
          }}
        />
        <svg viewBox="0 0 28 10" className="pixel-art relative h-full w-full drop-shadow-[0_0_12px_rgba(255,255,255,0.6)]">
          {isRight ? (
            <>
              <rect x="0" y="4" width="8" height="2" fill={el.deep} opacity="0.7" />
              <rect x="5" y="3" width="12" height="4" fill={el.primary} />
              <rect x="11" y="1" width="9" height="8" fill={el.primary} opacity="0.55" />
              <rect x="14" y="2" width="10" height="6" fill={el.bright} />
              <rect x="19" y="3.5" width="9" height="3" fill="#ffffff" />
            </>
          ) : (
            <>
              <rect x="20" y="4" width="8" height="2" fill={el.deep} opacity="0.7" />
              <rect x="11" y="3" width="12" height="4" fill={el.primary} />
              <rect x="8" y="1" width="9" height="8" fill={el.primary} opacity="0.55" />
              <rect x="4" y="2" width="10" height="6" fill={el.bright} />
              <rect x="0" y="3.5" width="9" height="3" fill="#ffffff" />
            </>
          )}
        </svg>
      </div>

      {/* Streaming spirit-qi trail particles flying across the stage */}
      {PROJECTILE_TRAIL_PARTICLES.map((tp, idx) => (
        <span
          key={`tr-${idx}`}
          className={`absolute top-[58%] ${trailClass} ${particleShapeClass(tp.shape)}`}
          style={{
            left: isRight ? `calc(24% + ${tp.offsetX}px)` : undefined,
            right: !isRight ? `calc(24% + ${tp.offsetX}px)` : undefined,
            marginTop: `${tp.offsetY}px`,
            width: tp.size,
            height: tp.size,
            backgroundColor: tp.bright ? '#ffffff' : el.bright,
            boxShadow: `0 0 12px ${el.primary}, 0 0 5px ${el.bright}`,
            animationDelay: tp.delay,
          }}
        />
      ))}
    </div>
  );
};

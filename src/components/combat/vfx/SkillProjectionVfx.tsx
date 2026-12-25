import React from 'react';
import { ELEMENT_VFX_REGISTRY } from '../../../data/visualRegistry';
import type { ChoreographyBeat, ChoreographyPhase } from '../../../engine/combatAnimationDirector';

/**
 * Directional stage-level choreography VFX:
 * - Subtle arena dim & rotating Xianxia spell formation during Charge / Ultimate / Combo / Boss Phase
 * - Stage-responsive projection lanes spanning actual caster -> target positions on both mobile & desktop
 * - Phase-locked CSS custom properties (`--vfx-charge-ms`, `--vfx-attack-ms`, `--vfx-impact-ms`)
 * Strictly pointer-events-none and layered behind top/bottom HUD.
 */
export const SkillProjectionVfx: React.FC<{
  beat: ChoreographyBeat | null;
  phase: ChoreographyPhase;
  minimalMode?: boolean;
}> = ({ beat, phase, minimalMode = false }) => {
  if (!beat || phase === 'idle' || phase === 'recovery') return null;

  const { vfxProfile, casterSide, targetSide, timings } = beat;
  const el = (ELEMENT_VFX_REGISTRY[vfxProfile.element] ?? ELEMENT_VFX_REGISTRY.Vô).palette;
  const secEl = vfxProfile.secondaryElement
    ? (ELEMENT_VFX_REGISTRY[vfxProfile.secondaryElement] ?? ELEMENT_VFX_REGISTRY.Vô).palette
    : el;
  const isFromLeft = casterSide !== 'enemy';
  const showUltimateOverlay =
    !minimalMode &&
    (vfxProfile.isUltimate || vfxProfile.isCombo || beat.cinematic !== null) &&
    (phase === 'charge' || phase === 'attack' || phase === 'impact');
  const showChargeCircle =
    !minimalMode &&
    (phase === 'charge' || (phase === 'attack' && vfxProfile.isUltimate)) &&
    (!vfxProfile.isPhysical || vfxProfile.isUltimate || vfxProfile.isCombo);
  const showProjection = phase === 'attack' || (phase === 'impact' && !minimalMode);
  const showImpactFlash = !minimalMode && phase === 'impact' && !vfxProfile.isSupport;

  // Responsive horizontal lane boundaries aligned to actual caster/target anchor percentages
  const leftLanePct =
    casterSide === 'companion'
      ? '30%'
      : casterSide === 'enemy' && targetSide === 'companion'
        ? '28%'
        : '18%';
  const rightLanePct = '18%';
  const chargeCircleAnchor =
    casterSide === 'companion'
      ? 'left-[22%] sm:left-[26%]'
      : isFromLeft
        ? 'left-[8%] sm:left-[13%]'
        : 'right-[8%] sm:right-[13%]';
  const targetAnchorClass = isFromLeft
    ? 'right-[12%] sm:right-[16%]'
    : targetSide === 'companion'
      ? 'left-[22%] sm:left-[28%]'
      : 'left-[12%] sm:left-[16%]';

  const laneStyle: React.CSSProperties = {
    left: leftLanePct,
    right: rightLanePct,
  };

  const timingVars = {
    '--vfx-charge-ms': `${Math.max(45, timings.charge)}ms`,
    '--vfx-attack-ms': `${Math.max(60, timings.attack)}ms`,
    '--vfx-impact-ms': `${Math.max(90, timings.impact + timings.reaction)}ms`,
  } as React.CSSProperties;

  return (
    <div
      key={`proj-${beat.beatId}`}
      className="pointer-events-none absolute inset-0 z-[13] overflow-hidden"
      style={timingVars}
      aria-hidden="true"
    >
      {/* 1. Dramatic Backdrop Dim for Ultimates / Combo / Boss Phase (never obscures HUD) */}
      {showUltimateOverlay && (
        <div
          className="animate-cinematic-dim absolute inset-0 transition-opacity duration-200"
          style={{
            background: `radial-gradient(circle at ${isFromLeft ? '30%' : '70%'} 56%, ${el.glow} 0%, rgba(5,7,11,0.62) 62%, rgba(4,5,8,0.78) 100%)`,
          }}
        />
      )}

      {/* 2. Floating Xianxia Spell Circle / Bagua Sigil during Charge */}
      {showChargeCircle && (
        <div
          className={`animate-spell-circle absolute top-[54%] h-32 w-32 -translate-y-1/2 sm:h-44 sm:w-44 ${chargeCircleAnchor}`}
        >
          <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-[0_0_16px_rgba(255,255,255,0.35)]">
            <circle cx="60" cy="60" r="54" fill="none" stroke={el.primary} strokeWidth="2" strokeDasharray="8 5" opacity="0.85" />
            <circle cx="60" cy="60" r="42" fill="none" stroke={el.bright} strokeWidth="1.5" opacity="0.9" />
            <polygon
              points="60,12 102,84 18,84"
              fill="none"
              stroke={el.bright}
              strokeWidth="1.4"
              opacity="0.72"
            />
            <polygon
              points="60,108 18,36 102,36"
              fill="none"
              stroke={vfxProfile.isCombo ? secEl.bright : el.primary}
              strokeWidth="1.4"
              opacity="0.72"
            />
            <circle cx="60" cy="60" r="14" fill={el.glow} stroke="#ffffff" strokeWidth="1.2" />
          </svg>
        </div>
      )}

      {/* 3. Ultimate / Combo / Boss Phase Banner (compact top-stage callout, never blocks actors or HUD) */}
      {beat.cinematic && (phase === 'charge' || phase === 'attack') && !minimalMode && (
        <div className="animate-cinematic-banner absolute inset-x-4 top-3 z-20 flex justify-center">
          <div
            className="rounded-lg border px-4 py-1 text-center backdrop-blur-sm"
            style={{
              borderColor: `${el.bright}88`,
              background: `linear-gradient(90deg, rgba(10,12,16,0.2) 0%, rgba(15,18,24,0.88) 25%, rgba(15,18,24,0.88) 75%, rgba(10,12,16,0.2) 100%)`,
              boxShadow: `0 0 24px ${el.glow}`,
            }}
          >
            <div className="font-display text-xs font-bold tracking-wider sm:text-base" style={{ color: el.bright }}>
              {beat.cinematic.title}
            </div>
            <div className="text-[9px] tracking-widest text-[#e6dac3]/90 uppercase sm:text-[10px]">
              {beat.cinematic.subtitle}
            </div>
          </div>
        </div>
      )}

      {/* 4. Directional Projections & Weapon Motion Trails */}
      {showProjection && !vfxProfile.isSupport && (
        <>
          {/* Sword / Blade Crescent Slash Wave anchored at target contact zone */}
          {(vfxProfile.projectileKind === 'slash_wave' ||
            vfxProfile.family === 'slash_sword' ||
            vfxProfile.family === 'slash_blade' ||
            vfxProfile.family === 'beast_claw') && (
            <div
              className={`absolute top-[54%] h-28 w-28 sm:h-40 sm:w-40 ${targetAnchorClass} ${
                isFromLeft ? 'animate-slash-arc-right' : 'animate-slash-arc-left'
              }`}
            >
              <svg viewBox="0 0 100 100" className="h-full w-full">
                <path
                  d={
                    isFromLeft
                      ? 'M18,14 Q84,48 22,88 Q62,48 18,14 Z'
                      : 'M82,14 Q16,48 78,88 Q38,48 82,14 Z'
                  }
                  fill={el.bright}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  style={{ filter: `drop-shadow(0 0 12px ${el.primary})` }}
                />
                {vfxProfile.family === 'slash_blade' && (
                  <path
                    d={
                      isFromLeft
                        ? 'M10,24 Q74,52 14,94 Q48,54 10,24 Z'
                        : 'M90,24 Q26,52 86,94 Q52,54 90,24 Z'
                    }
                    fill={el.primary}
                    opacity="0.72"
                  />
                )}
              </svg>
            </div>
          )}

          {/* Flying Swords (Phi Kiếm / Vạn Kiếm) spanning caster -> target lane */}
          {vfxProfile.projectileKind === 'sword_fly' && (
            <div className="pointer-events-none absolute top-[50%] h-24" style={laneStyle}>
              <div className={`absolute inset-0 ${isFromLeft ? 'animate-lane-travel-right' : 'animate-lane-travel-left'}`}>
                <div className={`h-24 w-32 sm:w-44 ${isFromLeft ? '' : 'ml-auto'}`}>
                  <svg viewBox="0 0 120 60" className="h-full w-full drop-shadow-[0_0_12px_rgba(255,255,255,0.65)]">
                    {[12, 28, 44].map((yy, idx) => (
                      <g key={yy} transform={isFromLeft ? undefined : `translate(120, 0) scale(-1, 1)`}>
                        <polygon
                          points={`10,${yy} ${84 - idx * 8},${yy - 3} 108,${yy} ${84 - idx * 8},${yy + 3}`}
                          fill={idx === 1 ? '#ffffff' : el.bright}
                          stroke={el.primary}
                          strokeWidth="1.2"
                        />
                        <rect x="6" y={yy - 5} width="4" height="10" fill="#d4a853" />
                      </g>
                    ))}
                  </svg>
                </div>
              </div>
            </div>
          )}

          {/* Spear Lance Thrust spanning caster -> target lane */}
          {vfxProfile.projectileKind === 'spear_lance' && (
            <div className="pointer-events-none absolute top-[56%] h-12" style={laneStyle}>
              <div className={`absolute inset-0 ${isFromLeft ? 'animate-lane-travel-right' : 'animate-lane-travel-left'}`}>
                <div className={`h-12 w-36 sm:w-52 ${isFromLeft ? '' : 'ml-auto'}`}>
                  <svg viewBox="0 0 140 24" className="h-full w-full">
                    <g transform={isFromLeft ? undefined : 'translate(140,0) scale(-1,1)'}>
                      <rect x="0" y="10" width="110" height="4" fill={el.primary} opacity="0.8" />
                      <polygon points="95,3 140,12 95,21 106,12" fill="#ffffff" stroke={el.bright} strokeWidth="1.5" />
                    </g>
                  </svg>
                </div>
              </div>
            </div>
          )}

          {/* Martial Arts: Fist / Kick / Palm / Heavy Slam at target contact zone */}
          {(vfxProfile.family === 'strike_fist' ||
            vfxProfile.family === 'strike_kick' ||
            vfxProfile.family === 'strike_palm' ||
            vfxProfile.family === 'heavy_slam') && (
            <div
              className={`absolute top-[55%] h-24 w-24 sm:h-36 sm:w-36 ${targetAnchorClass} -translate-y-1/2 animate-qi-shock-ring`}
            >
              <svg viewBox="0 0 80 80" className="h-full w-full">
                {vfxProfile.family === 'strike_palm' ? (
                  <circle cx="40" cy="40" r="30" fill={el.glow} stroke="#ffffff" strokeWidth="2.5" strokeDasharray="10 4" />
                ) : vfxProfile.family === 'strike_kick' ? (
                  <path d="M12,60 Q48,14 72,26" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
                ) : (
                  <>
                    <circle cx="40" cy="40" r="24" fill="none" stroke={el.bright} strokeWidth="3.5" />
                    <circle cx="40" cy="40" r="14" fill="none" stroke="#ffffff" strokeWidth="2" />
                  </>
                )}
              </svg>
            </div>
          )}

          {/* Magic Energy Orb spanning caster -> target lane */}
          {vfxProfile.projectileKind === 'energy_orb' && (
            <div className="pointer-events-none absolute top-[55%] h-14" style={laneStyle}>
              <div className={`absolute inset-0 ${isFromLeft ? 'animate-lane-travel-right' : 'animate-lane-travel-left'}`}>
                <div
                  className={`h-14 w-24 rounded-full blur-[1px] sm:h-16 sm:w-32 ${isFromLeft ? '' : 'ml-auto'}`}
                  style={{
                    background: `radial-gradient(circle at ${isFromLeft ? '72%' : '28%'} 50%, #ffffff 0%, ${el.bright} 32%, ${el.primary} 65%, transparent 100%)`,
                    boxShadow: `0 0 24px ${el.primary}`,
                  }}
                />
              </div>
            </div>
          )}

          {/* High-Energy Beam / Thunder Pillar spanning caster -> target */}
          {vfxProfile.projectileKind === 'beam' && (
            <div
              className="animate-beam-sweep absolute top-[53%] h-10 -translate-y-1/2 sm:h-14"
              style={{
                ...laneStyle,
                background: `linear-gradient(180deg, transparent 0%, ${el.primary}cc 22%, #ffffff 50%, ${el.primary}cc 78%, transparent 100%)`,
                boxShadow: `0 0 28px ${el.primary}, 0 0 12px #ffffff`,
              }}
            />
          )}

          {/* Conical Breath / Wind-Water Wave */}
          {vfxProfile.projectileKind === 'cone_wave' && (
            <div
              className="animate-cone-blast absolute top-[54%] h-28 -translate-y-1/2 sm:h-36"
              style={{
                ...laneStyle,
                clipPath: isFromLeft
                  ? 'polygon(0% 45%, 100% 6%, 100% 94%, 0% 55%)'
                  : 'polygon(100% 45%, 0% 6%, 0% 94%, 100% 55%)',
                background: `linear-gradient(${isFromLeft ? '90deg' : '270deg'}, #ffffff 0%, ${el.bright}cc 35%, ${el.primary}88 80%, transparent 100%)`,
              }}
            />
          )}

          {/* Ground Eruption Beneath Target */}
          {vfxProfile.projectileKind === 'eruption' && (
            <div
              className={`animate-elem-spike absolute bottom-8 h-36 w-32 sm:h-52 sm:w-48 ${targetAnchorClass}`}
            >
              <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[0_0_14px_rgba(0,0,0,0.65)]">
                <polygon points="15,96 28,42 40,96" fill={el.deep} stroke={el.bright} strokeWidth="1.5" />
                <polygon points="35,96 52,14 68,96" fill={el.primary} stroke="#ffffff" strokeWidth="1.5" />
                <polygon points="62,96 76,38 89,96" fill={el.deep} stroke={el.bright} strokeWidth="1.5" />
              </svg>
            </div>
          )}

          {/* Homing Wisps spanning caster -> target lane */}
          {vfxProfile.projectileKind === 'homing_wisps' && (
            <div className="pointer-events-none absolute top-[55%] h-14" style={laneStyle}>
              {[-18, 0, 18].map((dy, idx) => (
                <div
                  key={idx}
                  className={`absolute inset-0 ${isFromLeft ? 'animate-lane-travel-right' : 'animate-lane-travel-left'}`}
                  style={{
                    marginTop: `${dy}px`,
                    animationDelay: `${idx * 30}ms`,
                  }}
                >
                  <div
                    className={`h-4 w-12 rounded-full ${isFromLeft ? '' : 'ml-auto'}`}
                    style={{
                      background: `radial-gradient(circle, #ffffff 10%, ${el.bright} 55%, ${el.primary} 100%)`,
                      boxShadow: `0 0 12px ${el.primary}`,
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          {/* AoE Arena Sigil Rain */}
          {vfxProfile.projectileKind === 'aoe_rain' && (
            <div
              className="animate-elem-flash absolute inset-0"
              style={{
                background: `radial-gradient(ellipse at ${isFromLeft ? '72%' : '28%'} 54%, ${el.glow} 0%, transparent 65%)`,
              }}
            />
          )}

          {/* Dual-Element Combo Crest Convergence */}
          {vfxProfile.projectileKind === 'dual_crest' && (
            <div className="animate-combo-converge absolute left-1/2 top-[52%] h-32 w-32 -translate-x-1/2 -translate-y-1/2 sm:h-48 sm:w-48">
              <svg viewBox="0 0 100 100" className="h-full w-full">
                <circle cx="50" cy="50" r="44" fill="none" stroke={el.bright} strokeWidth="3" />
                <circle cx="50" cy="50" r="32" fill="none" stroke={secEl.bright} strokeWidth="2.5" strokeDasharray="6 4" />
                <path d="M50,10 A40,40 0 0,1 50,90 A20,20 0 0,0 50,50 A20,20 0 0,1 50,10 Z" fill={el.primary} opacity="0.7" />
                <path d="M50,90 A40,40 0 0,1 50,10 A20,20 0 0,0 50,50 A20,20 0 0,1 50,90 Z" fill={secEl.primary} opacity="0.7" />
              </svg>
            </div>
          )}
        </>
      )}

      {/* 5. Impact Atmospheric Stage Flash & Poison Venom Ring */}
      {showImpactFlash && (
        <>
          <div
            className="animate-elem-flash absolute inset-0"
            style={{
              background:
                beat.isCrit || vfxProfile.isUltimate || vfxProfile.isCombo
                  ? `radial-gradient(circle at ${isFromLeft ? '76%' : '24%'} 58%, ${el.glow} 0%, transparent 64%)`
                  : `linear-gradient(${isFromLeft ? '90deg' : '270deg'}, transparent 32%, ${el.glow} 100%)`,
            }}
          />
          {vfxProfile.isPoisonFlavored && (
            <div
              className={`animate-qi-shock-ring absolute top-[58%] h-24 w-24 -translate-y-1/2 rounded-full border-2 ${targetAnchorClass}`}
              style={{
                borderColor: '#72f09a',
                boxShadow: '0 0 18px rgba(72,224,120,0.75)',
              }}
            />
          )}
        </>
      )}
    </div>
  );
};

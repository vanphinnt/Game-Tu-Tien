import React from 'react';
import { ELEMENT_VFX_REGISTRY } from '../../../data/visualRegistry';
import {
  type ChoreographyBeat,
  type ChoreographyPhase,
  resolveCinematicHierarchyTier,
} from '../../../engine/combatAnimationDirector';
import { ElementalFormationLayer } from './ElementalFormationLayer';

/**
 * Combat VFX v2.0 — Stage Projection, Elemental Formation & Cinematic Layers
 * - Layer 1 (Projectile Layer): Pixel-crisp directional Fireball, Sword Qi, Flying Swords,
 *   Lightning Bolt, Ice Lance, Wind Blade, Poison Venom Orb, Cone Breath, Eruption, Homing Wisps.
 * - Layer 3 (Elemental Formation Layer): 11 unique elemental geometric Bagua formations.
 * - Layer 4 (Cinematic Layer): Strict 5-tier hierarchy (basic < normal < high < ultimate < boss/tribulation).
 * Strictly pointer-events-none and layered behind HUD/Floating Callouts.
 */
export const SkillProjectionVfx: React.FC<{
  beat: ChoreographyBeat | null;
  phase: ChoreographyPhase;
  minimalMode?: boolean;
}> = ({ beat, phase, minimalMode = false }) => {
  if (!beat || phase === 'idle' || phase === 'recovery') return null;

  const { vfxProfile, casterSide, targetSide, timings } = beat;
  const hierarchyTier = resolveCinematicHierarchyTier(beat);
  const el = (ELEMENT_VFX_REGISTRY[vfxProfile.element] ?? ELEMENT_VFX_REGISTRY.Vô).palette;
  const secEl = vfxProfile.secondaryElement
    ? (ELEMENT_VFX_REGISTRY[vfxProfile.secondaryElement] ?? ELEMENT_VFX_REGISTRY.Vô).palette
    : el;
  const isFromLeft = casterSide !== 'enemy';

  // Layer 4 Cinematic triggers strictly governed by 5-tier hierarchy
  const showUltimateOverlay =
    !minimalMode &&
    (hierarchyTier === 'ultimate' || hierarchyTier === 'boss_tribulation') &&
    (phase === 'charge' || phase === 'attack' || phase === 'impact');
  const showChargeCircle =
    !minimalMode &&
    (phase === 'charge' || (phase === 'attack' && hierarchyTier === 'ultimate')) &&
    (!vfxProfile.isPhysical || hierarchyTier === 'ultimate' || hierarchyTier === 'boss_tribulation');
  const showProjection = phase === 'attack' || (phase === 'impact' && !minimalMode);
  const showImpactFlash = !minimalMode && phase === 'impact' && !vfxProfile.isSupport;

  // Responsive horizontal lane boundaries aligned to side-view caster/target actor anchors
  const leftLanePct =
    casterSide === 'companion'
      ? '31%'
      : casterSide === 'enemy' && targetSide === 'companion'
        ? '29%'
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
      data-vfx-tier={hierarchyTier}
      className="pointer-events-none absolute inset-0 z-[13] overflow-hidden"
      style={timingVars}
      aria-hidden="true"
    >
      {/* LAYER 4 — Dramatic Backdrop Dim for Ultimates / Combo / Boss / Tribulation */}
      {showUltimateOverlay && (
        <div
          className="animate-cinematic-dim absolute inset-0 transition-opacity duration-200"
          style={{
            background: `radial-gradient(circle at ${isFromLeft ? '30%' : '70%'} 56%, ${el.glow} 0%, rgba(5,7,11,0.62) 62%, rgba(4,5,8,0.82) 100%)`,
          }}
        />
      )}

      {/* LAYER 3 — Distinct 11-Element Pixel Formation Circle during Charge */}
      {showChargeCircle && (
        <div
          className={`animate-spell-circle absolute top-[54%] h-32 w-32 -translate-y-1/2 sm:h-44 sm:w-44 ${chargeCircleAnchor}`}
        >
          <ElementalFormationLayer
            element={vfxProfile.element}
            secondaryElement={vfxProfile.secondaryElement}
            isCombo={vfxProfile.isCombo}
            isUltimate={vfxProfile.isUltimate}
            isPoisonFlavored={vfxProfile.isPoisonFlavored}
            className="h-full w-full"
          />
        </div>
      )}

      {/* LAYER 4 — Ultimate / Combo / Boss Phase / Tribulation Banner (compact top-stage callout) */}
      {beat.cinematic && (phase === 'charge' || phase === 'attack') && !minimalMode && (
        <div className="animate-cinematic-banner absolute inset-x-4 top-3 z-20 flex justify-center">
          <div
            className="rounded-lg border px-4 py-1 text-center backdrop-blur-sm"
            style={{
              borderColor: `${el.bright}88`,
              background: `linear-gradient(90deg, rgba(10,12,16,0.2) 0%, rgba(15,18,24,0.9) 25%, rgba(15,18,24,0.9) 75%, rgba(10,12,16,0.2) 100%)`,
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

      {/* LAYER 1 — Directional Pixel Projectiles & Weapon Motion Trails */}
      {showProjection && !vfxProfile.isSupport && (
        <>
          {/* Sword Qi / Blade Crescent Slash Wave */}
          {(vfxProfile.projectileKind === 'slash_wave' ||
            vfxProfile.family === 'slash_sword' ||
            vfxProfile.family === 'slash_blade' ||
            vfxProfile.family === 'beast_claw') && (
            <div
              className={`absolute top-[54%] h-28 w-28 sm:h-40 sm:w-40 ${targetAnchorClass} ${
                isFromLeft ? 'animate-slash-arc-right' : 'animate-slash-arc-left'
              }`}
            >
              <svg viewBox="0 0 100 100" shapeRendering="crispEdges" className="pixel-art h-full w-full">
                <path
                  d={
                    isFromLeft
                      ? 'M18,14 Q84,48 22,88 Q62,48 18,14 Z'
                      : 'M82,14 Q16,48 78,88 Q38,48 82,14 Z'
                  }
                  fill={el.bright}
                  stroke="#ffffff"
                  strokeWidth="1.8"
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
                  <svg viewBox="0 0 120 60" shapeRendering="crispEdges" className="pixel-art h-full w-full drop-shadow-[0_0_12px_rgba(255,255,255,0.65)]">
                    {[12, 28, 44].map((yy, idx) => (
                      <g key={yy} transform={isFromLeft ? undefined : 'translate(120, 0) scale(-1, 1)'}>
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

          {/* Spear Lance / Ice Crystal Lance spanning caster -> target lane */}
          {vfxProfile.projectileKind === 'spear_lance' && (
            <div className="pointer-events-none absolute top-[56%] h-12" style={laneStyle}>
              <div className={`absolute inset-0 ${isFromLeft ? 'animate-lane-travel-right' : 'animate-lane-travel-left'}`}>
                <div className={`h-12 w-36 sm:w-52 ${isFromLeft ? '' : 'ml-auto'}`}>
                  <svg viewBox="0 0 140 24" shapeRendering="crispEdges" className="pixel-art h-full w-full">
                    <g transform={isFromLeft ? undefined : 'translate(140,0) scale(-1,1)'}>
                      <rect x="0" y="10" width="108" height="4" fill={el.primary} opacity="0.82" />
                      <polygon points="94,2 140,12 94,22 106,12" fill="#ffffff" stroke={el.bright} strokeWidth="1.5" />
                      {vfxProfile.element === 'Băng' && (
                        <>
                          <polygon points="62,4 80,12 62,20 70,12" fill={el.bright} opacity="0.85" />
                          <polygon points="32,6 46,12 32,18 38,12" fill={el.primary} opacity="0.7" />
                        </>
                      )}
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
              <svg viewBox="0 0 80 80" shapeRendering="crispEdges" className="pixel-art h-full w-full">
                {vfxProfile.family === 'strike_palm' ? (
                  <circle cx="40" cy="40" r="30" fill={el.glow} stroke="#ffffff" strokeWidth="2.5" strokeDasharray="10 4" />
                ) : vfxProfile.family === 'strike_kick' ? (
                  <path d="M12,60 Q48,14 72,26" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="square" />
                ) : (
                  <>
                    <circle cx="40" cy="40" r="24" fill="none" stroke={el.bright} strokeWidth="3.5" />
                    <circle cx="40" cy="40" r="14" fill="none" stroke="#ffffff" strokeWidth="2" />
                  </>
                )}
              </svg>
            </div>
          )}

          {/* Fireball / Poison Orb / Pixel Energy Orb spanning caster -> target lane */}
          {vfxProfile.projectileKind === 'energy_orb' && (
            <div className="pointer-events-none absolute top-[54%] h-16" style={laneStyle}>
              <div className={`absolute inset-0 ${isFromLeft ? 'animate-lane-travel-right' : 'animate-lane-travel-left'}`}>
                <div className={`h-16 w-28 sm:w-36 ${isFromLeft ? '' : 'ml-auto'}`}>
                  <svg viewBox="0 0 64 32" shapeRendering="crispEdges" className="pixel-art h-full w-full" style={{ filter: `drop-shadow(0 0 12px ${el.primary})` }}>
                    <g transform={isFromLeft ? undefined : 'translate(64,0) scale(-1,1)'}>
                      {/* Trailing elemental tail */}
                      <rect x="2" y="13" width="24" height="6" fill={el.primary} opacity="0.55" />
                      <rect x="12" y="9" width="22" height="14" fill={el.primary} opacity="0.78" />
                      {/* Inner comet core */}
                      <rect x="26" y="7" width="18" height="18" fill={vfxProfile.isPoisonFlavored ? '#72f09a' : el.bright} />
                      <rect x="34" y="10" width="14" height="12" fill="#ffffff" />
                      <rect x="46" y="13" width="8" height="6" fill="#ffffff" />
                    </g>
                  </svg>
                </div>
              </div>
            </div>
          )}

          {/* Jagged Lightning Bolt / High-Energy Beam spanning caster -> target */}
          {vfxProfile.projectileKind === 'beam' && (
            vfxProfile.element === 'Lôi' ? (
              <div className="animate-beam-sweep pointer-events-none absolute top-[53%] h-16 -translate-y-1/2" style={laneStyle}>
                <svg viewBox="0 0 240 40" preserveAspectRatio="none" shapeRendering="crispEdges" className="pixel-art h-full w-full" style={{ filter: `drop-shadow(0 0 14px ${el.primary})` }}>
                  <polyline
                    points="0,20 35,10 68,28 106,8 144,30 182,12 214,22 240,18"
                    fill="none"
                    stroke={el.primary}
                    strokeWidth="8"
                  />
                  <polyline
                    points="0,20 35,10 68,28 106,8 144,30 182,12 214,22 240,18"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="3.5"
                  />
                </svg>
              </div>
            ) : (
              <div
                className="animate-beam-sweep absolute top-[53%] h-10 -translate-y-1/2 sm:h-14"
                style={{
                  ...laneStyle,
                  background: `linear-gradient(180deg, transparent 0%, ${el.primary}cc 22%, #ffffff 50%, ${el.primary}cc 78%, transparent 100%)`,
                  boxShadow: `0 0 28px ${el.primary}, 0 0 12px #ffffff`,
                }}
              />
            )
          )}

          {/* Conical Breath / Wind Blade Wave */}
          {vfxProfile.projectileKind === 'cone_wave' && (
            vfxProfile.element === 'Phong' ? (
              <div className="pointer-events-none absolute top-[50%] h-24" style={laneStyle}>
                <div className={`absolute inset-0 ${isFromLeft ? 'animate-lane-travel-right' : 'animate-lane-travel-left'}`}>
                  <div className={`h-24 w-28 sm:w-36 ${isFromLeft ? '' : 'ml-auto'}`}>
                    <svg viewBox="0 0 60 60" shapeRendering="crispEdges" className="pixel-art h-full w-full" style={{ filter: `drop-shadow(0 0 10px ${el.primary})` }}>
                      <g transform={isFromLeft ? undefined : 'translate(60,0) scale(-1,1)'}>
                        <path d="M12,6 Q52,30 14,54 Q36,30 12,6 Z" fill={el.bright} stroke="#ffffff" strokeWidth="1.5" />
                        <path d="M4,14 Q36,30 6,46 Q22,30 4,14 Z" fill={el.primary} opacity="0.72" />
                      </g>
                    </svg>
                  </div>
                </div>
              </div>
            ) : (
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
            )
          )}

          {/* Ground Eruption Beneath Target (anchored at feet ground plane) */}
          {vfxProfile.projectileKind === 'eruption' && (
            <div
              className={`animate-elem-spike absolute bottom-5 h-36 w-32 sm:h-52 sm:w-48 ${targetAnchorClass}`}
            >
              <svg viewBox="0 0 100 100" shapeRendering="crispEdges" className="pixel-art h-full w-full drop-shadow-[0_0_14px_rgba(0,0,0,0.65)]">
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
                    className={`h-4 w-12 rounded-none ${isFromLeft ? '' : 'ml-auto'}`}
                    style={{
                      background: `linear-gradient(${isFromLeft ? '90deg' : '270deg'}, transparent 0%, ${el.primary} 40%, ${el.bright} 75%, #ffffff 100%)`,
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
              <svg viewBox="0 0 100 100" shapeRendering="crispEdges" className="pixel-art h-full w-full">
                <circle cx="50" cy="50" r="44" fill="none" stroke={el.bright} strokeWidth="3" />
                <circle cx="50" cy="50" r="32" fill="none" stroke={secEl.bright} strokeWidth="2.5" strokeDasharray="6 4" />
                <path d="M50,10 A40,40 0 0,1 50,90 A20,20 0 0,0 50,50 A20,20 0 0,1 50,10 Z" fill={el.primary} opacity="0.7" />
                <path d="M50,90 A40,40 0 0,1 50,10 A20,20 0 0,0 50,50 A20,20 0 0,1 50,90 Z" fill={secEl.primary} opacity="0.7" />
              </svg>
            </div>
          )}
        </>
      )}

      {/* Atmospheric Impact Flash & Poison Venom Ring */}
      {showImpactFlash && (
        <>
          <div
            className="animate-elem-flash absolute inset-0"
            style={{
              background:
                beat.isCrit || hierarchyTier === 'ultimate' || hierarchyTier === 'boss_tribulation'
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

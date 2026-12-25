import React, { useMemo } from 'react';
import type { ElementType, Gender } from '../../types/game';
import type { AnimationSpeedMode, ChoreographyPhase } from '../../engine/combatAnimationDirector';
import {
  type CharacterEntityClass,
  type SpriteClipName,
  mapActorPoseToClip,
  resolveCharacterVisualManifest,
} from '../../data/spriteManifests';
import {
  type CreatureArchetypeId,
  type ElementPalette,
  getElementPalette,
  resolveCreatureArchetypeId,
  resolveEquipIconId,
  resolveSheetSpriteId,
} from '../../data/visualRegistry';
import {
  HD_ELEMENT_ICON_MATRICES,
  HD_ELEMENT_ICON_SIZE,
  HD_EQUIP_ICON_MATRICES,
  HD_EQUIP_ICON_SIZE,
} from './hdIconsData';
import { HybridPixelRigLayer } from './HybridPixelRig';
import { PixelLayer } from './pixelEngine';
import { SpriteSheetPlayer } from './SpriteSheetPlayer';

export { getElementPalette, type ElementPalette, type CreatureArchetypeId, type SpriteClipName };

export type SpritePose = 'idle' | 'skill' | 'hit' | 'dead';

export type SpriteAnimPose =
  | 'idle_breath'
  | 'idle_float'
  | 'charge'
  | 'attack'
  | 'dash'
  | 'slash'
  | 'cast'
  | 'hit'
  | 'knockback'
  | 'block'
  | 'dodge'
  | 'victory'
  | 'defeat';

export function getActorMotionClass(animPose: SpriteAnimPose, side: 'left' | 'right'): string {
  const isLeft = side === 'left';
  switch (animPose) {
    case 'idle_float':
      return 'animate-actor-float';
    case 'charge':
      return isLeft ? 'animate-actor-charge-right' : 'animate-actor-charge-left';
    case 'attack':
    case 'slash':
      return isLeft ? 'animate-lunge-right' : 'animate-lunge-left';
    case 'dash':
      return isLeft ? 'animate-actor-dash-right' : 'animate-actor-dash-left';
    case 'cast':
      return 'animate-actor-cast';
    case 'hit':
      return 'animate-hit-flash';
    case 'knockback':
      return isLeft ? 'animate-actor-knockback-left' : 'animate-actor-knockback-right';
    case 'block':
      return 'animate-actor-block';
    case 'dodge':
      return isLeft ? 'animate-actor-dodge-left' : 'animate-actor-dodge-right';
    case 'victory':
      return 'animate-actor-victory';
    case 'defeat':
      return 'animate-actor-defeat';
    default:
      return 'animate-idle-breath';
  }
}

/**
 * Compatibility helper returning legacy archetype short label if needed.
 */
export function resolveBeastArchetype(idOrName: string, isTribulation = false): CreatureArchetypeId {
  return resolveCreatureArchetypeId(idOrName, isTribulation);
}

const CULTIVATOR_QI_MOTES = [
  { x: '16%', y: '26%', delay: '0s', size: 4 },
  { x: '84%', y: '20%', delay: '0.45s', size: 3 },
  { x: '12%', y: '62%', delay: '0.85s', size: 3 },
  { x: '88%', y: '56%', delay: '1.15s', size: 3 },
];

export const CultivatorPixelSprite: React.FC<{
  gender: Gender;
  element: ElementType;
  hasShield?: boolean;
  pose?: SpritePose;
  animPose?: SpriteAnimPose;
  clip?: SpriteClipName;
  phase?: ChoreographyPhase;
  speedMode?: AnimationSpeedMode;
  reducedMotion?: boolean;
  isUltimate?: boolean;
  className?: string;
}> = ({
  gender,
  element,
  hasShield = false,
  pose = 'idle',
  animPose = 'idle_breath',
  clip,
  phase = 'idle',
  speedMode = 'normal',
  reducedMotion = false,
  isUltimate = false,
  className = 'h-32 w-28 sm:h-44 sm:w-40',
}) => {
  const el = getElementPalette(element);
  const spriteId = gender === 'Nữ' ? 'cultivator_female' : 'cultivator_male';
  const manifest = useMemo(
    () => resolveCharacterVisualManifest(spriteId, 'cultivator'),
    [spriteId]
  );

  const activeClip: SpriteClipName = clip ?? (
    pose === 'dead'
      ? 'death'
      : pose === 'hit'
        ? 'hit'
        : pose === 'skill' && animPose === 'idle_breath'
          ? 'attack'
          : mapActorPoseToClip(animPose, phase, { isUltimate })
  );

  const showAfterimage =
    !reducedMotion &&
    speedMode !== 'minimal' &&
    (animPose === 'dash' || animPose === 'slash' || animPose === 'dodge');

  return (
    <div
      className={`relative inline-flex items-end justify-center ${className}`}
      data-entity-class={manifest.entityClass}
      data-sprite-clip={activeClip}
    >
      {/* Ground contact shadow anchored directly beneath feet */}
      <div
        className="pointer-events-none absolute bottom-0 left-1/2 h-3.5 w-3/4 -translate-x-1/2 rounded-full bg-black/70 blur-[2px]"
        aria-hidden="true"
      />
      {/* Elemental atmospheric Qi aura */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-2 top-2 rounded-full blur-xl transition-opacity duration-200 ${
          animPose === 'charge' || animPose === 'cast' || isUltimate ? 'opacity-85 scale-110' : 'opacity-55'
        }`}
        style={{
          background: `radial-gradient(circle at 50% 56%, ${el.glow} 0%, transparent 72%)`,
        }}
        aria-hidden="true"
      />
      {/* Subtle floating spirit Qi motes */}
      {pose === 'idle' &&
        !reducedMotion &&
        CULTIVATOR_QI_MOTES.map((m, idx) => (
          <span
            key={idx}
            className="pointer-events-none absolute rounded-full animate-pixel-bob"
            style={{
              left: m.x,
              top: m.y,
              width: m.size,
              height: m.size,
              backgroundColor: idx % 2 === 0 ? el.bright : el.primary,
              boxShadow: `0 0 8px ${el.primary}`,
              animationDelay: m.delay,
            }}
            aria-hidden="true"
          />
        ))}
      {/* Behind-body Hybrid Pixel Rig layers (cloak back, hair crest) */}
      <HybridPixelRigLayer
        manifest={manifest}
        zSlot="behind"
        clip={activeClip}
        phase={phase}
        element={element}
        shouldFlip={false}
        reducedMotion={reducedMotion}
      />
      {/* Motion Afterimage Ghost during dash/slash/dodge */}
      {showAfterimage && (
        <img
          src={manifest.fallbackAsset.idle}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pixel-art animate-afterimage-left pointer-events-none absolute inset-0 z-[5] h-full w-full select-none object-contain object-bottom opacity-40 blur-[1px]"
          style={{
            filter: `drop-shadow(0 0 10px ${el.primary}) saturate(1.4)`,
          }}
        />
      )}
      <div className="relative z-10 h-full w-full">
        <SpriteSheetPlayer
          manifest={manifest}
          clip={activeClip}
          alt={`Tu sĩ ${gender} hệ ${element}`}
          shouldFlip={false}
          speedMode={speedMode}
          reducedMotion={reducedMotion}
          imgClassName={`drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)] transition-transform duration-150 ${
            pose === 'skill' || animPose === 'cast'
              ? 'scale-105'
              : pose === 'dead' || animPose === 'defeat'
                ? 'opacity-65 grayscale-[40%]'
                : ''
          }`}
        />
      </div>
      {/* Front-body Hybrid Pixel Rig layers (floating spirit sword, flowing ribbon) */}
      <HybridPixelRigLayer
        manifest={manifest}
        zSlot="front"
        clip={activeClip}
        phase={phase}
        element={element}
        shouldFlip={false}
        reducedMotion={reducedMotion}
      />
      {(hasShield || animPose === 'block') && (
        <div
          className={`pointer-events-none absolute inset-0 z-20 rounded-full border-2 ${
            animPose === 'block'
              ? 'border-[#9ed0fa] shadow-[0_0_22px_rgba(96,181,245,0.65),inset_0_0_14px_rgba(96,181,245,0.3)]'
              : 'border-[#7ee3c7]/75 shadow-[0_0_16px_rgba(79,209,176,0.45),inset_0_0_12px_rgba(79,209,176,0.22)]'
          }`}
          aria-hidden="true"
        />
      )}
    </div>
  );
};

export const CreaturePixelSprite: React.FC<{
  enemyId?: string;
  name: string;
  element: ElementType;
  entityClass?: CharacterEntityClass;
  isTribulation?: boolean;
  isHuman?: boolean;
  isBoss?: boolean;
  hasShield?: boolean;
  flipX?: boolean;
  facing?: 'left' | 'right';
  pose?: SpritePose;
  animPose?: SpriteAnimPose;
  clip?: SpriteClipName;
  phase?: ChoreographyPhase;
  speedMode?: AnimationSpeedMode;
  reducedMotion?: boolean;
  isUltimate?: boolean;
  showShadow?: boolean;
  className?: string;
}> = ({
  enemyId = '',
  name,
  element,
  entityClass,
  isTribulation = false,
  isHuman = false,
  isBoss = false,
  hasShield = false,
  flipX = false,
  facing,
  pose = 'idle',
  animPose = 'idle_breath',
  clip,
  phase = 'idle',
  speedMode = 'normal',
  reducedMotion = false,
  isUltimate = false,
  showShadow = true,
  className = 'h-28 w-28 sm:h-40 sm:w-40',
}) => {
  const sheetId = useMemo(
    () => resolveSheetSpriteId(`${enemyId} ${name}`, isTribulation, isHuman),
    [enemyId, name, isTribulation, isHuman]
  );
  const resolvedClass: CharacterEntityClass =
    entityClass ?? (isBoss || isTribulation ? 'boss' : 'monster');
  const manifest = useMemo(
    () => resolveCharacterVisualManifest(sheetId, resolvedClass),
    [sheetId, resolvedClass]
  );
  const el = getElementPalette(element);
  const activeClip: SpriteClipName = clip ?? (
    pose === 'dead'
      ? 'death'
      : pose === 'hit'
        ? 'hit'
        : pose === 'skill' && animPose === 'idle_breath'
          ? 'attack'
          : mapActorPoseToClip(animPose, phase, { isUltimate })
  );

  // Automatically orient sprite toward opponent if `facing` is provided; otherwise honor `flipX`.
  const shouldFlip = facing ? manifest.facingDirection !== facing : flipX;
  const showAfterimage =
    !reducedMotion &&
    speedMode !== 'minimal' &&
    (animPose === 'dash' || animPose === 'slash' || animPose === 'dodge');
  const trailClass = facing === 'left'
    ? (animPose === 'dodge' ? 'animate-afterimage-left' : 'animate-afterimage-right')
    : (animPose === 'dodge' ? 'animate-afterimage-right' : 'animate-afterimage-left');

  return (
    <div
      className={`relative inline-flex items-end justify-center ${className}`}
      data-entity-class={manifest.entityClass}
      data-sprite-clip={activeClip}
    >
      {showShadow && !isTribulation && (
        <div
          className={`pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full bg-black/70 blur-[2px] ${
            isBoss ? 'h-4 w-5/6' : 'h-3.5 w-3/4'
          }`}
          aria-hidden="true"
        />
      )}
      <div
        className={`pointer-events-none absolute inset-0 rounded-full blur-xl transition-opacity duration-200 ${
          isBoss || animPose === 'charge' || animPose === 'cast' || isUltimate ? 'opacity-80 scale-110' : 'opacity-55'
        }`}
        style={{ background: `radial-gradient(circle, ${el.glow} 0%, transparent 72%)` }}
        aria-hidden="true"
      />
      <HybridPixelRigLayer
        manifest={manifest}
        zSlot="behind"
        clip={activeClip}
        phase={phase}
        element={element}
        shouldFlip={shouldFlip}
        reducedMotion={reducedMotion}
      />
      {showAfterimage && (
        <div className={`${trailClass} pointer-events-none absolute inset-0 z-[5]`} aria-hidden="true">
          <img
            src={manifest.fallbackAsset.idle}
            alt=""
            draggable={false}
            className={`pixel-art h-full w-full select-none object-contain object-bottom opacity-35 blur-[1px] ${
              shouldFlip ? '-scale-x-100' : ''
            }`}
          />
        </div>
      )}
      <div className="relative z-10 h-full w-full">
        <SpriteSheetPlayer
          manifest={manifest}
          clip={activeClip}
          alt={name}
          shouldFlip={shouldFlip}
          speedMode={speedMode}
          reducedMotion={reducedMotion}
          imgClassName={`drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)] transition-transform duration-150 ${
            pose === 'skill' || animPose === 'cast'
              ? 'brightness-110'
              : pose === 'dead' || animPose === 'defeat'
                ? 'opacity-60 grayscale-[45%]'
                : ''
          }`}
        />
      </div>
      <HybridPixelRigLayer
        manifest={manifest}
        zSlot="front"
        clip={activeClip}
        phase={phase}
        element={element}
        shouldFlip={shouldFlip}
        reducedMotion={reducedMotion}
      />
      {(hasShield || animPose === 'block') && (
        <div
          className={`pointer-events-none absolute inset-0 z-20 rounded-full border-2 ${
            animPose === 'block'
              ? 'border-[#f2d99b] shadow-[0_0_22px_rgba(242,217,155,0.65),inset_0_0_12px_rgba(242,217,155,0.28)]'
              : 'border-[#f2d99b]/70 shadow-[0_0_16px_rgba(232,196,116,0.45),inset_0_0_10px_rgba(232,196,116,0.2)]'
          }`}
          aria-hidden="true"
        />
      )}
    </div>
  );
};

export const EquipmentPixelIcon: React.FC<{
  iconKey: string;
  color?: string;
  accentColor?: string;
  className?: string;
}> = ({ iconKey, color = '#d4a853', accentColor = '#fff3c4', className = 'h-7 w-7' }) => {
  const canonicalId = resolveEquipIconId(iconKey);
  const rows = HD_EQUIP_ICON_MATRICES[canonicalId];
  const palette = useMemo<Record<string, string>>(
    () => ({
      K: '#0b0a0f',
      P: color,
      p: accentColor,
      L: '#ffffff',
      G: '#f2d380',
      g: '#8f6b24',
    }),
    [color, accentColor]
  );

  return (
    <svg
      viewBox={`0 0 ${HD_EQUIP_ICON_SIZE} ${HD_EQUIP_ICON_SIZE}`}
      className={`pixel-art shrink-0 ${className}`}
      aria-hidden="true"
    >
      <PixelLayer rows={rows} palette={palette} />
    </svg>
  );
};

export const ElementPixelIcon: React.FC<{ element: ElementType; className?: string }> = ({
  element,
  className = 'h-3.5 w-3.5',
}) => {
  const el = getElementPalette(element);
  const rows = HD_ELEMENT_ICON_MATRICES[element] ?? HD_ELEMENT_ICON_MATRICES.Vô;
  const palette = useMemo<Record<string, string>>(
    () => ({
      P: el.primary,
      p: el.bright,
      W: '#ffffff',
      G: '#f2d99b',
      d: el.deep,
    }),
    [el.primary, el.bright, el.deep]
  );
  return (
    <svg
      viewBox={`0 0 ${HD_ELEMENT_ICON_SIZE} ${HD_ELEMENT_ICON_SIZE}`}
      className={`pixel-art shrink-0 ${className}`}
      aria-hidden="true"
    >
      <PixelLayer rows={rows} palette={palette} />
    </svg>
  );
};

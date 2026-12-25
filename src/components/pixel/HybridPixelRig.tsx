import React from 'react';
import {
  type CharacterVisualManifest,
  type HybridRigLayerSpec,
  type SpriteClipName,
  getFlippedAnchorPoint,
} from '../../data/spriteManifests';
import { getElementPalette } from '../../data/visualRegistry';
import type { ChoreographyPhase } from '../../engine/combatAnimationDirector';
import type { ElementType } from '../../types/game';

export interface RigPartTransform {
  translateX: number;
  translateY: number;
  rotateDeg: number;
  scale: number;
  opacity: number;
}

/**
 * Computes crisp procedural secondary-motion transform for a Hybrid Pixel Rig layer
 * given active clip, choreography phase, and horizontal facing flip.
 */
export function computeRigPartTransform(
  part: HybridRigLayerSpec,
  clip: SpriteClipName,
  phase: ChoreographyPhase,
  shouldFlip: boolean,
  isReducedMotion: boolean
): RigPartTransform {
  const dir = shouldFlip ? -1 : 1;
  if (isReducedMotion) {
    return {
      translateX: 0,
      translateY: 0,
      rotateDeg: 0,
      scale: 1,
      opacity: clip === 'death' ? 0.35 : 0.92,
    };
  }

  if (clip === 'death') {
    return {
      translateX: dir * -4,
      translateY: 14,
      rotateDeg: dir * -35,
      scale: 0.85,
      opacity: 0.35,
    };
  }

  switch (part.partId) {
    case 'weapon_sword': {
      if (clip === 'charge' || phase === 'preparation' || phase === 'charge') {
        return { translateX: dir * -10, translateY: -6, rotateDeg: dir * -28, scale: 1.08, opacity: 1 };
      }
      if (clip === 'attack' || clip === 'ultimate') {
        return { translateX: dir * 20, translateY: -2, rotateDeg: dir * 32, scale: 1.18, opacity: 1 };
      }
      if (clip === 'cast') {
        return { translateX: dir * 6, translateY: -14, rotateDeg: dir * -12, scale: 1.14, opacity: 1 };
      }
      if (clip === 'block') {
        return { translateX: dir * 12, translateY: 2, rotateDeg: dir * 68, scale: 1.06, opacity: 1 };
      }
      if (clip === 'hit' || clip === 'stagger') {
        return { translateX: dir * -12, translateY: 4, rotateDeg: dir * -40, scale: 0.94, opacity: 0.9 };
      }
      if (clip === 'victory') {
        return { translateX: dir * 4, translateY: -14, rotateDeg: 0, scale: 1.12, opacity: 1 };
      }
      return { translateX: 0, translateY: 0, rotateDeg: dir * -8, scale: 1, opacity: 0.96 };
    }

    case 'cloak_back':
    case 'sleeve_ribbon':
    case 'hair_crest': {
      if (clip === 'attack' || clip === 'move' || clip === 'ultimate') {
        return { translateX: dir * -8, translateY: -2, rotateDeg: dir * -14, scale: 1.04, opacity: 0.92 };
      }
      if (clip === 'charge' || clip === 'cast') {
        return { translateX: dir * -4, translateY: -5, rotateDeg: dir * -8, scale: 1.08, opacity: 0.96 };
      }
      if (clip === 'hit' || clip === 'stagger') {
        return { translateX: dir * 6, translateY: 3, rotateDeg: dir * 12, scale: 0.96, opacity: 0.85 };
      }
      return { translateX: 0, translateY: 0, rotateDeg: 0, scale: 1, opacity: 0.88 };
    }

    case 'boss_wings': {
      if (clip === 'charge' || clip === 'cast' || clip === 'ultimate') {
        return { translateX: 0, translateY: -8, rotateDeg: dir * -10, scale: 1.18, opacity: 1 };
      }
      if (clip === 'attack') {
        return { translateX: dir * 6, translateY: -4, rotateDeg: dir * 10, scale: 1.12, opacity: 0.98 };
      }
      return { translateX: 0, translateY: 0, rotateDeg: 0, scale: 1, opacity: 0.9 };
    }

    case 'boss_tail':
    case 'beast_tail': {
      if (clip === 'attack' || clip === 'ultimate' || clip === 'charge') {
        return { translateX: dir * -4, translateY: -4, rotateDeg: dir * 18, scale: 1.1, opacity: 1 };
      }
      return { translateX: 0, translateY: 0, rotateDeg: dir * -5, scale: 1, opacity: 0.94 };
    }

    case 'boss_aura_horns':
    case 'beast_ear_crest': {
      const boosted = clip === 'charge' || clip === 'cast' || clip === 'ultimate';
      return {
        translateX: 0,
        translateY: boosted ? -4 : 0,
        rotateDeg: 0,
        scale: boosted ? 1.2 : 1,
        opacity: boosted ? 1 : 0.82,
      };
    }

    case 'beast_claw_glint': {
      const active = clip === 'attack' || clip === 'charge' || clip === 'ultimate';
      return {
        translateX: active ? dir * 8 : 0,
        translateY: active ? -2 : 0,
        rotateDeg: active ? dir * 14 : 0,
        scale: active ? 1.15 : 0.7,
        opacity: active ? 0.95 : 0,
      };
    }

    default:
      return { translateX: 0, translateY: 0, rotateDeg: 0, scale: 1, opacity: 1 };
  }
}

export const HybridPixelRigLayer: React.FC<{
  manifest: CharacterVisualManifest;
  zSlot: 'behind' | 'front';
  clip: SpriteClipName;
  phase: ChoreographyPhase;
  element: ElementType;
  shouldFlip: boolean;
  reducedMotion?: boolean;
}> = ({
  manifest,
  zSlot,
  clip,
  phase,
  element,
  shouldFlip,
  reducedMotion = false,
}) => {
  if (!manifest.rig.enabled || manifest.rig.layers.length === 0) {
    return null;
  }

  const slotLayers = manifest.rig.layers.filter((l) => l.zSlot === zSlot);
  if (slotLayers.length === 0) return null;

  const el = getElementPalette(element);
  const facingRight = manifest.facingDirection === 'right' ? !shouldFlip : shouldFlip;

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-visible ${
        zSlot === 'behind' ? 'z-[6]' : 'z-[14]'
      }`}
      aria-hidden="true"
    >
      {slotLayers.map((layer) => {
        const anchor = getFlippedAnchorPoint(
          manifest.anchorPoints[layer.anchorKey] ?? { x: 0.5, y: 0.5 },
          shouldFlip
        );
        const tf = computeRigPartTransform(layer, clip, phase, shouldFlip, reducedMotion);
        if (tf.opacity <= 0.01) return null;

        const leftPct = Math.max(4, Math.min(96, anchor.x * 100 + (shouldFlip ? -layer.offsetX : layer.offsetX)));
        const topPct = Math.max(4, Math.min(96, anchor.y * 100 + layer.offsetY));

        return (
          <div
            key={layer.partId}
            className="pixel-art absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-150"
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              opacity: tf.opacity,
              transform: `translate(-50%, -50%) translate(${tf.translateX}px, ${tf.translateY}px) rotate(${tf.rotateDeg}deg) scale(${tf.scale})${facingRight ? '' : ' scaleX(-1)'}`,
            }}
          >
            {renderRigPartSvg(layer.partId, el, clip)}
          </div>
        );
      })}
    </div>
  );
};

function renderRigPartSvg(
  partId: HybridRigLayerSpec['partId'],
  el: ReturnType<typeof getElementPalette>,
  clip: SpriteClipName
) {
  switch (partId) {
    case 'weapon_sword':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`pixel-art h-10 w-10 sm:h-14 sm:w-14 ${clip === 'idle' ? 'animate-sword-orbit' : ''}`}
          style={{ filter: `drop-shadow(0 0 6px ${el.primary})` }}
        >
          {/* Pixel Flying Spirit Sword */}
          <rect x="17" y="2" width="3" height="3" fill="#ffffff" />
          <rect x="15" y="4" width="3" height="3" fill={el.bright} />
          <rect x="13" y="6" width="3" height="3" fill={el.bright} />
          <rect x="11" y="8" width="3" height="3" fill={el.primary} />
          <rect x="9" y="10" width="3" height="3" fill={el.primary} />
          <rect x="7" y="12" width="3" height="3" fill="#ffffff" />
          {/* Crossguard & hilt */}
          <rect x="4" y="12" width="6" height="2" fill="#f2d99b" />
          <rect x="6" y="14" width="2" height="5" fill="#d4a853" />
          <rect x="5" y="18" width="3" height="2" fill="#a87f31" />
        </svg>
      );

    case 'cloak_back':
      return (
        <svg viewBox="0 0 20 24" className="pixel-art h-10 w-8 sm:h-14 sm:w-11 animate-pixel-bob">
          <rect x="10" y="2" width="6" height="6" fill={el.deep} opacity="0.85" />
          <rect x="7" y="7" width="8" height="8" fill={el.deep} opacity="0.75" />
          <rect x="4" y="14" width="9" height="6" fill={el.primary} opacity="0.55" />
          <rect x="2" y="19" width="6" height="3" fill={el.bright} opacity="0.5" />
        </svg>
      );

    case 'sleeve_ribbon':
      return (
        <svg viewBox="0 0 18 14" className="pixel-art h-6 w-8 sm:h-8 sm:w-10 animate-pixel-bob">
          <rect x="10" y="2" width="6" height="3" fill={el.bright} opacity="0.75" />
          <rect x="5" y="5" width="7" height="3" fill={el.primary} opacity="0.7" />
          <rect x="1" y="8" width="6" height="2" fill={el.bright} opacity="0.6" />
        </svg>
      );

    case 'hair_crest':
      return (
        <svg viewBox="0 0 16 12" className="pixel-art h-5 w-6 sm:h-7 sm:w-8 animate-pixel-bob">
          <rect x="9" y="2" width="5" height="2" fill={el.bright} opacity="0.8" />
          <rect x="4" y="4" width="7" height="2" fill={el.primary} opacity="0.75" />
          <rect x="1" y="6" width="5" height="2" fill={el.deep} opacity="0.7" />
        </svg>
      );

    case 'boss_wings':
      return (
        <svg
          viewBox="0 0 28 24"
          className="pixel-art h-14 w-16 sm:h-20 sm:w-22 animate-pixel-bob"
          style={{ filter: `drop-shadow(0 0 8px ${el.glow})` }}
        >
          <rect x="16" y="4" width="8" height="3" fill={el.deep} opacity="0.82" />
          <rect x="10" y="6" width="10" height="4" fill={el.primary} opacity="0.72" />
          <rect x="4" y="8" width="12" height="4" fill={el.bright} opacity="0.65" />
          <rect x="2" y="12" width="8" height="4" fill={el.primary} opacity="0.55" />
          <rect x="6" y="16" width="10" height="3" fill={el.deep} opacity="0.5" />
        </svg>
      );

    case 'boss_tail':
    case 'beast_tail':
      return (
        <svg
          viewBox="0 0 24 18"
          className="pixel-art h-9 w-12 sm:h-12 sm:w-16 animate-pixel-bob"
          style={{ filter: `drop-shadow(0 0 6px ${el.glow})` }}
        >
          <rect x="14" y="10" width="8" height="4" fill={el.deep} opacity="0.82" />
          <rect x="8" y="7" width="8" height="4" fill={el.primary} opacity="0.78" />
          <rect x="3" y="4" width="7" height="4" fill={el.bright} opacity="0.82" />
          <rect x="1" y="2" width="4" height="3" fill="#ffffff" opacity="0.75" />
        </svg>
      );

    case 'boss_aura_horns':
    case 'beast_ear_crest':
      return (
        <svg viewBox="0 0 20 12" className="pixel-art h-5 w-9 sm:h-7 sm:w-12 animate-pixel-bob">
          <rect x="3" y="4" width="3" height="6" fill={el.bright} opacity="0.85" />
          <rect x="2" y="2" width="2" height="3" fill="#ffffff" opacity="0.8" />
          <rect x="14" y="4" width="3" height="6" fill={el.bright} opacity="0.85" />
          <rect x="16" y="2" width="2" height="3" fill="#ffffff" opacity="0.8" />
        </svg>
      );

    case 'beast_claw_glint':
      return (
        <svg viewBox="0 0 14 14" className="pixel-art h-6 w-6 sm:h-8 sm:w-8">
          <rect x="2" y="2" width="8" height="2" fill="#ffffff" />
          <rect x="4" y="6" width="8" height="2" fill={el.bright} />
          <rect x="2" y="10" width="7" height="2" fill={el.primary} />
        </svg>
      );
  }
}

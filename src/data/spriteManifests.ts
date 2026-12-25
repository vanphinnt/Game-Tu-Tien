// ============================================================================
// COMBAT VISUAL OVERHAUL v2.0 — CHARACTER VISUAL MANIFESTS & PIPELINE
// Separates asset metadata, 12-clip definitions, anatomical anchor points,
// layer ordering, and Hybrid Pixel Rig specs from UI rendering logic.
// Strictly preserves all 106 canonical IDs & fallback assets in sheetSprites.ts.
// ============================================================================

import type { ChoreographyPhase, ActorAnimPose } from '../engine/combatAnimationDirector';
import {
  SHEET_SPRITE_REGISTRY,
  type SheetSpriteId,
  type SheetSpriteMeta,
} from './sheetSprites';

export type CharacterEntityClass = 'cultivator' | 'monster' | 'boss' | 'companion';

export type SpriteClipName =
  | 'idle'
  | 'move'
  | 'attack'
  | 'cast'
  | 'charge'
  | 'hit'
  | 'block'
  | 'dodge'
  | 'stagger'
  | 'death'
  | 'victory'
  | 'ultimate';

export const ALL_SPRITE_CLIPS: readonly SpriteClipName[] = [
  'idle',
  'move',
  'attack',
  'cast',
  'charge',
  'hit',
  'block',
  'dodge',
  'stagger',
  'death',
  'victory',
  'ultimate',
];

export type SpriteAnchorPointKey =
  | 'feet'
  | 'hands'
  | 'weapon'
  | 'mouth'
  | 'projectileEmitter'
  | 'wingJoints'
  | 'tailBase';

export const ALL_ANCHOR_KEYS: readonly SpriteAnchorPointKey[] = [
  'feet',
  'hands',
  'weapon',
  'mouth',
  'projectileEmitter',
  'wingJoints',
  'tailBase',
];

export interface AnchorPoint {
  /** Normalized horizontal coordinate (0 = left edge, 1 = right edge) in natural orientation */
  x: number;
  /** Normalized vertical coordinate (0 = top edge, 1 = bottom edge) */
  y: number;
}

export interface SpriteClipSpec {
  clip: SpriteClipName;
  /** Primary sprite sheet or pose image URL */
  sheetUrl: string;
  /** Guaranteed fallback image URL from legacy 106-sprite folders */
  fallbackUrl: string;
  frameWidth: number;
  frameHeight: number;
  rows: number;
  cols: number;
  frameOrder: number[];
  frameDurationMs: number;
  loop: boolean;
  fallbackClip?: SpriteClipName;
}

export type HybridRigArchetype = 'none' | 'cultivator_sword' | 'boss_draconic' | 'boss_demon' | 'companion_fox' | 'companion_beast';

export type HybridRigPartId =
  | 'cloak_back'
  | 'hair_crest'
  | 'weapon_sword'
  | 'sleeve_ribbon'
  | 'boss_wings'
  | 'boss_tail'
  | 'boss_aura_horns'
  | 'beast_tail'
  | 'beast_ear_crest'
  | 'beast_claw_glint';

export interface HybridRigLayerSpec {
  partId: HybridRigPartId;
  zSlot: 'behind' | 'front';
  anchorKey: SpriteAnchorPointKey;
  /** Offset in % relative to actor container */
  offsetX: number;
  offsetY: number;
}

export interface HybridRigConfig {
  enabled: boolean;
  archetype: HybridRigArchetype;
  layers: HybridRigLayerSpec[];
}

export interface CharacterVisualManifest {
  manifestId: SheetSpriteId;
  entityClass: CharacterEntityClass;
  mode: 'hybrid_rig' | 'sprite_sheet' | 'legacy_fallback';
  frameWidth: number;
  frameHeight: number;
  facingDirection: 'left' | 'right';
  stageScale: number;
  layerOrder: string[];
  anchorPoints: Record<SpriteAnchorPointKey, AnchorPoint>;
  clips: Record<SpriteClipName, SpriteClipSpec>;
  rig: HybridRigConfig;
  fallbackAsset: SheetSpriteMeta;
  /** Indicates whether a dedicated multi-frame sprite sheet PNG exists yet or uses legacy pose fallback */
  usesLegacySingleFrameFallback: boolean;
}

// ============================================================================
// ANATOMY-SPECIFIC ANCHOR PRESETS (Human / Quadruped / Winged-Dragon / Floating)
// ============================================================================

const HUMAN_ANCHORS_RIGHT: Record<SpriteAnchorPointKey, AnchorPoint> = {
  feet: { x: 0.5, y: 0.96 },
  hands: { x: 0.66, y: 0.54 },
  weapon: { x: 0.78, y: 0.46 },
  mouth: { x: 0.54, y: 0.24 },
  projectileEmitter: { x: 0.84, y: 0.46 },
  wingJoints: { x: 0.42, y: 0.38 },
  tailBase: { x: 0.36, y: 0.66 },
};

const QUADRUPED_BEAST_ANCHORS_LEFT: Record<SpriteAnchorPointKey, AnchorPoint> = {
  feet: { x: 0.5, y: 0.96 },
  hands: { x: 0.26, y: 0.68 },
  weapon: { x: 0.2, y: 0.58 },
  mouth: { x: 0.16, y: 0.42 },
  projectileEmitter: { x: 0.12, y: 0.44 },
  wingJoints: { x: 0.52, y: 0.44 },
  tailBase: { x: 0.84, y: 0.58 },
};

const DRAGON_BOSS_ANCHORS_RIGHT: Record<SpriteAnchorPointKey, AnchorPoint> = {
  feet: { x: 0.5, y: 0.95 },
  hands: { x: 0.74, y: 0.56 },
  weapon: { x: 0.82, y: 0.48 },
  mouth: { x: 0.8, y: 0.32 },
  projectileEmitter: { x: 0.88, y: 0.36 },
  wingJoints: { x: 0.42, y: 0.36 },
  tailBase: { x: 0.18, y: 0.74 },
};

const FLOATING_SPIRIT_ANCHORS_RIGHT: Record<SpriteAnchorPointKey, AnchorPoint> = {
  feet: { x: 0.5, y: 0.92 },
  hands: { x: 0.72, y: 0.48 },
  weapon: { x: 0.8, y: 0.42 },
  mouth: { x: 0.54, y: 0.28 },
  projectileEmitter: { x: 0.85, y: 0.42 },
  wingJoints: { x: 0.4, y: 0.38 },
  tailBase: { x: 0.34, y: 0.7 },
};

function mirrorAnchorsX(
  anchors: Record<SpriteAnchorPointKey, AnchorPoint>
): Record<SpriteAnchorPointKey, AnchorPoint> {
  return {
    feet: { x: 1 - anchors.feet.x, y: anchors.feet.y },
    hands: { x: 1 - anchors.hands.x, y: anchors.hands.y },
    weapon: { x: 1 - anchors.weapon.x, y: anchors.weapon.y },
    mouth: { x: 1 - anchors.mouth.x, y: anchors.mouth.y },
    projectileEmitter: { x: 1 - anchors.projectileEmitter.x, y: anchors.projectileEmitter.y },
    wingJoints: { x: 1 - anchors.wingJoints.x, y: anchors.wingJoints.y },
    tailBase: { x: 1 - anchors.tailBase.x, y: anchors.tailBase.y },
  };
}

/**
 * Returns anchor point normalized (0..1) adjusted for runtime sprite horizontal flip.
 */
export function getFlippedAnchorPoint(anchor: AnchorPoint, isFlipped: boolean): AnchorPoint {
  return isFlipped ? { x: Number((1 - anchor.x).toFixed(3)), y: anchor.y } : anchor;
}

// ============================================================================
// CLIP BUILDER — MAPS 12 STANDARD CLIPS TO EXISTING ASSETS + SHEET HOOKS
// ============================================================================

const CLIP_TIMINGS: Record<
  SpriteClipName,
  { durationMs: number; loop: boolean; fallbackClip?: SpriteClipName; sourceKey: 'idle' | 'skill' | 'hit' | 'dead' }
> = {
  idle: { durationMs: 260, loop: true, sourceKey: 'idle' },
  move: { durationMs: 120, loop: true, fallbackClip: 'idle', sourceKey: 'idle' },
  attack: { durationMs: 85, loop: false, fallbackClip: 'idle', sourceKey: 'skill' },
  cast: { durationMs: 100, loop: false, fallbackClip: 'idle', sourceKey: 'skill' },
  charge: { durationMs: 130, loop: true, fallbackClip: 'idle', sourceKey: 'skill' },
  hit: { durationMs: 95, loop: false, fallbackClip: 'idle', sourceKey: 'hit' },
  block: { durationMs: 110, loop: false, fallbackClip: 'idle', sourceKey: 'idle' },
  dodge: { durationMs: 80, loop: false, fallbackClip: 'idle', sourceKey: 'idle' },
  stagger: { durationMs: 115, loop: true, fallbackClip: 'hit', sourceKey: 'hit' },
  death: { durationMs: 150, loop: false, fallbackClip: 'hit', sourceKey: 'dead' },
  victory: { durationMs: 180, loop: true, fallbackClip: 'idle', sourceKey: 'skill' },
  ultimate: { durationMs: 90, loop: false, fallbackClip: 'cast', sourceKey: 'skill' },
};

function buildStandardClips(
  meta: SheetSpriteMeta,
  frameWidth: number,
  frameHeight: number
): Record<SpriteClipName, SpriteClipSpec> {
  const resolvePoseUrl = (sourceKey: 'idle' | 'skill' | 'hit' | 'dead'): string => {
    if (sourceKey === 'skill') return meta.skill ?? meta.idle;
    if (sourceKey === 'hit') return meta.hit ?? meta.idle;
    if (sourceKey === 'dead') return meta.dead ?? meta.hit ?? meta.idle;
    return meta.idle;
  };

  const out = {} as Record<SpriteClipName, SpriteClipSpec>;
  for (const clip of ALL_SPRITE_CLIPS) {
    const cfg = CLIP_TIMINGS[clip];
    const url = resolvePoseUrl(cfg.sourceKey);
    out[clip] = {
      clip,
      sheetUrl: url,
      fallbackUrl: meta.idle,
      frameWidth,
      frameHeight,
      rows: 1,
      cols: 1,
      frameOrder: [0],
      frameDurationMs: cfg.durationMs,
      loop: cfg.loop,
      fallbackClip: cfg.fallbackClip,
    };
  }
  return out;
}

// ============================================================================
// SAMPLE HYBRID RIG CONFIGS FOR THE 4 CHARACTER ARCHETYPES
// ============================================================================

const CULTIVATOR_RIG: HybridRigConfig = {
  enabled: true,
  archetype: 'cultivator_sword',
  layers: [
    { partId: 'cloak_back', zSlot: 'behind', anchorKey: 'tailBase', offsetX: -12, offsetY: -6 },
    { partId: 'hair_crest', zSlot: 'behind', anchorKey: 'mouth', offsetX: -10, offsetY: -10 },
    { partId: 'weapon_sword', zSlot: 'front', anchorKey: 'weapon', offsetX: 8, offsetY: -6 },
    { partId: 'sleeve_ribbon', zSlot: 'front', anchorKey: 'hands', offsetX: -4, offsetY: 6 },
  ],
};

const BOSS_DRACONIC_RIG: HybridRigConfig = {
  enabled: true,
  archetype: 'boss_draconic',
  layers: [
    { partId: 'boss_wings', zSlot: 'behind', anchorKey: 'wingJoints', offsetX: -8, offsetY: -10 },
    { partId: 'boss_tail', zSlot: 'behind', anchorKey: 'tailBase', offsetX: -14, offsetY: 2 },
    { partId: 'boss_aura_horns', zSlot: 'front', anchorKey: 'mouth', offsetX: 0, offsetY: -18 },
  ],
};

const BOSS_DEMON_RIG: HybridRigConfig = {
  enabled: true,
  archetype: 'boss_demon',
  layers: [
    { partId: 'boss_wings', zSlot: 'behind', anchorKey: 'wingJoints', offsetX: -6, offsetY: -8 },
    { partId: 'cloak_back', zSlot: 'behind', anchorKey: 'tailBase', offsetX: -10, offsetY: -4 },
    { partId: 'boss_aura_horns', zSlot: 'front', anchorKey: 'mouth', offsetX: 0, offsetY: -16 },
  ],
};

const COMPANION_FOX_RIG: HybridRigConfig = {
  enabled: true,
  archetype: 'companion_fox',
  layers: [
    { partId: 'beast_tail', zSlot: 'behind', anchorKey: 'tailBase', offsetX: 12, offsetY: -4 },
    { partId: 'beast_ear_crest', zSlot: 'front', anchorKey: 'mouth', offsetX: 4, offsetY: -16 },
    { partId: 'beast_claw_glint', zSlot: 'front', anchorKey: 'hands', offsetX: -6, offsetY: -2 },
  ],
};

const COMPANION_BEAST_RIG: HybridRigConfig = {
  enabled: true,
  archetype: 'companion_beast',
  layers: [
    { partId: 'beast_tail', zSlot: 'behind', anchorKey: 'tailBase', offsetX: 10, offsetY: -2 },
    { partId: 'beast_claw_glint', zSlot: 'front', anchorKey: 'hands', offsetX: -4, offsetY: 0 },
  ],
};

const NO_RIG: HybridRigConfig = {
  enabled: false,
  archetype: 'none',
  layers: [],
};

// ============================================================================
// 4 SAMPLE CANONICAL ARCHETYPE MANIFESTS (Complete Specification Exemplars)
// 1. Cultivator: cultivator_male & cultivator_female (Human Sword Rig)
// 2. Normal Monster: sprite_wolf & bandit_dual_blade (Pure Sheet/Fallback, No Rig)
// 3. Boss: boss_fire_drake & sprite_demon (Boss Rig, Oversized Scale)
// 4. Companion: sprite_fox (Companion Beast Rig, Multi-Tail Secondary Motion)
// ============================================================================

function makeSampleManifests(): Partial<Record<SheetSpriteId, CharacterVisualManifest>> {
  const cultMale = SHEET_SPRITE_REGISTRY.cultivator_male;
  const cultFemale = SHEET_SPRITE_REGISTRY.cultivator_female;
  const wolf = SHEET_SPRITE_REGISTRY.sprite_wolf;
  const bandit = SHEET_SPRITE_REGISTRY.bandit_dual_blade;
  const drake = SHEET_SPRITE_REGISTRY.boss_fire_drake;
  const demon = SHEET_SPRITE_REGISTRY.sprite_demon;
  const fox = SHEET_SPRITE_REGISTRY.sprite_fox;

  return {
    cultivator_male: {
      manifestId: 'cultivator_male',
      entityClass: 'cultivator',
      mode: 'hybrid_rig',
      frameWidth: 260,
      frameHeight: 260,
      facingDirection: cultMale.faces,
      stageScale: 1.0,
      layerOrder: ['cloak_back', 'hair_crest', 'body_core', 'sleeve_ribbon', 'weapon_sword'],
      anchorPoints: HUMAN_ANCHORS_RIGHT,
      clips: buildStandardClips(cultMale, 260, 260),
      rig: CULTIVATOR_RIG,
      fallbackAsset: cultMale,
      usesLegacySingleFrameFallback: true,
    },
    cultivator_female: {
      manifestId: 'cultivator_female',
      entityClass: 'cultivator',
      mode: 'hybrid_rig',
      frameWidth: 260,
      frameHeight: 260,
      facingDirection: cultFemale.faces,
      stageScale: 1.0,
      layerOrder: ['cloak_back', 'hair_crest', 'body_core', 'sleeve_ribbon', 'weapon_sword'],
      anchorPoints: HUMAN_ANCHORS_RIGHT,
      clips: buildStandardClips(cultFemale, 260, 260),
      rig: CULTIVATOR_RIG,
      fallbackAsset: cultFemale,
      usesLegacySingleFrameFallback: true,
    },
    sprite_wolf: {
      manifestId: 'sprite_wolf',
      entityClass: 'monster',
      mode: 'legacy_fallback',
      frameWidth: 260,
      frameHeight: 260,
      facingDirection: wolf.faces,
      stageScale: 1.0,
      layerOrder: ['body_core'],
      anchorPoints: QUADRUPED_BEAST_ANCHORS_LEFT,
      clips: buildStandardClips(wolf, 260, 260),
      rig: NO_RIG,
      fallbackAsset: wolf,
      usesLegacySingleFrameFallback: true,
    },
    bandit_dual_blade: {
      manifestId: 'bandit_dual_blade',
      entityClass: 'monster',
      mode: 'legacy_fallback',
      frameWidth: 224,
      frameHeight: 224,
      facingDirection: bandit.faces,
      stageScale: 1.0,
      layerOrder: ['body_core'],
      anchorPoints: HUMAN_ANCHORS_RIGHT,
      clips: buildStandardClips(bandit, 224, 224),
      rig: NO_RIG,
      fallbackAsset: bandit,
      usesLegacySingleFrameFallback: true,
    },
    boss_fire_drake: {
      manifestId: 'boss_fire_drake',
      entityClass: 'boss',
      mode: 'hybrid_rig',
      frameWidth: 224,
      frameHeight: 224,
      facingDirection: drake.faces,
      stageScale: 1.18,
      layerOrder: ['boss_wings', 'boss_tail', 'body_core', 'boss_aura_horns'],
      anchorPoints: DRAGON_BOSS_ANCHORS_RIGHT,
      clips: buildStandardClips(drake, 224, 224),
      rig: BOSS_DRACONIC_RIG,
      fallbackAsset: drake,
      usesLegacySingleFrameFallback: true,
    },
    sprite_demon: {
      manifestId: 'sprite_demon',
      entityClass: 'boss',
      mode: 'hybrid_rig',
      frameWidth: 260,
      frameHeight: 260,
      facingDirection: demon.faces,
      stageScale: 1.15,
      layerOrder: ['boss_wings', 'cloak_back', 'body_core', 'boss_aura_horns'],
      anchorPoints: HUMAN_ANCHORS_RIGHT,
      clips: buildStandardClips(demon, 260, 260),
      rig: BOSS_DEMON_RIG,
      fallbackAsset: demon,
      usesLegacySingleFrameFallback: true,
    },
    sprite_fox: {
      manifestId: 'sprite_fox',
      entityClass: 'companion',
      mode: 'hybrid_rig',
      frameWidth: 260,
      frameHeight: 260,
      facingDirection: fox.faces,
      stageScale: 0.74,
      layerOrder: ['beast_tail', 'body_core', 'beast_ear_crest', 'beast_claw_glint'],
      anchorPoints: QUADRUPED_BEAST_ANCHORS_LEFT,
      clips: buildStandardClips(fox, 260, 260),
      rig: COMPANION_FOX_RIG,
      fallbackAsset: fox,
      usesLegacySingleFrameFallback: true,
    },
  };
}

export const SAMPLE_CHARACTER_MANIFESTS = makeSampleManifests();

function inferAnchorsForSprite(meta: SheetSpriteMeta): Record<SpriteAnchorPointKey, AnchorPoint> {
  if (meta.race === 'nhan_toc') {
    return meta.faces === 'left' ? mirrorAnchorsX(HUMAN_ANCHORS_RIGHT) : HUMAN_ANCHORS_RIGHT;
  }
  if (meta.race === 'long_toc') {
    return meta.faces === 'left' ? mirrorAnchorsX(DRAGON_BOSS_ANCHORS_RIGHT) : DRAGON_BOSS_ANCHORS_RIGHT;
  }
  if (meta.race === 'tien_linh' || meta.race === 'hon_the') {
    return meta.faces === 'left' ? mirrorAnchorsX(FLOATING_SPIRIT_ANCHORS_RIGHT) : FLOATING_SPIRIT_ANCHORS_RIGHT;
  }
  // Beasts / Insects / Aquatic / Demon creatures
  return meta.faces === 'right' ? mirrorAnchorsX(QUADRUPED_BEAST_ANCHORS_LEFT) : QUADRUPED_BEAST_ANCHORS_LEFT;
}

function inferRigForEntity(meta: SheetSpriteMeta, entityClass: CharacterEntityClass): HybridRigConfig {
  if (entityClass === 'cultivator') {
    return CULTIVATOR_RIG;
  }
  if (entityClass === 'boss') {
    if (meta.race === 'long_toc' || meta.species === 'ung_dieu' || meta.species === 'bang_phuong') {
      return BOSS_DRACONIC_RIG;
    }
    if (meta.race === 'ma_toc' || meta.race === 'tien_linh' || meta.race === 'hon_the') {
      return BOSS_DEMON_RIG;
    }
    return NO_RIG;
  }
  if (entityClass === 'companion') {
    if (meta.species === 'ho_ly') return COMPANION_FOX_RIG;
    if (meta.race === 'yeu_thu' || meta.race === 'long_toc') return COMPANION_BEAST_RIG;
    return NO_RIG;
  }
  return NO_RIG;
}

/**
 * Resolves full CharacterVisualManifest for ANY of the 106 sprites in SHEET_SPRITE_REGISTRY.
 * Honors explicit role classification (`cultivator` | `monster` | `boss` | `companion`),
 * provides exact sample manifests when matched, and seamlessly falls back for legacy assets.
 */
export function resolveCharacterVisualManifest(
  spriteId: SheetSpriteId,
  entityClass: CharacterEntityClass
): CharacterVisualManifest {
  const sample = SAMPLE_CHARACTER_MANIFESTS[spriteId];
  if (sample && sample.entityClass === entityClass) {
    return sample;
  }

  const meta = SHEET_SPRITE_REGISTRY[spriteId] ?? SHEET_SPRITE_REGISTRY.sprite_demon;
  const frameWidth = 256;
  const frameHeight = 256;
  const rig = inferRigForEntity(meta, entityClass);
  const stageScale =
    entityClass === 'boss' ? 1.16 : entityClass === 'companion' ? 0.74 : 1.0;

  return {
    manifestId: meta.id,
    entityClass,
    mode: rig.enabled ? 'hybrid_rig' : 'legacy_fallback',
    frameWidth,
    frameHeight,
    facingDirection: meta.faces,
    stageScale,
    layerOrder: rig.enabled
      ? [
          ...rig.layers.filter((l) => l.zSlot === 'behind').map((l) => l.partId),
          'body_core',
          ...rig.layers.filter((l) => l.zSlot === 'front').map((l) => l.partId),
        ]
      : ['body_core'],
    anchorPoints: inferAnchorsForSprite(meta),
    clips: buildStandardClips(meta, frameWidth, frameHeight),
    rig,
    fallbackAsset: meta,
    usesLegacySingleFrameFallback: true,
  };
}

/**
 * Maps active ActorAnimPose + ChoreographyPhase + Ultimate state cleanly to one of 12 SpriteClipName values.
 */
export function mapActorPoseToClip(
  animPose: ActorAnimPose,
  phase: ChoreographyPhase,
  options?: {
    isUltimate?: boolean;
    isMoving?: boolean;
    isStaggered?: boolean;
  }
): SpriteClipName {
  if (animPose === 'defeat') return 'death';
  if (animPose === 'victory') return 'victory';
  if (animPose === 'dodge') return 'dodge';
  if (animPose === 'block') return 'block';
  if (animPose === 'knockback') return options?.isStaggered ? 'stagger' : 'hit';
  if (animPose === 'hit') return 'hit';
  if (animPose === 'charge') return 'charge';
  if (animPose === 'cast') return options?.isUltimate ? 'ultimate' : 'cast';
  if (animPose === 'slash' || animPose === 'attack') {
    return options?.isUltimate ? 'ultimate' : 'attack';
  }
  if (animPose === 'dash') {
    return phase === 'preparation' ? 'move' : 'attack';
  }
  if (options?.isMoving) return 'move';
  return 'idle';
}

import React from 'react';
import type { AnimationSpeedMode, ChoreographyPhase } from '../engine/combatAnimationDirector';
import type { ElementType, Gender } from '../types/game';
import {
  CreaturePixelSprite,
  CultivatorPixelSprite,
  type SpriteAnimPose,
  type SpriteClipName,
  type SpritePose,
  getActorMotionClass,
  getElementPalette,
} from './pixel';

export { getElementColor, getActorMotionClass, type SpriteAnimPose, type SpriteClipName };

function getElementColor(el: ElementType): string {
  return getElementPalette(el).primary;
}

export interface CultivatorRendererProps {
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
}

/**
 * Specialized Cultivator Renderer (Player & Human Cultivators).
 * Uses Hybrid Pixel Rig (flying spirit sword, Daoist ribbon, hair crest, cloak).
 */
export const CultivatorRenderer: React.FC<CultivatorRendererProps> = ({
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
  className = 'w-28 h-32',
}) => {
  return (
    <CultivatorPixelSprite
      gender={gender}
      element={element}
      hasShield={hasShield}
      pose={pose}
      animPose={animPose}
      clip={clip}
      phase={phase}
      speedMode={speedMode}
      reducedMotion={reducedMotion}
      isUltimate={isUltimate}
      className={className}
    />
  );
};

export interface CreatureRendererProps {
  enemyId?: string;
  name: string;
  element: ElementType;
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
}

/**
 * Specialized Normal Monster Renderer (pure sprite sheet / legacy pose playback, no mismatched human rig).
 */
export const MonsterRenderer: React.FC<CreatureRendererProps> = ({
  enemyId = '',
  name,
  element,
  isTribulation = false,
  isHuman = false,
  hasShield = false,
  flipX = false,
  facing = 'left',
  pose = 'idle',
  animPose = 'idle_breath',
  clip,
  phase = 'idle',
  speedMode = 'normal',
  reducedMotion = false,
  isUltimate = false,
  showShadow = true,
  className = 'w-28 h-32',
}) => {
  return (
    <CreaturePixelSprite
      enemyId={enemyId}
      name={name}
      element={element}
      entityClass="monster"
      isTribulation={isTribulation}
      isHuman={isHuman}
      isBoss={false}
      hasShield={hasShield}
      flipX={flipX}
      facing={facing}
      pose={pose}
      animPose={animPose}
      clip={clip}
      phase={phase}
      speedMode={speedMode}
      reducedMotion={reducedMotion}
      isUltimate={isUltimate}
      showShadow={showShadow}
      className={className}
    />
  );
};

/**
 * Specialized Boss & Tribulation Renderer (oversized presence, wing/tail/horn rig, multi-phase aura).
 */
export const BossRenderer: React.FC<CreatureRendererProps> = ({
  enemyId = '',
  name,
  element,
  isTribulation = false,
  isHuman = false,
  hasShield = false,
  flipX = false,
  facing = 'left',
  pose = 'idle',
  animPose = 'idle_breath',
  clip,
  phase = 'idle',
  speedMode = 'normal',
  reducedMotion = false,
  isUltimate = false,
  showShadow = true,
  className = 'w-36 h-40',
}) => {
  return (
    <CreaturePixelSprite
      enemyId={enemyId}
      name={name}
      element={element}
      entityClass="boss"
      isTribulation={isTribulation}
      isHuman={isHuman}
      isBoss
      hasShield={hasShield}
      flipX={flipX}
      facing={facing}
      pose={pose}
      animPose={animPose}
      clip={clip}
      phase={phase}
      speedMode={speedMode}
      reducedMotion={reducedMotion}
      isUltimate={isUltimate}
      showShadow={showShadow}
      className={className}
    />
  );
};

/**
 * Specialized Companion Spirit Beast Renderer (compact proportion, beast-only tail/ear/claw rig).
 */
export const CompanionRenderer: React.FC<CreatureRendererProps> = ({
  enemyId = '',
  name,
  element,
  hasShield = false,
  flipX = false,
  facing = 'right',
  pose = 'idle',
  animPose = 'idle_breath',
  clip,
  phase = 'idle',
  speedMode = 'normal',
  reducedMotion = false,
  isUltimate = false,
  showShadow = true,
  className = 'w-20 h-24',
}) => {
  return (
    <CreaturePixelSprite
      enemyId={enemyId}
      name={name}
      element={element}
      entityClass="companion"
      isTribulation={false}
      isHuman={false}
      isBoss={false}
      hasShield={hasShield}
      flipX={flipX}
      facing={facing}
      pose={pose}
      animPose={animPose}
      clip={clip}
      phase={phase}
      speedMode={speedMode}
      reducedMotion={reducedMotion}
      isUltimate={isUltimate}
      showShadow={showShadow}
      className={className}
    />
  );
};

/**
 * Backward-compatible alias for CultivatorSprite.
 */
export const CultivatorSprite: React.FC<CultivatorRendererProps> = (props) => (
  <CultivatorRenderer {...props} />
);

/**
 * Backward-compatible alias routing automatically between MonsterRenderer & BossRenderer.
 */
export const EnemySprite: React.FC<CreatureRendererProps> = (props) =>
  props.isBoss || props.isTribulation ? <BossRenderer {...props} /> : <MonsterRenderer {...props} />;

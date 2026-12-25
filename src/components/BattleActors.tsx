import React from 'react';
import type { ElementType, Gender } from '../types/game';
import {
  CreaturePixelSprite,
  CultivatorPixelSprite,
  type SpriteAnimPose,
  type SpritePose,
  getActorMotionClass,
  getElementPalette,
} from './pixel';

export { getElementColor, getActorMotionClass, type SpriteAnimPose };

function getElementColor(el: ElementType): string {
  return getElementPalette(el).primary;
}

/**
 * High-detail Xianxia Sprite Cultivator (Thanh Loan Kiếm Nữ / Kiếm Tu Nam) with dynamic poses.
 */
export const CultivatorSprite: React.FC<{
  gender: Gender;
  element: ElementType;
  hasShield?: boolean;
  pose?: SpritePose;
  animPose?: SpriteAnimPose;
  className?: string;
}> = ({ gender, element, hasShield = false, pose = 'idle', animPose = 'idle_breath', className = 'w-28 h-32' }) => {
  return (
    <CultivatorPixelSprite
      gender={gender}
      element={element}
      hasShield={hasShield}
      pose={pose}
      animPose={animPose}
      className={className}
    />
  );
};

/**
 * High-detail Xianxia Sprite Enemy / Beast / Boss / Tribulation Avatar with dynamic poses & auto-facing.
 */
export const EnemySprite: React.FC<{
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
  showShadow?: boolean;
  className?: string;
}> = ({
  enemyId = '',
  name,
  element,
  isTribulation = false,
  isHuman = false,
  isBoss = false,
  hasShield = false,
  flipX = false,
  facing = 'left',
  pose = 'idle',
  animPose = 'idle_breath',
  showShadow = true,
  className = 'w-28 h-32',
}) => {
  return (
    <CreaturePixelSprite
      enemyId={enemyId}
      name={name}
      element={element}
      isTribulation={isTribulation}
      isHuman={isHuman}
      isBoss={isBoss}
      hasShield={hasShield}
      flipX={flipX}
      facing={facing}
      pose={pose}
      animPose={animPose}
      showShadow={showShadow}
      className={className}
    />
  );
};

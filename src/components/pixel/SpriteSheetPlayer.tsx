import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  CharacterVisualManifest,
  SpriteClipName,
  SpriteClipSpec,
} from '../../data/spriteManifests';
import type { AnimationSpeedMode } from '../../engine/combatAnimationDirector';

export interface ClipFrameMetrics {
  frameIndex: number;
  sheetSlot: number;
  col: number;
  row: number;
  bgPosX: string;
  bgPosY: string;
  bgSizeX: string;
  bgSizeY: string;
  isMultiFrame: boolean;
  finished: boolean;
}

/**
 * Resolves the effective SpriteClipSpec with fallbackClip support.
 */
export function resolveActiveClipSpec(
  manifest: CharacterVisualManifest,
  clipName: SpriteClipName
): SpriteClipSpec {
  const direct = manifest.clips[clipName];
  if (direct) return direct;
  return manifest.clips.idle;
}

/**
 * Pure frame stepping calculation for SpriteSheetPlayer.
 * Supports single-frame poses (rows=1, cols=1) AND multi-frame sprite sheets (rows*cols > 1),
 * non-loop clamping (death/attack/hit stops on final frame), and speed scaling.
 */
export function getClipFrameMetrics(
  spec: SpriteClipSpec,
  elapsedMs: number,
  speedMode: AnimationSpeedMode = 'normal',
  reducedMotion = false
): ClipFrameMetrics {
  const cols = Math.max(1, spec.cols);
  const rows = Math.max(1, spec.rows);
  const order = spec.frameOrder.length > 0 ? spec.frameOrder : [0];
  const isMultiFrame = cols * rows > 1 && order.length > 1;

  if (!isMultiFrame || reducedMotion) {
    const slot = order[0] ?? 0;
    const col = slot % cols;
    const row = Math.floor(slot / cols);
    return {
      frameIndex: 0,
      sheetSlot: slot,
      col,
      row,
      bgPosX: cols > 1 ? `${(col / (cols - 1)) * 100}%` : '50%',
      bgPosY: rows > 1 ? `${(row / (rows - 1)) * 100}%` : '100%',
      bgSizeX: `${cols * 100}%`,
      bgSizeY: `${rows * 100}%`,
      isMultiFrame,
      finished: !spec.loop,
    };
  }

  const speedMult = speedMode === 'minimal' ? 2.2 : speedMode === 'fast' ? 1.55 : 1.0;
  const effDur = Math.max(30, spec.frameDurationMs / speedMult);
  const rawStep = Math.floor(Math.max(0, elapsedMs) / effDur);
  const frameIndex = spec.loop
    ? rawStep % order.length
    : Math.min(order.length - 1, rawStep);
  const finished = !spec.loop && rawStep >= order.length - 1;
  const sheetSlot = order[frameIndex] ?? 0;
  const col = sheetSlot % cols;
  const row = Math.floor(sheetSlot / cols);

  return {
    frameIndex,
    sheetSlot,
    col,
    row,
    bgPosX: cols > 1 ? `${(col / (cols - 1)) * 100}%` : '50%',
    bgPosY: rows > 1 ? `${(row / (rows - 1)) * 100}%` : '100%',
    bgSizeX: `${cols * 100}%`,
    bgSizeY: `${rows * 100}%`,
    isMultiFrame: true,
    finished,
  };
}

export const SpriteSheetPlayer: React.FC<{
  manifest: CharacterVisualManifest;
  clip: SpriteClipName;
  alt: string;
  shouldFlip: boolean;
  speedMode?: AnimationSpeedMode;
  reducedMotion?: boolean;
  className?: string;
  imgClassName?: string;
}> = ({
  manifest,
  clip,
  alt,
  shouldFlip,
  speedMode = 'normal',
  reducedMotion = false,
  className = 'h-full w-full',
  imgClassName = '',
}) => {
  const spec = useMemo(() => resolveActiveClipSpec(manifest, clip), [manifest, clip]);
  const isMultiFrame = spec.cols * spec.rows > 1 && spec.frameOrder.length > 1;

  const [fallbackLevel, setFallbackLevel] = useState<0 | 1 | 2>(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const timerRef = useRef<number | null>(null);
  const startTsRef = useRef<number>(0);

  useEffect(() => {
    setFallbackLevel(0);
    setElapsedMs(0);
  }, [spec.sheetUrl, clip, manifest.manifestId]);

  useEffect(() => {
    if (!isMultiFrame || reducedMotion || fallbackLevel > 0) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    const speedMult = speedMode === 'minimal' ? 2.2 : speedMode === 'fast' ? 1.55 : 1.0;
    const tickMs = Math.max(30, Math.round(spec.frameDurationMs / speedMult));
    startTsRef.current = performance.now();

    timerRef.current = window.setInterval(() => {
      const nextElapsed = performance.now() - startTsRef.current;
      setElapsedMs(nextElapsed);
      if (!spec.loop) {
        const total = spec.frameOrder.length * tickMs;
        if (nextElapsed >= total && timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
      }
    }, tickMs);

    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isMultiFrame, reducedMotion, fallbackLevel, speedMode, spec]);

  const metrics = useMemo(
    () => getClipFrameMetrics(spec, elapsedMs, speedMode, reducedMotion),
    [spec, elapsedMs, speedMode, reducedMotion]
  );

  const activeUrl =
    fallbackLevel === 0
      ? spec.sheetUrl
      : fallbackLevel === 1
        ? spec.fallbackUrl
        : manifest.fallbackAsset.idle;

  const handleImgError = () => {
    setFallbackLevel((lvl) => (lvl < 2 ? ((lvl + 1) as 1 | 2) : 2));
  };

  if (isMultiFrame && fallbackLevel === 0 && !reducedMotion) {
    return (
      <div className={`relative select-none ${className}`}>
        {/* Invisible probe to trigger clean fallback if multi-frame sheet asset is missing */}
        <img
          src={activeUrl}
          alt=""
          aria-hidden="true"
          className="hidden"
          onError={handleImgError}
        />
        <div
          role="img"
          aria-label={alt}
          className={`pixel-art h-full w-full bg-no-repeat ${shouldFlip ? '-scale-x-100' : ''} ${imgClassName}`}
          style={{
            backgroundImage: `url(${activeUrl})`,
            backgroundSize: `${metrics.bgSizeX} ${metrics.bgSizeY}`,
            backgroundPosition: `${metrics.bgPosX} ${metrics.bgPosY}`,
          }}
        />
      </div>
    );
  }

  return (
    <img
      src={activeUrl}
      alt={alt}
      draggable={false}
      onError={handleImgError}
      className={`pixel-art h-full w-full select-none object-contain object-bottom ${
        shouldFlip ? '-scale-x-100' : ''
      } ${imgClassName} ${className}`}
    />
  );
};

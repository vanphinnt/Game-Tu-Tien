import React, { useEffect, useRef } from 'react';
import {
  ELEMENT_SIGNATURE_PROFILES,
  ELEMENT_VFX_REGISTRY,
} from '../../../data/visualRegistry';
import type { ElementType } from '../../../types/game';

export interface CanvasBurstTrigger {
  key: number;
  side: 'player' | 'enemy' | 'center' | 'companion';
  element: ElementType;
  mode: 'charge' | 'trail' | 'impact' | 'support' | 'ultimate';
  density: 'low' | 'medium' | 'high' | 'extreme';
  isCrit?: boolean;
  isPoison?: boolean;
  isAoe?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  glow: string;
  shape: string;
  rot: number;
  vRot: number;
  gravity: number;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

const MAX_PARTICLES = 150;

export const CombatParticleCanvas: React.FC<{
  burst: CanvasBurstTrigger | null;
  reducedMotion?: boolean;
  speedMode?: 'normal' | 'fast' | 'minimal';
}> = React.memo(({ burst, reducedMotion = false, speedMode = 'normal' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const wavesRef = useRef<Shockwave[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);
  const lastBurstKeyRef = useRef<number>(0);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const speedModeRef = useRef<'normal' | 'fast' | 'minimal'>(speedMode);
  reducedMotionRef.current = reducedMotion;
  speedModeRef.current = speedMode;

  // Resize canvas crisply to battle stage bounds
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const syncSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (w > 0 && h > 0) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    syncSize();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      ro = new ResizeObserver(syncSize);
      ro.observe(canvas.parentElement);
    } else {
      window.addEventListener('resize', syncSize);
    }
    return () => {
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', syncSize);
    };
  }, []);

  // Spawn particles + shockwaves only when a new burst.key arrives
  useEffect(() => {
    if (!burst || burst.key <= 0 || burst.key === lastBurstKeyRef.current) return;
    lastBurstKeyRef.current = burst.key;
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;

    const w = parent.clientWidth || 640;
    const h = parent.clientHeight || 360;
    const meta = ELEMENT_VFX_REGISTRY[burst.element] ?? ELEMENT_VFX_REGISTRY.Vô;
    const sig = ELEMENT_SIGNATURE_PROFILES[burst.element] ?? ELEMENT_SIGNATURE_PROFILES.Vô;

    const originX =
      burst.side === 'player'
        ? w * 0.2
        : burst.side === 'companion'
          ? w * 0.34
          : burst.side === 'enemy'
            ? w * 0.8
            : w * 0.5;
    const originY = burst.mode === 'support' ? h * 0.68 : h * 0.58;

    const baseCount =
      burst.density === 'extreme'
        ? 38
        : burst.density === 'high'
          ? 24
          : burst.density === 'medium'
            ? 15
            : 9;
    const count =
      reducedMotionRef.current || speedModeRef.current === 'minimal'
        ? Math.max(5, Math.round(baseCount * 0.38))
        : baseCount;

    const pool = particlesRef.current;
    for (let i = 0; i < count; i += 1) {
      if (pool.length >= MAX_PARTICLES) pool.shift();
      const angle =
        burst.mode === 'support'
          ? -Math.PI / 2 + (Math.random() - 0.5) * 1.1
          : burst.mode === 'trail'
            ? (burst.side === 'enemy' ? Math.PI : 0) + (Math.random() - 0.5) * 0.45
            : Math.random() * Math.PI * 2;
      const speed =
        burst.mode === 'charge'
          ? -(35 + Math.random() * 55)
          : burst.mode === 'support'
            ? 55 + Math.random() * 95
            : (burst.isCrit || burst.mode === 'ultimate' ? 140 : 95) + Math.random() * 170;

      const usePoisonColor = burst.isPoison && i % 3 === 0;
      const color = usePoisonColor
        ? '#7ef29a'
        : i % 4 === 0
          ? '#ffffff'
          : i % 2 === 0
            ? meta.palette.bright
            : meta.palette.primary;

      const aoeSpreadX = burst.isAoe && (burst.mode === 'impact' || burst.mode === 'ultimate') ? (Math.random() - 0.65) * w * 0.16 : 0;
      const aoeSpreadY = burst.isAoe && (burst.mode === 'impact' || burst.mode === 'ultimate') ? (Math.random() - 0.7) * h * 0.22 : 0;
      const px =
        burst.mode === 'charge'
          ? originX + Math.cos(angle) * (40 + Math.random() * 45)
          : originX + aoeSpreadX + (Math.random() - 0.5) * 26;
      const py =
        burst.mode === 'charge'
          ? originY + Math.sin(angle) * (40 + Math.random() * 45)
          : originY + aoeSpreadY + (Math.random() - 0.5) * 30;

      pool.push({
        x: px,
        y: py,
        vx: burst.mode === 'charge' ? ((originX - px) * 2.1) : Math.cos(angle) * speed,
        vy: burst.mode === 'charge' ? ((originY - py) * 2.1) : Math.sin(angle) * speed,
        size: (burst.isCrit || burst.mode === 'ultimate' ? 4.2 : 3.0) + Math.random() * 4.2,
        life: 0,
        maxLife: burst.mode === 'support' ? 0.65 + Math.random() * 0.25 : 0.38 + Math.random() * 0.28,
        color,
        glow: usePoisonColor ? '#32c766' : meta.palette.primary,
        shape: usePoisonColor ? 'droplet' : sig.particleShape,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
        gravity: burst.mode === 'impact' && (sig.particleShape === 'stone' || sig.particleShape === 'ember') ? 220 : burst.mode === 'support' ? -55 : 35,
      });
    }

    if (burst.mode === 'impact' || burst.mode === 'ultimate') {
      wavesRef.current.push({
        x: originX,
        y: originY,
        r: 12,
        maxR: burst.isCrit || burst.mode === 'ultimate' ? 145 : 95,
        life: 0,
        maxLife: burst.mode === 'ultimate' ? 0.46 : 0.34,
        color: burst.isCrit ? '#ffe88a' : meta.palette.bright,
        lineWidth: burst.isCrit || burst.mode === 'ultimate' ? 3.5 : 2.2,
      });
      if (burst.isCrit || burst.mode === 'ultimate') {
        wavesRef.current.push({
          x: originX,
          y: originY,
          r: 6,
          maxR: 112,
          life: 0,
          maxLife: 0.4,
          color: '#ffffff',
          lineWidth: 1.8,
        });
      }
    }

    // Start rAF loop only while particles/waves are live
    if (rafRef.current === null) {
      lastTsRef.current = performance.now();
      const tick = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.008, (now - lastTsRef.current) / 1000));
        lastTsRef.current = now;

        const c = canvasRef.current;
        const ctx = c?.getContext('2d');
        const pEl = c?.parentElement;
        if (!c || !ctx || !pEl) {
          rafRef.current = null;
          return;
        }

        const cw = pEl.clientWidth || 640;
        const ch = pEl.clientHeight || 360;
        ctx.clearRect(0, 0, cw, ch);

        // Update & draw shockwaves
        const nextWaves: Shockwave[] = [];
        for (const wv of wavesRef.current) {
          wv.life += dt;
          if (wv.life >= wv.maxLife) continue;
          const t = wv.life / wv.maxLife;
          const ease = 1 - Math.pow(1 - t, 3);
          const curR = wv.r + (wv.maxR - wv.r) * ease;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - t);
          ctx.strokeStyle = wv.color;
          ctx.lineWidth = Math.max(0.8, wv.lineWidth * (1 - t * 0.65));
          ctx.beginPath();
          ctx.arc(wv.x, wv.y, curR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          nextWaves.push(wv);
        }
        wavesRef.current = nextWaves;

        // Update & draw particles (with side-view ground plane bounce for heavy debris)
        const groundY = ch * 0.88;
        const nextParts: Particle[] = [];
        for (const pt of particlesRef.current) {
          pt.life += dt;
          if (pt.life >= pt.maxLife) continue;
          const t = pt.life / pt.maxLife;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += pt.gravity * dt;
          if (pt.y > groundY && pt.gravity > 100) {
            pt.y = groundY;
            pt.vy = -Math.abs(pt.vy) * 0.42;
            pt.vx *= 0.72;
          }
          pt.vx *= 0.96;
          pt.rot += pt.vRot * dt;

          const alpha = Math.max(0, 1 - Math.pow(t, 1.6));
          const sz = Math.max(1.5, Math.round(pt.size * (1 - t * 0.55)));
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(Math.round(pt.x), Math.round(pt.y));
          ctx.rotate(pt.rot);
          ctx.fillStyle = pt.color;
          ctx.shadowColor = pt.glow;
          ctx.shadowBlur = 6;

          if (pt.shape === 'shard' || pt.shape === 'crystal' || pt.shape === 'ray') {
            ctx.beginPath();
            ctx.moveTo(0, -sz * 1.4);
            ctx.lineTo(sz * 0.7, 0);
            ctx.lineTo(0, sz * 1.4);
            ctx.lineTo(-sz * 0.7, 0);
            ctx.closePath();
            ctx.fill();
          } else if (pt.shape === 'spark' || pt.shape === 'crescent') {
            ctx.fillRect(-sz * 1.3, -sz * 0.35, sz * 2.6, sz * 0.7);
          } else if (pt.shape === 'leaf') {
            ctx.beginPath();
            ctx.ellipse(0, 0, sz * 1.15, sz * 0.55, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (pt.shape === 'stone') {
            ctx.fillRect(-sz * 0.75, -sz * 0.75, sz * 1.5, sz * 1.5);
          } else {
            ctx.fillRect(-sz * 0.65, -sz * 0.65, sz * 1.3, sz * 1.3);
          }
          ctx.restore();
          nextParts.push(pt);
        }
        particlesRef.current = nextParts;

        if (particlesRef.current.length > 0 || wavesRef.current.length > 0) {
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, cw, ch);
          rafRef.current = null;
        }
      };
      rafRef.current = window.requestAnimationFrame(tick);
    }
  }, [burst]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      particlesRef.current = [];
      wavesRef.current = [];
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[18] h-full w-full"
    />
  );
});

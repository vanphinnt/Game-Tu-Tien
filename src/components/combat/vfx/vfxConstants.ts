export type QiParticleShape = 'orb' | 'diamond' | 'spark';

export interface VfxParticleSpec {
  x: string;
  y: string;
  dx: string;
  dy: string;
  delay: string;
  size: number;
  bright?: boolean;
  shape?: QiParticleShape;
}

export interface AmbientMoteSpec {
  left: string;
  bottom: string;
  size: number;
  duration: string;
  delay: string;
  driftX: string;
  driftY: string;
  side: 'player' | 'enemy' | 'neutral';
  shape: QiParticleShape;
}

export interface TrailParticleSpec {
  offsetX: number;
  offsetY: number;
  size: number;
  delay: string;
  bright?: boolean;
  shape: QiParticleShape;
}

export interface AuraParticleSpec {
  x: string;
  y: string;
  riseY: string;
  driftX: string;
  size: number;
  delay: string;
  duration: string;
  bright?: boolean;
  shape: QiParticleShape;
}

/** 20 layered radial spirit-qi impact particles (mixed orbs, diamond shards & pixel sparks) */
export const HD_BURST_PARTICLES: VfxParticleSpec[] = [
  { x: '48%', y: '50%', dx: '-68px', dy: '-54px', delay: '0ms', size: 7, bright: true, shape: 'diamond' },
  { x: '52%', y: '48%', dx: '72px', dy: '-50px', delay: '16ms', size: 6, shape: 'orb' },
  { x: '50%', y: '54%', dx: '-56px', dy: '44px', delay: '28ms', size: 6, shape: 'diamond' },
  { x: '50%', y: '50%', dx: '60px', dy: '42px', delay: '14ms', size: 7, bright: true, shape: 'orb' },
  { x: '46%', y: '44%', dx: '-30px', dy: '-78px', delay: '36ms', size: 5, bright: true, shape: 'spark' },
  { x: '54%', y: '44%', dx: '34px', dy: '-72px', delay: '24ms', size: 5, shape: 'diamond' },
  { x: '44%', y: '56%', dx: '-86px', dy: '8px', delay: '20ms', size: 6, shape: 'spark' },
  { x: '56%', y: '56%', dx: '84px', dy: '-10px', delay: '10ms', size: 6, bright: true, shape: 'orb' },
  { x: '50%', y: '46%', dx: '-12px', dy: '-88px', delay: '44ms', size: 4, bright: true, shape: 'orb' },
  { x: '50%', y: '58%', dx: '14px', dy: '54px', delay: '34ms', size: 4, shape: 'spark' },
  { x: '42%', y: '50%', dx: '-76px', dy: '-26px', delay: '26ms', size: 5, shape: 'diamond' },
  { x: '58%', y: '50%', dx: '76px', dy: '22px', delay: '18ms', size: 5, bright: true, shape: 'diamond' },
  { x: '47%', y: '47%', dx: '-42px', dy: '-62px', delay: '60ms', size: 4, bright: true, shape: 'orb' },
  { x: '53%', y: '47%', dx: '46px', dy: '-58px', delay: '52ms', size: 4, shape: 'spark' },
  { x: '45%', y: '53%', dx: '-60px', dy: '26px', delay: '58ms', size: 5, bright: true, shape: 'orb' },
  { x: '55%', y: '53%', dx: '64px', dy: '30px', delay: '48ms', size: 4, shape: 'diamond' },
  { x: '49%', y: '42%', dx: '-4px', dy: '-96px', delay: '72ms', size: 3, bright: true, shape: 'spark' },
  { x: '51%', y: '52%', dx: '92px', dy: '2px', delay: '66ms', size: 4, bright: true, shape: 'orb' },
  { x: '43%', y: '48%', dx: '-94px', dy: '-6px', delay: '62ms', size: 4, shape: 'orb' },
  { x: '50%', y: '56%', dx: '-22px', dy: '58px', delay: '74ms', size: 3, bright: true, shape: 'diamond' },
];

/** Floating ambient spirit-qi motes drifting smoothly across the arena */
export const AMBIENT_QI_MOTES: AmbientMoteSpec[] = [
  { left: '8%', bottom: '18%', size: 5, duration: '6.2s', delay: '0s', driftX: '18px', driftY: '-92px', side: 'player', shape: 'orb' },
  { left: '16%', bottom: '32%', size: 4, duration: '5.4s', delay: '1.1s', driftX: '-12px', driftY: '-74px', side: 'player', shape: 'diamond' },
  { left: '24%', bottom: '14%', size: 6, duration: '7.1s', delay: '2.3s', driftX: '22px', driftY: '-110px', side: 'player', shape: 'orb' },
  { left: '34%', bottom: '28%', size: 3, duration: '6.6s', delay: '0.7s', driftX: '14px', driftY: '-82px', side: 'neutral', shape: 'spark' },
  { left: '42%', bottom: '16%', size: 4, duration: '7.8s', delay: '1.9s', driftX: '-16px', driftY: '-98px', side: 'neutral', shape: 'diamond' },
  { left: '50%', bottom: '22%', size: 5, duration: '5.9s', delay: '0.4s', driftX: '8px', driftY: '-86px', side: 'neutral', shape: 'orb' },
  { left: '58%', bottom: '12%', size: 4, duration: '6.8s', delay: '2.8s', driftX: '-18px', driftY: '-94px', side: 'neutral', shape: 'orb' },
  { left: '66%', bottom: '30%', size: 3, duration: '5.7s', delay: '1.4s', driftX: '12px', driftY: '-78px', side: 'enemy', shape: 'spark' },
  { left: '74%', bottom: '16%', size: 6, duration: '6.9s', delay: '0.9s', driftX: '-20px', driftY: '-106px', side: 'enemy', shape: 'orb' },
  { left: '84%', bottom: '26%', size: 4, duration: '5.5s', delay: '2.1s', driftX: '14px', driftY: '-88px', side: 'enemy', shape: 'diamond' },
  { left: '91%', bottom: '18%', size: 5, duration: '7.3s', delay: '0.3s', driftX: '-16px', driftY: '-96px', side: 'enemy', shape: 'orb' },
  { left: '29%', bottom: '42%', size: 3, duration: '6.0s', delay: '3.0s', driftX: '20px', driftY: '-68px', side: 'player', shape: 'spark' },
  { left: '70%', bottom: '40%', size: 4, duration: '6.4s', delay: '1.7s', driftX: '-22px', driftY: '-70px', side: 'enemy', shape: 'diamond' },
  { left: '47%', bottom: '36%', size: 3, duration: '8.0s', delay: '2.5s', driftX: '10px', driftY: '-76px', side: 'neutral', shape: 'orb' },
];

/** Trailing spirit-qi sparks streaming behind directional projectiles */
export const PROJECTILE_TRAIL_PARTICLES: TrailParticleSpec[] = [
  { offsetX: -12, offsetY: -10, size: 6, delay: '0ms', bright: true, shape: 'orb' },
  { offsetX: -26, offsetY: 8, size: 5, delay: '22ms', shape: 'diamond' },
  { offsetX: -40, offsetY: -6, size: 5, delay: '36ms', bright: true, shape: 'spark' },
  { offsetX: -54, offsetY: 12, size: 4, delay: '48ms', shape: 'orb' },
  { offsetX: -66, offsetY: -14, size: 4, delay: '60ms', bright: true, shape: 'diamond' },
  { offsetX: -78, offsetY: 4, size: 5, delay: '72ms', shape: 'orb' },
  { offsetX: -90, offsetY: -8, size: 3, delay: '84ms', bright: true, shape: 'spark' },
  { offsetX: -32, offsetY: -18, size: 4, delay: '28ms', shape: 'diamond' },
  { offsetX: -48, offsetY: 16, size: 3, delay: '42ms', bright: true, shape: 'orb' },
  { offsetX: -18, offsetY: 14, size: 4, delay: '12ms', shape: 'spark' },
];

/** Ascending spiral spirit-qi motes for heal, pill, shield, and buff actions */
export const SUPPORT_AURA_PARTICLES: AuraParticleSpec[] = [
  { x: '18%', y: '78%', riseY: '-110px', driftX: '12px', size: 6, delay: '0ms', duration: '760ms', bright: true, shape: 'diamond' },
  { x: '30%', y: '84%', riseY: '-128px', driftX: '-14px', size: 5, delay: '50ms', duration: '820ms', shape: 'orb' },
  { x: '44%', y: '88%', riseY: '-142px', driftX: '10px', size: 7, delay: '25ms', duration: '880ms', bright: true, shape: 'orb' },
  { x: '56%', y: '86%', riseY: '-136px', driftX: '-10px', size: 6, delay: '75ms', duration: '840ms', bright: true, shape: 'diamond' },
  { x: '70%', y: '80%', riseY: '-118px', driftX: '14px', size: 5, delay: '40ms', duration: '780ms', shape: 'orb' },
  { x: '82%', y: '76%', riseY: '-106px', driftX: '-12px', size: 5, delay: '95ms', duration: '740ms', bright: true, shape: 'spark' },
  { x: '24%', y: '68%', riseY: '-94px', driftX: '16px', size: 4, delay: '110ms', duration: '720ms', shape: 'spark' },
  { x: '50%', y: '74%', riseY: '-120px', driftX: '0px', size: 5, delay: '130ms', duration: '800ms', bright: true, shape: 'diamond' },
  { x: '76%', y: '66%', riseY: '-92px', driftX: '-16px', size: 4, delay: '120ms', duration: '700ms', shape: 'orb' },
  { x: '38%', y: '72%', riseY: '-104px', driftX: '-8px', size: 4, delay: '145ms', duration: '750ms', bright: true, shape: 'orb' },
  { x: '62%', y: '70%', riseY: '-108px', driftX: '8px', size: 4, delay: '160ms', duration: '760ms', shape: 'diamond' },
  { x: '48%', y: '62%', riseY: '-98px', driftX: '12px', size: 3, delay: '175ms', duration: '710ms', bright: true, shape: 'spark' },
];

/** Orbiting aura wisps around shielded/defending/lunging fighters */
export const FIGHTER_AURA_WISPS: AuraParticleSpec[] = [
  { x: '10%', y: '70%', riseY: '-52px', driftX: '8px', size: 5, delay: '0s', duration: '1.9s', bright: true, shape: 'orb' },
  { x: '26%', y: '86%', riseY: '-68px', driftX: '-10px', size: 4, delay: '0.45s', duration: '2.2s', shape: 'diamond' },
  { x: '52%', y: '90%', riseY: '-74px', driftX: '12px', size: 5, delay: '0.9s', duration: '2.0s', bright: true, shape: 'orb' },
  { x: '74%', y: '82%', riseY: '-62px', driftX: '-8px', size: 4, delay: '1.2s', duration: '2.3s', shape: 'diamond' },
  { x: '88%', y: '68%', riseY: '-48px', driftX: '-12px', size: 5, delay: '0.65s', duration: '1.8s', bright: true, shape: 'spark' },
  { x: '42%', y: '60%', riseY: '-58px', driftX: '10px', size: 3, delay: '1.5s', duration: '2.1s', bright: true, shape: 'orb' },
];

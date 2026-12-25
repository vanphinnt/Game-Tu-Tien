// Procedural Web Audio synthesizer for Xianxia UI & layered combat sound cues
import type { ElementType } from '../types/game';

export type CombatSoundCue =
  | 'sword_swing'
  | 'sword_impact'
  | 'physical_hit'
  | 'magic_cast'
  | 'projectile_launch'
  | 'elemental_impact'
  | 'critical_hit'
  | 'shield_block'
  | 'healing'
  | 'ultimate'
  | 'boss_impact'
  | 'defeat';

export interface PlayCombatCueOptions {
  element?: ElementType;
  speedMode?: 'normal' | 'fast' | 'minimal';
  isAutoBattle?: boolean;
  /** Minimum ms cooldown before this same cue can play again */
  cooldownMs?: number;
}

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let muted = false;

const cueLastPlayedAt: Partial<Record<CombatSoundCue, number>> = {};
let lastGlobalCombatCueAt = 0;

const ELEMENT_PITCH_MULT: Record<ElementType, number> = {
  Kim: 1.18,
  Mộc: 0.96,
  Thủy: 0.9,
  Hỏa: 1.05,
  Thổ: 0.72,
  Lôi: 1.28,
  Phong: 1.22,
  Băng: 1.32,
  Quang: 1.15,
  Ám: 0.76,
  Vô: 1.0,
};

export function isMuted(): boolean {
  return muted;
}

export function setMuted(val: boolean): void {
  muted = val;
}

export function resetCombatAudioThrottle(): void {
  for (const k of Object.keys(cueLastPlayedAt) as CombatSoundCue[]) {
    delete cueLastPlayedAt[k];
  }
  lastGlobalCombatCueAt = 0;
}

function getCtx(): AudioContext | null {
  if (muted) return null;
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    try {
      audioCtx = new AudioContextClass();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
    return null;
  }
  if (audioCtx.state !== 'running') {
    return null;
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  try {
    const length = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buffer;
    return noiseBuffer;
  } catch {
    return null;
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0,
  freqEnd?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(36, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, gainPeak), now + Math.min(0.025, duration * 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  } catch {
    // Ignore Web Audio state errors safely
  }
}

function playFilteredNoise(
  duration: number,
  filterType: BiquadFilterType,
  freqStart: number,
  freqEnd: number,
  gainPeak = 0.055,
  delay = 0,
  q = 2.4
) {
  const ctx = getCtx();
  if (!ctx) return;
  const buf = getNoiseBuffer(ctx);
  if (!buf) return;
  try {
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(Math.max(80, freqStart), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, gainPeak), now + Math.min(0.02, duration * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.03);
  } catch {
    // Ignore Web Audio state errors safely
  }
}

/**
 * Checks mute and rapid-fire cooldown throttling so fast/auto combat stays crisp without clipping.
 */
export function canTriggerCombatCue(
  cue: CombatSoundCue,
  opts?: PlayCombatCueOptions,
  nowMs = Date.now()
): boolean {
  if (muted) return false;
  const minGlobalGap = opts?.isAutoBattle ? 95 : opts?.speedMode === 'minimal' ? 80 : 35;
  if (nowMs - lastGlobalCombatCueAt < minGlobalGap && cue !== 'critical_hit' && cue !== 'ultimate' && cue !== 'defeat') {
    return false;
  }
  const defaultCd =
    opts?.cooldownMs ??
    (opts?.isAutoBattle
      ? 220
      : cue === 'ultimate' || cue === 'boss_impact'
        ? 260
        : 110);
  const last = cueLastPlayedAt[cue] ?? 0;
  if (nowMs - last < defaultCd) return false;
  return true;
}

export function playCombatCue(cue: CombatSoundCue, opts?: PlayCombatCueOptions): boolean {
  const nowMs = Date.now();
  if (!canTriggerCombatCue(cue, opts, nowMs)) return false;

  // Ensure ctx exists and is running before consuming cooldown slots
  if (!getCtx()) return false;

  cueLastPlayedAt[cue] = nowMs;
  lastGlobalCombatCueAt = nowMs;

  const pMult = ELEMENT_PITCH_MULT[opts?.element ?? 'Vô'] ?? 1.0;
  const volScale = opts?.isAutoBattle ? 0.72 : opts?.speedMode === 'minimal' ? 0.8 : 1.0;

  switch (cue) {
    case 'sword_swing':
      playFilteredNoise(0.14, 'bandpass', 1800 * pMult, 520 * pMult, 0.055 * volScale, 0, 3.2);
      playTone(620 * pMult, 0.11, 'triangle', 0.035 * volScale, 0, 260 * pMult);
      break;
    case 'sword_impact':
      playFilteredNoise(0.12, 'highpass', 1400 * pMult, 3200, 0.06 * volScale, 0, 1.8);
      playTone(980 * pMult, 0.16, 'triangle', 0.055 * volScale, 0, 420);
      playTone(185, 0.14, 'sawtooth', 0.05 * volScale, 0.01, 75);
      break;
    case 'physical_hit':
      playFilteredNoise(0.11, 'lowpass', 950, 240, 0.07 * volScale, 0, 1.5);
      playTone(165, 0.14, 'triangle', 0.08 * volScale, 0, 58);
      break;
    case 'magic_cast':
      playTone(392 * pMult, 0.22, 'sine', 0.045 * volScale, 0, 587 * pMult);
      playTone(587 * pMult, 0.24, 'triangle', 0.03 * volScale, 0.04, 784 * pMult);
      break;
    case 'projectile_launch':
      playFilteredNoise(0.16, 'bandpass', 720 * pMult, 2100 * pMult, 0.045 * volScale, 0, 3.6);
      playTone(330 * pMult, 0.15, 'sine', 0.045 * volScale, 0, 660 * pMult);
      break;
    case 'elemental_impact':
      playFilteredNoise(0.18, 'bandpass', 1100 * pMult, 360 * pMult, 0.06 * volScale, 0, 2.2);
      playTone(280 * pMult, 0.19, 'sawtooth', 0.05 * volScale, 0, 95 * pMult);
      playTone(520 * pMult, 0.15, 'sine', 0.04 * volScale, 0.02, 220 * pMult);
      break;
    case 'critical_hit':
      playFilteredNoise(0.18, 'highpass', 1200, 4000, 0.075 * volScale, 0, 1.4);
      playTone(150, 0.24, 'sawtooth', 0.085 * volScale, 0, 55);
      playTone(880 * pMult, 0.22, 'triangle', 0.055 * volScale, 0.02, 1320 * pMult);
      break;
    case 'shield_block':
      playTone(310, 0.16, 'triangle', 0.055 * volScale, 0, 440);
      playTone(620, 0.22, 'sine', 0.04 * volScale, 0.03, 520);
      break;
    case 'healing':
      playTone(440, 0.24, 'sine', 0.05 * volScale, 0);
      playTone(587.33, 0.26, 'sine', 0.045 * volScale, 0.06);
      playTone(783.99, 0.32, 'triangle', 0.035 * volScale, 0.12);
      break;
    case 'ultimate':
      playFilteredNoise(0.32, 'bandpass', 420, 1950 * pMult, 0.065 * volScale, 0, 2.5);
      playTone(196 * pMult, 0.35, 'sawtooth', 0.06 * volScale, 0, 98);
      playTone(523.25 * pMult, 0.38, 'sine', 0.055 * volScale, 0.08, 783.99 * pMult);
      playTone(1046.5, 0.34, 'triangle', 0.04 * volScale, 0.16);
      break;
    case 'boss_impact':
      playFilteredNoise(0.28, 'lowpass', 820, 140, 0.09 * volScale, 0, 1.2);
      playTone(115, 0.3, 'sawtooth', 0.095 * volScale, 0, 42);
      playTone(230, 0.22, 'triangle', 0.05 * volScale, 0.03, 92);
      break;
    case 'defeat':
      playTone(261.63, 0.32, 'triangle', 0.06 * volScale, 0, 196);
      playTone(185, 0.42, 'sine', 0.065 * volScale, 0.14, 110);
      break;
  }
  return true;
}

export function sfxClick() {
  playTone(520, 0.06, 'triangle', 0.04, 0, 400);
}

export function sfxMeditate() {
  // Pentatonic jade chime chord
  playTone(293.66, 0.55, 'sine', 0.055, 0);
  playTone(440, 0.6, 'sine', 0.045, 0.07);
  playTone(587.33, 0.7, 'triangle', 0.035, 0.14);
}

export function sfxBreakthroughSuccess() {
  const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
  notes.forEach((n, i) => playTone(n, 0.55, 'sine', 0.07, i * 0.09));
}

export function sfxBreakthroughFail() {
  playTone(170, 0.45, 'sawtooth', 0.06, 0, 75);
  playTone(125, 0.55, 'triangle', 0.08, 0.1, 60);
}

export function sfxAttack(heavy = false) {
  if (heavy) {
    playTone(190, 0.22, 'sawtooth', 0.09, 0, 55);
    playTone(520, 0.12, 'triangle', 0.05, 0.02, 180);
  } else {
    playTone(340, 0.14, 'triangle', 0.065, 0, 120);
  }
}

export function sfxHeal() {
  playTone(440, 0.25, 'sine', 0.05, 0);
  playTone(659.25, 0.35, 'sine', 0.05, 0.08);
}

export function sfxCraft() {
  playTone(587.33, 0.18, 'triangle', 0.055, 0);
  playTone(880, 0.3, 'sine', 0.05, 0.1);
}

export function sfxAlert() {
  playTone(220, 0.35, 'triangle', 0.07, 0, 196);
  playTone(196, 0.4, 'sine', 0.06, 0.18, 174);
}

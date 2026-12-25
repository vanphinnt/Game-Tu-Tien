import type {
  ActiveEventModal,
  CombatState,
  WorldTimePauseReason,
  WorldTimeSpeed,
  WorldTimeState,
} from '../types/game';
import { advanceTime, type SimContext } from './simulation';

/**
 * 1 game day at 1x speed = 6 real hours (21,600,000 ms).
 */
export const BASE_DAY_DURATION_MS = 6 * 60 * 60 * 1000;

export const WORLD_TIME_SPEEDS: readonly WorldTimeSpeed[] = [
  0.25, 0.5, 1, 2, 4, 8, 12, 18, 24, 36, 48, 60, 72,
] as const;

export const DEFAULT_WORLD_TIME_SPEED: WorldTimeSpeed = 1;

/**
 * Maximum integer days simulated per advanceTimeChunk call during catch-up so
 * NPC simulation caps (<= 360), lifespan checks, and chunk yields stay accurate.
 */
export const MAX_DAYS_PER_SYNC_CHUNK = 15;

/**
 * Safety bound for a single catch-up (200 game years) to guard against severely
 * corrupted future device clocks without freezing or exhausting memory.
 */
export const MAX_OFFLINE_SIMULATION_DAYS = 72_000;

export interface WorldTimeSpeedOption {
  speed: WorldTimeSpeed;
  label: string;
  realPerGameDay: string;
  shortNote: string;
}

export const WORLD_TIME_SPEED_OPTIONS: readonly WorldTimeSpeedOption[] = [
  { speed: 0.25, label: '0.25×', realPerGameDay: '24 giờ thực', shortNote: '1 ngày game = 24 giờ thực' },
  { speed: 0.5, label: '0.5×', realPerGameDay: '12 giờ thực', shortNote: '1 ngày game = 12 giờ thực' },
  { speed: 1, label: '1×', realPerGameDay: '6 giờ thực', shortNote: '1 ngày game = 6 giờ thực' },
  { speed: 2, label: '2×', realPerGameDay: '3 giờ thực', shortNote: '1 ngày game = 3 giờ thực' },
  { speed: 4, label: '4×', realPerGameDay: '1 giờ 30 phút', shortNote: '1 ngày game = 1 giờ 30 phút thực' },
  { speed: 8, label: '8×', realPerGameDay: '45 phút', shortNote: '1 ngày game = 45 phút thực' },
  { speed: 12, label: '12×', realPerGameDay: '30 phút', shortNote: '1 ngày game = 30 phút thực' },
  { speed: 18, label: '18×', realPerGameDay: '20 phút', shortNote: '1 ngày game = 20 phút thực' },
  { speed: 24, label: '24×', realPerGameDay: '15 phút', shortNote: '1 ngày game = 15 phút thực' },
  { speed: 36, label: '36×', realPerGameDay: '10 phút', shortNote: '1 ngày game = 10 phút thực' },
  { speed: 48, label: '48×', realPerGameDay: '7 phút 30 giây', shortNote: '1 ngày game = 7 phút 30 giây thực' },
  { speed: 60, label: '60×', realPerGameDay: '6 phút', shortNote: '1 ngày game = 6 phút thực' },
  { speed: 72, label: '72×', realPerGameDay: '5 phút', shortNote: '1 ngày game = 5 phút thực' },
] as const;

export interface WorldTimeBlockers {
  inCombat?: boolean;
  hasPendingEvent?: boolean;
  hasHeartDemon?: boolean;
  isGameOver?: boolean;
}

export interface WorldTimeSyncResult {
  ctx: SimContext;
  daysAdvanced: number;
  elapsedMsProcessed: number;
  clockMovedBackward: boolean;
  clampedLargeGap: boolean;
  stoppedReason: WorldTimePauseReason;
  warning: string | null;
}

export interface WorldTimeControlResult {
  ok: boolean;
  ctx: SimContext;
  blockedReason: WorldTimePauseReason;
  message: string | null;
  daysAdvanced: number;
  warning: string | null;
}

export function isValidWorldTimeSpeed(value: unknown): value is WorldTimeSpeed {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    (WORLD_TIME_SPEEDS as readonly number[]).includes(value)
  );
}

export function normalizeWorldTimeSpeed(value: unknown): WorldTimeSpeed {
  return isValidWorldTimeSpeed(value) ? value : DEFAULT_WORLD_TIME_SPEED;
}

export function clampFractionalDayProgress(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0;
  if (value >= 1) return value - Math.floor(value);
  return value;
}

export function createDefaultWorldTimeState(nowMs = 0): WorldTimeState {
  const safeNow = typeof nowMs === 'number' && Number.isFinite(nowMs) && nowMs > 0 ? Math.floor(nowMs) : 0;
  return {
    running: false,
    speedMultiplier: DEFAULT_WORLD_TIME_SPEED,
    lastProcessedAt: safeNow,
    fractionalDayProgress: 0,
    pausedReason: null,
    clockAnomalyWarning: null,
  };
}

/**
 * Safely normalizes missing, legacy, or partially malformed worldTime state.
 * Never auto-starts a save that lacked worldTime state.
 */
export function normalizeWorldTimeState(raw: unknown): WorldTimeState {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return createDefaultWorldTimeState(0);
  }
  const obj = raw as Record<string, unknown>;
  const running = typeof obj.running === 'boolean' ? obj.running : false;
  const speedMultiplier = normalizeWorldTimeSpeed(obj.speedMultiplier);
  const lastProcessedAt =
    typeof obj.lastProcessedAt === 'number' && Number.isFinite(obj.lastProcessedAt) && obj.lastProcessedAt >= 0
      ? obj.lastProcessedAt
      : 0;
  const fractionalDayProgress = clampFractionalDayProgress(obj.fractionalDayProgress);
  const pausedReason: WorldTimePauseReason =
    obj.pausedReason === 'manual' ||
    obj.pausedReason === 'combat' ||
    obj.pausedReason === 'event' ||
    obj.pausedReason === 'heart_demon' ||
    obj.pausedReason === 'game_over'
      ? obj.pausedReason
      : null;
  const clockAnomalyWarning =
    typeof obj.clockAnomalyWarning === 'string' && obj.clockAnomalyWarning.trim().length > 0
      ? obj.clockAnomalyWarning
      : null;

  return {
    running,
    speedMultiplier,
    lastProcessedAt,
    fractionalDayProgress,
    pausedReason: running ? null : pausedReason,
    clockAnomalyWarning,
  };
}

export function ensureWorldTimeOnContext(ctx: SimContext): SimContext {
  const normalized = normalizeWorldTimeState(ctx.world.worldTime);
  const current = ctx.world.worldTime;
  if (
    current &&
    current.running === normalized.running &&
    current.speedMultiplier === normalized.speedMultiplier &&
    current.lastProcessedAt === normalized.lastProcessedAt &&
    current.fractionalDayProgress === normalized.fractionalDayProgress &&
    (current.pausedReason ?? null) === (normalized.pausedReason ?? null) &&
    (current.clockAnomalyWarning ?? null) === (normalized.clockAnomalyWarning ?? null)
  ) {
    return ctx;
  }
  return {
    ...ctx,
    world: {
      ...ctx.world,
      worldTime: normalized,
    },
  };
}

export function resolveWorldTimeBlocker(
  ctx: SimContext,
  options?: {
    combat?: CombatState | null;
    activeEvent?: ActiveEventModal | null;
    blockers?: WorldTimeBlockers;
  }
): WorldTimePauseReason {
  const explicit = options?.blockers;
  if (explicit?.isGameOver || Boolean(ctx.gameOverReason)) return 'game_over';
  if (explicit?.inCombat || Boolean(options?.combat && !options.combat.finished)) return 'combat';
  if (explicit?.hasPendingEvent || Boolean(options?.activeEvent)) return 'event';
  if (explicit?.hasHeartDemon || Boolean(ctx.player.activeHeartDemon)) return 'heart_demon';
  return null;
}

export function getBlockerMessage(reason: WorldTimePauseReason): string {
  switch (reason) {
    case 'game_over':
      return 'Nhân vật đã kết thúc hành trình, không thể chạy tiếp thời gian thế giới.';
    case 'combat':
      return 'Đang trong trận chiến, hãy kết thúc trận đấu trước khi tiếp tục thời gian.';
    case 'event':
      return 'Đang có sự kiện chờ lựa chọn, vui lòng xử lý trước khi tiếp tục thời gian.';
    case 'heart_demon':
      return 'Tâm ma đang quấy nhiễu thức hải, phải hóa giải Tâm Ma trước khi tiếp tục thời gian.';
    case 'manual':
      return 'Thời gian thế giới đang tạm dừng.';
    default:
      return '';
  }
}

/**
 * Formats fractional day progress [0, 1) as HH:mm:ss (00:00:00 .. 23:59:59).
 */
export function formatGameClock(fractionalDayProgress: number): string {
  const clamped =
    typeof fractionalDayProgress === 'number' && Number.isFinite(fractionalDayProgress)
      ? Math.min(0.999999999, Math.max(0, fractionalDayProgress))
      : 0;
  const totalSeconds = Math.min(86_399, Math.max(0, Math.floor(clamped * 86_400)));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Canonical in-game durations (in game days) deducted by engine actions.
 * Always represents pure in-game time — NEVER divided by real-time 72× speed.
 */
export const ACTION_GAME_DAYS = {
  gather: 3,
  exploreEncounter: 4,
  exploreDefault: 5,
  combat: 0,
  boss: 0,
  roamingBoss: 0,
  guardian: 0,
  rest: 10,
} as const;

/**
 * Formats an in-game duration expressed in game days into concise Vietnamese text
 * ("X phút game", "X giờ Y phút game", "X ngày game", or "X ngày Y giờ game").
 */
export function formatGameActionDuration(gameDays: number): string {
  if (!Number.isFinite(gameDays) || gameDays <= 0) {
    return '0 phút game';
  }
  const totalMinutes = Math.round(gameDays * 24 * 60);
  if (totalMinutes < 60) {
    return `${totalMinutes} phút game`;
  }
  const totalHours = Math.floor(totalMinutes / 60);
  const remMinutes = totalMinutes % 60;
  if (totalHours < 24) {
    return remMinutes > 0
      ? `${totalHours} giờ ${remMinutes} phút game`
      : `${totalHours} giờ game`;
  }
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  return remHours > 0 ? `${days} ngày ${remHours} giờ game` : `${days} ngày game`;
}

/**
 * Formats a min–max in-game duration range (in game days) for actions with branching outcomes.
 */
export function formatGameActionDurationRange(minDays: number, maxDays = minDays): string {
  if (minDays === maxDays) {
    return formatGameActionDuration(minDays);
  }
  const lo = Math.min(minDays, maxDays);
  const hi = Math.max(minDays, maxDays);
  const isWholeDays = Number.isInteger(lo) && Number.isInteger(hi) && lo >= 1;
  if (isWholeDays) {
    return `${lo}–${hi} ngày game`;
  }
  return `${formatGameActionDuration(lo).replace(/ game$/, '')}–${formatGameActionDuration(hi)}`;
}

/**
 * Computes live projected display state (day + fractional clock) at `nowMs`
 * without mutating simulation state or triggering advanceTime.
 */
export function projectWorldTimeDisplay(
  worldDay: number,
  worldTimeRaw: WorldTimeState | undefined,
  nowMs: number,
  blocked = false
): {
  day: number;
  fractionalDayProgress: number;
  clockText: string;
  running: boolean;
  speedMultiplier: WorldTimeSpeed;
} {
  const wt = normalizeWorldTimeState(worldTimeRaw);
  if (!wt.running || blocked || wt.lastProcessedAt <= 0 || !Number.isFinite(nowMs) || nowMs <= wt.lastProcessedAt) {
    return {
      day: worldDay,
      fractionalDayProgress: wt.fractionalDayProgress,
      clockText: formatGameClock(wt.fractionalDayProgress),
      running: wt.running && !blocked,
      speedMultiplier: wt.speedMultiplier,
    };
  }

  const elapsedMs = Math.max(0, nowMs - wt.lastProcessedAt);
  const elapsedDays = (elapsedMs * wt.speedMultiplier) / BASE_DAY_DURATION_MS;
  const totalProgress = wt.fractionalDayProgress + elapsedDays;
  const wholeDays = Math.min(MAX_OFFLINE_SIMULATION_DAYS, Math.floor(totalProgress));
  const nextFraction = clampFractionalDayProgress(totalProgress - Math.floor(totalProgress));

  return {
    day: worldDay + wholeDays,
    fractionalDayProgress: nextFraction,
    clockText: formatGameClock(nextFraction),
    running: true,
    speedMultiplier: wt.speedMultiplier,
  };
}

function updateContextWorldTime(ctx: SimContext, worldTime: WorldTimeState): SimContext {
  return {
    ...ctx,
    world: {
      ...ctx.world,
      worldTime,
    },
  };
}

function stepSimulationDaysSafely(
  startCtx: SimContext,
  daysToSimulate: number
): { ctx: SimContext; actualDays: number; stoppedReason: WorldTimePauseReason } {
  let current = startCtx;
  let remaining = Math.max(0, Math.floor(daysToSimulate));
  let actualDays = 0;

  while (remaining > 0) {
    if (current.gameOverReason) {
      return { ctx: current, actualDays, stoppedReason: 'game_over' };
    }
    if (current.player.activeHeartDemon) {
      return { ctx: current, actualDays, stoppedReason: 'heart_demon' };
    }

    let stepDays: number;
    if (current.player.seclusion?.active) {
      // Strictly 1 day at a time during seclusion so completion/interruption does not
      // leave unsimulated chunk remainder or overshoot heart demon onset.
      stepDays = 1;
    } else {
      const daysUntilYearEnd = 360 - ((current.world.day - 1) % 360);
      const nearLifespanLimit = current.player.age >= current.player.lifespan - 1;
      const cap = nearLifespanLimit
        ? Math.min(MAX_DAYS_PER_SYNC_CHUNK, Math.max(1, daysUntilYearEnd))
        : MAX_DAYS_PER_SYNC_CHUNK;
      stepDays = Math.min(remaining, cap);
    }

    const prevDay = current.world.day;
    const stepRes = advanceTime(current, stepDays, { suppressEvents: true });
    current = stepRes.ctx;
    const stepped = Math.max(0, current.world.day - prevDay);
    actualDays += stepped;
    remaining = Math.max(0, remaining - Math.max(1, stepped));

    if (current.gameOverReason) {
      return { ctx: current, actualDays, stoppedReason: 'game_over' };
    }
    if (current.player.activeHeartDemon) {
      return { ctx: current, actualDays, stoppedReason: 'heart_demon' };
    }
  }

  return { ctx: current, actualDays, stoppedReason: null };
}

/**
 * Synchronizes world time up to `nowMs` using exact real elapsed milliseconds:
 * GameDays = ElapsedRealMilliseconds * SpeedMultiplier / BASE_DAY_DURATION_MS.
 * Reuses advanceTime(..., { suppressEvents: true }) whenever wholeDays >= 1.
 */
export function syncWorldTime(
  inputCtx: SimContext,
  nowMs: number,
  options?: {
    combat?: CombatState | null;
    activeEvent?: ActiveEventModal | null;
    blockers?: WorldTimeBlockers;
  }
): WorldTimeSyncResult {
  const baseCtx = ensureWorldTimeOnContext(inputCtx);
  const wt = normalizeWorldTimeState(baseCtx.world.worldTime);
  const safeNow = typeof nowMs === 'number' && Number.isFinite(nowMs) && nowMs >= 0 ? nowMs : 0;

  // If paused, never advance elapsed time.
  if (!wt.running) {
    return {
      ctx: baseCtx,
      daysAdvanced: 0,
      elapsedMsProcessed: 0,
      clockMovedBackward: false,
      clampedLargeGap: false,
      stoppedReason: wt.pausedReason ?? 'manual',
      warning: null,
    };
  }

  // If a blocking condition is already active, halt without advancing past it.
  const blocker = resolveWorldTimeBlocker(baseCtx, options);
  if (blocker) {
    const nextWt: WorldTimeState = {
      ...wt,
      running: false,
      pausedReason: blocker,
      lastProcessedAt: safeNow,
    };
    return {
      ctx: updateContextWorldTime(baseCtx, nextWt),
      daysAdvanced: 0,
      elapsedMsProcessed: 0,
      clockMovedBackward: false,
      clampedLargeGap: false,
      stoppedReason: blocker,
      warning: null,
    };
  }

  // Unanchored running state (corrupted/manual flag with lastProcessedAt === 0): anchor safely.
  if (wt.lastProcessedAt <= 0) {
    const anchored: WorldTimeState = {
      ...wt,
      lastProcessedAt: safeNow,
      clockAnomalyWarning: null,
    };
    return {
      ctx: updateContextWorldTime(baseCtx, anchored),
      daysAdvanced: 0,
      elapsedMsProcessed: 0,
      clockMovedBackward: false,
      clampedLargeGap: false,
      stoppedReason: null,
      warning: null,
    };
  }

  // Handle system clock moved backwards safely: never subtract days or go negative.
  if (safeNow < wt.lastProcessedAt) {
    const warning =
      'Phát hiện đồng hồ hệ thống bị lùi thời gian. Đã giữ nguyên ngày và neo lại mốc hiện tại.';
    const repaired: WorldTimeState = {
      ...wt,
      lastProcessedAt: safeNow,
      clockAnomalyWarning: warning,
    };
    return {
      ctx: updateContextWorldTime(baseCtx, repaired),
      daysAdvanced: 0,
      elapsedMsProcessed: 0,
      clockMovedBackward: true,
      clampedLargeGap: false,
      stoppedReason: null,
      warning,
    };
  }

  // Exact same timestamp: idempotent, zero double counting.
  const elapsedMs = safeNow - wt.lastProcessedAt;
  if (elapsedMs === 0) {
    return {
      ctx: baseCtx,
      daysAdvanced: 0,
      elapsedMsProcessed: 0,
      clockMovedBackward: false,
      clampedLargeGap: false,
      stoppedReason: null,
      warning: null,
    };
  }

  const elapsedDays = (elapsedMs * wt.speedMultiplier) / BASE_DAY_DURATION_MS;
  const totalProgress = wt.fractionalDayProgress + elapsedDays;
  let wholeDays = Math.floor(totalProgress);
  let nextFraction = clampFractionalDayProgress(totalProgress - wholeDays);

  let clampedLargeGap = false;
  let warning: string | null = null;
  if (wholeDays > MAX_OFFLINE_SIMULATION_DAYS) {
    wholeDays = MAX_OFFLINE_SIMULATION_DAYS;
    clampedLargeGap = true;
    warning = `Thời gian ngoại tuyến quá dài nên hệ thống giới hạn mô phỏng tối đa ${MAX_OFFLINE_SIMULATION_DAYS.toLocaleString('vi-VN')} ngày mỗi lần đồng bộ.`;
  }

  if (wholeDays < 1) {
    const nextWt: WorldTimeState = {
      ...wt,
      lastProcessedAt: safeNow,
      fractionalDayProgress: nextFraction,
      pausedReason: null,
      clockAnomalyWarning: null,
    };
    return {
      ctx: updateContextWorldTime(baseCtx, nextWt),
      daysAdvanced: 0,
      elapsedMsProcessed: elapsedMs,
      clockMovedBackward: false,
      clampedLargeGap: false,
      stoppedReason: null,
      warning: null,
    };
  }

  const simResult = stepSimulationDaysSafely(baseCtx, wholeDays);
  if (simResult.stoppedReason === 'game_over') {
    nextFraction = 0;
  }

  const stillRunning = simResult.stoppedReason === null;
  const finalWt: WorldTimeState = {
    running: stillRunning,
    speedMultiplier: wt.speedMultiplier,
    lastProcessedAt: safeNow,
    fractionalDayProgress: nextFraction,
    pausedReason: simResult.stoppedReason,
    clockAnomalyWarning: warning,
  };

  return {
    ctx: updateContextWorldTime(simResult.ctx, finalWt),
    daysAdvanced: simResult.actualDays,
    elapsedMsProcessed: elapsedMs,
    clockMovedBackward: false,
    clampedLargeGap,
    stoppedReason: simResult.stoppedReason,
    warning,
  };
}

/**
 * Asynchronous chunked sync for large offline catch-ups so UI stays responsive
 * without blocking a frame while preserving exact advanceTime() semantics.
 */
export async function syncWorldTimeAsync(
  inputCtx: SimContext,
  nowMs: number,
  options?: {
    combat?: CombatState | null;
    activeEvent?: ActiveEventModal | null;
    blockers?: WorldTimeBlockers;
    daysPerSlice?: number;
    yieldFn?: () => Promise<void>;
  }
): Promise<WorldTimeSyncResult> {
  const baseCtx = ensureWorldTimeOnContext(inputCtx);
  const wt = normalizeWorldTimeState(baseCtx.world.worldTime);
  const safeNow = typeof nowMs === 'number' && Number.isFinite(nowMs) && nowMs >= 0 ? nowMs : 0;

  if (!wt.running || wt.lastProcessedAt <= 0 || safeNow <= wt.lastProcessedAt) {
    return syncWorldTime(baseCtx, safeNow, options);
  }

  const blocker = resolveWorldTimeBlocker(baseCtx, options);
  if (blocker) {
    return syncWorldTime(baseCtx, safeNow, options);
  }

  const elapsedMs = safeNow - wt.lastProcessedAt;
  const elapsedDays = (elapsedMs * wt.speedMultiplier) / BASE_DAY_DURATION_MS;
  const totalProgress = wt.fractionalDayProgress + elapsedDays;
  const rawWholeDays = Math.floor(totalProgress);
  const daysPerSlice = Math.max(30, options?.daysPerSlice ?? 360);

  // Small/normal spans run synchronously without unnecessary macrotask hops.
  if (rawWholeDays <= daysPerSlice) {
    return syncWorldTime(baseCtx, safeNow, options);
  }

  let wholeDays = rawWholeDays;
  let nextFraction = clampFractionalDayProgress(totalProgress - wholeDays);
  let clampedLargeGap = false;
  let warning: string | null = null;
  if (wholeDays > MAX_OFFLINE_SIMULATION_DAYS) {
    wholeDays = MAX_OFFLINE_SIMULATION_DAYS;
    clampedLargeGap = true;
    warning = `Thời gian ngoại tuyến quá dài nên hệ thống giới hạn mô phỏng tối đa ${MAX_OFFLINE_SIMULATION_DAYS.toLocaleString('vi-VN')} ngày mỗi lần đồng bộ.`;
  }

  const yieldTick =
    options?.yieldFn ?? (() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

  let current = baseCtx;
  let remaining = wholeDays;
  let actualDays = 0;
  let stoppedReason: WorldTimePauseReason = null;

  while (remaining > 0) {
    const slice = Math.min(remaining, daysPerSlice);
    const sliceRes = stepSimulationDaysSafely(current, slice);
    current = sliceRes.ctx;
    actualDays += sliceRes.actualDays;
    remaining = Math.max(0, remaining - Math.max(1, sliceRes.actualDays));
    if (sliceRes.stoppedReason) {
      stoppedReason = sliceRes.stoppedReason;
      break;
    }
    if (remaining > 0) {
      await yieldTick();
    }
  }

  if (stoppedReason === 'game_over') {
    nextFraction = 0;
  }

  const finalWt: WorldTimeState = {
    running: stoppedReason === null,
    speedMultiplier: wt.speedMultiplier,
    lastProcessedAt: safeNow,
    fractionalDayProgress: nextFraction,
    pausedReason: stoppedReason,
    clockAnomalyWarning: warning,
  };

  return {
    ctx: updateContextWorldTime(current, finalWt),
    daysAdvanced: actualDays,
    elapsedMsProcessed: elapsedMs,
    clockMovedBackward: false,
    clampedLargeGap,
    stoppedReason,
    warning,
  };
}

/**
 * Starts the world clock at `nowMs`, ignoring wall-clock time spent while paused
 * and preserving accumulated fractionalDayProgress. Refuses start if blocked.
 */
export function startWorldTime(
  inputCtx: SimContext,
  nowMs: number,
  options?: {
    combat?: CombatState | null;
    activeEvent?: ActiveEventModal | null;
    blockers?: WorldTimeBlockers;
  }
): WorldTimeControlResult {
  const baseCtx = ensureWorldTimeOnContext(inputCtx);
  const wt = normalizeWorldTimeState(baseCtx.world.worldTime);
  const safeNow = typeof nowMs === 'number' && Number.isFinite(nowMs) && nowMs >= 0 ? nowMs : 0;

  const blocker = resolveWorldTimeBlocker(baseCtx, options);
  if (blocker) {
    const pausedCtx = wt.running
      ? pauseWorldTime(baseCtx, safeNow, blocker).ctx
      : updateContextWorldTime(baseCtx, { ...wt, running: false, pausedReason: blocker });
    return {
      ok: false,
      ctx: pausedCtx,
      blockedReason: blocker,
      message: getBlockerMessage(blocker),
      daysAdvanced: 0,
      warning: null,
    };
  }

  if (wt.running) {
    const synced = syncWorldTime(baseCtx, safeNow, options);
    return {
      ok: !synced.stoppedReason,
      ctx: synced.ctx,
      blockedReason: synced.stoppedReason,
      message: synced.stoppedReason ? getBlockerMessage(synced.stoppedReason) : null,
      daysAdvanced: synced.daysAdvanced,
      warning: synced.warning,
    };
  }

  const nextWt: WorldTimeState = {
    ...wt,
    running: true,
    lastProcessedAt: safeNow,
    pausedReason: null,
    clockAnomalyWarning: null,
  };

  return {
    ok: true,
    ctx: updateContextWorldTime(baseCtx, nextWt),
    blockedReason: null,
    message: null,
    daysAdvanced: 0,
    warning: null,
  };
}

/**
 * Pauses the world clock at `nowMs`. First flushes any elapsed progress while
 * running so zero milliseconds are lost before pausing.
 */
export function pauseWorldTime(
  inputCtx: SimContext,
  nowMs: number,
  reason: Exclude<WorldTimePauseReason, null> = 'manual'
): WorldTimeControlResult {
  const baseCtx = ensureWorldTimeOnContext(inputCtx);
  const safeNow = typeof nowMs === 'number' && Number.isFinite(nowMs) && nowMs >= 0 ? nowMs : 0;
  const wt = normalizeWorldTimeState(baseCtx.world.worldTime);

  let flushedCtx = baseCtx;
  let daysAdvanced = 0;
  let warning: string | null = null;

  if (wt.running) {
    const synced = syncWorldTime(baseCtx, safeNow);
    flushedCtx = synced.ctx;
    daysAdvanced = synced.daysAdvanced;
    warning = synced.warning;
  }

  const latestWt = normalizeWorldTimeState(flushedCtx.world.worldTime);
  const nextWt: WorldTimeState = {
    ...latestWt,
    running: false,
    lastProcessedAt: safeNow,
    pausedReason: latestWt.pausedReason === 'game_over' ? 'game_over' : reason,
  };

  return {
    ok: true,
    ctx: updateContextWorldTime(flushedCtx, nextWt),
    blockedReason: nextWt.pausedReason ?? reason,
    message: null,
    daysAdvanced,
    warning,
  };
}

/**
 * Changes world time speed multiplier cleanly:
 * 1) If currently running, flushes elapsed progress up to `nowMs` at the OLD speed.
 * 2) Applies the new speed while preserving fractionalDayProgress and setting lastProcessedAt = nowMs.
 */
export function changeWorldTimeSpeed(
  inputCtx: SimContext,
  nextSpeed: WorldTimeSpeed,
  nowMs: number,
  options?: {
    combat?: CombatState | null;
    activeEvent?: ActiveEventModal | null;
    blockers?: WorldTimeBlockers;
  }
): WorldTimeControlResult {
  const safeSpeed = normalizeWorldTimeSpeed(nextSpeed);
  const safeNow = typeof nowMs === 'number' && Number.isFinite(nowMs) && nowMs >= 0 ? nowMs : 0;
  const baseCtx = ensureWorldTimeOnContext(inputCtx);
  const wt = normalizeWorldTimeState(baseCtx.world.worldTime);

  let currentCtx = baseCtx;
  let daysAdvanced = 0;
  let warning: string | null = null;

  if (wt.running) {
    const synced = syncWorldTime(baseCtx, safeNow, options);
    currentCtx = synced.ctx;
    daysAdvanced = synced.daysAdvanced;
    warning = synced.warning;
  }

  const latestWt = normalizeWorldTimeState(currentCtx.world.worldTime);
  const nextWt: WorldTimeState = {
    ...latestWt,
    speedMultiplier: safeSpeed,
    lastProcessedAt: latestWt.running ? safeNow : latestWt.lastProcessedAt,
  };

  return {
    ok: true,
    ctx: updateContextWorldTime(currentCtx, nextWt),
    blockedReason: latestWt.pausedReason ?? null,
    message: null,
    daysAdvanced,
    warning,
  };
}

/**
 * Automatically flushes & pauses world time if a blocking state is active.
 */
export function pauseWorldTimeIfNeeded(
  inputCtx: SimContext,
  nowMs: number,
  options?: {
    combat?: CombatState | null;
    activeEvent?: ActiveEventModal | null;
    blockers?: WorldTimeBlockers;
  }
): WorldTimeControlResult {
  const baseCtx = ensureWorldTimeOnContext(inputCtx);
  const blocker = resolveWorldTimeBlocker(baseCtx, options);
  if (!blocker) {
    return {
      ok: true,
      ctx: baseCtx,
      blockedReason: null,
      message: null,
      daysAdvanced: 0,
      warning: null,
    };
  }

  const wt = normalizeWorldTimeState(baseCtx.world.worldTime);
  if (!wt.running && wt.pausedReason === blocker) {
    return {
      ok: true,
      ctx: baseCtx,
      blockedReason: blocker,
      message: null,
      daysAdvanced: 0,
      warning: null,
    };
  }

  return pauseWorldTime(baseCtx, nowMs, blocker);
}

/**
 * Advances the world by EXACTLY 1 game day using the existing advanceTime pipeline.
 * - Blocks cleanly during combat, pending event modal, heart demon, or game over.
 * - Temporarily pauses the real-time clock while stepping, then restores the
 *   previous running/paused state and preserves speedMultiplier & fractionalDayProgress.
 */
export function stepOneGameDay(
  inputCtx: SimContext,
  nowMs: number,
  options?: {
    combat?: CombatState | null;
    activeEvent?: ActiveEventModal | null;
    blockers?: WorldTimeBlockers;
  }
): WorldTimeControlResult {
  const baseCtx = ensureWorldTimeOnContext(inputCtx);
  const safeNow = typeof nowMs === 'number' && Number.isFinite(nowMs) && nowMs >= 0 ? nowMs : 0;
  const blocker = resolveWorldTimeBlocker(baseCtx, options);
  if (blocker) {
    return {
      ok: false,
      ctx: baseCtx,
      blockedReason: blocker,
      message: getBlockerMessage(blocker),
      daysAdvanced: 0,
      warning: null,
    };
  }

  const prevWt = normalizeWorldTimeState(baseCtx.world.worldTime);
  const wasRunning = prevWt.running;
  const preservedSpeed = prevWt.speedMultiplier;
  const preservedFraction = prevWt.fractionalDayProgress;

  // Pause clock during manual day step to prevent double counting
  const pausedCtx = updateContextWorldTime(baseCtx, {
    ...prevWt,
    running: false,
    lastProcessedAt: safeNow,
  });

  const beforeDay = pausedCtx.world.day;
  const adv = advanceTime(pausedCtx, 1, { suppressEvents: true });
  const daysAdvanced = Math.max(0, adv.ctx.world.day - beforeDay);

  // If stepping triggered a new blocker (e.g., heart demon or game over), keep paused!
  const postBlocker = resolveWorldTimeBlocker(adv.ctx, options);
  const shouldResume = wasRunning && !postBlocker;
  const restoredWt: WorldTimeState = {
    ...normalizeWorldTimeState(adv.ctx.world.worldTime),
    running: shouldResume,
    speedMultiplier: preservedSpeed,
    fractionalDayProgress: preservedFraction,
    lastProcessedAt: safeNow,
    pausedReason: shouldResume ? null : postBlocker ?? prevWt.pausedReason ?? 'manual',
  };

  return {
    ok: true,
    ctx: updateContextWorldTime(adv.ctx, restoredWt),
    blockedReason: postBlocker ?? null,
    message: postBlocker
      ? getBlockerMessage(postBlocker)
      : daysAdvanced > 0
        ? `Đã sang ngày mới (Ngày ${adv.ctx.world.day}).`
        : null,
    daysAdvanced,
    warning: null,
  };
}


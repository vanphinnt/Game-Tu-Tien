import { EQUIPMENT_SET_MAP } from '../data/equipmentSetsData';
import { ROAMING_BOSS_DEFS, ROAMING_BOSS_MAP } from '../data/roamingBossesAndInnsData';
import type { RoamingBossDef, RoamingBossState, WorldState } from '../types/game';

/** Simple deterministic Mulberry32-style step without external deps. */
function nextDetRand(seed: number): { value: number; nextSeed: number } {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextSeed: (seed + 1) | 0 };
}

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}

export function ensureRoamingBossDefaults(world: WorldState): WorldState {
  const existing = world.roamingBosses ?? {};
  let seed = world.roamingBossSeed ?? 11022026;
  let changed = !world.roamingBosses;
  const nextBosses: Record<string, RoamingBossState> = { ...existing };

  for (const def of ROAMING_BOSS_DEFS) {
    if (nextBosses[def.id]) continue;
    changed = true;
    const rLoc = nextDetRand(seed ^ hashSeed(def.id));
    seed = rLoc.nextSeed;
    const locIdx = Math.floor(rLoc.value * def.validLocationIds.length) % def.validLocationIds.length;
    const stay = Math.max(10, Math.min(30, def.stayMaxDays));
    const rOffset = nextDetRand(seed ^ hashSeed(`${def.id}:stay`));
    seed = rOffset.nextSeed;
    const initialStay = Math.max(10, Math.min(stay, Math.floor(stay * 0.6 + rOffset.value * stay * 0.4)));

    nextBosses[def.id] = {
      bossId: def.id,
      currentLocationId: def.validLocationIds[locIdx],
      arrivedDay: world.day,
      departDay: world.day + initialStay,
      alive: true,
      respawnDay: world.day,
      inCombat: false,
      defeatedCount: 0,
      cycleIndex: 0,
    };
  }

  if (!changed) return world;
  return {
    ...world,
    roamingBosses: nextBosses,
    roamingBossSeed: seed,
    lastRoamingBossProcessedDay: world.lastRoamingBossProcessedDay ?? world.day,
  };
}

/**
 * Deterministically advances all Roaming Bosses up to `world.day`.
 * Guarantees:
 * - Idempotent across repeated calls for the same day (safe for offline catch-up).
 * - Never moves a boss while `inCombat === true`.
 * - Each boss stays at one valid location for AT MOST 30 game days.
 * - Defeated bosses follow a separate respawn cycle.
 */
export function advanceRoamingBosses(world: WorldState): WorldState {
  const base = ensureRoamingBossDefaults(world);
  if ((base.lastRoamingBossProcessedDay ?? 0) >= base.day) {
    return base;
  }

  let seed = base.roamingBossSeed ?? 11022026;
  const nextBosses: Record<string, RoamingBossState> = {};

  for (const def of ROAMING_BOSS_DEFS) {
    const prev = base.roamingBosses![def.id];
    const st: RoamingBossState = { ...prev };

    // Lock movement while actively engaged in combat
    if (st.inCombat) {
      nextBosses[def.id] = st;
      continue;
    }

    // Handle respawn cycle when dead
    if (!st.alive) {
      if (base.day >= st.respawnDay) {
        const pick = pickNextLocation(def, st.currentLocationId, seed ^ hashSeed(`${def.id}:respawn:${base.day}`));
        seed = pick.nextSeed;
        const stay = Math.max(10, Math.min(30, def.stayMaxDays));
        st.alive = true;
        st.currentLocationId = pick.locationId;
        st.arrivedDay = base.day;
        st.departDay = base.day + stay;
        st.cycleIndex += 1;
      }
      nextBosses[def.id] = st;
      continue;
    }

    // Relocate if stay expired (>= departDay or > 30 days since arrivedDay)
    const maxAllowedStay = Math.min(30, def.stayMaxDays);
    while (base.day >= st.departDay || base.day - st.arrivedDay >= maxAllowedStay) {
      const pick = pickNextLocation(
        def,
        st.currentLocationId,
        seed ^ hashSeed(`${def.id}:move:${st.cycleIndex + 1}`)
      );
      seed = pick.nextSeed;
      st.currentLocationId = pick.locationId;
      st.arrivedDay = Math.min(base.day, st.departDay);
      st.departDay = st.arrivedDay + maxAllowedStay;
      st.cycleIndex += 1;
      // Guard against runaway loops on huge day skips
      if (base.day - st.arrivedDay < maxAllowedStay) break;
    }

    nextBosses[def.id] = st;
  }

  return {
    ...base,
    roamingBosses: nextBosses,
    roamingBossSeed: seed,
    lastRoamingBossProcessedDay: base.day,
  };
}

function pickNextLocation(
  def: RoamingBossDef,
  currentLocationId: string,
  seed: number
): { locationId: string; nextSeed: number } {
  const pool = def.validLocationIds.filter((id) => id !== currentLocationId);
  const candidates = pool.length > 0 ? pool : def.validLocationIds;
  const r = nextDetRand(seed);
  const idx = Math.floor(r.value * candidates.length) % candidates.length;
  return { locationId: candidates[idx], nextSeed: r.nextSeed };
}

export function getRoamingBossesAtLocation(
  world: WorldState,
  locationId: string
): Array<{ def: RoamingBossDef; state: RoamingBossState }> {
  const safe = ensureRoamingBossDefaults(world);
  const out: Array<{ def: RoamingBossDef; state: RoamingBossState }> = [];
  for (const def of ROAMING_BOSS_DEFS) {
    const st = safe.roamingBosses?.[def.id];
    if (st && st.alive && st.currentLocationId === locationId) {
      out.push({ def, state: st });
    }
  }
  return out;
}

export function setRoamingBossInCombat(
  world: WorldState,
  bossId: string,
  inCombat: boolean
): WorldState {
  const safe = ensureRoamingBossDefaults(world);
  const prev = safe.roamingBosses?.[bossId];
  if (!prev) return safe;
  return {
    ...safe,
    roamingBosses: {
      ...safe.roamingBosses!,
      [bossId]: { ...prev, inCombat },
    },
  };
}

/**
 * Deterministic Roaming Boss defeat resolution:
 * - Marks boss defeated with separate respawn cycle
 * - Drops guaranteed breakthrough material + bonus mat + Upper set piece (deterministic by encounter seed)
 */
export function resolveRoamingBossDefeat(
  world: WorldState,
  bossId: string
): {
  world: WorldState;
  rewards: { itemId: string; qty: number }[];
  respawnDay: number;
} {
  const safe = ensureRoamingBossDefaults(world);
  const def = ROAMING_BOSS_MAP[bossId];
  const prev = safe.roamingBosses?.[bossId];
  if (!def || !prev) {
    return { world: safe, rewards: [], respawnDay: safe.day + 20 };
  }

  const rSeed = (safe.roamingBossSeed ?? 11022026) ^ hashSeed(`${bossId}:kill:${prev.defeatedCount}:${safe.day}`);
  const rResp = nextDetRand(rSeed);
  const respawnSpan = Math.max(1, def.respawnMaxDays - def.respawnMinDays);
  const respawnDays = def.respawnMinDays + Math.floor(rResp.value * (respawnSpan + 1));
  const respawnDay = safe.day + respawnDays;

  const rewards: { itemId: string; qty: number }[] = [
    { itemId: def.guaranteedBreakthroughMatId, qty: 1 },
    ...(def.exclusiveFoundationTreasureId ? [{ itemId: def.exclusiveFoundationTreasureId, qty: 1 }] : []),
  ];

  const rBonus = nextDetRand(rResp.nextSeed);
  if (def.bonusBreakthroughMatIds.length > 0 && rBonus.value < 0.72) {
    const bIdx = Math.floor(rBonus.value * def.bonusBreakthroughMatIds.length) % def.bonusBreakthroughMatIds.length;
    rewards.push({ itemId: def.bonusBreakthroughMatIds[bIdx], qty: 1 });
  }

  const rSet = nextDetRand(rBonus.nextSeed);
  const upperSet = EQUIPMENT_SET_MAP[def.upperSetId];
  if (upperSet && rSet.value < def.upperSetDropChance) {
    const pIdx = Math.floor((rSet.value / Math.max(0.01, def.upperSetDropChance)) * upperSet.pieceIds.length) % upperSet.pieceIds.length;
    rewards.push({ itemId: upperSet.pieceIds[pIdx], qty: 1 });
  } else if (def.fragmentItemId) {
    rewards.push({ itemId: def.fragmentItemId, qty: 1 });
  }

  const nextWorld: WorldState = {
    ...safe,
    roamingBossSeed: rSet.nextSeed,
    roamingBosses: {
      ...safe.roamingBosses!,
      [bossId]: {
        ...prev,
        alive: false,
        inCombat: false,
        defeatedCount: prev.defeatedCount + 1,
        lastDefeatedDay: safe.day,
        respawnDay,
      },
    },
  };

  return { world: nextWorld, rewards, respawnDay };
}

export function getAllRoamingBossStatuses(
  world: WorldState
): Array<{ def: RoamingBossDef; state: RoamingBossState; daysUntilMove: number; daysUntilRespawn: number }> {
  const safe = ensureRoamingBossDefaults(world);
  return ROAMING_BOSS_DEFS.map((def) => {
    const state = safe.roamingBosses![def.id];
    return {
      def,
      state,
      daysUntilMove: Math.max(0, state.departDay - safe.day),
      daysUntilRespawn: state.alive ? 0 : Math.max(0, state.respawnDay - safe.day),
    };
  });
}

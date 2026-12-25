import { ENEMY_MAP, ITEM_MAP, LOCATION_MAP, REALMS, SECT_MAP, TECHNIQUE_MAP } from '../data/gameData';
import {
  ANCIENT_RUINS,
  ANCIENT_RUIN_MAP,
  SECRET_REALMS,
  SECRET_REALM_MAP,
} from '../data/phase4Data';
import {
  STAGE12_CLUES,
  STAGE12_CLUE_MAP,
  STAGE12_HAZARDS,
  STAGE12_INHERITANCES,
  STAGE12_INHERITANCE_MAP,
  STAGE12_LOCATION_SECRET_NODES,
  STAGE12_OPPORTUNITIES,
  STAGE12_OPPORTUNITY_MAP,
  STAGE12_REALM_CATEGORY_LABELS,
  STAGE12_TRAP_CHALLENGES,
} from '../data/stage12/explorationData';
import type {
  CollectedClueRecord,
  CoreStats,
  ElementType,
  ExplorationJournalEntry,
  FactionState,
  InheritanceChainProgress,
  LocationExplorationProgress,
  LogEntry,
  NpcState,
  PlayerExplorationState,
  PlayerState,
  RuinProgressState,
  SecretRealmDef,
  SecretRealmEncounter,
  SecretRealmRunState,
  SecretRealmWorldEntry,
  Stage12LocationSecretNodeDef,
  Stage12TrapCategory,
  WorldEventRecord,
  WorldExplorationState,
  WorldState,
} from '../types/game';
import {
  getFormationAggregate,
  grantPlayerExp,
  p4AddItem,
  p4Clamp,
  p4GetItemQty,
  p4Log,
  p4RemoveItem,
  p4Uid,
} from './deepCrafting';
import {
  ensureSimRngOnWorld,
  markNpcDead,
  nextWorldInt,
  nextWorldRandom,
  recordWorldEvent,
} from './worldSimulation';

// =========================================================================
// DETERMINISTIC SEEDED PRNG FOR EXPLORATION & SECRET REALMS
// =========================================================================

function hashExplorationSeed(text: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicFloat(seed: number): number {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function getPlayerElements(player: PlayerState): Set<ElementType> {
  const out = new Set<ElementType>();
  for (const entry of player.spiritRoots?.entries ?? []) {
    out.add(entry.element);
  }
  const activeTech = TECHNIQUE_MAP[player.activeTechniqueId];
  if (activeTech?.element) out.add(activeTech.element);
  for (const sup of activeTech?.supportedElements ?? []) out.add(sup);
  return out;
}

// =========================================================================
// STAGE 12 EXPLORATION STATE INITIALIZATION & NORMALIZATION (SCHEMA V5)
// =========================================================================

export function getDefaultDiscoveredRealmIds(): string[] {
  return SECRET_REALMS.filter((r) => !r.hiddenUntilDiscovered).map((r) => r.id);
}

export function createInitialExplorationState(): PlayerExplorationState {
  return {
    discoveredRealmIds: getDefaultDiscoveredRealmIds(),
    discoveredRuinIds: ANCIENT_RUINS.filter((r) => !r.clueRequired).map((r) => r.id),
    suspectedRegionHints: {},
    collectedClues: {},
    locationSecrets: {},
    triggeredOpportunityIds: [],
    claimedOpportunityIds: [],
    inheritanceChains: {},
    majorChoices: [],
    journalEntries: [],
    processedEventIds: [],
  };
}

export function ensureExplorationState(player: PlayerState): PlayerState {
  const defaults = createInitialExplorationState();
  const cur = player.explorationState;
  const ruinClues = player.ruinProgress?.discoveredClues ?? [];
  const defaultDiscovered = new Set(defaults.discoveredRealmIds);

  if (!cur) {
    const collectedFromRuins: Record<string, CollectedClueRecord> = {};
    for (const cid of ruinClues) {
      const def = STAGE12_CLUE_MAP[cid];
      if (def) {
        collectedFromRuins[cid] = {
          id: def.id,
          title: def.title,
          detail: def.detail,
          targetType: def.targetType,
          targetId: def.targetId,
          regionId: def.regionId,
          locationId: def.locationId,
          sourceLabel: 'Di tích cổ',
          discoveredDay: 1,
        };
        if (def.targetType === 'realm') defaultDiscovered.add(def.targetId);
      }
    }
    return {
      ...player,
      explorationState: {
        ...defaults,
        discoveredRealmIds: Array.from(defaultDiscovered),
        collectedClues: collectedFromRuins,
      },
    };
  }

  const discoveredRealmSet = new Set<string>([
    ...defaults.discoveredRealmIds,
    ...(Array.isArray(cur.discoveredRealmIds) ? cur.discoveredRealmIds : []),
  ]);

  const collectedClues: Record<string, CollectedClueRecord> = {
    ...(cur.collectedClues && typeof cur.collectedClues === 'object' ? cur.collectedClues : {}),
  };
  for (const cid of ruinClues) {
    if (!collectedClues[cid] && STAGE12_CLUE_MAP[cid]) {
      const def = STAGE12_CLUE_MAP[cid];
      collectedClues[cid] = {
        id: def.id,
        title: def.title,
        detail: def.detail,
        targetType: def.targetType,
        targetId: def.targetId,
        regionId: def.regionId,
        locationId: def.locationId,
        sourceLabel: 'Di tích cổ',
        discoveredDay: 1,
      };
      if (def.targetType === 'realm') discoveredRealmSet.add(def.targetId);
    }
  }

  const normalized: PlayerExplorationState = {
    discoveredRealmIds: Array.from(discoveredRealmSet),
    discoveredRuinIds: Array.from(
      new Set([
        ...defaults.discoveredRuinIds,
        ...(Array.isArray(cur.discoveredRuinIds) ? cur.discoveredRuinIds : []),
      ])
    ),
    suspectedRegionHints:
      cur.suspectedRegionHints && typeof cur.suspectedRegionHints === 'object'
        ? { ...cur.suspectedRegionHints }
        : {},
    collectedClues,
    locationSecrets:
      cur.locationSecrets && typeof cur.locationSecrets === 'object' ? { ...cur.locationSecrets } : {},
    triggeredOpportunityIds: Array.isArray(cur.triggeredOpportunityIds)
      ? Array.from(new Set(cur.triggeredOpportunityIds))
      : [],
    claimedOpportunityIds: Array.from(
      new Set([
        ...(Array.isArray(cur.claimedOpportunityIds) ? cur.claimedOpportunityIds : []),
        ...(player.ruinProgress?.claimedInheritanceIds ?? []),
      ])
    ),
    inheritanceChains:
      cur.inheritanceChains && typeof cur.inheritanceChains === 'object' ? { ...cur.inheritanceChains } : {},
    majorChoices: Array.isArray(cur.majorChoices) ? cur.majorChoices.slice(0, 60) : [],
    journalEntries: Array.isArray(cur.journalEntries) ? cur.journalEntries.slice(0, 120) : [],
    processedEventIds: Array.isArray(cur.processedEventIds)
      ? Array.from(new Set(cur.processedEventIds)).slice(-200)
      : [],
  };

  return {
    ...player,
    explorationState: normalized,
  };
}

export function createInitialWorldExplorationState(): WorldExplorationState {
  return {
    npcRealmEvents: {},
    factionRealmContests: {},
    activeRealmAnomalies: {},
  };
}

export function ensureWorldExplorationState(world: WorldState): WorldState {
  const cur = world.explorationWorld;
  if (
    cur &&
    cur.npcRealmEvents &&
    cur.factionRealmContests &&
    cur.activeRealmAnomalies
  ) {
    return world;
  }
  return {
    ...world,
    explorationWorld: {
      npcRealmEvents: cur?.npcRealmEvents ? { ...cur.npcRealmEvents } : {},
      factionRealmContests: cur?.factionRealmContests ? { ...cur.factionRealmContests } : {},
      activeRealmAnomalies: cur?.activeRealmAnomalies ? { ...cur.activeRealmAnomalies } : {},
    },
  };
}

function appendJournalEntry(
  playerIn: PlayerState,
  entry: ExplorationJournalEntry
): PlayerState {
  const p = ensureExplorationState(playerIn);
  const st = p.explorationState!;
  if (st.journalEntries.some((j) => j.id === entry.id)) {
    return p;
  }
  return {
    ...p,
    explorationState: {
      ...st,
      journalEntries: [entry, ...st.journalEntries].slice(0, 120),
    },
  };
}

export function isSecretRealmDiscovered(
  player: PlayerState,
  world: WorldState,
  realmId: string
): boolean {
  const def = SECRET_REALM_MAP[realmId];
  if (!def) return false;
  if (!def.hiddenUntilDiscovered) return true;
  if (player.explorationState?.discoveredRealmIds?.includes(realmId)) return true;
  if (world.secretRealms?.[realmId]?.discoveredByPlayer) return true;
  return false;
}

export function grantExplorationClue(
  playerIn: PlayerState,
  worldIn: WorldState,
  logsIn: LogEntry[],
  clueId: string,
  sourceLabel: string
): { player: PlayerState; world: WorldState; logs: LogEntry[]; isNew: boolean; unlockedRealmName?: string } {
  const p0 = ensureRuinProgress(ensureExplorationState(playerIn));
  const w0 = ensureWorldExplorationState(worldIn);
  const clue = STAGE12_CLUE_MAP[clueId];
  const st = p0.explorationState!;
  const ruinProg = p0.ruinProgress!;

  const already = Boolean(st.collectedClues[clueId]);
  if (!clue) {
    if (ruinProg.discoveredClues.includes(clueId)) {
      return { player: p0, world: w0, logs: logsIn, isNew: false };
    }
    const nextRuinProg = {
      ...ruinProg,
      discoveredClues: [...ruinProg.discoveredClues, clueId],
    };
    return {
      player: { ...p0, ruinProgress: nextRuinProg },
      world: w0,
      logs: logsIn,
      isNew: true,
    };
  }

  let nextWorld = w0;
  let nextDiscoveredRealms = [...st.discoveredRealmIds];
  let unlockedRealmName: string | undefined;

  if (clue.targetType === 'realm' && SECRET_REALM_MAP[clue.targetId]) {
    if (!nextDiscoveredRealms.includes(clue.targetId)) {
      nextDiscoveredRealms.push(clue.targetId);
      unlockedRealmName = SECRET_REALM_MAP[clue.targetId].name;
    }
    const curEntry = w0.secretRealms?.[clue.targetId];
    if (curEntry && !curEntry.discoveredByPlayer) {
      nextWorld = {
        ...w0,
        secretRealms: {
          ...(w0.secretRealms ?? {}),
          [clue.targetId]: { ...curEntry, discoveredByPlayer: true },
        },
      };
    }
  }

  const nextHints = { ...st.suspectedRegionHints };
  if (clue.regionId) {
    const arr = nextHints[clue.regionId] ?? [];
    if (!arr.includes(clue.hintNote)) {
      nextHints[clue.regionId] = [...arr, clue.hintNote];
    }
  }

  const nextInhChains = { ...st.inheritanceChains };
  if (clue.targetType === 'inheritance' && STAGE12_INHERITANCE_MAP[clue.targetId]) {
    const existing = nextInhChains[clue.targetId];
    if (!existing) {
      nextInhChains[clue.targetId] = {
        inheritanceId: clue.targetId,
        currentStep: 1,
        clueFound: true,
        siteFound: false,
        trialPassed: false,
        meaningUnderstood: false,
        outcome: 'in_progress',
      };
    } else if (!existing.clueFound) {
      nextInhChains[clue.targetId] = { ...existing, clueFound: true };
    }
  }

  const nextClues = {
    ...st.collectedClues,
    [clue.id]: st.collectedClues[clue.id] ?? {
      id: clue.id,
      title: clue.title,
      detail: clue.detail,
      targetType: clue.targetType,
      targetId: clue.targetId,
      regionId: clue.regionId,
      locationId: clue.locationId,
      sourceLabel,
      discoveredDay: w0.day,
    },
  };

  const nextRuinClues = ruinProg.discoveredClues.includes(clue.id)
    ? ruinProg.discoveredClues
    : [...ruinProg.discoveredClues, clue.id];

  let nextPlayer: PlayerState = {
    ...p0,
    ruinProgress: { ...ruinProg, discoveredClues: nextRuinClues },
    explorationState: {
      ...st,
      discoveredRealmIds: nextDiscoveredRealms,
      suspectedRegionHints: nextHints,
      collectedClues: nextClues,
      inheritanceChains: nextInhChains,
    },
  };

  let nextLogs = logsIn;
  if (!already) {
    nextPlayer = appendJournalEntry(nextPlayer, {
      id: `j_clue_${clue.id}`,
      day: w0.day,
      kind: 'clue',
      title: `Manh mối: ${clue.title}`,
      summary: `${clue.detail}${unlockedRealmName ? ` (Đã định vị bí cảnh ${unlockedRealmName})` : ''}`,
      locationId: clue.locationId,
      realmId: clue.targetType === 'realm' ? clue.targetId : undefined,
    });
    nextLogs = p4Log(
      logsIn,
      w0.day,
      'bi_canh',
      `Phát hiện manh mối "${clue.title}" (${sourceLabel}): ${clue.detail}`
    );
  }

  return {
    player: nextPlayer,
    world: nextWorld,
    logs: nextLogs,
    isNew: !already,
    unlockedRealmName,
  };
}

// =========================================================================
// RUINS PROGRESS & SECRET REALMS WORLD CYCLES
// =========================================================================

export function createInitialRuinProgress(): RuinProgressState {
  return {
    solvedRuinIds: [],
    defeatedGuardianRuinIds: [],
    claimedInheritanceIds: [],
    discoveredClues: [],
    explorationCounts: {},
  };
}

export function ensureRuinProgress(player: PlayerState): PlayerState {
  if (player.ruinProgress) return player;
  return { ...player, ruinProgress: createInitialRuinProgress() };
}

export function createInitialSecretRealmsState(npcs: NpcState[]): Record<string, SecretRealmWorldEntry> {
  const map: Record<string, SecretRealmWorldEntry> = {};
  for (const r of SECRET_REALMS) {
    const mode = r.spawnMode ?? 'timed';
    const isStarter = r.id === 'sr_thanh_moc';
    const isHuyenAm = r.id === 'sr_huyen_am';

    let openDaysLeft = 0;
    let cooldownDaysLeft = 0;
    if (mode === 'fixed') {
      openDaysLeft = Math.max(999, r.openDurationDays || 365);
      cooldownDaysLeft = 0;
    } else if (mode === 'event') {
      openDaysLeft = 0;
      cooldownDaysLeft = 0;
    } else {
      openDaysLeft = isStarter ? r.openDurationDays : 0;
      cooldownDaysLeft = isStarter ? 0 : isHuyenAm ? 45 : Math.round(r.cooldownDays * 0.5);
    }

    const competitors =
      openDaysLeft > 0
        ? npcs
            .filter((n) => n.alive && n.realmIndex >= r.minRealm)
            .slice(0, 2)
            .map((n) => n.id)
        : [];

    map[r.id] = {
      realmId: r.id,
      openDaysLeft,
      cooldownDaysLeft,
      sessionCount: openDaysLeft > 0 ? 1 : 0,
      enteredInCurrentSession: false,
      npcCompetitorIds: competitors,
      discoveredByPlayer: !r.hiddenUntilDiscovered,
      occupiedFactionId: r.guardingFactionId ?? null,
      factionTollStones: r.guardingFactionId ? Math.max(10, Math.round(r.entryFeeStones * 0.25)) : 0,
      npcClaimedOppIds: [],
      npcMissingIds: [],
      npcInjuredIds: [],
    };
  }
  return map;
}

export function getSecretRealmEntry(
  world: WorldState,
  realmId: string
): SecretRealmWorldEntry | undefined {
  const fromMap = world.secretRealms?.[realmId];
  if (fromMap) return fromMap;
  if (realmId === 'sr_huyen_am') {
    const legacyOpen =
      typeof world.secretRealmOpenDays === 'number' && Number.isFinite(world.secretRealmOpenDays)
        ? Math.max(0, world.secretRealmOpenDays)
        : 0;
    const legacyCd =
      typeof world.secretRealmCooldown === 'number' && Number.isFinite(world.secretRealmCooldown)
        ? Math.max(0, world.secretRealmCooldown)
        : 45;
    return {
      realmId,
      openDaysLeft: legacyOpen,
      cooldownDaysLeft: legacyOpen > 0 ? 0 : legacyCd,
      sessionCount: legacyOpen > 0 ? 1 : 0,
      enteredInCurrentSession: false,
      npcCompetitorIds: [],
      discoveredByPlayer: true,
    };
  }
  return undefined;
}

export function ensureWorldSecretRealms(world: WorldState, npcs: NpcState[]): WorldState {
  const wExpl = ensureWorldExplorationState(world);
  if (wExpl.secretRealms && Object.keys(wExpl.secretRealms).length >= SECRET_REALMS.length) {
    let dirty = false;
    const cleaned: Record<string, SecretRealmWorldEntry> = { ...wExpl.secretRealms };
    for (const def of SECRET_REALMS) {
      const e = cleaned[def.id];
      if (!e) continue;
      const open = Number.isFinite(e.openDaysLeft) ? Math.max(0, e.openDaysLeft) : 0;
      const cd = Number.isFinite(e.cooldownDaysLeft) ? Math.max(0, e.cooldownDaysLeft) : def.cooldownDays;
      const sess = Number.isFinite(e.sessionCount) ? Math.max(0, e.sessionCount) : 0;
      const entered = typeof e.enteredInCurrentSession === 'boolean' ? e.enteredInCurrentSession : false;
      const comps = Array.isArray(e.npcCompetitorIds) ? e.npcCompetitorIds : [];
      if (
        open !== e.openDaysLeft ||
        cd !== e.cooldownDaysLeft ||
        sess !== e.sessionCount ||
        entered !== e.enteredInCurrentSession ||
        comps !== e.npcCompetitorIds
      ) {
        cleaned[def.id] = {
          ...e,
          realmId: e.realmId || def.id,
          openDaysLeft: open,
          cooldownDaysLeft: cd,
          sessionCount: sess,
          enteredInCurrentSession: entered,
          npcCompetitorIds: comps,
          discoveredByPlayer: e.discoveredByPlayer ?? !def.hiddenUntilDiscovered,
        };
        dirty = true;
      }
    }
    return dirty ? { ...wExpl, secretRealms: cleaned } : wExpl;
  }

  const base = createInitialSecretRealmsState(npcs);
  const merged = { ...base, ...(wExpl.secretRealms ?? {}) };
  for (const def of SECRET_REALMS) {
    const e = merged[def.id];
    const b = base[def.id];
    if (!e || !b) continue;
    merged[def.id] = {
      ...b,
      ...e,
      realmId: typeof e.realmId === 'string' && e.realmId.trim() ? e.realmId : def.id,
      openDaysLeft: Number.isFinite(e.openDaysLeft) ? Math.max(0, e.openDaysLeft) : b.openDaysLeft,
      cooldownDaysLeft: Number.isFinite(e.cooldownDaysLeft) ? Math.max(0, e.cooldownDaysLeft) : b.cooldownDaysLeft,
      sessionCount: Number.isFinite(e.sessionCount) ? Math.max(0, e.sessionCount) : b.sessionCount,
      enteredInCurrentSession: typeof e.enteredInCurrentSession === 'boolean' ? e.enteredInCurrentSession : false,
      npcCompetitorIds: Array.isArray(e.npcCompetitorIds) ? e.npcCompetitorIds : b.npcCompetitorIds,
      discoveredByPlayer: typeof e.discoveredByPlayer === 'boolean' ? e.discoveredByPlayer : b.discoveredByPlayer,
      npcClaimedOppIds: Array.isArray(e.npcClaimedOppIds) ? e.npcClaimedOppIds : [],
      npcMissingIds: Array.isArray(e.npcMissingIds) ? e.npcMissingIds : [],
      npcInjuredIds: Array.isArray(e.npcInjuredIds) ? e.npcInjuredIds : [],
    };
  }
  if (merged.sr_huyen_am) {
    const legacyOpen =
      typeof wExpl.secretRealmOpenDays === 'number' && Number.isFinite(wExpl.secretRealmOpenDays)
        ? Math.max(0, wExpl.secretRealmOpenDays)
        : 0;
    const legacyCd =
      typeof wExpl.secretRealmCooldown === 'number' && Number.isFinite(wExpl.secretRealmCooldown)
        ? Math.max(0, wExpl.secretRealmCooldown)
        : merged.sr_huyen_am.cooldownDaysLeft;
    merged.sr_huyen_am = {
      ...merged.sr_huyen_am,
      openDaysLeft: legacyOpen > 0 ? legacyOpen : merged.sr_huyen_am.openDaysLeft,
      cooldownDaysLeft: legacyOpen > 0 ? 0 : legacyCd,
      sessionCount: Math.max(merged.sr_huyen_am.sessionCount, legacyOpen > 0 ? 1 : 0),
    };
  }
  return { ...wExpl, secretRealms: merged };
}

export function closeExpiredSecretRealmRun(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[]
): { player: PlayerState; logs: LogEntry[] } {
  const run = player.secretRealmRun;
  if (!run || run.finished) return { player, logs };
  const entry = getSecretRealmEntry(world, run.realmId);
  if (!entry || entry.openDaysLeft > 0) return { player, logs };
  const def = SECRET_REALM_MAP[run.realmId];
  const closedRun: SecretRealmRunState = {
    ...run,
    activeEncounter: null,
    pendingCombatEnemyId: null,
    pendingNpcCombatId: null,
    finished: true,
    outcome: 'retreated',
    lastSummaryNote: 'Bí cảnh khép lại đúng lúc ngươi còn bên trong — cấm chế đẩy ra ngoài an toàn.',
  };
  let nextPlayer = appendJournalEntry(
    { ...player, secretRealmRun: closedRun },
    {
      id: `j_sr_expire_${run.realmId}_s${run.sessionNumber}_d${world.day}`,
      day: world.day,
      kind: 'realm',
      title: `Hết kỳ mở cửa: ${def?.name ?? run.realmId}`,
      summary: `Bí cảnh đóng lại, bảo toàn +${run.lootStones} LT và +${run.lootExp} tu vi.`,
      realmId: run.realmId,
    }
  );
  const nextLogs = p4Log(
    logs,
    world.day,
    'bi_canh',
    `${def?.name ?? 'Bí cảnh'} đã hết kỳ mở cửa, cấm chế tự động đẩy ngươi ra ngoài (bảo toàn +${run.lootStones} LT, +${run.lootExp} tu vi đã thu thập).`
  );
  return {
    player: nextPlayer,
    logs: nextLogs,
  };
}

function pickRealmCompetitors(
  world: WorldState,
  npcs: NpcState[],
  def: SecretRealmDef
): string[] {
  const eligible = npcs.filter((n) => n.alive && n.realmIndex >= def.minRealm);
  const pool = [...eligible];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = nextWorldInt(world, 0, i);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  if (pool.length <= 1) {
    void nextWorldRandom(world);
  }
  return pool.slice(0, 3).map((n) => n.id);
}

export function tickWorldSecretRealms(
  world: WorldState,
  npcs: NpcState[],
  logs: LogEntry[],
  days: number
): { world: WorldState; logs: LogEntry[] } {
  const safeDays = Math.max(0, Math.floor(days));
  let workingWorld =
    world.secretRealms?.sr_s12_tien_co_tan_gioi && world.explorationWorld && world.simRngState !== undefined
      ? world
      : ensureSimRngOnWorld(ensureWorldSecretRealms(world, npcs));
  if (safeDays <= 0) return { world: workingWorld, logs };

  let nextLogs = logs;
  const nextRealms: Record<string, SecretRealmWorldEntry> = { ...(workingWorld.secretRealms ?? {}) };
  const startDay = workingWorld.day - safeDays;

  for (let d = 1; d <= safeDays; d += 1) {
    const stepDay = startDay + d;
    workingWorld = { ...workingWorld, day: stepDay };

    for (const def of SECRET_REALMS) {
      const mode = def.spawnMode ?? 'timed';
      const cur = nextRealms[def.id] ?? {
        realmId: def.id,
        openDaysLeft: mode === 'fixed' ? Math.max(999, def.openDurationDays || 365) : 0,
        cooldownDaysLeft: mode === 'timed' ? def.cooldownDays : 0,
        sessionCount: mode === 'fixed' ? 1 : 0,
        enteredInCurrentSession: false,
        npcCompetitorIds: [],
        discoveredByPlayer: !def.hiddenUntilDiscovered,
      };
      let openDaysLeft = cur.openDaysLeft;
      let cooldownDaysLeft = cur.cooldownDaysLeft;
      let sessionCount = cur.sessionCount;
      let enteredInCurrentSession = cur.enteredInCurrentSession;
      let npcCompetitorIds = cur.npcCompetitorIds;
      let spawnReason = cur.spawnReason;
      let npcClaimedOppIds = cur.npcClaimedOppIds ?? [];

      if (mode === 'fixed') {
        openDaysLeft = Math.max(999, def.openDurationDays || 365, openDaysLeft || 365);
        cooldownDaysLeft = 0;
        if (sessionCount <= 0) sessionCount = 1;
      } else if (openDaysLeft > 0) {
        openDaysLeft -= 1;
        if (openDaysLeft <= 0) {
          openDaysLeft = 0;
          cooldownDaysLeft = def.cooldownDays;
          enteredInCurrentSession = false;
          npcCompetitorIds = [];
          npcClaimedOppIds = [];
          spawnReason = undefined;
          const closeEvt = recordWorldEvent(
            { ...workingWorld, secretRealms: nextRealms },
            nextLogs,
            {
              id: `evt_sr_close_${def.id}_s${sessionCount}_d${stepDay}`,
              kind: 'bi_canh_dong',
              title: `${def.name} Đóng Cửa`,
              summary: `${def.name} đã khép lại cấm chế, tiến vào kỳ tích tụ linh khí (${def.cooldownDays} ngày).`,
              startDay: stepDay,
              locationId: def.locationId,
              status: 'resolved',
            },
            'bi_canh'
          );
          workingWorld = closeEvt.world;
          nextLogs = closeEvt.logs;
        }
      } else if (mode === 'event') {
        // Event-triggered realms stay dormant until world event triggers or cooldown cools down
        if (cooldownDaysLeft > 0) {
          cooldownDaysLeft -= 1;
        } else {
          const activeTrigger = (workingWorld.worldEvents ?? []).find(
            (ev) => ev.status === 'active' && def.eventTriggerKinds?.includes(ev.kind)
          );
          if (activeTrigger) {
            openDaysLeft = def.openDurationDays;
            cooldownDaysLeft = 0;
            sessionCount += 1;
            enteredInCurrentSession = false;
            npcCompetitorIds = pickRealmCompetitors(workingWorld, npcs, def);
            npcClaimedOppIds = [];
            spawnReason = `Kích hoạt bởi sự kiện: ${activeTrigger.title}`;

            const openEvt = recordWorldEvent(
              { ...workingWorld, secretRealms: nextRealms },
              nextLogs,
              {
                id: `evt_sr_event_open_${def.id}_s${sessionCount}`,
                kind: 'bi_canh_mo',
                title: `Dị Tượng Khai Mở: ${def.name}`,
                summary: `${activeTrigger.title} đã chấn động linh mạch, khiến ${def.name} mở cửa trong ${def.openDurationDays} ngày!`,
                startDay: stepDay,
                endDay: stepDay + def.openDurationDays,
                locationId: def.locationId,
                status: 'active',
                importance: 'major',
              },
              'bi_canh'
            );
            workingWorld = openEvt.world;
            nextLogs = openEvt.logs;
          }
        }
      } else {
        cooldownDaysLeft -= 1;
        if (cooldownDaysLeft <= 0) {
          cooldownDaysLeft = 0;
          openDaysLeft = def.openDurationDays;
          sessionCount += 1;
          enteredInCurrentSession = false;
          npcCompetitorIds = pickRealmCompetitors(workingWorld, npcs, def);
          npcClaimedOppIds = [];

          const openEvt = recordWorldEvent(
            { ...workingWorld, secretRealms: nextRealms },
            nextLogs,
            {
              id: `evt_sr_open_${def.id}_s${sessionCount}`,
              kind: 'bi_canh_mo',
              title: `${def.name} Mở Cửa (Kỳ ${sessionCount})`,
              summary: `Dị tượng thiên địa bùng phát: ${def.name} đã mở cửa trong ${def.openDurationDays} ngày!`,
              startDay: stepDay,
              endDay: stepDay + def.openDurationDays,
              locationId: def.locationId,
              status: 'active',
            },
            'bi_canh'
          );
          workingWorld = openEvt.world;
          nextLogs = openEvt.logs;
        }
      }

      if (
        nextRealms[def.id] &&
        openDaysLeft === cur.openDaysLeft &&
        cooldownDaysLeft === cur.cooldownDaysLeft &&
        sessionCount === cur.sessionCount &&
        enteredInCurrentSession === cur.enteredInCurrentSession &&
        npcCompetitorIds === cur.npcCompetitorIds &&
        spawnReason === cur.spawnReason &&
        npcClaimedOppIds === cur.npcClaimedOppIds &&
        cur.realmId === def.id
      ) {
        continue;
      }

      nextRealms[def.id] = {
        ...cur,
        realmId: def.id,
        openDaysLeft,
        cooldownDaysLeft,
        sessionCount,
        enteredInCurrentSession,
        npcCompetitorIds,
        spawnReason,
        npcClaimedOppIds,
      };
    }
  }

  const huyenAm = nextRealms.sr_huyen_am;
  return {
    world: {
      ...workingWorld,
      day: startDay + safeDays,
      secretRealms: nextRealms,
      secretRealmOpenDays: huyenAm ? huyenAm.openDaysLeft : workingWorld.secretRealmOpenDays,
      secretRealmCooldown: huyenAm ? huyenAm.cooldownDaysLeft : workingWorld.secretRealmCooldown,
    },
    logs: nextLogs,
  };
}

// =========================================================================
// STAGE 12 NPC REALM COMPETITION & FACTION OCCUPATION (DAILY AUTONOMOUS HOOK)
// =========================================================================

export function tickStage12ExplorationWorldDay(
  playerIn: PlayerState,
  worldIn: WorldState,
  npcsIn: NpcState[],
  logsIn: LogEntry[]
): { player: PlayerState; world: WorldState; npcs: NpcState[]; logs: LogEntry[] } {
  let world =
    worldIn.secretRealms &&
    worldIn.secretRealms.sr_s12_tien_co_tan_gioi &&
    worldIn.explorationWorld &&
    worldIn.simRngState !== undefined
      ? worldIn
      : ensureSimRngOnWorld(ensureWorldSecretRealms(worldIn, npcsIn));
  let player = playerIn.explorationState ? playerIn : ensureExplorationState(playerIn);
  let npcs = npcsIn;
  let npcsCloned = false;
  let logs = logsIn;

  const ensureMutableNpcs = () => {
    if (!npcsCloned) {
      npcs = [...npcsIn];
      npcsCloned = true;
    }
    return npcs;
  };
  const updateNpcAt = (idx: number, updated: NpcState) => {
    const arr = ensureMutableNpcs();
    arr[idx] = updated;
  };

  let secretRealms = world.secretRealms ?? {};
  let secretRealmsDirty = false;
  const ensureMutableSecretRealms = () => {
    if (!secretRealmsDirty) {
      secretRealms = { ...secretRealms };
      secretRealmsDirty = true;
    }
    return secretRealms;
  };

  const prevExplWorld = world.explorationWorld;
  let explWorldDirty = false;
  let npcRealmEvents = prevExplWorld?.npcRealmEvents ?? {};
  let factionRealmContests = prevExplWorld?.factionRealmContests ?? {};
  const activeRealmAnomalies = prevExplWorld?.activeRealmAnomalies ?? {};
  let npcRealmEventsDirty = false;
  let factionContestsDirty = false;

  const ensureMutableNpcRealmEvents = () => {
    if (!npcRealmEventsDirty) {
      npcRealmEvents = { ...npcRealmEvents };
      npcRealmEventsDirty = true;
      explWorldDirty = true;
    }
    return npcRealmEvents;
  };
  const ensureMutableFactionContests = () => {
    if (!factionContestsDirty) {
      factionRealmContests = { ...factionRealmContests };
      factionContestsDirty = true;
      explWorldDirty = true;
    }
    return factionRealmContests;
  };

  const processedArr = player.explorationState?.processedEventIds ?? [];
  let processedSet: Set<string> | null = null;
  let processedDirty = false;

  // 1. Check event-linked secret realms immediately against active WorldEvents (wars, qi tide, ruin discoveries)
  const worldEvents = world.worldEvents ?? [];
  let activeEvents: WorldEventRecord[] | null = null;
  for (const def of SECRET_REALMS) {
    if (def.spawnMode !== 'event') continue;
    const entry = secretRealms[def.id];
    if (!entry || entry.openDaysLeft > 0 || entry.cooldownDaysLeft > 0) continue;
    if (activeEvents === null) {
      activeEvents = worldEvents.filter((e) => e.status === 'active');
    }
    if (activeEvents.length === 0) break;
    const trig = activeEvents.find((ev) => def.eventTriggerKinds?.includes(ev.kind));
    if (!trig) continue;

    const nextSess = entry.sessionCount + 1;
    const comps = pickRealmCompetitors(world, npcs, def);
    const srMap = ensureMutableSecretRealms();
    srMap[def.id] = {
      ...entry,
      openDaysLeft: def.openDurationDays,
      cooldownDaysLeft: 0,
      sessionCount: nextSess,
      enteredInCurrentSession: false,
      npcCompetitorIds: comps,
      spawnReason: `Khởi phát từ biến cố thế giới: ${trig.title}`,
      npcClaimedOppIds: [],
    };
    const openEvt = recordWorldEvent(
      { ...world, secretRealms: srMap },
      logs,
      {
        id: `evt_sr_s12_spawn_${def.id}_s${nextSess}`,
        kind: 'bi_canh_mo',
        title: `${def.name} Hiện Hình Sau Biến Cố`,
        summary: `${trig.title} làm lộ ra lối vào ${def.name} tại ${LOCATION_MAP[def.locationId]?.name ?? def.locationId}!`,
        startDay: world.day,
        endDay: world.day + def.openDurationDays,
        locationId: def.locationId,
        status: 'active',
        importance: 'major',
      },
      'bi_canh'
    );
    world = openEvt.world;
    logs = openEvt.logs;
  }

  // 2. Faction occupation / contest & rival NPC autonomous exploration in open realms
  let activeFactions: FactionState[] | null = null;
  let npcIdxById: Map<string, number> | null = null;
  const getNpcIdxById = () => {
    if (!npcIdxById) {
      npcIdxById = new Map<string, number>();
      for (let i = 0; i < npcs.length; i += 1) {
        npcIdxById.set(npcs[i].id, i);
      }
    }
    return npcIdxById;
  };

  for (const def of SECRET_REALMS) {
    const entry = secretRealms[def.id];
    if (!entry || entry.openDaysLeft <= 0) {
      if (factionRealmContests[def.id]) {
        delete ensureMutableFactionContests()[def.id];
      }
      continue;
    }

    // Faction entrance occupation / skirmish check
    if (!factionRealmContests[def.id] && (def.guardingFactionId || (def.dangerTier >= 3 && world.day % 5 === 1))) {
      if (activeFactions === null) {
        activeFactions = Object.values(world.factions ?? {}).filter((f) => !f.destroyed && f.power >= 80);
      }
      if (def.guardingFactionId || activeFactions.length > 0) {
        const fId = def.guardingFactionId && world.factions?.[def.guardingFactionId] && !world.factions[def.guardingFactionId].destroyed
          ? def.guardingFactionId
          : activeFactions.length > 0 && nextWorldRandom(world) < 0.25
            ? activeFactions[nextWorldInt(world, 0, activeFactions.length - 1)].id
            : null;
        if (fId) {
          const fObj = world.factions?.[fId];
          const toll = fId === player.sectId ? 0 : Math.max(15, Math.round(def.entryFeeStones * 0.25));
          const rival = activeFactions.find((f) => f.id !== fId && f.diplomacy?.[fId] === 'hostile');
          const status = rival ? 'clashing' : 'occupying';
          ensureMutableFactionContests()[def.id] = {
            factionId: fId,
            rivalFactionId: rival?.id,
            status,
            untilDay: world.day + Math.min(20, entry.openDaysLeft),
            tollStones: toll,
            note: rival
              ? `${fObj?.name ?? fId} và ${rival.name} đang giằng co trước cửa ${def.name}.`
              : `${fObj?.name ?? fId} đang thiết lập trạm gác trước cửa ${def.name} (lộ phí thông hành ${toll} LT; miễn phí nếu giao hảo tốt).`,
          };
          ensureMutableSecretRealms()[def.id] = {
            ...entry,
            occupiedFactionId: fId,
            factionTollStones: toll,
          };
        }
      }
    }

    // Rival NPC inside-realm outcomes (only when player isn't actively fighting inside it)
    const curEntry = secretRealms[def.id];
    const playerInsideThis = Boolean(player.secretRealmRun && !player.secretRealmRun.finished && player.secretRealmRun.realmId === def.id);
    if (!playerInsideThis && curEntry.npcCompetitorIds.length > 0 && nextWorldRandom(world) < 0.075) {
      const idxMap = getNpcIdxById();
      const missingIds = curEntry.npcMissingIds ?? [];
      const aliveCompIds: string[] = [];
      for (const id of curEntry.npcCompetitorIds) {
        if (missingIds.includes(id)) continue;
        const idx = idxMap.get(id);
        if (idx !== undefined && npcs[idx].alive) {
          aliveCompIds.push(id);
        }
      }
      if (aliveCompIds.length > 0) {
        const targetId = aliveCompIds[nextWorldInt(world, 0, aliveCompIds.length - 1)];
        const npcIdx = idxMap.get(targetId)!;
        const npc = npcs[npcIdx];
        const outcomeRoll = nextWorldRandom(world);
        const eventKey = `npc_sr_${def.id}_s${curEntry.sessionCount}_${npc.id}_d${world.day}`;
        if (!processedSet) processedSet = new Set(processedArr);
        if (!processedSet.has(eventKey)) {
          processedSet.add(eventKey);
          processedDirty = true;

          // Find an unclaimed minor Stage 12 opportunity in this realm (never lock inheritances!)
          const claimableOpp = STAGE12_OPPORTUNITIES.find(
            (o) =>
              o.realmId === def.id &&
              !(curEntry.npcClaimedOppIds ?? []).includes(o.id) &&
              !(player.explorationState?.claimedOpportunityIds ?? []).includes(o.id)
          );

          if (outcomeRoll < 0.55) {
            if (claimableOpp) {
              const srMap = ensureMutableSecretRealms();
              srMap[def.id] = {
                ...srMap[def.id],
                npcClaimedOppIds: [...(srMap[def.id].npcClaimedOppIds ?? []), claimableOpp.id],
              };
              updateNpcAt(npcIdx, {
                ...npc,
                exp: npc.exp + 28 + def.dangerTier * 18,
                spiritStones: npc.spiritStones + 20 + def.dangerTier * 14,
                lastAction: `Đoạt trước "${claimableOpp.title}" trong ${def.name}`,
                memories: [
                  { day: world.day, text: `Tại ${def.name}, ta nhanh chân đoạt được ${claimableOpp.title}.` },
                  ...npc.memories,
                ].slice(0, 8),
              });
              ensureMutableNpcRealmEvents()[`${npc.id}_${def.id}`] = {
                npcId: npc.id,
                realmId: def.id,
                day: world.day,
                status: 'claimed',
                summary: `${npc.name} đã đoạt được "${claimableOpp.title}" tại ${def.name}.`,
                claimedOpportunityId: claimableOpp.id,
              };
              const evt = recordWorldEvent(
                { ...world, secretRealms: srMap },
                logs,
                {
                  id: `evt_s12_npc_claim_${def.id}_${claimableOpp.id}_s${curEntry.sessionCount}`,
                  kind: 'npc_doat_co_duyen',
                  title: `${npc.name} đoạt bảo trong ${def.name}`,
                  summary: `${npc.name} đã nhanh chân thu lấy "${claimableOpp.title}" bên trong ${def.name}.`,
                  startDay: world.day,
                  locationId: def.locationId,
                  status: 'resolved',
                  affectedNpcIds: [npc.id],
                },
                'bi_canh'
              );
              world = evt.world;
              logs = evt.logs;
            } else {
              updateNpcAt(npcIdx, {
                ...npc,
                exp: npc.exp + 28 + def.dangerTier * 18,
                spiritStones: npc.spiritStones + 20 + def.dangerTier * 14,
                lastAction: `Thu hoạch linh vật tại ${def.name}`,
              });
            }
          } else if (outcomeRoll < 0.85) {
            const srMap = ensureMutableSecretRealms();
            const injuredSet = new Set(srMap[def.id].npcInjuredIds ?? []);
            injuredSet.add(npc.id);
            srMap[def.id] = {
              ...srMap[def.id],
              npcInjuredIds: Array.from(injuredSet),
            };
            updateNpcAt(npcIdx, {
              ...npc,
              lastAction: `Bị thương bởi cấm chế tại ${def.name}`,
              memories: [
                { day: world.day, text: `Trúng cấm chế tại ${def.name}, may mắn giữ được tính mạng.` },
                ...npc.memories,
              ].slice(0, 8),
            });
            ensureMutableNpcRealmEvents()[`${npc.id}_${def.id}`] = {
              npcId: npc.id,
              realmId: def.id,
              day: world.day,
              status: 'injured',
              summary: `${npc.name} bị trọng thương trong ${def.name}.`,
            };
          } else if (outcomeRoll < 0.96) {
            const srMap = ensureMutableSecretRealms();
            const missingSet = new Set(srMap[def.id].npcMissingIds ?? []);
            missingSet.add(npc.id);
            srMap[def.id] = {
              ...srMap[def.id],
              npcMissingIds: Array.from(missingSet),
            };
            updateNpcAt(npcIdx, {
              ...npc,
              lastAction: `Mất tích trong tầng sâu ${def.name}`,
            });
            ensureMutableNpcRealmEvents()[`${npc.id}_${def.id}`] = {
              npcId: npc.id,
              realmId: def.id,
              day: world.day,
              status: 'missing',
              summary: `${npc.name} mất liên lạc sau khi tiến sâu vào ${def.name}.`,
            };
          } else if (
            def.dangerTier >= 4 &&
            npc.realmIndex <= def.minRealm + 1 &&
            npc.simTier !== 'S' &&
            npc.factionRole !== 'leader' &&
            npc.factionRole !== 'heir'
          ) {
            const srMap = ensureMutableSecretRealms();
            const npcClone = { ...npc, memories: [...npc.memories] };
            const deathRes = markNpcDead(
              npcClone,
              { ...world, secretRealms: srMap },
              logs,
              `Vẫn lạc trong cấm chế tầng sâu ${def.name}`,
              `${npc.name} vẫn lạc trong ${def.name}`
            );
            updateNpcAt(npcIdx, npcClone);
            world = deathRes.world;
            logs = deathRes.logs;
            ensureMutableNpcRealmEvents()[`${npc.id}_${def.id}`] = {
              npcId: npc.id,
              realmId: def.id,
              day: world.day,
              status: 'dead',
              summary: `${npc.name} bỏ mạng trước cấm chế cổ của ${def.name}.`,
            };
          }
        }
      }
    }
  }

  if (processedDirty && processedSet) {
    player = {
      ...player,
      explorationState: {
        ...player.explorationState!,
        processedEventIds: Array.from(processedSet).slice(-200),
      },
    };
  }

  if (secretRealmsDirty || explWorldDirty) {
    world = {
      ...world,
      ...(secretRealmsDirty ? { secretRealms } : {}),
      ...(explWorldDirty
        ? {
            explorationWorld: {
              npcRealmEvents,
              factionRealmContests,
              activeRealmAnomalies,
            },
          }
        : {}),
    };
  }

  return {
    player,
    world,
    npcs,
    logs,
  };
}

// =========================================================================
// SECRET REALM ENTRY VALIDATION & EXPEDITION LOOP
// =========================================================================

export interface SecretRealmEntryAssessment {
  ok: boolean;
  discovered: boolean;
  isOpen: boolean;
  blockers: string[];
  warnings: string[];
  entryFeeStones: number;
  factionTollStones: number;
  totalStonesRequired: number;
  occupyingFactionName?: string;
}

export function getStage12EntryAssessment(
  playerIn: PlayerState,
  worldIn: WorldState,
  realmId: string
): SecretRealmEntryAssessment {
  const player = ensureExplorationState(playerIn);
  const world = ensureWorldExplorationState(worldIn);
  const def = SECRET_REALM_MAP[realmId];
  if (!def) {
    return {
      ok: false,
      discovered: false,
      isOpen: false,
      blockers: ['Bí cảnh không tồn tại.'],
      warnings: [],
      entryFeeStones: 0,
      factionTollStones: 0,
      totalStonesRequired: 0,
    };
  }

  const entry = getSecretRealmEntry(world, realmId);
  const discovered = isSecretRealmDiscovered(player, world, realmId);
  const isOpen = Boolean(entry && entry.openDaysLeft > 0);
  const blockers: string[] = [];
  const warnings: string[] = [];

  if (!discovered) {
    blockers.push('Chưa phát hiện chính xác vị trí bí cảnh — cần tìm manh mối hoặc thăm dò khu vực.');
  }
  if (!isOpen) {
    blockers.push(
      def.spawnMode === 'event'
        ? `${def.name} chỉ hiện hình khi thiên địa có biến cố kích hoạt.`
        : `${def.name} đang đóng cửa (còn ${entry?.cooldownDaysLeft ?? def.cooldownDays} ngày).`
    );
  }
  if (world.locationId !== def.locationId) {
    blockers.push(`Cần đến ${LOCATION_MAP[def.locationId]?.name ?? def.locationId}.`);
  }
  if (player.activeHeartDemon) blockers.push('Tâm ma chưa dứt.');
  if (player.seclusion?.active) blockers.push('Cần xuất quan trước khi vào bí cảnh.');
  if (player.secretRealmRun && !player.secretRealmRun.finished) blockers.push('Đang thám hiểm bí cảnh khác.');
  if (entry?.enteredInCurrentSession) blockers.push('Đã thám hiểm kỳ mở cửa này.');

  const cond = def.entryConditions;
  const reqRealm = Math.max(def.minRealm, cond?.minRealm ?? 0);
  if (player.realmIndex < reqRealm) {
    blockers.push(`Yêu cầu cảnh giới ${REALMS[reqRealm]?.name ?? reqRealm}.`);
  }
  if (cond?.maxRealm !== undefined && player.realmIndex > cond.maxRealm) {
    blockers.push(`Giới hạn cảnh giới tối đa ${REALMS[cond.maxRealm]?.name ?? cond.maxRealm}.`);
  }
  if (cond?.requiredClueIds?.length) {
    const clues = player.explorationState?.collectedClues ?? {};
    const rClues = player.ruinProgress?.discoveredClues ?? [];
    for (const cid of cond.requiredClueIds) {
      if (!clues[cid] && !rClues.includes(cid)) {
        blockers.push(`Cần manh mối: ${STAGE12_CLUE_MAP[cid]?.title ?? cid}.`);
      }
    }
  }
  if (cond?.requiredItemId && p4GetItemQty(player, cond.requiredItemId) < 1) {
    blockers.push(`Cần vật phẩm mở ấn: ${ITEM_MAP[cond.requiredItemId]?.name ?? cond.requiredItemId}.`);
  }
  if (cond?.requiredElements?.length) {
    const pEls = getPlayerElements(player);
    if (!cond.requiredElements.some((el) => pEls.has(el))) {
      blockers.push(`Cần linh căn hoặc công pháp hệ: ${cond.requiredElements.join(' / ')}.`);
    }
  }
  if (cond?.minSpiritSense && player.stats.spiritSense < cond.minSpiritSense) {
    blockers.push(`Cần Thần thức tối thiểu ${cond.minSpiritSense} (hiện ${player.stats.spiritSense}).`);
  }
  if (cond?.minComprehension && player.stats.comprehension < cond.minComprehension) {
    blockers.push(`Cần Ngộ tính tối thiểu ${cond.minComprehension} (hiện ${player.stats.comprehension}).`);
  }
  if (cond?.minReputation && player.reputation < cond.minReputation) {
    blockers.push(`Cần Danh vọng >= ${cond.minReputation}.`);
  }

  // Occupying faction toll calculation (free for members or allies >= 25 rel)
  const contest = world.explorationWorld?.factionRealmContests?.[realmId];
  let factionTollStones = 0;
  let occupyingFactionName: string | undefined;
  if (contest && contest.untilDay >= world.day) {
    const fObj = world.factions?.[contest.factionId];
    occupyingFactionName = fObj?.name ?? SECT_MAP[contest.factionId]?.name;
    const playerRel = player.factionRelations?.[contest.factionId] ?? 0;
    const isAllyOrMember = player.sectId === contest.factionId || playerRel >= 25;
    if (!isAllyOrMember && contest.tollStones > 0) {
      factionTollStones = contest.tollStones;
      warnings.push(`${occupyingFactionName ?? 'Thế lực trấn giữ'} thu lộ phí qua cửa: ${factionTollStones} LT (miễn nếu giao hảo >= 25).`);
    }
  }

  const totalStonesRequired = def.entryFeeStones + factionTollStones;
  if (player.spiritStones < totalStonesRequired) {
    blockers.push(`Cần ${totalStonesRequired} LT (phí ${def.entryFeeStones}${factionTollStones > 0 ? ` + qua ải ${factionTollStones}` : ''}).`);
  }

  if (def.hazard) {
    warnings.push(def.hazard.warningText);
  }
  if (entry && entry.openDaysLeft > 0 && entry.openDaysLeft <= 5 && def.spawnMode !== 'fixed') {
    warnings.push(`Khẩn cấp: Bí cảnh sắp khép lại (chỉ còn ${entry.openDaysLeft} ngày)!`);
  }

  return {
    ok: blockers.length === 0,
    discovered,
    isOpen,
    blockers,
    warnings,
    entryFeeStones: def.entryFeeStones,
    factionTollStones,
    totalStonesRequired,
    occupyingFactionName,
  };
}

export function enterSecretRealm(
  player: PlayerState,
  world: WorldState,
  npcs: NpcState[],
  logs: LogEntry[],
  realmId: string
): { player: PlayerState; world: WorldState; logs: LogEntry[]; ok: boolean; message: string } {
  const w0 = ensureWorldSecretRealms(world, npcs);
  let p0 = ensureExplorationState(player);
  const def = SECRET_REALM_MAP[realmId];
  if (!def) return { player: p0, world: w0, logs, ok: false, message: 'Bí cảnh không tồn tại.' };

  const assess = getStage12EntryAssessment(p0, w0, realmId);
  const entry = getSecretRealmEntry(w0, realmId)!;
  if (!assess.ok) {
    // Keep clear legacy message when closed or wrong location
    if (!assess.isOpen) {
      return {
        player: p0,
        world: w0,
        logs,
        ok: false,
        message: `${def.name} hiện đang đóng cửa (còn ${entry?.cooldownDaysLeft ?? def.cooldownDays} ngày nữa mới mở).`,
      };
    }
    if (w0.locationId !== def.locationId) {
      const locName = LOCATION_MAP[def.locationId]?.name ?? def.locationId;
      return {
        player: p0,
        world: w0,
        logs,
        ok: false,
        message: `Cần di chuyển tới ${locName} để tiến vào ${def.name}.`,
      };
    }
    return {
      player: p0,
      world: w0,
      logs,
      ok: false,
      message: assess.blockers[0] ?? `Chưa đủ điều kiện tiến vào ${def.name}.`,
    };
  }

  if (def.entryConditions?.consumeKeyItem && def.entryConditions.requiredItemId) {
    p0 = p4RemoveItem(p0, def.entryConditions.requiredItemId, 1);
  }

  // Update matching inheritance chain step 2 when entering linked realm
  const inhChains = { ...(p0.explorationState?.inheritanceChains ?? {}) };
  for (const inh of STAGE12_INHERITANCES) {
    if (inh.realmId === def.id && inhChains[inh.id]?.clueFound && !inhChains[inh.id].siteFound) {
      inhChains[inh.id] = {
        ...inhChains[inh.id],
        siteFound: true,
        currentStep: Math.max(2, inhChains[inh.id].currentStep) as 1 | 2 | 3 | 4 | 5,
      };
    }
  }

  const run: SecretRealmRunState = {
    realmId: def.id,
    sessionNumber: entry.sessionCount,
    floor: 1,
    maxFloors: def.maxFloors,
    stamina: 100,
    dangerLevel: def.dangerTier * 12,
    stepsOnFloor: 0,
    claimedOpportunityIds: [],
    encounteredNpcIds: [],
    activeEncounter: null,
    pendingCombatEnemyId: null,
    pendingNpcCombatId: null,
    lootStones: 0,
    lootExp: 0,
    lootItems: [],
    finished: false,
    resolvedChallengeIds: [],
    encounteredHazardCount: 0,
    activeHazardWarning: def.hazard ? `${def.hazard.warningText} (${def.hazard.recommendedCounter})` : null,
    daysSpentInside: 0,
    nonCombatProgress: 0,
  };

  const nextRealms = {
    ...(w0.secretRealms ?? {}),
    [realmId]: { ...entry, enteredInCurrentSession: true, discoveredByPlayer: true },
  };

  p0 = appendJournalEntry(
    {
      ...p0,
      spiritStones: p0.spiritStones - assess.totalStonesRequired,
      secretRealmRun: run,
      explorationState: {
        ...p0.explorationState!,
        discoveredRealmIds: Array.from(new Set([...p0.explorationState!.discoveredRealmIds, def.id])),
        inheritanceChains: inhChains,
      },
    },
    {
      id: `j_enter_${def.id}_s${entry.sessionCount}_d${w0.day}`,
      day: w0.day,
      kind: 'realm',
      title: `Tiến vào ${def.name}`,
      summary: `Bước vào ${STAGE12_REALM_CATEGORY_LABELS[def.realmCategory ?? 'co_tu']} (Kỳ ${entry.sessionCount}). ${def.hazard?.warningText ?? ''}`,
      locationId: def.locationId,
      realmId: def.id,
    }
  );

  const nextLogs = p4Log(
    logs,
    w0.day,
    'bi_canh',
    `Chi ${assess.totalStonesRequired} linh thạch bước vào ${def.name} (Kỳ ${entry.sessionCount}).`
  );

  return {
    player: p0,
    world: { ...w0, secretRealms: nextRealms },
    logs: nextLogs,
    ok: true,
    message: `Đã tiến vào tầng 1 ${def.name}!${def.hazard ? ` ${def.hazard.warningText}` : ''}`,
  };
}

function applyEnvironmentalHazardTick(
  playerIn: PlayerState,
  def: SecretRealmDef,
  effStats: CoreStats
): { player: PlayerState; note: string; mitigated: boolean } {
  const haz = def.hazard;
  if (!haz) return { player: playerIn, note: '', mitigated: false };

  const els = getPlayerElements(playerIn);
  const hasCounterEl = Boolean(haz.counterElement && els.has(haz.counterElement));
  const hasCounterItem = Boolean(haz.counterItemId && p4GetItemQty(playerIn, haz.counterItemId) > 0);
  const mitigated = hasCounterEl || hasCounterItem;
  const factor = mitigated ? 0.3 : 1;

  const hpLoss = Math.max(0, Math.round((effStats.maxHp * haz.hpLossPct * factor) / 100));
  const mpLoss = Math.max(0, Math.round((effStats.maxMp * haz.mpLossPct * factor) / 100));
  const nextPlayer: PlayerState = {
    ...playerIn,
    stats: {
      ...playerIn.stats,
      hp: Math.max(1, playerIn.stats.hp - hpLoss),
      mp: Math.max(0, playerIn.stats.mp - mpLoss),
    },
    foundationStability: haz.stabilityDelta
      ? p4Clamp((playerIn.foundationStability ?? 85) + Math.round(haz.stabilityDelta * factor), 0, 100)
      : playerIn.foundationStability,
    mindset: haz.mindsetDelta
      ? p4Clamp((playerIn.mindset ?? 75) + Math.round(haz.mindsetDelta * factor), 0, 100)
      : playerIn.mindset,
    pillToxin: haz.toxinDelta
      ? p4Clamp((playerIn.pillToxin ?? 0) + Math.round(haz.toxinDelta * factor), 0, 100)
      : playerIn.pillToxin,
  };

  const note = mitigated
    ? `${haz.label} được hóa giải phần lớn (-${hpLoss} HP, -${mpLoss} MP).`
    : `${haz.label} tác động (-${hpLoss} HP, -${mpLoss} MP).`;
  return { player: nextPlayer, note, mitigated };
}

export function exploreSecretRealmFloor(
  playerIn: PlayerState,
  world: WorldState,
  npcs: NpcState[],
  logs: LogEntry[],
  effStats: CoreStats
): {
  player: PlayerState;
  logs: LogEntry[];
  ok: boolean;
  message: string;
  startEnemyId?: string;
} {
  let player = ensureExplorationState(playerIn);
  const run = player.secretRealmRun;
  if (!run || run.finished) {
    return { player, logs, ok: false, message: 'Hiện không ở trong bí cảnh.' };
  }
  if (run.activeEncounter) {
    return { player, logs, ok: false, message: 'Hãy xử lý kỳ ngộ/biến cố hiện tại trước.' };
  }
  const def = SECRET_REALM_MAP[run.realmId];
  if (!def) return { player, logs, ok: false, message: 'Dữ liệu bí cảnh không hợp lệ.' };
  const realmEntry = getSecretRealmEntry(world, run.realmId);
  if (!realmEntry || realmEntry.openDaysLeft <= 0) {
    const closed = closeExpiredSecretRealmRun(player, world, logs);
    return {
      player: closed.player,
      logs: closed.logs,
      ok: false,
      message: `${def.name} đã đóng cửa, không thể tiếp tục thăm dò.`,
    };
  }

  const formAgg = getFormationAggregate(player, world);
  const staminaCost = Math.max(8, Math.round(15 - Math.min(5, formAgg.stealthPct * 0.12)));
  if (run.stamina < staminaCost) {
    return {
      player,
      logs,
      ok: false,
      message: 'Thể lực trong bí cảnh đã cạn kiệt, hãy nghỉ điều tức hoặc rút lui bảo toàn thu hoạch!',
    };
  }

  const nextStamina = Math.max(0, run.stamina - staminaCost);
  const nextSteps = run.stepsOnFloor + 1;
  const nextDanger = Math.min(100, run.dangerLevel + 6);

  // Environmental hazard tick (gentle when countered, warned in advance)
  const hazTick = applyEnvironmentalHazardTick(player, def, effStats);
  player = hazTick.player;
  const nextHazardCount = (run.encounteredHazardCount ?? 0) + (def.hazard ? 1 : 0);

  // Final floor resolution: non-combat realms offer a Dao Trial / Mechanism Victory!
  if (run.floor === run.maxFloors && nextSteps >= 2) {
    if (def.nonCombatFocus) {
      const trialEnc: SecretRealmEncounter = {
        id: `enc_noncombat_${def.id}_${run.sessionNumber}`,
        kind: 'opportunity',
        opportunityKind: 'ngo_dao',
        title: `Khảo Nghiệm Cuối Cùng Tại ${def.name}`,
        description: `Trước tế đàn trung tâm của ${def.name}, trận văn cổ đặt ra câu hỏi cuối cùng: dùng trí tuệ giải ấn hay cưỡng đoạt bảo vật?`,
        puzzleHint: `Yêu cầu Thần thức >= ${20 + def.dangerTier * 10} hoặc Ngộ tính >= ${16 + def.dangerTier * 2} để giải ấn không đổ máu.`,
        choices: [
          {
            id: 'solve_trial',
            label: 'Suy diễn cổ trận hoàn tất khảo nghiệm',
            hint: 'Thông quan bí cảnh bằng trí tuệ & ngộ tính, không cần chiến đấu.',
            approach: 'deduce',
            reqComprehension: 14 + def.dangerTier * 2,
          },
          {
            id: 'sense_trial',
            label: 'Dùng thần thức cộng hưởng tâm ấn',
            hint: `Kiểm tra Thần thức (~${20 + def.dangerTier * 8}) để nhận truyền thừa tầng cuối.`,
            approach: 'sense',
            reqSense: 20 + def.dangerTier * 8,
          },
          {
            id: 'retreat',
            label: 'Thu hoạch phần ngoài rồi rút lui',
            hint: 'Rời bí cảnh an toàn giữ toàn bộ linh vật đã nhặt.',
            approach: 'retreat',
          },
        ],
      };
      return {
        player: {
          ...player,
          secretRealmRun: {
            ...run,
            stamina: nextStamina,
            stepsOnFloor: nextSteps,
            dangerLevel: nextDanger,
            encounteredHazardCount: nextHazardCount,
            activeEncounter: trialEnc,
          },
        },
        logs,
        ok: true,
        message: `Đã tiếp cận trung tâm khảo nghiệm của ${def.name}! ${hazTick.note}`,
      };
    }

    const bossDef = ENEMY_MAP[def.bossEnemyId];
    const bossEncounter: SecretRealmEncounter = {
      id: p4Uid('enc'),
      kind: 'boss',
      title: `Thủ Hộ Giả Tầng Cuối: ${bossDef?.name ?? def.bossEnemyId}`,
      description: `Khí tức cường đại trấn giữ trọng bảo tầng ${run.floor} đang khóa chặt lấy ngươi!`,
      enemyId: def.bossEnemyId,
      choices: [
        { id: 'fight', label: 'Nghênh chiến đoạt trọng bảo', hint: 'Đánh bại thủ lĩnh để hoàn tất bí cảnh.', approach: 'force' },
        { id: 'retreat', label: 'Bảo toàn thu hoạch rút lui', hint: 'Rời khỏi bí cảnh ngay lập tức.', approach: 'retreat' },
      ],
    };
    return {
      player: {
        ...player,
        secretRealmRun: {
          ...run,
          stamina: nextStamina,
          stepsOnFloor: nextSteps,
          dangerLevel: nextDanger,
          encounteredHazardCount: nextHazardCount,
          activeEncounter: bossEncounter,
        },
      },
      logs,
      ok: true,
      message: `Chạm trán thủ hộ giả tầng cuối ${bossDef?.name ?? ''}!`,
    };
  }

  // Deterministic seed roll
  const seedBase =
    (world.simRngState ?? 123456) ^
    hashExplorationSeed(`${def.id}:${run.sessionNumber}:${run.floor}:${nextSteps}:${world.day}`);
  const roll = deterministicFloat(seedBase);
  const subRoll = deterministicFloat(seedBase + 101);

  const npcClaimedSet = new Set(realmEntry.npcClaimedOppIds ?? []);
  const unclaimedLegacyOpps = def.rareRewards.filter((r) => !run.claimedOpportunityIds.includes(r.id));
  const stage12Opps = STAGE12_OPPORTUNITIES.filter(
    (o) =>
      o.realmId === def.id &&
      !run.claimedOpportunityIds.includes(o.id) &&
      !(player.explorationState?.claimedOpportunityIds ?? []).includes(o.id) &&
      !npcClaimedSet.has(o.id) &&
      player.realmIndex >= o.minRealm
  );

  // Check if an inheritance step 3 trial is waiting in this realm
  const waitingInh = STAGE12_INHERITANCES.find((inh) => {
    const prog = player.explorationState?.inheritanceChains?.[inh.id];
    return (
      inh.realmId === def.id &&
      prog &&
      prog.outcome === 'in_progress' &&
      prog.clueFound &&
      !prog.trialPassed
    );
  });

  if (waitingInh && roll < 0.35) {
    const inhEnc: SecretRealmEncounter = {
      id: `enc_inh_${waitingInh.id}_${run.sessionNumber}`,
      kind: 'opportunity',
      opportunityKind: 'truyen_nhan',
      inheritanceId: waitingInh.id,
      inheritanceStep: 3,
      title: `Khảo Nghiệm Truyền Thừa: ${waitingInh.title}`,
      description: `Bia truyền thừa của ${waitingInh.ancientMasterName} phát sáng theo manh mối ngươi mang theo. ${waitingInh.meaningPrompt}`,
      puzzleHint: `Cần Thần thức >= ${waitingInh.minSpiritSense} và Ngộ tính >= ${waitingInh.minComprehension}. Ngươi có thể tiếp nhận hoặc giữ đạo tâm tự lập mà từ chối.`,
      choices: [
        {
          id: 'accept_inheritance',
          label: 'Vượt khảo nghiệm & Tiếp nhận truyền thừa',
          hint: 'Nhận công pháp / tâm đắc cổ tu (không thể lặp lại).',
          approach: 'accept',
          reqSense: waitingInh.minSpiritSense,
          reqComprehension: waitingInh.minComprehension,
        },
        {
          id: 'decline_inheritance',
          label: 'Bái tạ cổ tu & Từ chối kế thừa',
          hint: 'Tăng mạnh Đạo Tâm, Danh vọng & Nhân quả.',
          approach: 'decline',
        },
      ],
    };
    return {
      player: {
        ...player,
        secretRealmRun: {
          ...run,
          stamina: nextStamina,
          stepsOnFloor: nextSteps,
          dangerLevel: nextDanger,
          encounteredHazardCount: nextHazardCount,
          activeEncounter: inhEnc,
        },
      },
      logs,
      ok: true,
      message: `Tìm thấy bia truyền thừa "${waitingInh.title}"!`,
    };
  }

  const candidateNpcIds = (realmEntry.npcCompetitorIds ?? []).filter(
    (id) =>
      !run.encounteredNpcIds.includes(id) &&
      !(realmEntry.npcMissingIds ?? []).includes(id) &&
      npcs.some((n) => n.id === id && n.alive)
  );

  // 1) Opportunity (~26%)
  if ((stage12Opps.length > 0 || unclaimedLegacyOpps.length > 0) && roll < 0.26) {
    if (stage12Opps.length > 0 && subRoll < 0.6) {
      const opp = stage12Opps[Math.floor(subRoll * stage12Opps.length * 1.5) % stage12Opps.length];
      const enc: SecretRealmEncounter = {
        id: `enc_s12_opp_${opp.id}_s${run.sessionNumber}`,
        kind: 'opportunity',
        opportunityKind: opp.kind,
        opportunityRewardId: opp.id,
        title: `Cơ Duyên: ${opp.title}`,
        description: opp.description,
        puzzleHint: opp.consequenceNote,
        choices: [
          {
            id: 'claim_s12_opp',
            label: 'Cẩn trọng thu nhận cơ duyên',
            hint: `Nhận +${opp.rewardExp} tu vi, +${opp.rewardStones} LT${opp.rewardItems?.length ? ' & kỳ bảo' : ''}.`,
            approach: 'accept',
            reqSense: opp.minSpiritSense,
            reqComprehension: opp.minComprehension,
          },
          {
            id: 'skip',
            label: 'Bỏ qua tránh rủi ro',
            hint: 'Tiết kiệm thể lực, không kích hoạt bẫy.',
            approach: 'retreat',
          },
        ],
      };
      return {
        player: {
          ...player,
          secretRealmRun: {
            ...run,
            stamina: nextStamina,
            stepsOnFloor: nextSteps,
            dangerLevel: nextDanger,
            encounteredHazardCount: nextHazardCount,
            activeEncounter: enc,
          },
        },
        logs,
        ok: true,
        message: `Phát hiện cơ duyên: ${opp.title}! ${hazTick.note}`,
      };
    }

    if (unclaimedLegacyOpps.length > 0) {
      const picked = unclaimedLegacyOpps[Math.floor(subRoll * unclaimedLegacyOpps.length) % unclaimedLegacyOpps.length];
      const enc: SecretRealmEncounter = {
        id: p4Uid('enc'),
        kind: 'opportunity',
        opportunityKind: 'tai_nguyen',
        title: `Kỳ Ngộ: ${picked.label}`,
        description: `Giữa cấm chế mờ ảo, ngươi phát hiện dấu tích ${picked.label} chưa bị ai chạm tới.`,
        opportunityRewardId: picked.id,
        choices: [
          { id: 'claim', label: 'Khai mở cấm chế thu lấy', hint: `Nhận ${picked.qty}x ${ITEM_MAP[picked.itemId]?.name ?? picked.itemId}.`, approach: 'accept' },
          { id: 'skip', label: 'Bỏ qua giữ thể lực', hint: 'Không kích động bẫy ẩn.', approach: 'retreat' },
        ],
      };
      return {
        player: {
          ...player,
          secretRealmRun: {
            ...run,
            stamina: nextStamina,
            stepsOnFloor: nextSteps,
            dangerLevel: nextDanger,
            encounteredHazardCount: nextHazardCount,
            activeEncounter: enc,
          },
        },
        logs,
        ok: true,
        message: `Phát hiện kỳ ngộ: ${picked.label}! ${hazTick.note}`,
      };
    }
  }

  // 2) Real NPC Competitor / Rescue / Cooperation (~22%)
  if (candidateNpcIds.length > 0 && roll < 0.48) {
    const npcId = candidateNpcIds[0];
    const npc = npcs.find((n) => n.id === npcId)!;
    const isInjured = (realmEntry.npcInjuredIds ?? []).includes(npc.id);
    const enc: SecretRealmEncounter = {
      id: p4Uid('enc'),
      kind: 'npc',
      title: isInjured ? `${npc.name} Đang Bị Thương` : `Chạm Trán ${npc.name}`,
      description: isInjured
        ? `${npc.name} (${npc.title}) kẹt trong tàn trận tầng ${run.floor}, khí tức suy yếu sau khi trúng cấm chế.`
        : `${npc.name} (${npc.title}) cũng đang tìm kiếm cơ duyên tại tầng ${run.floor}. Ánh mắt đối phương đầy cảnh giác.`,
      npcId: npc.id,
      choices: isInjured
        ? [
            { id: 'rescue_npc', label: 'Ra tay cứu giúp & chia sẻ linh dược', hint: 'Quan hệ NPC +16, Nhân quả +10, Danh vọng +12.', approach: 'rescue' },
            { id: 'loot_npc', label: 'Nhân cơ hội tước đoạt túi trữ vật', hint: 'Nhận linh thạch nhưng mất Nhân quả & kết thù.', approach: 'loot' },
            { id: 'avoid', label: 'Lặng lẽ rời đi', hint: 'Không can dự.', approach: 'retreat' },
          ]
        : [
            { id: 'greet', label: 'Chắp tay trao đổi tình báo', hint: 'Cải thiện quan hệ NPC và có thể chia sẻ manh mối.', approach: 'cooperate' },
            { id: 'compete', label: 'Tranh đoạt cơ duyên (Giao chiến)', hint: 'Khởi chiến với tu sĩ này.', approach: 'compete' },
            { id: 'avoid', label: 'Ẩn thân lách qua', hint: 'Tránh xung đột.', approach: 'retreat' },
          ],
    };
    return {
      player: {
        ...player,
        secretRealmRun: {
          ...run,
          stamina: nextStamina,
          stepsOnFloor: nextSteps,
          dangerLevel: nextDanger,
          encounteredHazardCount: nextHazardCount,
          encounteredNpcIds: [...run.encounteredNpcIds, npc.id],
          activeEncounter: enc,
        },
      },
      logs,
      ok: true,
      message: isInjured ? `Bắt gặp ${npc.name} đang bị thương tại tầng ${run.floor}!` : `Gặp gỡ ${npc.name} trong bí cảnh!`,
    };
  }

  // 3) Diverse 7-Category Trap / Barrier Challenge (~28%, guaranteed fallback in non-combat realms!)
  const trapThreshold = def.nonCombatFocus ? 1.01 : 0.74;
  if (def.nonCombatFocus || roll < trapThreshold) {
    const trapIdx = Math.floor(subRoll * STAGE12_TRAP_CHALLENGES.length) % STAGE12_TRAP_CHALLENGES.length;
    const trap = STAGE12_TRAP_CHALLENGES[trapIdx];
    const reqSense = Math.max(trap.minSense, 16 + def.dangerTier * 10);
    const reqComp = Math.max(trap.minComprehension, 12 + def.dangerTier * 2);

    const choices: SecretRealmEncounter['choices'] = [
      {
        id: 'sense',
        label: `Quét thần thức phá giải (Thần thức >= ${reqSense})`,
        hint: 'Phát hiện mắt trận an toàn và thu thêm ngộ tính.',
        approach: 'sense',
        reqSense,
      },
      {
        id: 'deduce',
        label: `Suy luận manh mối giải cơ quan (Ngộ tính >= ${reqComp})`,
        hint: `Dựa theo gợi ý cơ quan (${trap.favoredElements.join('/')}) để vượt qua.`,
        approach: 'deduce',
        reqComprehension: reqComp,
      },
    ];
    if (trap.favoredItemId) {
      const iName = ITEM_MAP[trap.favoredItemId]?.name ?? trap.favoredItemId;
      choices.push({
        id: 'use_item',
        label: `Dùng ${iName} hóa giải`,
        hint: 'Mở ấn an toàn bằng bảo vật phù hợp.',
        approach: 'item',
        reqItemId: trap.favoredItemId,
      });
    }
    choices.push(
      {
        id: 'force',
        label: 'Cưỡng ép hộ thể lao qua',
        hint: 'Dựa vào phòng ngự để chống chịu, dễ chịu phản chấn.',
        approach: 'force',
      },
      {
        id: 'alt_route',
        label: 'Tìm lối vòng tránh né bẫy',
        hint: 'Tốn thêm chút thể lực (-6) nhưng tránh tổn thương.',
        approach: 'retreat',
      }
    );

    const enc: SecretRealmEncounter = {
      id: `enc_trap_${trap.id}_f${run.floor}_${nextSteps}`,
      kind: 'hazard',
      trapCategory: trap.category,
      hazardKind: def.hazard?.kind,
      title: trap.title,
      description: `${trap.description} ${hazTick.note}`,
      puzzleHint: trap.puzzleHint,
      hazardWarning: def.hazard?.warningText,
      choices,
    };
    return {
      player: {
        ...player,
        secretRealmRun: {
          ...run,
          stamina: nextStamina,
          stepsOnFloor: nextSteps,
          dangerLevel: nextDanger,
          encounteredHazardCount: nextHazardCount,
          activeEncounter: enc,
        },
      },
      logs,
      ok: true,
      message: `Kích hoạt ${trap.title}!`,
    };
  }

  // 4) Guardian Monster Combat
  const enemyId = def.enemyPool[Math.floor(subRoll * def.enemyPool.length) % def.enemyPool.length];
  const enemyName = ENEMY_MAP[enemyId]?.name ?? enemyId;
  const nextRun: SecretRealmRunState = {
    ...run,
    stamina: nextStamina,
    stepsOnFloor: nextSteps,
    dangerLevel: nextDanger,
    encounteredHazardCount: nextHazardCount,
    pendingCombatEnemyId: enemyId,
  };
  const nextLogs = p4Log(logs, world.day, 'bi_canh', `Tại tầng ${run.floor} ${def.name}, chạm trán ${enemyName}!`);
  return {
    player: { ...player, secretRealmRun: nextRun },
    logs: nextLogs,
    ok: true,
    message: `Chạm trán ${enemyName}! ${hazTick.note}`,
    startEnemyId: enemyId,
  };
}

export function resolveSecretRealmEncounter(
  playerIn: PlayerState,
  world: WorldState,
  npcs: NpcState[],
  logs: LogEntry[],
  choiceId: string,
  effStats: CoreStats
): {
  player: PlayerState;
  npcs: NpcState[];
  logs: LogEntry[];
  ok: boolean;
  message: string;
  startEnemyId?: string;
  startNpcId?: string;
} {
  let nextPlayer = ensureExplorationState(playerIn);
  const run = nextPlayer.secretRealmRun;
  if (!run || !run.activeEncounter) {
    return { player: nextPlayer, npcs, logs, ok: false, message: 'Không có biến cố bí cảnh đang chờ xử lý.' };
  }
  const def = SECRET_REALM_MAP[run.realmId];
  const realmEntry = getSecretRealmEntry(world, run.realmId);
  if (!realmEntry || realmEntry.openDaysLeft <= 0) {
    const closed = closeExpiredSecretRealmRun(nextPlayer, world, logs);
    return {
      player: closed.player,
      npcs,
      logs: closed.logs,
      ok: false,
      message: `${def?.name ?? 'Bí cảnh'} đã đóng cửa, không thể tiếp tục xử lý biến cố.`,
    };
  }

  const enc = run.activeEncounter;
  let nextNpcs = npcs;
  let nextLogs = logs;
  let nextRun: SecretRealmRunState = { ...run, activeEncounter: null };
  let msg = '';
  let startEnemyId: string | undefined;
  let startNpcId: string | undefined;

  // A. Non-combat final trial
  if ((choiceId === 'solve_trial' || choiceId === 'sense_trial') && def?.nonCombatFocus) {
    const pickedChoice = enc.choices.find((c) => c.id === choiceId);
    const passed =
      choiceId === 'solve_trial'
        ? effStats.comprehension >= (pickedChoice?.reqComprehension ?? 16)
        : effStats.spiritSense >= (pickedChoice?.reqSense ?? 24);
    if (passed) {
      const clearStones = 65 + def.dangerTier * 55;
      const expRes = grantPlayerExp(nextPlayer, 110 + def.dangerTier * 95);
      const prevCleared = expRes.player.clearedSecretRealmIds ?? [];
      nextPlayer = {
        ...expRes.player,
        spiritStones: expRes.player.spiritStones + clearStones,
        reputation: expRes.player.reputation + 18 + def.dangerTier * 8,
        mindset: p4Clamp((expRes.player.mindset ?? 75) + 4, 0, 100),
        clearedSecretRealmIds: prevCleared.includes(def.id) ? prevCleared : [...prevCleared, def.id],
      };
      for (const rw of def.rareRewards.slice(0, 1)) {
        if (!nextRun.claimedOpportunityIds.includes(rw.id)) {
          nextPlayer = p4AddItem(nextPlayer, rw.itemId, rw.qty, {
            sourceType: 'secret_realm',
            sourceLabel: `Bí cảnh ${def.name}`,
            detail: 'Thông quan phi chiến đấu',
            locationName: LOCATION_MAP[def.locationId]?.name,
            day: world.day,
          });
          nextRun.lootItems = [...nextRun.lootItems, { itemId: rw.itemId, qty: rw.qty }];
          nextRun.claimedOpportunityIds = [...nextRun.claimedOpportunityIds, rw.id];
        }
      }
      nextRun = {
        ...nextRun,
        lootStones: nextRun.lootStones + clearStones,
        lootExp: nextRun.lootExp + expRes.gained,
        nonCombatProgress: (nextRun.nonCombatProgress ?? 0) + 1,
        finished: true,
        outcome: 'cleared',
      };
      msg = `Giải mở tâm ấn ${def.name} không cần đổ máu! Thông quan nhận +${clearStones} LT, +${expRes.gained} tu vi & Đạo Tâm tăng!`;
      nextPlayer = appendJournalEntry(nextPlayer, {
        id: `j_noncombat_clear_${def.id}_s${run.sessionNumber}`,
        day: world.day,
        kind: 'choice',
        title: `Thông quan trí tuệ: ${def.name}`,
        summary: msg,
        realmId: def.id,
      });
      nextLogs = p4Log(nextLogs, world.day, 'bi_canh', msg);
    } else {
      const dmg = Math.max(8, Math.round(effStats.maxHp * 0.1));
      nextPlayer = {
        ...nextPlayer,
        stats: { ...nextPlayer.stats, hp: Math.max(1, nextPlayer.stats.hp - dmg) },
      };
      msg = `Chưa đủ thần thức/ngộ tính giải trận cuối, bị đẩy lùi mất ${dmg} HP (có thể tiếp tục tích lũy hoặc rút lui an toàn).`;
      nextLogs = p4Log(nextLogs, world.day, 'bi_canh', msg);
    }
    return {
      player: { ...nextPlayer, secretRealmRun: nextRun },
      npcs: nextNpcs,
      logs: nextLogs,
      ok: true,
      message: msg,
    };
  }

  // B. Inheritance chain choice inside realm
  if (enc.inheritanceId && (choiceId === 'accept_inheritance' || choiceId === 'decline_inheritance')) {
    const inhRes = resolveInheritanceChoice(
      nextPlayer,
      world,
      nextLogs,
      enc.inheritanceId,
      choiceId === 'accept_inheritance' ? 'accept' : 'decline',
      effStats
    );
    nextPlayer = inhRes.player;
    nextLogs = inhRes.logs;
    msg = inhRes.message;
    nextRun.nonCombatProgress = (nextRun.nonCombatProgress ?? 0) + 1;
    return {
      player: { ...nextPlayer, secretRealmRun: nextRun },
      npcs: nextNpcs,
      logs: nextLogs,
      ok: true,
      message: msg,
    };
  }

  // C. Stage 12 structured opportunity
  if (choiceId === 'claim_s12_opp' && enc.opportunityRewardId) {
    const opp = STAGE12_OPPORTUNITY_MAP[enc.opportunityRewardId];
    if (!opp) {
      msg = 'Cơ duyên đã tan biến.';
    } else if (
      run.claimedOpportunityIds.includes(opp.id) ||
      nextPlayer.explorationState!.claimedOpportunityIds.includes(opp.id)
    ) {
      msg = 'Cơ duyên này đã được thu nhận trước đó.';
    } else if (
      (opp.minSpiritSense && effStats.spiritSense < opp.minSpiritSense) ||
      (opp.minComprehension && effStats.comprehension < opp.minComprehension)
    ) {
      msg = `Cơ duyên đòi hỏi Thần thức >= ${opp.minSpiritSense ?? 0}, Ngộ tính >= ${opp.minComprehension ?? 0}.`;
    } else {
      const expRes = grantPlayerExp(nextPlayer, opp.rewardExp);
      nextPlayer = {
        ...expRes.player,
        spiritStones: expRes.player.spiritStones + opp.rewardStones,
        enlightenment: p4Clamp((expRes.player.enlightenment ?? 0) + (opp.enlightenmentGain ?? 0), 0, 100),
        mindset: p4Clamp((expRes.player.mindset ?? 75) + (opp.mindsetDelta ?? 0), 0, 100),
        karma: expRes.player.karma + (opp.karmaDelta ?? 0),
        reputation: expRes.player.reputation + (opp.reputationDelta ?? 0),
        explorationState: {
          ...expRes.player.explorationState!,
          claimedOpportunityIds: [...expRes.player.explorationState!.claimedOpportunityIds, opp.id],
          triggeredOpportunityIds: Array.from(new Set([...expRes.player.explorationState!.triggeredOpportunityIds, opp.id])),
        },
      };
      for (const rw of opp.rewardItems ?? []) {
        nextPlayer = p4AddItem(nextPlayer, rw.itemId, rw.qty, {
          sourceType: 'secret_realm',
          sourceLabel: opp.title,
          detail: def?.name,
          locationName: def ? LOCATION_MAP[def.locationId]?.name : undefined,
          day: world.day,
        });
        nextRun.lootItems = [...nextRun.lootItems, { itemId: rw.itemId, qty: rw.qty }];
      }
      if (opp.unlockClueId) {
        const cl = grantExplorationClue(nextPlayer, world, nextLogs, opp.unlockClueId, opp.title);
        nextPlayer = cl.player;
        nextLogs = cl.logs;
      }
      nextRun.claimedOpportunityIds = [...nextRun.claimedOpportunityIds, opp.id];
      nextRun.lootStones += opp.rewardStones;
      nextRun.lootExp += expRes.gained;
      msg = `Thu nhận "${opp.title}": +${expRes.gained} tu vi, +${opp.rewardStones} LT! ${opp.consequenceNote}`;
      nextPlayer = appendJournalEntry(nextPlayer, {
        id: `j_opp_${opp.id}`,
        day: world.day,
        kind: 'opportunity',
        title: opp.title,
        summary: msg,
        realmId: def?.id,
      });
      nextLogs = p4Log(nextLogs, world.day, 'bi_canh', msg);
    }
    return {
      player: { ...nextPlayer, secretRealmRun: nextRun },
      npcs: nextNpcs,
      logs: nextLogs,
      ok: true,
      message: msg,
    };
  }

  // D. Legacy rare reward opportunity
  if (enc.kind === 'opportunity') {
    if (choiceId === 'claim' && enc.opportunityRewardId && def) {
      if (run.claimedOpportunityIds.includes(enc.opportunityRewardId)) {
        msg = 'Cơ duyên này đã được thu lấy trước đó.';
      } else {
        const reward = def.rareRewards.find((r) => r.id === enc.opportunityRewardId);
        if (reward) {
          nextPlayer = p4AddItem(nextPlayer, reward.itemId, reward.qty, {
            sourceType: 'secret_realm',
            sourceLabel: `Bí cảnh ${def.name}`,
            detail: `Tầng ${run.floor} · ${reward.label}`,
            locationName: LOCATION_MAP[def.locationId]?.name,
            day: world.day,
          });
          const stones = 25 + def.dangerTier * 20;
          const expRes = grantPlayerExp(nextPlayer, 45 + def.dangerTier * 40);
          nextPlayer = {
            ...expRes.player,
            spiritStones: nextPlayer.spiritStones + stones,
          };
          nextRun = {
            ...nextRun,
            claimedOpportunityIds: [...nextRun.claimedOpportunityIds, reward.id],
            lootStones: nextRun.lootStones + stones,
            lootExp: nextRun.lootExp + expRes.gained,
            lootItems: [...nextRun.lootItems, { itemId: reward.itemId, qty: reward.qty }],
          };
          const iName = ITEM_MAP[reward.itemId]?.name ?? reward.itemId;
          msg = `Thu hoạch kỳ ngộ: ${reward.qty}x ${iName}, +${stones} LT, +${expRes.gained} tu vi!`;
          nextLogs = p4Log(nextLogs, world.day, 'bi_canh', `${def.name}: ${msg}`);
        }
      }
    } else {
      msg = 'Ngươi thận trọng bỏ qua cấm chế.';
    }
  } else if (enc.kind === 'hazard' && def) {
    const formAgg = getFormationAggregate(nextPlayer, world);
    const chosen = enc.choices.find((c) => c.id === choiceId);
    const els = getPlayerElements(nextPlayer);

    if (choiceId === 'sense') {
      const reqSense = chosen?.reqSense ?? 18 + def.dangerTier * 12;
      const effectiveSense = effStats.spiritSense + formAgg.stealthPct * 0.4;
      if (effectiveSense >= reqSense) {
        const expRes = grantPlayerExp(nextPlayer, 35 + def.dangerTier * 25);
        nextPlayer = expRes.player;
        nextRun.lootExp += expRes.gained;
        nextRun.resolvedChallengeIds = [...(nextRun.resolvedChallengeIds ?? []), enc.id];
        msg = `Dùng thần thức nhìn thấu trận văn cổ, hóa giải thành công (+${expRes.gained} tu vi)!`;
      } else {
        const dmg = Math.max(8, Math.round(effStats.maxHp * 0.14));
        nextPlayer = {
          ...nextPlayer,
          stats: { ...nextPlayer.stats, hp: Math.max(1, nextPlayer.stats.hp - dmg) },
        };
        msg = `Thần thức chưa đủ sắc bén, bị trận văn phản chấn mất ${dmg} Sinh mệnh.`;
      }
    } else if (choiceId === 'deduce') {
      const reqComp = chosen?.reqComprehension ?? 16 + def.dangerTier * 2;
      const hasBonusEl = STAGE12_TRAP_CHALLENGES.find((t) => t.category === enc.trapCategory)?.favoredElements.some((el) => els.has(el));
      const effectiveComp = effStats.comprehension + (hasBonusEl ? 6 : 0);
      if (effectiveComp >= reqComp) {
        const expRes = grantPlayerExp(nextPlayer, 40 + def.dangerTier * 28);
        nextPlayer = {
          ...expRes.player,
          enlightenment: p4Clamp((expRes.player.enlightenment ?? 0) + 2, 0, 100),
        };
        nextRun.lootExp += expRes.gained;
        nextRun.nonCombatProgress = (nextRun.nonCombatProgress ?? 0) + 1;
        nextRun.resolvedChallengeIds = [...(nextRun.resolvedChallengeIds ?? []), enc.id];
        msg = `Suy luận chính xác quy luật cơ quan, phá giải an toàn (+${expRes.gained} tu vi, +2 Ngộ Đạo)!`;
      } else {
        const dmg = Math.max(7, Math.round(effStats.maxHp * 0.12));
        nextPlayer = {
          ...nextPlayer,
          stats: { ...nextPlayer.stats, hp: Math.max(1, nextPlayer.stats.hp - dmg) },
        };
        msg = `Suy luận sai tiết điểm, cơ quan phát động mất ${dmg} HP!`;
      }
    } else if (choiceId === 'use_item' && chosen?.reqItemId) {
      if (p4GetItemQty(nextPlayer, chosen.reqItemId) > 0) {
        nextPlayer = p4RemoveItem(nextPlayer, chosen.reqItemId, 1);
        const expRes = grantPlayerExp(nextPlayer, 45 + def.dangerTier * 25);
        nextPlayer = expRes.player;
        nextRun.lootExp += expRes.gained;
        nextRun.resolvedChallengeIds = [...(nextRun.resolvedChallengeIds ?? []), enc.id];
        msg = `Dùng ${ITEM_MAP[chosen.reqItemId]?.name ?? chosen.reqItemId} phá mở cấm chế êm thấm (+${expRes.gained} tu vi)!`;
      } else {
        msg = `Không có ${ITEM_MAP[chosen.reqItemId]?.name ?? chosen.reqItemId} trong túi, không thể dùng cách này.`;
        nextRun.activeEncounter = enc;
        return { player: { ...nextPlayer, secretRealmRun: nextRun }, npcs: nextNpcs, logs: nextLogs, ok: false, message: msg };
      }
    } else if (choiceId === 'alt_route') {
      nextRun.stamina = Math.max(0, nextRun.stamina - 6);
      msg = 'Khéo léo vòng qua cơ quan nguy hiểm (-6 thể lực, an toàn).';
    } else {
      const mitigate = p4Clamp(effStats.def / (25 + def.dangerTier * 22), 0.15, 0.7);
      const dmg = Math.max(5, Math.round(effStats.maxHp * 0.18 * (1 - mitigate)));
      nextPlayer = {
        ...nextPlayer,
        stats: { ...nextPlayer.stats, hp: Math.max(1, nextPlayer.stats.hp - dmg) },
      };
      msg = `Hộ thể xông qua cấm chế, tổn thất ${dmg} Sinh mệnh.`;
    }
    nextLogs = p4Log(nextLogs, world.day, 'bi_canh', `${def.name}: ${msg}`);
  } else if (enc.kind === 'npc' && enc.npcId) {
    const npc = npcs.find((n) => n.id === enc.npcId);
    if (choiceId === 'rescue_npc' && npc) {
      nextNpcs = npcs.map((n) =>
        n.id === npc.id
          ? {
              ...n,
              relation: p4Clamp(n.relation + 16, -100, 100),
              memories: [{ day: world.day, text: `Được ${nextPlayer.name} cứu giúp khỏi hiểm cảnh tại ${def?.name ?? 'bí cảnh'}.` }, ...n.memories].slice(0, 10),
            }
          : n
      );
      const expRes = grantPlayerExp(nextPlayer, 45 + (def?.dangerTier ?? 1) * 20);
      nextPlayer = {
        ...expRes.player,
        karma: expRes.player.karma + 10,
        reputation: expRes.player.reputation + 12,
        mindset: p4Clamp((expRes.player.mindset ?? 75) + 3, 0, 100),
      };
      nextPlayer = appendJournalEntry(nextPlayer, {
        id: `j_rescue_${npc.id}_d${world.day}`,
        day: world.day,
        kind: 'choice',
        title: `Cứu giúp ${npc.name}`,
        summary: `Cứu ${npc.name} khỏi cấm chế tại ${def?.name ?? 'bí cảnh'} (Quan hệ +16, Nhân quả +10).`,
        realmId: def?.id,
      });
      msg = `Cứu thoát ${npc.name}! Quan hệ +16, Nhân quả +10, Danh vọng +12, +${expRes.gained} tu vi.`;
      nextLogs = p4Log(nextLogs, world.day, 'bi_canh', msg);
    } else if (choiceId === 'loot_npc' && npc) {
      const gainedStones = 35 + npc.realmIndex * 25;
      nextNpcs = npcs.map((n) =>
        n.id === npc.id
          ? {
              ...n,
              relation: p4Clamp(n.relation - 35, -100, 100),
              memories: [{ day: world.day, text: `Bị ${nextPlayer.name} thừa cơ cướp bóc trong bí cảnh!` }, ...n.memories].slice(0, 10),
            }
          : n
      );
      nextPlayer = {
        ...nextPlayer,
        spiritStones: nextPlayer.spiritStones + gainedStones,
        karma: nextPlayer.karma - 15,
      };
      nextRun.lootStones += gainedStones;
      nextPlayer = appendJournalEntry(nextPlayer, {
        id: `j_loot_${npc.id}_d${world.day}`,
        day: world.day,
        kind: 'choice',
        title: `Tước đoạt ${npc.name}`,
        summary: `Nhân lúc ${npc.name} trọng thương đoạt ${gainedStones} LT (Nhân quả -15, kết oán sâu).`,
        realmId: def?.id,
      });
      msg = `Chiếm đoạt ${gainedStones} LT từ ${npc.name} (Nhân quả -15, Quan hệ -35).`;
      nextLogs = p4Log(nextLogs, world.day, 'bi_canh', msg);
    } else if (choiceId === 'greet' && npc) {
      nextNpcs = npcs.map((n) =>
        n.id === npc.id
          ? {
              ...n,
              relation: p4Clamp(n.relation + 8, -100, 100),
              memories: [{ day: world.day, text: `Cùng ${nextPlayer.name} gặp gỡ hòa hảo trong bí cảnh.` }, ...n.memories].slice(0, 10),
            }
          : n
      );
      const expRes = grantPlayerExp(nextPlayer, 35 + (def?.dangerTier ?? 1) * 18);
      nextPlayer = expRes.player;
      nextRun.lootExp += expRes.gained;
      msg = `Trao đổi tâm đắc với ${npc.name} (Quan hệ +8, +${expRes.gained} tu vi).`;
      nextLogs = p4Log(nextLogs, world.day, 'bi_canh', msg);
    } else if (choiceId === 'compete' && npc) {
      nextRun.pendingNpcCombatId = npc.id;
      startNpcId = npc.id;
      msg = `Khai chiến tranh đoạt cơ duyên với ${npc.name}!`;
    } else {
      msg = 'Ngươi thu liễm khí tức lặng lẽ tách hướng.';
    }
  } else if (enc.kind === 'boss') {
    if (choiceId === 'fight' && enc.enemyId) {
      nextRun.pendingCombatEnemyId = enc.enemyId;
      startEnemyId = enc.enemyId;
      msg = 'Bước vào trận chiến quyết định tầng cuối bí cảnh!';
    } else {
      nextRun.finished = true;
      nextRun.outcome = 'retreated';
      msg = 'Ngươi chủ động rút lui khỏi bí cảnh, bảo toàn toàn bộ thu hoạch.';
      nextLogs = p4Log(nextLogs, world.day, 'bi_canh', msg);
    }
  }

  return {
    player: { ...nextPlayer, secretRealmRun: nextRun },
    npcs: nextNpcs,
    logs: nextLogs,
    ok: true,
    message: msg,
    startEnemyId,
    startNpcId,
  };
}

export function restInsideSecretRealm(
  playerIn: PlayerState,
  world: WorldState,
  logs: LogEntry[]
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const player = ensureExplorationState(playerIn);
  const run = player.secretRealmRun;
  if (!run || run.finished) {
    return { player, logs, ok: false, message: 'Hiện không ở trong bí cảnh.' };
  }
  if (run.activeEncounter) {
    return { player, logs, ok: false, message: 'Hãy xử lý biến cố hiện tại trước khi nghỉ điều tức.' };
  }
  const realmEntry = getSecretRealmEntry(world, run.realmId);
  if (!realmEntry || realmEntry.openDaysLeft <= 0) {
    const closed = closeExpiredSecretRealmRun(player, world, logs);
    return { player: closed.player, logs: closed.logs, ok: false, message: 'Bí cảnh đã đóng cửa.' };
  }
  const healHp = Math.max(10, Math.round(player.stats.maxHp * 0.14));
  const healMp = Math.max(8, Math.round(player.stats.maxMp * 0.18));
  const nextRun: SecretRealmRunState = {
    ...run,
    stamina: Math.min(100, run.stamina + 20),
    daysSpentInside: (run.daysSpentInside ?? 0) + 1,
  };
  return {
    player: {
      ...player,
      stats: {
        ...player.stats,
        hp: Math.min(player.stats.maxHp, player.stats.hp + healHp),
        mp: Math.min(player.stats.maxMp, player.stats.mp + healMp),
      },
      secretRealmRun: nextRun,
    },
    logs: p4Log(logs, world.day, 'bi_canh', `Điều tức tạm nghỉ trong bí cảnh (+20 thể lực, +${healHp} HP, +${healMp} MP).`),
    ok: true,
    message: 'Điều tức thành công (+20 thể lực, hồi phục sinh mệnh & linh lực).',
  };
}

export function advanceSecretRealmFloor(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[]
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const run = player.secretRealmRun;
  if (!run || run.finished) return { player, logs, ok: false, message: 'Không ở trong bí cảnh.' };
  const realmEntry = getSecretRealmEntry(world, run.realmId);
  if (!realmEntry || realmEntry.openDaysLeft <= 0) {
    const closed = closeExpiredSecretRealmRun(player, world, logs);
    return { player: closed.player, logs: closed.logs, ok: false, message: 'Bí cảnh đã đóng cửa, không thể tiến sâu thêm.' };
  }
  if (run.activeEncounter) return { player, logs, ok: false, message: 'Hãy xử lý biến cố hiện tại trước.' };
  if (run.floor >= run.maxFloors) return { player, logs, ok: false, message: 'Đây đã là tầng sâu nhất của bí cảnh.' };
  if (run.stepsOnFloor < 2) {
    return { player, logs, ok: false, message: 'Cần thăm dò ít nhất 2 lượt tại tầng này để tìm cầu thang tầng sâu.' };
  }
  if (run.stamina < 8) {
    return { player, logs, ok: false, message: 'Không đủ thể lực để xuống tầng kế tiếp, hãy nghỉ điều tức hoặc rút lui.' };
  }

  const nextFloor = run.floor + 1;
  const nextRun: SecretRealmRunState = {
    ...run,
    floor: nextFloor,
    stepsOnFloor: 0,
    stamina: run.stamina - 8,
    dangerLevel: Math.min(100, run.dangerLevel + 10),
  };
  const def = SECRET_REALM_MAP[run.realmId];
  const nextLogs = p4Log(logs, world.day, 'bi_canh', `Tiến xuống tầng ${nextFloor}/${run.maxFloors} ${def?.name ?? 'bí cảnh'}.`);
  return {
    player: { ...player, secretRealmRun: nextRun },
    logs: nextLogs,
    ok: true,
    message: `Đã tiến vào tầng ${nextFloor}!`,
  };
}

export function retreatSecretRealm(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[]
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const run = player.secretRealmRun;
  if (!run) return { player, logs, ok: false, message: 'Không có phiên thám hiểm bí cảnh.' };
  if (run.finished) {
    return { player: { ...player, secretRealmRun: null }, logs, ok: true, message: 'Đã thu dọn chiến báo bí cảnh.' };
  }
  const def = SECRET_REALM_MAP[run.realmId];
  const nextRun: SecretRealmRunState = { ...run, activeEncounter: null, finished: true, outcome: 'retreated' };
  const nextLogs = p4Log(
    logs,
    world.day,
    'bi_canh',
    `Rút lui an toàn khỏi ${def?.name ?? 'bí cảnh'} tại tầng ${run.floor} (thu +${run.lootStones} LT, +${run.lootExp} tu vi).`
  );
  return {
    player: { ...player, secretRealmRun: nextRun },
    logs: nextLogs,
    ok: true,
    message: 'Đã rút lui an toàn khỏi bí cảnh!',
  };
}

export function handleSecretRealmCombatResult(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  won: boolean,
  enemyId?: string,
  npcId?: string
): { player: PlayerState; logs: LogEntry[] } {
  const run = player.secretRealmRun;
  if (!run || run.finished) return { player, logs };
  const matchesPending =
    (enemyId && run.pendingCombatEnemyId === enemyId) || (npcId && run.pendingNpcCombatId === npcId);
  if (!matchesPending) return { player, logs };

  const def = SECRET_REALM_MAP[run.realmId];
  if (!won) {
    const nextRun: SecretRealmRunState = {
      ...run,
      pendingCombatEnemyId: null,
      pendingNpcCombatId: null,
      activeEncounter: null,
      finished: true,
      outcome: 'retreated',
    };
    return {
      player: { ...player, secretRealmRun: nextRun },
      logs: p4Log(logs, world.day, 'bi_canh', `Bị buộc rút lui khỏi ${def?.name ?? 'bí cảnh'}.`),
    };
  }

  const isBossCleared = Boolean(def && enemyId === def.bossEnemyId && run.floor >= run.maxFloors);
  if (isBossCleared && def) {
    const clearStones = 80 + def.dangerTier * 70;
    const expRes = grantPlayerExp(player, 120 + def.dangerTier * 110);
    const prevCleared = player.clearedSecretRealmIds ?? [];
    const clearedSecretRealmIds = prevCleared.includes(def.id) ? prevCleared : [...prevCleared, def.id];
    const nextPlayer: PlayerState = appendJournalEntry(
      {
        ...expRes.player,
        spiritStones: player.spiritStones + clearStones,
        reputation: player.reputation + 20 + def.dangerTier * 10,
        clearedSecretRealmIds,
        secretRealmRun: {
          ...run,
          pendingCombatEnemyId: null,
          pendingNpcCombatId: null,
          lootStones: run.lootStones + clearStones,
          lootExp: run.lootExp + expRes.gained,
          finished: true,
          outcome: 'cleared',
        },
      },
      {
        id: `j_sr_clear_${def.id}_s${run.sessionNumber}`,
        day: world.day,
        kind: 'realm',
        title: `Thông quan ${def.name}`,
        summary: `Đánh bại thủ hộ tầng cuối, thu +${clearStones} LT & +${expRes.gained} tu vi.`,
        realmId: def.id,
      }
    );
    return {
      player: nextPlayer,
      logs: p4Log(
        logs,
        world.day,
        'bi_canh',
        `Thông quan toàn bộ ${def.name}! Thưởng thêm ${clearStones} LT, ${expRes.gained} tu vi và danh vọng!`
      ),
    };
  }

  return {
    player: {
      ...player,
      secretRealmRun: {
        ...run,
        pendingCombatEnemyId: null,
        pendingNpcCombatId: null,
      },
    },
    logs,
  };
}

// =========================================================================
// ACTIVE LOCATION EXPLORATION & LAYERED SECRET DISCOVERY
// =========================================================================

export type LocationInspectMode = 'observe' | 'sense' | 'deduce' | 'wait_phenomenon';

function getDynamicFallbackLocationNode(locationId: string): Stage12LocationSecretNodeDef {
  const loc = LOCATION_MAP[locationId];
  const seed = hashExplorationSeed(`dyn_node:${locationId}`);
  const isWild = loc && !loc.hasShop;
  return {
    id: `dyn_node_${locationId}`,
    locationId,
    kind: isWild ? 'dau_vet_linh_khi' : 'manh_moi_truyen_thua',
    title: isWild ? `Dấu Vết Linh Khí Quanh ${loc?.name ?? locationId}` : `Tin Đồn Cổ Tịch Tại ${loc?.name ?? locationId}`,
    layer: 1,
    minInspectCount: 1,
    minSpiritSense: Math.max(8, (loc?.dangerLevel ?? 1) * 6),
    puzzleHint: 'Quan sát và quét thần thức để lần theo mạch linh khí ẩn.',
    rewardStones: 14 + (loc?.dangerLevel ?? 1) * 10 + (seed % 12),
    rewardExp: 18 + (loc?.dangerLevel ?? 1) * 14,
    revisitHint: 'Tiếp tục thăm dò kỹ hơn khi thần thức nâng cao để phát hiện điểm dị thường.',
  };
}

export function getLocationSecretNodes(locationId: string): Stage12LocationSecretNodeDef[] {
  const explicit = STAGE12_LOCATION_SECRET_NODES.filter((n) => n.locationId === locationId);
  return explicit.length > 0 ? explicit : [getDynamicFallbackLocationNode(locationId)];
}

export function inspectLocationSecrets(
  playerIn: PlayerState,
  worldIn: WorldState,
  logsIn: LogEntry[],
  effStats: CoreStats,
  mode: LocationInspectMode = 'observe'
): {
  player: PlayerState;
  world: WorldState;
  logs: LogEntry[];
  ok: boolean;
  message: string;
  revealedNodes: Stage12LocationSecretNodeDef[];
  discoveredClues: string[];
  daysSpent: number;
} {
  let player = ensureExplorationState(playerIn);
  let world = ensureWorldExplorationState(worldIn);
  let logs = logsIn;
  const loc = LOCATION_MAP[world.locationId];
  if (!loc) {
    return { player, world, logs, ok: false, message: 'Địa điểm không hợp lệ.', revealedNodes: [], discoveredClues: [], daysSpent: 0 };
  }
  if (player.seclusion?.active) {
    return { player, world, logs, ok: false, message: 'Đang bế quan, không thể thăm dò địa điểm.', revealedNodes: [], discoveredClues: [], daysSpent: 0 };
  }

  const st = player.explorationState!;
  const curLocProg: LocationExplorationProgress = st.locationSecrets[loc.id] ?? {
    inspectCount: 0,
    revealedNodeIds: [],
    clearedNodeIds: [],
    lastInspectedDay: 0,
    revisitHints: [],
  };

  const bonusCount = mode === 'sense' || mode === 'wait_phenomenon' ? 2 : 1;
  const nextInspectCount = curLocProg.inspectCount + bonusCount;
  const allNodes = getLocationSecretNodes(loc.id);
  const revealedSet = new Set(curLocProg.revealedNodeIds);
  const clearedSet = new Set(curLocProg.clearedNodeIds);
  const revisitHints: string[] = [];
  const newlyRevealed: Stage12LocationSecretNodeDef[] = [];
  const newlyClearedClues: string[] = [];

  const daysSpent = mode === 'wait_phenomenon' ? 2 : 1;

  for (const node of allNodes) {
    if (clearedSet.has(node.id)) continue;

    // Surface layers only unlock once inspect count and prerequisites are approached
    const inspectMet = nextInspectCount >= node.minInspectCount;
    const senseMet = !node.minSpiritSense || effStats.spiritSense >= node.minSpiritSense || (mode === 'sense' && effStats.spiritSense + 4 >= node.minSpiritSense);
    const realmMet = !node.requiredRealm || player.realmIndex >= node.requiredRealm;
    const clueMet = !node.requiredClueId || Boolean(st.collectedClues[node.requiredClueId]);

    if (!inspectMet || !senseMet || !realmMet || !clueMet) {
      if (!revealedSet.has(node.id) && nextInspectCount >= Math.max(1, node.minInspectCount - 1)) {
        revisitHints.push(node.revisitHint);
      }
      continue;
    }

    if (!revealedSet.has(node.id)) {
      revealedSet.add(node.id);
      newlyRevealed.push(node);
    }

    // Layer 1 nodes without traps settle immediately upon discovery; trap/item nodes await active choice or solve right away if eligible
    if (!node.trapCategory && !node.requiredItemId && !node.requiredElement) {
      clearedSet.add(node.id);
      if (node.rewardStones) {
        player = { ...player, spiritStones: player.spiritStones + node.rewardStones };
      }
      if (node.rewardExp) {
        player = grantPlayerExp(player, node.rewardExp).player;
      }
      if (node.rewardItemId) {
        player = p4AddItem(player, node.rewardItemId, node.rewardItemQty ?? 1, {
          sourceType: 'event',
          sourceLabel: node.title,
          locationName: loc.name,
          day: world.day,
        });
      }
      if (node.clueRewardId) {
        const cl = grantExplorationClue(player, world, logs, node.clueRewardId, `${loc.name} · ${node.title}`);
        player = cl.player;
        world = cl.world;
        logs = cl.logs;
        if (cl.isNew) newlyClearedClues.push(STAGE12_CLUE_MAP[node.clueRewardId]?.title ?? node.clueRewardId);
      }
      if (node.unlockRealmId && SECRET_REALM_MAP[node.unlockRealmId]) {
        const expNow = player.explorationState!;
        if (!expNow.discoveredRealmIds.includes(node.unlockRealmId)) {
          player = {
            ...player,
            explorationState: {
              ...expNow,
              discoveredRealmIds: [...expNow.discoveredRealmIds, node.unlockRealmId],
            },
          };
        }
      }
      player = appendJournalEntry(player, {
        id: `j_locnode_${node.id}`,
        day: world.day,
        kind: 'secret',
        title: `Phát hiện: ${node.title}`,
        summary: `${node.puzzleHint}${node.rewardStones ? ` (+${node.rewardStones} LT)` : ''}`,
        locationId: loc.id,
      });
    }
  }

  const latestSt = player.explorationState!;
  player = {
    ...player,
    explorationState: {
      ...latestSt,
      locationSecrets: {
        ...latestSt.locationSecrets,
        [loc.id]: {
          inspectCount: nextInspectCount,
          revealedNodeIds: Array.from(revealedSet),
          clearedNodeIds: Array.from(clearedSet),
          lastInspectedDay: world.day,
          revisitHints: Array.from(new Set(revisitHints)),
        },
      },
    },
  };

  const modeLabel =
    mode === 'sense'
      ? 'Quét thần thức'
      : mode === 'deduce'
        ? 'Phân tích dấu vết'
        : mode === 'wait_phenomenon'
          ? 'Chờ linh triều biến hóa'
          : 'Quan sát cẩn trọng';

  let message = `${modeLabel} tại ${loc.name} (Lượt thăm dò #${nextInspectCount}): `;
  if (newlyRevealed.length > 0) {
    message += `Phát hiện ${newlyRevealed.map((n) => n.title).join(', ')}!`;
    if (newlyClearedClues.length > 0) {
      message += ` Thu được manh mối: ${newlyClearedClues.join(', ')}.`;
    }
  } else if (revisitHints.length > 0) {
    message += `Cảm nhận dấu vết mờ nhạt — ${revisitHints[0]}`;
  } else {
    message += 'Chưa phát hiện thêm dị thường mới tại đây.';
  }

  logs = p4Log(logs, world.day, 'bi_canh', message);
  return {
    player,
    world,
    logs,
    ok: true,
    message,
    revealedNodes: newlyRevealed,
    discoveredClues: newlyClearedClues,
    daysSpent,
  };
}

export function resolveLocationSecretNode(
  playerIn: PlayerState,
  worldIn: WorldState,
  logsIn: LogEntry[],
  nodeId: string,
  approach: 'deduce' | 'element' | 'item' | 'force',
  effStats: CoreStats
): { player: PlayerState; world: WorldState; logs: LogEntry[]; ok: boolean; message: string } {
  let player = ensureExplorationState(playerIn);
  let world = ensureWorldExplorationState(worldIn);
  let logs = logsIn;
  const loc = LOCATION_MAP[world.locationId];
  const node = getLocationSecretNodes(world.locationId).find((n) => n.id === nodeId);
  if (!loc || !node) {
    return { player, world, logs, ok: false, message: 'Không tìm thấy bí ẩn này tại địa điểm hiện tại.' };
  }
  const locProg = player.explorationState!.locationSecrets[loc.id];
  if (!locProg?.revealedNodeIds.includes(node.id)) {
    return { player, world, logs, ok: false, message: 'Cần thăm dò để lộ dấu vết trước.' };
  }
  if (locProg.clearedNodeIds.includes(node.id)) {
    return { player, world, logs, ok: false, message: 'Bí ẩn này đã được khai mở hoàn tất.' };
  }

  const els = getPlayerElements(player);
  let success = false;
  if (approach === 'item' && node.requiredItemId) {
    if (p4GetItemQty(player, node.requiredItemId) > 0) {
      player = p4RemoveItem(player, node.requiredItemId, 1);
      success = true;
    } else {
      return {
        player,
        world,
        logs,
        ok: false,
        message: `Cần ${ITEM_MAP[node.requiredItemId]?.name ?? node.requiredItemId} để mở ấn này.`,
      };
    }
  } else if (approach === 'element') {
    success = !node.requiredElement || els.has(node.requiredElement);
  } else if (approach === 'deduce') {
    success = effStats.comprehension >= 14 + node.layer * 6 || effStats.spiritSense >= (node.minSpiritSense ?? 18);
  } else {
    success = effStats.atk + effStats.def >= 40 + node.layer * 25;
  }

  if (!success) {
    const dmg = Math.max(6, Math.round(effStats.maxHp * 0.1));
    player = {
      ...player,
      stats: { ...player.stats, hp: Math.max(1, player.stats.hp - dmg) },
    };
    const failMsg = `Giải mở "${node.title}" thất bại (${node.puzzleHint}), bị phản chấn mất ${dmg} HP.`;
    return { player, world, logs: p4Log(logs, world.day, 'bi_canh', failMsg), ok: true, message: failMsg };
  }

  if (node.rewardStones) player = { ...player, spiritStones: player.spiritStones + node.rewardStones };
  if (node.rewardExp) player = grantPlayerExp(player, node.rewardExp).player;
  if (node.rewardItemId) {
    player = p4AddItem(player, node.rewardItemId, node.rewardItemQty ?? 1, {
      sourceType: 'event',
      sourceLabel: node.title,
      locationName: loc.name,
      day: world.day,
    });
  }
  if (node.clueRewardId) {
    const cl = grantExplorationClue(player, world, logs, node.clueRewardId, node.title);
    player = cl.player;
    world = cl.world;
    logs = cl.logs;
  }
  if (node.unlockRealmId && SECRET_REALM_MAP[node.unlockRealmId]) {
    const sNow = player.explorationState!;
    if (!sNow.discoveredRealmIds.includes(node.unlockRealmId)) {
      player = {
        ...player,
        explorationState: {
          ...sNow,
          discoveredRealmIds: [...sNow.discoveredRealmIds, node.unlockRealmId],
        },
      };
    }
    const entry = world.secretRealms?.[node.unlockRealmId];
    if (entry) {
      world = {
        ...world,
        secretRealms: {
          ...(world.secretRealms ?? {}),
          [node.unlockRealmId]: { ...entry, discoveredByPlayer: true },
        },
      };
    }
  }

  const latestSt = player.explorationState!;
  const latestProg = latestSt.locationSecrets[loc.id];
  player = {
    ...player,
    explorationState: {
      ...latestSt,
      locationSecrets: {
        ...latestSt.locationSecrets,
        [loc.id]: {
          ...latestProg,
          clearedNodeIds: [...latestProg.clearedNodeIds, node.id],
        },
      },
    },
  };
  player = appendJournalEntry(player, {
    id: `j_node_clear_${node.id}`,
    day: world.day,
    kind: 'secret',
    title: `Khai mở ${node.title}`,
    summary: `Giải thành công bí ẩn tại ${loc.name}${node.unlockRealmId ? ` — đã mở lối tới ${SECRET_REALM_MAP[node.unlockRealmId]?.name}` : ''}.`,
    locationId: loc.id,
    realmId: node.unlockRealmId,
  });

  const okMsg = `Khai mở thành công "${node.title}"!${node.rewardStones ? ` +${node.rewardStones} LT` : ''}${node.unlockRealmId ? ` · Đã mở khóa ${SECRET_REALM_MAP[node.unlockRealmId]?.name ?? ''}!` : ''}`;
  return {
    player,
    world,
    logs: p4Log(logs, world.day, 'bi_canh', okMsg),
    ok: true,
    message: okMsg,
  };
}

// =========================================================================
// STAGE 12 MULTI-STEP ANCIENT INHERITANCE CHAINS (5 STEPS + ACCEPT/DECLINE)
// =========================================================================

export function resolveInheritanceChoice(
  playerIn: PlayerState,
  worldIn: WorldState,
  logsIn: LogEntry[],
  inheritanceId: string,
  decision: 'accept' | 'decline',
  effStats: CoreStats
): { player: PlayerState; world: WorldState; logs: LogEntry[]; ok: boolean; message: string } {
  let player = ensureExplorationState(playerIn);
  let world = ensureWorldExplorationState(worldIn);
  let logs = logsIn;
  const inh = STAGE12_INHERITANCE_MAP[inheritanceId];
  if (!inh) return { player, world, logs, ok: false, message: 'Truyền thừa không tồn tại.' };

  const st = player.explorationState!;
  const existing = st.inheritanceChains[inh.id] ?? {
    inheritanceId: inh.id,
    currentStep: 1,
    clueFound: Boolean(st.collectedClues[inh.clueId]),
    siteFound: false,
    trialPassed: false,
    meaningUnderstood: false,
    outcome: 'in_progress',
  };

  if (existing.outcome !== 'in_progress') {
    return {
      player,
      world,
      logs,
      ok: false,
      message:
        existing.outcome === 'accepted'
          ? `Ngươi đã tiếp nhận "${inh.title}" trước đó.`
          : `Ngươi đã chọn khước từ "${inh.title}" để giữ đạo tâm tự lập.`,
    };
  }

  if (decision === 'decline') {
    const nextChain: InheritanceChainProgress = {
      ...existing,
      currentStep: 5,
      trialPassed: true,
      meaningUnderstood: true,
      outcome: 'declined',
      resolvedDay: world.day,
    };
    player = {
      ...player,
      mindset: p4Clamp((player.mindset ?? 75) + inh.declineRewards.mindsetGain, 0, 100),
      reputation: player.reputation + inh.declineRewards.reputationGain,
      karma: player.karma + inh.declineRewards.karmaGain,
      explorationState: {
        ...st,
        inheritanceChains: { ...st.inheritanceChains, [inh.id]: nextChain },
        majorChoices: [
          {
            id: `choice_inh_${inh.id}_decline`,
            day: world.day,
            title: inh.title,
            choiceLabel: 'Từ chối truyền thừa cổ tu',
            outcomeSummary: inh.declineRewards.note,
            locationId: inh.locationId,
            realmId: inh.realmId,
          },
          ...st.majorChoices,
        ].slice(0, 60),
      },
    };
    if (inh.declineRewards.unlockClueId) {
      const cl = grantExplorationClue(player, world, logs, inh.declineRewards.unlockClueId, inh.title);
      player = cl.player;
      world = cl.world;
      logs = cl.logs;
    }
    player = appendJournalEntry(player, {
      id: `j_inh_decline_${inh.id}`,
      day: world.day,
      kind: 'inheritance',
      title: `Từ chối: ${inh.title}`,
      summary: inh.declineRewards.note,
      locationId: inh.locationId,
      realmId: inh.realmId,
    });
    const msg = `Từ chối "${inh.title}" (+${inh.declineRewards.mindsetGain} Đạo tâm, +${inh.declineRewards.reputationGain} Danh vọng). ${inh.declineRewards.note}`;
    return { player, world, logs: p4Log(logs, world.day, 'bi_canh', msg), ok: true, message: msg };
  }

  // Accepting validates realm + spiritSense + comprehension
  if (player.realmIndex < inh.minRealm) {
    return {
      player,
      world,
      logs,
      ok: false,
      message: `Cần cảnh giới ${REALMS[inh.minRealm]?.name ?? inh.minRealm} mới đủ căn cơ gánh vác "${inh.title}".`,
    };
  }
  if (effStats.spiritSense < inh.minSpiritSense || effStats.comprehension < inh.minComprehension) {
    return {
      player,
      world,
      logs,
      ok: false,
      message: `Cần Thần thức >= ${inh.minSpiritSense} và Ngộ tính >= ${inh.minComprehension} để lĩnh ngộ truyền thừa.`,
    };
  }

  const expRes = grantPlayerExp(player, inh.acceptRewards.exp);
  player = {
    ...expRes.player,
    spiritStones: expRes.player.spiritStones + inh.acceptRewards.spiritStones,
    reputation: expRes.player.reputation + (inh.acceptRewards.reputation ?? 20),
    enlightenment: p4Clamp((expRes.player.enlightenment ?? 0) + (inh.acceptRewards.enlightenment ?? 0), 0, 100),
  };
  if (inh.acceptRewards.statBonus) {
    const sb = inh.acceptRewards.statBonus;
    player = {
      ...player,
      stats: {
        ...player.stats,
        maxHp: player.stats.maxHp + (sb.maxHp ?? 0),
        hp: player.stats.hp + (sb.maxHp ?? 0),
        maxMp: player.stats.maxMp + (sb.maxMp ?? 0),
        mp: player.stats.mp + (sb.maxMp ?? 0),
        atk: player.stats.atk + (sb.atk ?? 0),
        def: player.stats.def + (sb.def ?? 0),
        spiritSense: player.stats.spiritSense + (sb.spiritSense ?? 0),
        comprehension: player.stats.comprehension + (sb.comprehension ?? 0),
        rootBone: player.stats.rootBone + (sb.rootBone ?? 0),
        luck: player.stats.luck + (sb.luck ?? 0),
      },
    };
  }
  for (const it of inh.acceptRewards.items ?? []) {
    player = p4AddItem(player, it.itemId, it.qty, {
      sourceType: 'ruin',
      sourceLabel: inh.title,
      detail: `Truyền thừa ${inh.ancientMasterName}`,
      locationName: LOCATION_MAP[inh.locationId]?.name,
      day: world.day,
    });
  }
  let techNote = '';
  if (inh.acceptRewards.teachTechniqueId) {
    const tech = TECHNIQUE_MAP[inh.acceptRewards.teachTechniqueId];
    if (tech && player.realmIndex >= tech.minRealm && !player.knownTechniqueIds.includes(tech.id)) {
      player = {
        ...player,
        knownTechniqueIds: [...player.knownTechniqueIds, tech.id],
      };
      techNote = ` Lĩnh ngộ công pháp ${tech.name}!`;
    }
  }

  const latestSt = player.explorationState!;
  player = {
    ...player,
    explorationState: {
      ...latestSt,
      claimedOpportunityIds: Array.from(new Set([...latestSt.claimedOpportunityIds, inh.id])),
      inheritanceChains: {
        ...latestSt.inheritanceChains,
        [inh.id]: {
          inheritanceId: inh.id,
          currentStep: 5,
          clueFound: true,
          siteFound: true,
          trialPassed: true,
          meaningUnderstood: true,
          outcome: 'accepted',
          resolvedDay: world.day,
        },
      },
      majorChoices: [
        {
          id: `choice_inh_${inh.id}_accept`,
          day: world.day,
          title: inh.title,
          choiceLabel: `Tiếp nhận truyền thừa của ${inh.ancientMasterName}`,
          outcomeSummary: `Thu được +${expRes.gained} tu vi, +${inh.acceptRewards.spiritStones} LT.${techNote}`,
          locationId: inh.locationId,
          realmId: inh.realmId,
        },
        ...latestSt.majorChoices,
      ].slice(0, 60),
    },
  };

  player = appendJournalEntry(player, {
    id: `j_inh_accept_${inh.id}`,
    day: world.day,
    kind: 'inheritance',
    title: `Kế thừa: ${inh.title}`,
    summary: `Tiếp nhận chân truyền của ${inh.ancientMasterName}.${techNote}`,
    locationId: inh.locationId,
    realmId: inh.realmId,
  });

  const evtRes = recordWorldEvent(
    world,
    logs,
    {
      id: `evt_s12_inh_${inh.id}_d${world.day}`,
      kind: 'truyen_thua_doat',
      title: `Truyền Thừa Hiện Thế: ${inh.title}`,
      summary: `${player.name} đã vượt qua thử thách cổ tu và tiếp nhận truyền thừa "${inh.title}" của ${inh.ancientMasterName}.${techNote}`,
      startDay: world.day,
      locationId: LOCATION_MAP[inh.locationId] ? inh.locationId : world.locationId,
      status: 'resolved',
      importance: 'major',
    },
    'bi_canh'
  );

  const msg = `Kế thừa thành công "${inh.title}" (+${expRes.gained} tu vi, +${inh.acceptRewards.spiritStones} LT)!${techNote}`;
  return {
    player,
    world: evtRes.world,
    logs: p4Log(evtRes.logs, world.day, 'bi_canh', msg),
    ok: true,
    message: msg,
  };
}

// =========================================================================
// ANCIENT RUINS, PUZZLES, GUARDIANS & INHERITANCES (EXISTING STAGE 4+)
// =========================================================================

export function exploreRuinSite(
  playerIn: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  ruinId: string
): { player: PlayerState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensureRuinProgress(ensureExplorationState(playerIn));
  const ruin = ANCIENT_RUIN_MAP[ruinId];
  if (!ruin) return { player: p0, logs, ok: false, message: 'Di tích không tồn tại.' };
  if (world.locationId !== ruin.locationId) {
    const locName = LOCATION_MAP[ruin.locationId]?.name ?? ruin.locationId;
    return { player: p0, logs, ok: false, message: `Cần di chuyển tới ${locName} để khảo sát ${ruin.name}.` };
  }
  if (p0.realmIndex < ruin.minRealm) {
    return {
      player: p0,
      logs,
      ok: false,
      message: `Cần đạt cảnh giới ${REALMS[ruin.minRealm]?.name ?? ruin.minRealm} để chịu nổi uy áp di tích.`,
    };
  }
  const prog = p0.ruinProgress!;
  if (ruin.clueRequired && !prog.discoveredClues.includes(ruin.clueRequired)) {
    return {
      player: p0,
      logs,
      ok: false,
      message: 'Cửa vào di tích bị ẩn tàng, cần tìm được manh mối từ các di tích cổ khác trước.',
    };
  }

  const count = (prog.explorationCounts[ruinId] ?? 0) + 1;
  const nextProg: RuinProgressState = {
    ...prog,
    explorationCounts: { ...prog.explorationCounts, [ruinId]: count },
  };
  const expSt = p0.explorationState!;
  const nextDiscoveredRuins = expSt.discoveredRuinIds.includes(ruinId)
    ? expSt.discoveredRuinIds
    : [...expSt.discoveredRuinIds, ruinId];
  const nextLogs = p4Log(logs, world.day, 'bi_canh', `Khảo sát ngoại vi ${ruin.name}, phát hiện cơ quan: ${ruin.puzzle.prompt}`);
  return {
    player: {
      ...p0,
      ruinProgress: nextProg,
      explorationState: { ...expSt, discoveredRuinIds: nextDiscoveredRuins },
    },
    logs: nextLogs,
    ok: true,
    message: `Đã dò xét lối vào ${ruin.name}. Hãy giải cơ quan!`,
  };
}

export function attemptRuinPuzzle(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  ruinId: string,
  effStats: CoreStats,
  useAltItem = false
): { player: PlayerState; logs: LogEntry[]; ok: boolean; solved: boolean; message: string } {
  const p0 = ensureRuinProgress(ensureExplorationState(player));
  const ruin = ANCIENT_RUIN_MAP[ruinId];
  if (!ruin) return { player: p0, logs, ok: false, solved: false, message: 'Di tích không tồn tại.' };
  if (world.locationId !== ruin.locationId) {
    const locName = LOCATION_MAP[ruin.locationId]?.name ?? ruin.locationId;
    return { player: p0, logs, ok: false, solved: false, message: `Cần ở ${locName} để giải cơ quan.` };
  }
  const prog = p0.ruinProgress!;
  if (prog.solvedRuinIds.includes(ruinId)) {
    return { player: p0, logs, ok: false, solved: true, message: 'Cơ quan di tích này đã được giải khai trước đó.' };
  }
  if (ruin.clueRequired && !prog.discoveredClues.includes(ruin.clueRequired)) {
    return { player: p0, logs, ok: false, solved: false, message: 'Thiếu manh mối mở đường vào di tích này.' };
  }

  let nextPlayer = p0;
  let solved = false;
  if (useAltItem && ruin.puzzle.altItemId) {
    if (p4GetItemQty(p0, ruin.puzzle.altItemId) < 1) {
      const iName = ITEM_MAP[ruin.puzzle.altItemId]?.name ?? ruin.puzzle.altItemId;
      return { player: p0, logs, ok: false, solved: false, message: `Ngươi không có ${iName}.` };
    }
    nextPlayer = p4RemoveItem(p0, ruin.puzzle.altItemId, 1);
    solved = true;
  } else {
    const statVal = effStats[ruin.puzzle.statCheck];
    solved = statVal >= ruin.puzzle.reqStat;
  }

  if (!solved) {
    const dmg = Math.max(8, Math.round((effStats.maxHp * ruin.puzzle.failDamagePct) / 100));
    nextPlayer = {
      ...nextPlayer,
      stats: { ...nextPlayer.stats, hp: Math.max(1, nextPlayer.stats.hp - dmg) },
    };
    const msg = `Giải cơ quan thất bại (chỉ số hiện tại chưa đạt ${ruin.puzzle.reqStat}), bị cấm chế phản chấn mất ${dmg} HP!`;
    return {
      player: nextPlayer,
      logs: p4Log(logs, world.day, 'bi_canh', `${ruin.name}: ${msg}`),
      ok: true,
      solved: false,
      message: msg,
    };
  }

  const nextProg: RuinProgressState = {
    ...prog,
    solvedRuinIds: [...prog.solvedRuinIds, ruinId],
  };
  const puzzleExp = grantPlayerExp(nextPlayer, 70);
  nextPlayer = {
    ...puzzleExp.player,
    ruinProgress: nextProg,
  };
  const nextLogs = p4Log(logs, world.day, 'bi_canh', `${ruin.name}: ${ruin.puzzle.solveDesc} (+${puzzleExp.gained} tu vi)`);
  return {
    player: nextPlayer,
    logs: nextLogs,
    ok: true,
    solved: true,
    message: `${ruin.puzzle.solveDesc} Tiếp theo hãy khiêu chiến Thủ Hộ Giả!`,
  };
}

export function canChallengeRuinGuardian(
  player: PlayerState,
  world: WorldState,
  ruinId: string
): { ok: boolean; enemyId?: string; message: string } {
  const p0 = ensureRuinProgress(player);
  const ruin = ANCIENT_RUIN_MAP[ruinId];
  if (!ruin) return { ok: false, message: 'Di tích không tồn tại.' };
  if (world.locationId !== ruin.locationId) {
    const locName = LOCATION_MAP[ruin.locationId]?.name ?? ruin.locationId;
    return { ok: false, message: `Cần ở ${locName} để khiêu chiến.` };
  }
  const prog = p0.ruinProgress!;
  if (!prog.solvedRuinIds.includes(ruinId)) {
    return { ok: false, message: 'Cần giải khai cơ quan cổng ngoài trước.' };
  }
  if (prog.defeatedGuardianRuinIds.includes(ruinId)) {
    return { ok: false, message: 'Thủ hộ giả tại di tích này đã bị đánh bại.' };
  }
  return { ok: true, enemyId: ruin.guardianEnemyId, message: 'Bắt đầu khiêu chiến thủ hộ giả di tích!' };
}

export function handleRuinGuardianWin(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  enemyId: string
): { player: PlayerState; logs: LogEntry[] } {
  const p0 = ensureRuinProgress(player);
  const prog = p0.ruinProgress!;
  const matched = ANCIENT_RUINS.find(
    (r) =>
      r.locationId === world.locationId &&
      r.guardianEnemyId === enemyId &&
      prog.solvedRuinIds.includes(r.id) &&
      !prog.defeatedGuardianRuinIds.includes(r.id)
  );
  if (!matched) return { player: p0, logs };
  const nextProg: RuinProgressState = {
    ...prog,
    defeatedGuardianRuinIds: [...prog.defeatedGuardianRuinIds, matched.id],
  };
  return {
    player: { ...p0, ruinProgress: nextProg },
    logs: p4Log(logs, world.day, 'bi_canh', `Đánh bại thủ hộ giả tại ${matched.name}! Có thể lĩnh nhận Truyền Thừa ngay bây giờ.`),
  };
}

export function claimRuinInheritance(
  player: PlayerState,
  world: WorldState,
  logs: LogEntry[],
  ruinId: string,
  effStats: CoreStats
): { player: PlayerState; world: WorldState; logs: LogEntry[]; ok: boolean; message: string } {
  const p0 = ensureRuinProgress(ensureExplorationState(player));
  const ruin = ANCIENT_RUIN_MAP[ruinId];
  if (!ruin) return { player: p0, world, logs, ok: false, message: 'Di tích không tồn tại.' };
  const prog = p0.ruinProgress!;
  if (prog.claimedInheritanceIds.includes(ruin.inheritanceId)) {
    return { player: p0, world, logs, ok: false, message: 'Truyền thừa này chỉ có thể lĩnh ngộ một lần duy nhất.' };
  }
  if (!prog.solvedRuinIds.includes(ruinId) || !prog.defeatedGuardianRuinIds.includes(ruinId)) {
    return {
      player: p0,
      world,
      logs,
      ok: false,
      message: 'Phải phá giải cơ quan và đánh bại Thủ Hộ Giả trước khi nhận truyền thừa.',
    };
  }
  if (p0.realmIndex < ruin.inheritanceMinRealm) {
    return {
      player: p0,
      world,
      logs,
      ok: false,
      message: `Truyền thừa đòi hỏi cảnh giới tối thiểu ${REALMS[ruin.inheritanceMinRealm]?.name ?? ruin.inheritanceMinRealm}.`,
    };
  }
  if (effStats.spiritSense < ruin.inheritanceMinSense) {
    return {
      player: p0,
      world,
      logs,
      ok: false,
      message: `Thần thức chưa đủ để tiếp nhận truyền thừa (cần ${ruin.inheritanceMinSense}, hiện ${effStats.spiritSense}).`,
    };
  }
  if (ruin.inheritanceMinKarma !== undefined && p0.karma < ruin.inheritanceMinKarma) {
    return {
      player: p0,
      world,
      logs,
      ok: false,
      message: `Bia truyền thừa bài xích sát khí (cần Nhân quả >= ${ruin.inheritanceMinKarma}).`,
    };
  }

  const inhExp = grantPlayerExp(p0, ruin.rewards.exp);
  let nextPlayer: PlayerState = {
    ...inhExp.player,
    spiritStones: p0.spiritStones + ruin.rewards.spiritStones,
    reputation: p0.reputation + 40 + ruin.dangerTier * 20,
    mindset: p4Clamp((p0.mindset ?? 75) + 6, 0, 100),
  };

  for (const it of ruin.rewards.items) {
    nextPlayer = p4AddItem(nextPlayer, it.itemId, it.qty, {
      sourceType: 'ruin',
      sourceLabel: `Di tích ${ruin.name}`,
      detail: ruin.inheritanceTitle,
      locationName: LOCATION_MAP[ruin.locationId]?.name,
      day: world.day,
    });
  }
  if (ruin.rewards.statBonus) {
    const sb = ruin.rewards.statBonus;
    nextPlayer = {
      ...nextPlayer,
      stats: {
        ...nextPlayer.stats,
        maxHp: nextPlayer.stats.maxHp + (sb.maxHp ?? 0),
        hp: nextPlayer.stats.hp + (sb.maxHp ?? 0),
        maxMp: nextPlayer.stats.maxMp + (sb.maxMp ?? 0),
        mp: nextPlayer.stats.mp + (sb.maxMp ?? 0),
        atk: nextPlayer.stats.atk + (sb.atk ?? 0),
        def: nextPlayer.stats.def + (sb.def ?? 0),
        spiritSense: nextPlayer.stats.spiritSense + (sb.spiritSense ?? 0),
        comprehension: nextPlayer.stats.comprehension + (sb.comprehension ?? 0),
      },
    };
  }
  let techText = '';
  if (
    ruin.rewards.teachTechniqueId &&
    TECHNIQUE_MAP[ruin.rewards.teachTechniqueId] &&
    !nextPlayer.knownTechniqueIds.includes(ruin.rewards.teachTechniqueId)
  ) {
    const tech = TECHNIQUE_MAP[ruin.rewards.teachTechniqueId];
    if (nextPlayer.realmIndex >= tech.minRealm) {
      nextPlayer = {
        ...nextPlayer,
        knownTechniqueIds: [...nextPlayer.knownTechniqueIds, tech.id],
      };
      techText = ` Lĩnh ngộ công pháp ${tech.name}!`;
    }
  }

  const nextClues = [...prog.discoveredClues];
  if (ruin.rewards.unlockClueId && !nextClues.includes(ruin.rewards.unlockClueId)) {
    nextClues.push(ruin.rewards.unlockClueId);
  }

  nextPlayer = appendJournalEntry(
    {
      ...nextPlayer,
      ruinProgress: {
        ...prog,
        claimedInheritanceIds: [...prog.claimedInheritanceIds, ruin.inheritanceId],
        discoveredClues: nextClues,
      },
    },
    {
      id: `j_ruin_inh_${ruin.inheritanceId}`,
      day: world.day,
      kind: 'inheritance',
      title: `Di tích truyền thừa: ${ruin.inheritanceTitle}`,
      summary: `Kế thừa tại ${ruin.name} (+${ruin.rewards.exp} tu vi, +${ruin.rewards.spiritStones} LT).${techText}`,
      locationId: ruin.locationId,
    }
  );

  const baseLogs = p4Log(
    logs,
    world.day,
    'bi_canh',
    `Kế thừa thành công ${ruin.inheritanceTitle} tại ${ruin.name}! (+${ruin.rewards.exp} tu vi, +${ruin.rewards.spiritStones} LT).${techText}`
  );
  const baseWorld: WorldState = {
    ...world,
    discoveredRuinBonus: true,
    worldImmortalRumors: [
      { day: world.day, text: `Nghe đồn ${player.name} đã thu được "${ruin.inheritanceTitle}" tại ${ruin.name}!` },
      ...(world.worldImmortalRumors ?? []),
    ].slice(0, 20),
  };

  const evtRes = recordWorldEvent(
    baseWorld,
    baseLogs,
    {
      id: `evt_ruin_inherit_${ruin.inheritanceId}_d${world.day}`,
      kind: 'truyen_thua_doat',
      title: `Kế thừa di tích: ${ruin.inheritanceTitle}`,
      summary: `${player.name} đã vượt qua cấm chế tại ${ruin.name} và đoạt được truyền thừa "${ruin.inheritanceTitle}".${techText}`,
      startDay: world.day,
      locationId: LOCATION_MAP[ruin.locationId] ? ruin.locationId : world.locationId,
      status: 'resolved',
      importance: 'major',
    },
    'bi_canh'
  );

  return {
    player: nextPlayer,
    world: evtRes.world,
    logs: evtRes.logs,
    ok: true,
    message: `Đã nhận truyền thừa ${ruin.inheritanceTitle}!${techText}`,
  };
}

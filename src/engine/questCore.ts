import { LOCATION_MAP, QUEST_MAP, QUESTS, REALMS } from '../data/gameData';
import { resolveQuestCategory } from '../data/quests';
import type {
  LogEntry,
  NpcState,
  PlayerState,
  QuestCategoryId,
  QuestDef,
  QuestState,
  QuestSystemState,
  QuestSystemStats,
  WorldState,
} from '../types/game';

export const DEFAULT_DAILY_QUEST_LIMIT = 4;

export interface QuestEligibilityResult {
  ok: boolean;
  reason?: string;
  reasons: string[];
  realmLocked?: boolean;
  prerequisiteLocked?: boolean;
  npcUnavailable?: boolean;
  factionDestroyed?: boolean;
  dailyCapped?: boolean;
}

export type QuestGameplayEvent =
  | { kind: 'gather'; locationId: string; itemId?: string; qty?: number }
  | { kind: 'craft'; recipeId?: string; profession?: string; qty?: number }
  | { kind: 'combat_win'; enemyId?: string; isBoss?: boolean; isRoamingBoss?: boolean }
  | { kind: 'visit'; locationId: string }
  | { kind: 'explore'; locationId: string }
  | { kind: 'breakthrough'; realmIndex: number; stage: number; isMajor: boolean }
  | { kind: 'sect_mission'; sectId?: string }
  | { kind: 'companion_care'; beastId?: string; action?: string }
  | { kind: 'world_event'; eventId: string }
  | { kind: 'ruin_clear'; ruinId: string }
  | { kind: 'secret_realm_clear'; realmId: string }
  | { kind: 'dialogue_choice'; dialogueId: string; choiceId?: string };

export function createEmptyQuestStats(): QuestSystemStats {
  return {
    gatheredTotal: 0,
    gatheredByItem: {},
    gatheredByLocation: {},
    craftedTotal: 0,
    craftedByRecipe: {},
    craftedByProf: {},
    sectMissionsTotal: 0,
    companionCareTotal: 0,
    worldEventsJoined: 0,
    breakthroughCount: 0,
  };
}

export function ensureQuestSystemState(player: PlayerState, worldDay = 1): PlayerState {
  const existing = player.questSystemState;
  const safeDay = Math.max(1, Math.floor(worldDay));
  if (existing && typeof existing === 'object') {
    const s = existing.stats;
    const stats: QuestSystemStats = {
      gatheredTotal: Number.isFinite(s?.gatheredTotal) ? Math.max(0, Math.floor(s.gatheredTotal)) : 0,
      gatheredByItem: s?.gatheredByItem && typeof s.gatheredByItem === 'object' ? { ...s.gatheredByItem } : {},
      gatheredByLocation:
        s?.gatheredByLocation && typeof s.gatheredByLocation === 'object' ? { ...s.gatheredByLocation } : {},
      craftedTotal: Number.isFinite(s?.craftedTotal) ? Math.max(0, Math.floor(s.craftedTotal)) : 0,
      craftedByRecipe: s?.craftedByRecipe && typeof s.craftedByRecipe === 'object' ? { ...s.craftedByRecipe } : {},
      craftedByProf: s?.craftedByProf && typeof s.craftedByProf === 'object' ? { ...s.craftedByProf } : {},
      sectMissionsTotal: Number.isFinite(s?.sectMissionsTotal) ? Math.max(0, Math.floor(s.sectMissionsTotal)) : 0,
      companionCareTotal: Number.isFinite(s?.companionCareTotal) ? Math.max(0, Math.floor(s.companionCareTotal)) : 0,
      worldEventsJoined: Number.isFinite(s?.worldEventsJoined) ? Math.max(0, Math.floor(s.worldEventsJoined)) : 0,
      breakthroughCount: Number.isFinite(s?.breakthroughCount) ? Math.max(0, Math.floor(s.breakthroughCount)) : 0,
    };
    const nextState: QuestSystemState = {
      trackedQuestId: typeof existing.trackedQuestId === 'string' ? existing.trackedQuestId : null,
      dailyResetDay: Number.isFinite(existing.dailyResetDay) ? Math.max(1, Math.floor(existing.dailyResetDay)) : safeDay,
      dailyCompletedIdsToday: Array.isArray(existing.dailyCompletedIdsToday)
        ? [...existing.dailyCompletedIdsToday]
        : [],
      dailyClaimedCountToday: Number.isFinite(existing.dailyClaimedCountToday)
        ? Math.max(0, Math.floor(existing.dailyClaimedCountToday))
        : 0,
      dailyLimit: Number.isFinite(existing.dailyLimit)
        ? Math.max(1, Math.floor(existing.dailyLimit))
        : DEFAULT_DAILY_QUEST_LIMIT,
      claimedTxIds:
        existing.claimedTxIds && typeof existing.claimedTxIds === 'object' ? { ...existing.claimedTxIds } : {},
      repeatableClaimHistory:
        existing.repeatableClaimHistory && typeof existing.repeatableClaimHistory === 'object'
          ? { ...existing.repeatableClaimHistory }
          : {},
      pausedMainStory: Boolean(existing.pausedMainStory),
      stats,
    };
    return { ...player, questSystemState: nextState };
  }

  return {
    ...player,
    questSystemState: {
      trackedQuestId: null,
      dailyResetDay: safeDay,
      dailyCompletedIdsToday: [],
      dailyClaimedCountToday: 0,
      dailyLimit: DEFAULT_DAILY_QUEST_LIMIT,
      claimedTxIds: {},
      repeatableClaimHistory: {},
      pausedMainStory: false,
      stats: createEmptyQuestStats(),
    },
  };
}

export function getQuestDef(questId: string): QuestDef | undefined {
  return QUEST_MAP[questId];
}

export function getQuestCategory(def: QuestDef): QuestCategoryId {
  return resolveQuestCategory(def);
}

function getRealmLabel(realmIndex: number): string {
  return REALMS[realmIndex]?.name ?? `Cảnh giới ${realmIndex}`;
}

/**
 * Checks if a quest requires a living primary NPC or valid fallback.
 */
function checkNpcAvailability(
  def: QuestDef,
  npcs: NpcState[]
): { ok: boolean; fallbackAvailable: boolean; reason?: string } {
  if (!def.giverNpcId) return { ok: true, fallbackAvailable: false };
  const primary = npcs.find((n) => n.id === def.giverNpcId);
  if (!primary || primary.alive) return { ok: true, fallbackAvailable: false };
  if (def.fallbackNpcId && npcs.some((n) => n.id === def.fallbackNpcId && n.alive)) {
    return { ok: true, fallbackAvailable: true };
  }
  if (def.fallbackLocationId && LOCATION_MAP[def.fallbackLocationId]) {
    return { ok: true, fallbackAvailable: true };
  }
  return {
    ok: false,
    fallbackAvailable: false,
    reason: `NPC giao nhiệm vụ (${primary.name}) đã vẫn lạc.`,
  };
}

/**
 * Computes baseline counter for post-accept progress isolation.
 * Pre-existing wins / crafts / gathers / sect missions / companion care NEVER satisfy newly accepted quests.
 */
export function getQuestBaselineCounter(player: PlayerState, def: QuestDef): number {
  const stats = player.questSystemState?.stats;
  switch (def.goalType) {
    case 'gather':
      if (def.targetId && stats?.gatheredByLocation) {
        return stats.gatheredByLocation[def.targetId] ?? 0;
      }
      return stats?.gatheredTotal ?? 0;
    case 'gather_item':
      return def.targetId ? (stats?.gatheredByItem?.[def.targetId] ?? 0) : (stats?.gatheredTotal ?? 0);
    case 'combat_win':
      return player.wins ?? 0;
    case 'craft':
      return player.alchemyCount ?? 0;
    case 'craft_recipe':
      return def.targetId ? (stats?.craftedByRecipe?.[def.targetId] ?? 0) : (stats?.craftedTotal ?? 0);
    case 'sect_mission':
      return stats?.sectMissionsTotal ?? 0;
    case 'companion_care':
      return stats?.companionCareTotal ?? 0;
    case 'world_event':
      return stats?.worldEventsJoined ?? 0;
    case 'breakthrough':
      return stats?.breakthroughCount ?? (player.breakthroughSuccesses ?? 0);
    default:
      return 0;
  }
}

export function isRetroactiveGoal(def: QuestDef): boolean {
  if (def.retroactive !== undefined) return def.retroactive;
  return (
    def.goalType === 'realm' ||
    def.goalType === 'visit' ||
    def.goalType === 'explore_loc' ||
    def.goalType === 'boss_kill' ||
    def.goalType === 'ruin_clear' ||
    def.goalType === 'secret_realm_clear' ||
    def.goalType === 'story_flag' ||
    def.goalType === 'companion_bond' ||
    def.goalType === 'npc_relation'
  );
}

/**
 * SINGLE CENTRALIZED ELIGIBILITY GUARD.
 * Used by unlock, accept, progress, complete, claim, UI preview, and save migration.
 */
export function checkQuestEligibility(
  player: PlayerState,
  world: WorldState | undefined,
  npcs: NpcState[] | undefined,
  quests: QuestState[],
  questId: string,
  mode: 'unlock' | 'accept' | 'progress' | 'complete' | 'claim',
  precomputed?: {
    questById?: ReadonlyMap<string, QuestState>;
    qss?: QuestSystemState;
  }
): QuestEligibilityResult {
  const def = QUEST_MAP[questId];
  const reasons: string[] = [];
  if (!def) {
    return { ok: false, reason: 'Nhiệm vụ không tồn tại.', reasons: ['Nhiệm vụ không tồn tại.'] };
  }

  let realmLocked = false;
  let prerequisiteLocked = false;
  let npcUnavailable = false;
  let factionDestroyed = false;
  let dailyCapped = false;

  const questById = precomputed?.questById;
  const qs = questById ? questById.get(questId) : quests.find((q) => q.questId === questId);
  const safeNpcs = npcs ?? [];
  const qss = precomputed?.qss ?? ensureQuestSystemState(player, world?.day ?? 1).questSystemState!;

  // 1. Existing terminal status guards
  if (mode === 'unlock' || mode === 'accept') {
    if (qs && (qs.status === 'active' || qs.status === 'completed')) {
      reasons.push('Nhiệm vụ này đang được thực hiện.');
    }
    if (qs && qs.status === 'claimed' && !def.repeatable && !def.dailyReset) {
      reasons.push('Nhiệm vụ này đã hoàn thành và nhận thưởng.');
    }
    if (qs && (qs.status === 'failed' || qs.status === 'missed')) {
      reasons.push(qs.status === 'missed' ? 'Nhiệm vụ đã quá hạn/bỏ lỡ.' : 'Nhiệm vụ đã thất bại.');
    }
  }

  if (mode === 'claim') {
    if (!qs) {
      reasons.push('Chưa tiếp nhận nhiệm vụ này.');
    } else if (qs.status === 'claimed' && !def.dailyReset && !def.repeatable) {
      reasons.push('Nhiệm vụ này đã nhận thưởng rồi.');
    } else if (qs.status !== 'completed') {
      reasons.push('Nhiệm vụ chưa hoàn thành mục tiêu.');
    }
    if (!def.dailyReset && !def.repeatable && qss.claimedTxIds[questId]) {
      reasons.push('Phần thưởng nhiệm vụ này đã được giải ngân trước đó.');
    }
    if (def.dailyReset && qs?.claimedDay === (world?.day ?? 1)) {
      dailyCapped = true;
      reasons.push('Nhiệm vụ ngày này đã nhận thưởng hôm nay.');
    }
    if (def.dailyReset && qss.dailyClaimedCountToday >= qss.dailyLimit) {
      dailyCapped = true;
      reasons.push(`Đã đạt giới hạn nhận thưởng nhiệm vụ ngày (${qss.dailyLimit}/${qss.dailyLimit}).`);
    }
  }

  if (mode === 'progress' || mode === 'complete') {
    if (!qs || qs.status !== 'active') {
      reasons.push('Nhiệm vụ chưa ở trạng thái đang thực hiện.');
    }
    if (
      qs &&
      qs.deadlineDay !== undefined &&
      world &&
      world.day > qs.deadlineDay
    ) {
      reasons.push(`Nhiệm vụ đã quá hạn vào ngày ${qs.deadlineDay}.`);
    }
  }

  // 2. Realm & Stage strict gates (prevents Luyện Khí accepting/progressing/claiming Đại Thừa!)
  if (typeof def.minRealm === 'number' && player.realmIndex < def.minRealm) {
    realmLocked = true;
    reasons.push(`Cần đạt cảnh giới ${getRealmLabel(def.minRealm)} (hiện tại: ${getRealmLabel(player.realmIndex)}).`);
  } else if (
    typeof def.minRealm === 'number' &&
    player.realmIndex === def.minRealm &&
    typeof def.minRealmStage === 'number' &&
    player.stage < def.minRealmStage
  ) {
    realmLocked = true;
    reasons.push(`Cần đạt ${getRealmLabel(def.minRealm)} tầng ${def.minRealmStage} (hiện tại tầng ${player.stage}).`);
  }

  if (typeof def.maxRealm === 'number' && player.realmIndex > def.maxRealm) {
    realmLocked = true;
    reasons.push(`Cảnh giới đã vượt giới hạn tối đa (${getRealmLabel(def.maxRealm)}).`);
  }

  // 3. Chain prerequisite order
  if (def.prevQuestId) {
    const prev = questById
      ? questById.get(def.prevQuestId)
      : quests.find((q) => q.questId === def.prevQuestId);
    if (!prev || prev.status !== 'claimed') {
      prerequisiteLocked = true;
      const prevTitle = QUEST_MAP[def.prevQuestId]?.title ?? def.prevQuestId;
      reasons.push(`Cần hoàn thành và nhận thưởng "${prevTitle}" trước.`);
    }
  }

  // 4. Narrative Origin & Fate restrictions
  if (def.originId && player.narrative?.narrativeOriginId !== def.originId) {
    prerequisiteLocked = true;
    reasons.push('Nhiệm vụ chỉ dành cho xuất thân tương ứng.');
  }
  if (def.fateId && player.narrative?.fateId !== def.fateId) {
    prerequisiteLocked = true;
    reasons.push('Nhiệm vụ chỉ dành cho cơ duyên tương ứng.');
  }

  // 5. Required Story Flags
  if (def.requiredStoryFlags && def.requiredStoryFlags.length > 0) {
    const flags = player.narrative?.storyFlags ?? [];
    for (const f of def.requiredStoryFlags) {
      if (!flags.includes(f)) {
        prerequisiteLocked = true;
        reasons.push(`Chưa đạt điều kiện cốt truyện (${f}).`);
      }
    }
  }

  // 6. Required Location visited (on unlock/accept only if not already progressed/active)
  if ((mode === 'unlock' || mode === 'accept') && def.requiredLocationId) {
    if (!player.visitedLocations.includes(def.requiredLocationId)) {
      prerequisiteLocked = true;
      const locName = LOCATION_MAP[def.requiredLocationId]?.name ?? def.requiredLocationId;
      reasons.push(`Cần đặt chân tới ${locName} trước.`);
    }
  }

  // 7. Sect requirement
  if (def.requirePlayerSect && !player.sectId) {
    prerequisiteLocked = true;
    reasons.push('Cần gia nhập một tông môn trước khi thực hiện nhiệm vụ này.');
  }

  // 8. Companion requirement
  if (def.requiredCompanion && (player.beasts?.length ?? 0) === 0) {
    prerequisiteLocked = true;
    reasons.push('Cần sở hữu ít nhất 1 linh thú đồng hành.');
  }

  // 9. World Event requirement
  if (def.requiredWorldEventId && world) {
    const fired =
      (world.processedEventIds ?? []).includes(def.requiredWorldEventId) ||
      (world.worldEvents ?? []).some((e) => e.id === def.requiredWorldEventId);
    if (!fired) {
      prerequisiteLocked = true;
      reasons.push('Sự kiện thế giới liên quan chưa xảy ra.');
    }
  }

  // 10. Destroyed faction check
  if (def.factionId && world?.factions?.[def.factionId]?.destroyed) {
    factionDestroyed = true;
    reasons.push('Thế lực chủ quản nhiệm vụ này đã bị tiêu diệt.');
  }

  // 11. NPC liveness check (allowing fallback NPC or fallback location)
  if (mode !== 'claim' && safeNpcs.length > 0) {
    const npcCheck = checkNpcAvailability(def, safeNpcs);
    if (!npcCheck.ok) {
      npcUnavailable = true;
      reasons.push(npcCheck.reason ?? 'NPC giao nhiệm vụ không còn khả dụng.');
    }
  }

  // 12. Daily quest reset guard for accept/unlock
  if ((mode === 'unlock' || mode === 'accept') && def.dailyReset) {
    const curDay = world?.day ?? 1;
    if (qs?.claimedDay === curDay) {
      dailyCapped = true;
      reasons.push('Nhiệm vụ ngày này đã hoàn tất hôm nay, sẽ làm mới vào ngày mai.');
    }
  }

  // 13. Hidden quest lock on auto-unlock (can still be unlocked manually if discovered/eligible? keep locked until realm/prev met)
  if (mode === 'unlock' && def.hidden && def.minRealm === undefined && !def.prevQuestId) {
    prerequisiteLocked = true;
    reasons.push('Nhiệm vụ ẩn cần kích hoạt qua kỳ ngộ hoặc khám phá.');
  }

  return {
    ok: reasons.length === 0,
    reason: reasons[0],
    reasons,
    realmLocked,
    prerequisiteLocked,
    npcUnavailable,
    factionDestroyed,
    dailyCapped,
  };
}

export function canUnlockQuest(
  player: PlayerState,
  world: WorldState | undefined,
  npcs: NpcState[] | undefined,
  quests: QuestState[],
  questId: string
): QuestEligibilityResult {
  return checkQuestEligibility(player, world, npcs, quests, questId, 'unlock');
}

export function canAcceptQuest(
  player: PlayerState,
  world: WorldState | undefined,
  npcs: NpcState[] | undefined,
  quests: QuestState[],
  questId: string
): QuestEligibilityResult {
  return checkQuestEligibility(player, world, npcs, quests, questId, 'accept');
}

export function canProgressQuest(
  player: PlayerState,
  world: WorldState | undefined,
  npcs: NpcState[] | undefined,
  quests: QuestState[],
  questId: string
): QuestEligibilityResult {
  return checkQuestEligibility(player, world, npcs, quests, questId, 'progress');
}

export function canCompleteQuest(
  player: PlayerState,
  world: WorldState | undefined,
  npcs: NpcState[] | undefined,
  quests: QuestState[],
  questId: string
): QuestEligibilityResult {
  return checkQuestEligibility(player, world, npcs, quests, questId, 'complete');
}

export function canClaimQuestReward(
  player: PlayerState,
  world: WorldState | undefined,
  npcs: NpcState[] | undefined,
  quests: QuestState[],
  questId: string
): QuestEligibilityResult {
  return checkQuestEligibility(player, world, npcs, quests, questId, 'claim');
}

/**
 * Checks whether a quest def should automatically become 'active' on initial creation or world tick.
 * Never auto-activates higher-realm quests, chained quests with unclaimed prevQuestId,
 * or non-matching origin/fate quests.
 */
function shouldAutoActivateQuest(
  def: QuestDef,
  player: PlayerState,
  world: WorldState,
  npcs: NpcState[],
  quests: QuestState[],
  precomputed?: {
    questById?: ReadonlyMap<string, QuestState>;
    qss?: QuestSystemState;
  }
): boolean {
  if (def.hidden) return false;
  if (def.originId && player.narrative?.narrativeOriginId !== def.originId) return false;
  if (def.fateId && player.narrative?.fateId !== def.fateId) return false;
  // Main story can be paused by player for free sandbox play
  if (def.mainChapter && (precomputed?.qss ?? player.questSystemState)?.pausedMainStory) return false;
  // Fast-path realm & prerequisite gates before calling full eligibility check
  if (typeof def.minRealm === 'number' && player.realmIndex < def.minRealm) return false;
  if (
    typeof def.minRealm === 'number' &&
    player.realmIndex === def.minRealm &&
    typeof def.minRealmStage === 'number' &&
    player.stage < def.minRealmStage
  ) {
    return false;
  }
  if (typeof def.maxRealm === 'number' && player.realmIndex > def.maxRealm) return false;
  if (def.prevQuestId && precomputed?.questById) {
    const prev = precomputed.questById.get(def.prevQuestId);
    if (!prev || prev.status !== 'claimed') return false;
  }
  // Stage 7 `q7_*` quests with requiredLocationId or special types keep narrative activation discipline
  if (def.id.startsWith('q7_')) {
    const elig = checkQuestEligibility(player, world, npcs, quests, def.id, 'unlock', precomputed);
    if (!elig.ok) return false;
    if (def.originId && player.narrative?.narrativeOriginId === def.originId) return true;
    if (def.fateId && player.narrative?.fateId === def.fateId) return true;
    if (
      def.id === 'q7_main_tan_tich' ||
      def.id === 'q7_main_di_bien' ||
      def.id === 'q7_npc_bach_lien' ||
      def.id === 'q7_timed_dai_hoi' ||
      def.id === 'q7_fac_thanh_van_1' ||
      def.id === 'q7_fac_huyet_nguyet_1'
    ) {
      return true;
    }
    if (def.minRealm !== undefined && player.realmIndex >= def.minRealm && !def.originId && !def.fateId) {
      return true;
    }
    return false;
  }
  if (def.id.startsWith('q5_') && def.minRealm !== undefined && def.minRealm > 0 && !def.prevQuestId) {
    return false;
  }
  const elig = checkQuestEligibility(player, world, npcs, quests, def.id, 'unlock', precomputed);
  return elig.ok;
}

function makeLockedQuestState(def: QuestDef): QuestState {
  return {
    questId: def.id,
    progress: 0,
    status: 'locked',
  };
}

function makeActiveQuestState(
  def: QuestDef,
  player: PlayerState,
  worldDay: number,
  prev?: QuestState
): QuestState {
  const baseline = isRetroactiveGoal(def) ? undefined : getQuestBaselineCounter(player, def);
  return {
    questId: def.id,
    progress: 0,
    status: 'active',
    acceptedDay: worldDay,
    unlockedDay: prev?.unlockedDay ?? worldDay,
    deadlineDay: def.deadlineDays ? worldDay + def.deadlineDays : undefined,
    baselineCounter: baseline,
    quarantinedReason: undefined,
    outcomeNote: undefined,
  };
}

const syncedQuestGateCache = new WeakMap<
  readonly QuestState[],
  {
    gateKey: string;
    earliestDeadline: number;
    hasClaimedDaily: boolean;
  }
>();

function computeQuestSyncGateKey(
  player: PlayerState,
  world: WorldState,
  npcs: NpcState[],
  qss: QuestSystemState
): string {
  const aliveNpcs = npcs.reduce((c, n) => (n.alive ? c + 1 : c), 0);
  return [
    player.realmIndex,
    player.stage,
    player.sectId ?? '',
    player.beasts?.length ?? 0,
    player.visitedLocations.length,
    player.narrative?.narrativeOriginId ?? '',
    player.narrative?.fateId ?? '',
    player.narrative?.storyFlags?.length ?? 0,
    Boolean(qss.pausedMainStory),
    Boolean(qss.trackedQuestId && !QUEST_MAP[qss.trackedQuestId]),
    world.processedEventIds?.length ?? 0,
    world.worldEvents?.length ?? 0,
    world.destroyedFactionIds?.length ?? 0,
    aliveNpcs,
  ].join('|');
}

/**
 * Unified idempotent quest synchronization used by:
 * - createInitialGame()
 * - advanceTimeSingleDay()
 * - migrateSaveData() (quarantining corrupted high-realm quests from legacy saves!)
 */
export function syncAllQuests(
  playerIn: PlayerState,
  world: WorldState,
  npcs: NpcState[],
  questsIn: QuestState[],
  options?: {
    quarantineInvalidActive?: boolean;
    preserveCustomQuests?: boolean;
  }
): { player: PlayerState; quests: QuestState[] } {
  let player = ensureQuestSystemState(playerIn, world.day);
  const qss = { ...player.questSystemState! };
  let dailyResetOccurred = false;

  // 1. Daily quest reset keyed strictly by World Time (world.day)
  if (world.day > qss.dailyResetDay) {
    qss.dailyResetDay = world.day;
    qss.dailyCompletedIdsToday = [];
    qss.dailyClaimedCountToday = 0;
    dailyResetOccurred = true;
  }
  player = { ...player, questSystemState: qss };

  // Fast-path: when exact same quests array passed through syncAllQuests and no gate/deadline/daily reset applies
  if (!options?.quarantineInvalidActive) {
    const cached = syncedQuestGateCache.get(questsIn);
    if (cached) {
      const gateKey = computeQuestSyncGateKey(player, world, npcs, qss);
      if (
        cached.gateKey === gateKey &&
        world.day <= cached.earliestDeadline &&
        !(dailyResetOccurred && cached.hasClaimedDaily)
      ) {
        return { player, quests: questsIn };
      }
    }
  }

  // 2. Deduplicate while preserving existing state (especially legacy/custom quest states!)
  const map = new Map<string, QuestState>();
  for (const qs of questsIn) {
    if (!qs || typeof qs.questId !== 'string') continue;
    if (!map.has(qs.questId)) {
      map.set(qs.questId, qs);
    }
  }

  // 3. Ensure every known QuestDef exists (default 'locked')
  for (const def of QUESTS) {
    if (!map.has(def.id)) {
      map.set(def.id, makeLockedQuestState(def));
    }
  }

  const baseList = Array.from(map.values());
  const precomputedBase = { questById: map, qss };
  let step3Changed = false;
  const nextQuests: QuestState[] = baseList.map((qs) => {
    const def = QUEST_MAP[qs.questId];
    if (!def) {
      // Preserve custom/legacy quest records safely
      return qs;
    }

    // Daily reset for previously claimed daily quests when a new game day begins
    if (dailyResetOccurred && def.dailyReset && qs.status === 'claimed' && (qs.claimedDay ?? 0) < world.day) {
      step3Changed = true;
      const canAct = checkQuestEligibility(player, world, npcs, baseList, def.id, 'unlock', precomputedBase);
      if (canAct.ok) {
        return makeActiveQuestState(def, player, world.day, qs);
      }
      return makeLockedQuestState(def);
    }

    // Quarantine invalidly active/completed high-realm or ineligible quests (e.g. from legacy buggy saves!)
    if (options?.quarantineInvalidActive && (qs.status === 'active' || qs.status === 'completed')) {
      const checks: string[] = [];
      if (typeof def.minRealm === 'number' && player.realmIndex < def.minRealm) {
        checks.push(`Cần cảnh giới ${getRealmLabel(def.minRealm)}`);
      }
      if (typeof def.maxRealm === 'number' && player.realmIndex > def.maxRealm) {
        checks.push(`Vượt cảnh giới tối đa ${getRealmLabel(def.maxRealm)}`);
      }
      if (def.originId && player.narrative?.narrativeOriginId !== def.originId) {
        checks.push('Không đúng xuất thân');
      }
      if (def.fateId && player.narrative?.fateId !== def.fateId) {
        checks.push('Không đúng cơ duyên');
      }
      if (def.prevQuestId) {
        const prev = map.get(def.prevQuestId);
        if (!prev || prev.status !== 'claimed') {
          checks.push(`Chưa hoàn thành "${QUEST_MAP[def.prevQuestId]?.title ?? def.prevQuestId}"`);
        }
      }
      if (checks.length > 0) {
        step3Changed = true;
        return {
          ...qs,
          status: 'locked' as const,
          progress: 0,
          quarantinedReason: `Đã tạm khóa do chưa đủ điều kiện: ${checks.join('; ')}.`,
          outcomeNote: `Đã tạm khóa do chưa đủ điều kiện: ${checks.join('; ')}.`,
        };
      }
    }

    // Mark timed active quests past deadline as missed
    if (qs.status === 'active' && qs.deadlineDay !== undefined && world.day > qs.deadlineDay) {
      step3Changed = true;
      return {
        ...qs,
        status: 'missed' as const,
        outcomeNote: `Quá thời hạn vào ngày ${qs.deadlineDay}.`,
      };
    }

    // Never touch claimed, failed, or missed non-daily quests
    return qs;
  });

  // 4. Sync map for chain evaluation (reuse map directly when step 3 changed nothing)
  let workingById: Map<string, QuestState>;
  if (step3Changed) {
    workingById = new Map<string, QuestState>();
    for (const q of nextQuests) workingById.set(q.questId, q);
  } else {
    workingById = map;
  }
  const precomputed = { questById: workingById, qss };

  // 5. Auto-unlock eligible locked quests (strictly gated!)
  const finalQuests = nextQuests.map((qs) => {
    if (qs.status !== 'locked') return qs;
    const def = QUEST_MAP[qs.questId];
    if (!def) return qs;
    // Do NOT auto-unlock quests that were quarantined for missing conditions
    if (shouldAutoActivateQuest(def, player, world, npcs, nextQuests, precomputed)) {
      return makeActiveQuestState(def, player, world.day, qs);
    }
    return qs;
  });

  // 6. Never auto-switch trackedQuestId; only clear if definition disappeared
  if (qss.trackedQuestId && !QUEST_MAP[qss.trackedQuestId]) {
    qss.trackedQuestId = null;
  }

  let earliestDeadline = Number.POSITIVE_INFINITY;
  let hasClaimedDaily = false;
  for (const q of finalQuests) {
    if (q.status === 'active' && q.deadlineDay !== undefined && q.deadlineDay < earliestDeadline) {
      earliestDeadline = q.deadlineDay;
    }
    if (q.status === 'claimed' && QUEST_MAP[q.questId]?.dailyReset) {
      hasClaimedDaily = true;
    }
  }
  syncedQuestGateCache.set(finalQuests, {
    gateKey: computeQuestSyncGateKey(player, world, npcs, qss),
    earliestDeadline,
    hasClaimedDaily,
  });

  return {
    player: { ...player, questSystemState: qss },
    quests: finalQuests,
  };
}

/**
 * Computes quest progress strictly through centralized `canProgressQuest()` guard.
 * Uses `baselineCounter` to prevent pre-existing global wins/crafts/gathers from auto-completing quests.
 */
export function evaluateSingleQuestProgress(
  qs: QuestState,
  def: QuestDef,
  player: PlayerState,
  world: WorldState,
  npcs: NpcState[],
  allQuests?: QuestState[],
  options?: {
    skipEligibilityCheck?: boolean;
    cachedMaxRel?: number;
  }
): { progress: number; status: QuestState['status']; completedDay?: number } {
  if (!options?.skipEligibilityCheck) {
    const elig = canProgressQuest(player, world, npcs, allQuests ?? [qs], def.id);
    if (!elig.ok) {
      return { progress: qs.progress, status: qs.status, completedDay: qs.completedDay };
    }
  }

  const encodedRealm = player.realmIndex * 10 + player.stage;
  const maxRel =
    options?.cachedMaxRel ?? npcs.reduce((m, n) => (n.alive ? Math.max(m, n.relation) : m), -100);
  const explored = player.exploredLocationIds ?? [];
  const defeatedBosses = player.defeatedBossIds ?? [];
  const ruinProgress = player.ruinProgress;
  const srRun = player.secretRealmRun;
  const srClearedId = srRun && srRun.finished && srRun.outcome === 'cleared' ? srRun.realmId : null;
  const clearedSecretRealms = player.clearedSecretRealmIds ?? [];
  const stats = player.questSystemState?.stats;
  const baseline = typeof qs.baselineCounter === 'number' ? qs.baselineCounter : 0;

  let progress = qs.progress;

  switch (def.goalType) {
    case 'realm':
      progress = encodedRealm;
      break;
    case 'combat_win':
      progress = Math.max(qs.progress, Math.max(0, (player.wins ?? 0) - baseline));
      break;
    case 'craft':
      progress = Math.max(qs.progress, Math.max(0, (player.alchemyCount ?? 0) - baseline));
      break;
    case 'craft_recipe': {
      const count = def.targetId ? (stats?.craftedByRecipe?.[def.targetId] ?? 0) : (stats?.craftedTotal ?? 0);
      progress = Math.max(qs.progress, Math.max(0, count - baseline));
      break;
    }
    case 'gather': {
      const count = def.targetId
        ? (stats?.gatheredByLocation?.[def.targetId] ?? 0)
        : (stats?.gatheredTotal ?? 0);
      // Keep event-incremented progress when legacy callers mutated progress directly
      progress = Math.max(qs.progress, Math.max(0, count - baseline));
      break;
    }
    case 'gather_item': {
      const count = def.targetId ? (stats?.gatheredByItem?.[def.targetId] ?? 0) : (stats?.gatheredTotal ?? 0);
      progress = Math.max(qs.progress, Math.max(0, count - baseline));
      break;
    }
    case 'sect_mission': {
      const count = stats?.sectMissionsTotal ?? 0;
      progress = Math.max(qs.progress, Math.max(0, count - baseline));
      break;
    }
    case 'companion_care': {
      const count = stats?.companionCareTotal ?? 0;
      progress = Math.max(qs.progress, Math.max(0, count - baseline));
      break;
    }
    case 'companion_bond': {
      const maxLoyalty = (player.beasts ?? []).reduce((m, b) => Math.max(m, b.loyalty ?? 0), 0);
      progress = maxLoyalty;
      break;
    }
    case 'world_event': {
      const count = stats?.worldEventsJoined ?? 0;
      progress = Math.max(qs.progress, Math.max(0, count - baseline));
      break;
    }
    case 'breakthrough': {
      const count = stats?.breakthroughCount ?? (player.breakthroughSuccesses ?? 0);
      progress = Math.max(qs.progress, Math.max(0, count - baseline));
      break;
    }
    case 'npc_relation':
      progress = maxRel;
      break;
    case 'visit':
      if (def.id === 'q_visit_ruin' || !def.targetId) {
        const visited =
          player.visitedLocations.includes('bi_canh') || player.visitedLocations.includes('di_tich');
        progress = visited ? 1 : 0;
      } else {
        progress = player.visitedLocations.includes(def.targetId) ? 1 : 0;
      }
      break;
    case 'explore_loc':
      if (def.targetId) {
        progress = explored.includes(def.targetId) ? 1 : 0;
      }
      break;
    case 'boss_kill':
      if (def.targetId) {
        progress = defeatedBosses.includes(def.targetId) ? 1 : 0;
      }
      break;
    case 'ruin_clear':
      if (def.targetId && ruinProgress) {
        const solved = ruinProgress.solvedRuinIds.includes(def.targetId);
        const bossDown = ruinProgress.defeatedGuardianRuinIds.includes(def.targetId);
        progress = solved && bossDown ? 1 : 0;
      }
      break;
    case 'secret_realm_clear':
      if (def.targetId) {
        if (srClearedId === def.targetId || clearedSecretRealms.includes(def.targetId)) {
          progress = 1;
        }
      } else if (srClearedId || clearedSecretRealms.length > 0) {
        progress = 1;
      }
      break;
    case 'story_flag':
      if (def.targetId && (player.narrative?.storyFlags ?? []).includes(def.targetId)) {
        progress = 1;
      }
      break;
    default:
      break;
  }

  const done = progress >= def.targetCount;
  return {
    progress,
    status: done ? 'completed' : 'active',
    completedDay: done ? (qs.completedDay ?? world.day) : undefined,
  };
}

export function recalculateAllQuestProgress<
  T extends { player: PlayerState; world: WorldState; npcs: NpcState[]; quests: QuestState[] }
>(ctx: T): T {
  const player = ensureQuestSystemState(ctx.player, ctx.world.day);
  const qss = player.questSystemState!;
  const questById = new Map<string, QuestState>();
  for (const q of ctx.quests) questById.set(q.questId, q);
  const precomputed = { questById, qss };
  const cachedMaxRel = ctx.npcs.reduce((m, n) => (n.alive ? Math.max(m, n.relation) : m), -100);
  const quests = ctx.quests.map((qs) => {
    if (qs.status !== 'active') return qs;
    const def = QUEST_MAP[qs.questId];
    if (!def) return qs;

    // Enforce strict centralized progress guard BEFORE updating/completing any quest
    const elig = checkQuestEligibility(player, ctx.world, ctx.npcs, ctx.quests, def.id, 'progress', precomputed);
    if (!elig.ok) return qs;

    const evaluated = evaluateSingleQuestProgress(qs, def, player, ctx.world, ctx.npcs, ctx.quests, {
      skipEligibilityCheck: true,
      cachedMaxRel,
    });
    if (
      evaluated.progress === qs.progress &&
      evaluated.status === qs.status &&
      evaluated.completedDay === qs.completedDay
    ) {
      return qs;
    }
    return {
      ...qs,
      progress: evaluated.progress,
      status: evaluated.status,
      completedDay: evaluated.completedDay,
    };
  });
  return { ...ctx, player, quests };
}

/**
 * Centralized event dispatcher invoked directly by gameplay actions:
 * gather, craft, synthesis, combat win, breakthrough, sect mission, companion care, world event.
 */
export function dispatchQuestEvent<
  T extends { player: PlayerState; world: WorldState; npcs: NpcState[]; quests: QuestState[] }
>(ctx: T, event: QuestGameplayEvent): T {
  const p0 = ensureQuestSystemState(ctx.player, ctx.world.day);
  const qss = { ...p0.questSystemState! };
  const stats: QuestSystemStats = {
    ...qss.stats,
    gatheredByItem: { ...qss.stats.gatheredByItem },
    gatheredByLocation: { ...qss.stats.gatheredByLocation },
    craftedByRecipe: { ...qss.stats.craftedByRecipe },
    craftedByProf: { ...qss.stats.craftedByProf },
  };

  switch (event.kind) {
    case 'gather': {
      stats.gatheredTotal += 1;
      stats.gatheredByLocation[event.locationId] = (stats.gatheredByLocation[event.locationId] ?? 0) + 1;
      if (event.itemId) {
        stats.gatheredByItem[event.itemId] = (stats.gatheredByItem[event.itemId] ?? 0) + Math.max(1, event.qty ?? 1);
      }
      break;
    }
    case 'craft': {
      const qty = Math.max(1, event.qty ?? 1);
      stats.craftedTotal += qty;
      if (event.recipeId) {
        stats.craftedByRecipe[event.recipeId] = (stats.craftedByRecipe[event.recipeId] ?? 0) + qty;
      }
      if (event.profession) {
        stats.craftedByProf[event.profession] = (stats.craftedByProf[event.profession] ?? 0) + qty;
      }
      break;
    }
    case 'sect_mission':
      stats.sectMissionsTotal += 1;
      break;
    case 'companion_care':
      stats.companionCareTotal += 1;
      break;
    case 'world_event':
      stats.worldEventsJoined += 1;
      break;
    case 'breakthrough':
      stats.breakthroughCount += 1;
      break;
    default:
      break;
  }

  qss.stats = stats;
  const nextPlayer: PlayerState = { ...p0, questSystemState: qss };
  return recalculateAllQuestProgress({ ...ctx, player: nextPlayer });
}

export function acceptQuestCore<
  T extends { player: PlayerState; world: WorldState; npcs: NpcState[]; quests: QuestState[]; logs: LogEntry[] }
>(
  ctx: T,
  questId: string,
  addLogFn: (logs: LogEntry[], day: number, category: LogEntry['category'], text: string) => LogEntry[]
): { ctx: T; ok: boolean; message: string } {
  const player = ensureQuestSystemState(ctx.player, ctx.world.day);
  const elig = canAcceptQuest(player, ctx.world, ctx.npcs, ctx.quests, questId);
  if (!elig.ok) {
    return { ctx: { ...ctx, player }, ok: false, message: elig.reason ?? 'Không thể tiếp nhận nhiệm vụ này.' };
  }
  const def = QUEST_MAP[questId]!;
  const existing = ctx.quests.find((q) => q.questId === questId);
  const activated = makeActiveQuestState(def, player, ctx.world.day, existing);
  const quests = existing
    ? ctx.quests.map((q) => (q.questId === questId ? activated : q))
    : [...ctx.quests, activated];
  const logs = addLogFn(ctx.logs, ctx.world.day, 'the_gioi', `Tiếp nhận nhiệm vụ: "${def.title}".`);
  const nextCtx = recalculateAllQuestProgress({ ...ctx, player, quests, logs });
  return {
    ctx: nextCtx,
    ok: true,
    message: `Đã nhận nhiệm vụ "${def.title}".`,
  };
}

export function claimQuestRewardCore<
  T extends { player: PlayerState; world: WorldState; npcs: NpcState[]; quests: QuestState[]; logs: LogEntry[] }
>(
  ctx: T,
  questId: string,
  helpers: {
    grantExp: (player: PlayerState, exp: number) => { player: PlayerState };
    addItem: (
      player: PlayerState,
      itemId: string,
      qty: number,
      source: { sourceType: 'quest'; sourceLabel: string; day: number }
    ) => PlayerState;
    addLog: (logs: LogEntry[], day: number, category: LogEntry['category'], text: string) => LogEntry[];
  }
): { ctx: T; ok: boolean; message: string } {
  let player = ensureQuestSystemState(ctx.player, ctx.world.day);
  const elig = canClaimQuestReward(player, ctx.world, ctx.npcs, ctx.quests, questId);
  if (!elig.ok) {
    return { ctx: { ...ctx, player }, ok: false, message: elig.reason ?? 'Nhiệm vụ chưa hoàn thành hoặc đã nhận thưởng.' };
  }
  const def = QUEST_MAP[questId]!;
  const qss = { ...player.questSystemState! };
  const claimTxId = `tx_${questId}_d${ctx.world.day}_${(qss.repeatableClaimHistory[questId]?.count ?? 0) + 1}`;

  // Anti-duplication idempotency stamp
  if (!def.dailyReset && !def.repeatable) {
    qss.claimedTxIds = { ...qss.claimedTxIds, [questId]: claimTxId };
  } else {
    const prev = qss.repeatableClaimHistory[questId] ?? { lastClaimDay: 0, count: 0 };
    qss.repeatableClaimHistory = {
      ...qss.repeatableClaimHistory,
      [questId]: { lastClaimDay: ctx.world.day, count: prev.count + 1 },
    };
  }
  if (def.dailyReset) {
    qss.dailyClaimedCountToday += 1;
    if (!qss.dailyCompletedIdsToday.includes(questId)) {
      qss.dailyCompletedIdsToday = [...qss.dailyCompletedIdsToday, questId];
    }
  }

  player = { ...player, questSystemState: qss };
  if (def.rewards.spiritStones) player.spiritStones += def.rewards.spiritStones;
  if (def.rewards.reputation) player.reputation += def.rewards.reputation;
  if (def.rewards.sectContrib) player.sectContrib += def.rewards.sectContrib;
  if (def.rewards.exp) {
    player = helpers.grantExp(player, def.rewards.exp).player;
  }
  for (const it of def.rewards.items ?? []) {
    player = helpers.addItem(player, it.itemId, it.qty, {
      sourceType: 'quest',
      sourceLabel: `Nhiệm vụ: ${def.title}`,
      day: ctx.world.day,
    });
  }

  let quests = ctx.quests.map((q) =>
    q.questId === questId
      ? {
          ...q,
          status: 'claimed' as const,
          claimedDay: ctx.world.day,
          claimTxId,
        }
      : q
  );

  // Unlock nextQuestId strictly via centralized guard!
  let unlockedNextName = '';
  if (def.nextQuestId) {
    const nextDef = QUEST_MAP[def.nextQuestId];
    if (nextDef) {
      const nextElig = canUnlockQuest(player, ctx.world, ctx.npcs, quests, def.nextQuestId);
      if (nextElig.ok) {
        unlockedNextName = nextDef.title;
        const existingNext = quests.find((q) => q.questId === def.nextQuestId);
        const activeNext = makeActiveQuestState(nextDef, player, ctx.world.day, existingNext);
        quests = existingNext
          ? quests.map((q) => (q.questId === def.nextQuestId ? activeNext : q))
          : [...quests, activeNext];
      }
    }
  }

  const msg = `Nhận thưởng nhiệm vụ "${def.title}" thành công!${unlockedNextName ? ` Đã mở khóa chuỗi tiếp theo: "${unlockedNextName}".` : ''}`;
  const logs = helpers.addLog(ctx.logs, ctx.world.day, 'the_gioi', msg);
  return {
    ctx: recalculateAllQuestProgress({ ...ctx, player, quests, logs }),
    ok: true,
    message: msg,
  };
}

export function setTrackedQuestCore(
  player: PlayerState,
  worldDay: number,
  questId: string | null
): PlayerState {
  const p = ensureQuestSystemState(player, worldDay);
  if (questId !== null && !QUEST_MAP[questId]) return p;
  return {
    ...p,
    questSystemState: {
      ...p.questSystemState!,
      trackedQuestId: questId,
    },
  };
}

export function setMainStoryPausedCore(
  player: PlayerState,
  worldDay: number,
  paused: boolean
): PlayerState {
  const p = ensureQuestSystemState(player, worldDay);
  return {
    ...p,
    questSystemState: {
      ...p.questSystemState!,
      pausedMainStory: paused,
    },
  };
}

export function getQuestCountsByCategory(quests: QuestState[]): Record<QuestCategoryId, number> {
  const counts: Record<QuestCategoryId, number> = {
    main_story: 0,
    side: 0,
    sect: 0,
    daily: 0,
    bounty: 0,
    gathering: 0,
    crafting: 0,
    breakthrough: 0,
    exploration: 0,
    companion: 0,
    world_event: 0,
  };
  for (const qs of quests) {
    const def = QUEST_MAP[qs.questId];
    if (!def) continue;
    counts[getQuestCategory(def)] += 1;
  }
  return counts;
}

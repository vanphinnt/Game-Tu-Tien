// ============================================================================
// STAGE 7 – UNIFIED NARRATIVE ENGINE
// Handles:
// - Origin (random-before-confirm, locked-after-start) & Fate Boon (optional choice)
// - Story Bible clues (rumor / suspected / verified) & 7 non-linear layers
// - Quest deadlines, missable states, and dead-NPC/destroyed-faction fallbacks
// - Branching Dialogue evaluation with real conditions & real consequences
// - Multi-dimensional NPC Relationships & Optional Romance (with NPC agency)
// - Autonomous Story World Events (deterministic, idempotent via processedEventIds)
// - 8 Multiple Endings evaluation & epilogue generation
// ============================================================================

import {
  FACTION_LORE_MAP,
  FATE_BOON_MAP,
  NARRATIVE_ORIGIN_MAP,
  NARRATIVE_ORIGINS,
  STORY_CLUE_DEFS,
  STORY_LAYER_MAP,
} from '../data/storyBible';
import {
  DIALOGUE_MAP,
  DIALOGUE_TREES,
  NARRATIVE_ENDING_MAP,
  NARRATIVE_ENDINGS,
  ROMANCE_ARC_MAP,
  STAGE7_QUESTS,
  STORY_WORLD_EVENTS,
} from '../data/storyContent';
import { ITEM_MAP, LOCATION_MAP, QUEST_MAP } from '../data/gameData';
import type {
  DialogueChoiceDef,
  DialogueCondition,
  DialogueTreeDef,
  EndingId,
  FateBoonId,
  LogEntry,
  NarrativeOriginId,
  NpcRelationshipDimensions,
  NpcState,
  PlayerNarrativeState,
  PlayerState,
  QuestState,
  StoryClueEntry,
  StoryLayerId,
  WorldState,
} from '../types/game';
import { hasProcessedWorldEventId, recordWorldEvent } from './worldSimulation';
import { findLivingSuccessorForNpc } from './deepLivingWorld';

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function makeLog(logs: LogEntry[], day: number, category: LogEntry['category'], text: string): LogEntry[] {
  return [{ id: `s7_${day}_${logs.length}_${Math.random().toString(36).slice(2, 6)}`, day, category, text }, ...logs].slice(0, 160);
}

export function rollNarrativeOrigin(seed?: number): {
  originId: NarrativeOriginId;
  seed: number;
} {
  const safeSeed =
    typeof seed === 'number' && Number.isFinite(seed)
      ? Math.abs(Math.floor(seed))
      : Math.floor(Math.random() * 1_000_000_000);
  const idx = safeSeed % NARRATIVE_ORIGINS.length;
  return { originId: NARRATIVE_ORIGINS[idx].id, seed: safeSeed };
}

export function createDefaultNpcRelationship(npc?: NpcState): NpcRelationshipDimensions {
  const baseRel = npc?.relation ?? 0;
  return {
    affection: clamp(baseRel, -100, 100),
    trust: clamp(Math.round(baseRel * 0.8), -100, 100),
    respect: clamp(Math.round(baseRel * 0.5), -100, 100),
    grudge: baseRel < 0 ? clamp(Math.abs(baseRel), 0, 100) : 0,
    favor: 0,
    interest: 0,
    rivalry: baseRel <= -25 ? 25 : 0,
    betrayalCount: 0,
    romanceStatus: 'none',
    romanceEventsCompleted: [],
  };
}

export function createDefaultNarrativeState(
  originId?: NarrativeOriginId,
  fateId?: FateBoonId,
  rollSeed?: number
): PlayerNarrativeState {
  const resolvedOriginId = originId && NARRATIVE_ORIGIN_MAP[originId] ? originId : 'pham_nhan_cau_dao';
  const origin = NARRATIVE_ORIGIN_MAP[resolvedOriginId];
  const resolvedFateId = fateId && FATE_BOON_MAP[fateId] ? fateId : 'khong_nhan_co_duyen';
  const fate = FATE_BOON_MAP[resolvedFateId];

  const initialFlags: string[] = [];
  if (fate.initialFlag) initialFlags.push(fate.initialFlag);

  const initialLayers: StoryLayerId[] =
    resolvedOriginId === 'nguoi_mang_bi_mat' ? ['tan_tich'] : [];

  return {
    narrativeOriginId: resolvedOriginId,
    originLocked: true,
    originSummary: origin.summary,
    originRollSeed: rollSeed,
    fateId: resolvedFateId,
    fateTier: resolvedFateId === 'khong_nhan_co_duyen' ? 0 : 1,
    fateCostPaid: 0,
    fateActive: resolvedFateId !== 'khong_nhan_co_duyen',
    storyFlags: initialFlags,
    discoveredLayers: initialLayers,
    discoveredClues: [],
    stance: 'undecided',
    arrayIntegrity: 72,
    completedDialogueIds: [],
    dialogueChoicesMade: {},
    npcRelationships: {},
    partnerNpcId: null,
    storyWorldFlags: [],
    unlockedEndings: [],
    chosenEndingId: null,
    chosenEndingSummary: null,
    storyJournal: [],
    factionArcStage: {},
  };
}

/**
 * Safely populates missing Stage 7 narrative state for legacy v1..v5 saves without
 * ever re-rolling an already locked Origin or overwriting player progress.
 */
export function ensureNarrativeDefaults(
  player: PlayerState,
  npcs?: NpcState[]
): PlayerState {
  const existing = player.narrative;
  if (existing && existing.originLocked && NARRATIVE_ORIGIN_MAP[existing.narrativeOriginId]) {
    const npcRelationships = { ...(existing.npcRelationships ?? {}) };
    if (npcs) {
      for (const npc of npcs) {
        if (!npcRelationships[npc.id]) {
          npcRelationships[npc.id] = createDefaultNpcRelationship(npc);
        }
      }
    }
    return {
      ...player,
      narrative: {
        ...existing,
        storyFlags: Array.isArray(existing.storyFlags) ? existing.storyFlags : [],
        discoveredLayers: Array.isArray(existing.discoveredLayers) ? existing.discoveredLayers : [],
        discoveredClues: Array.isArray(existing.discoveredClues) ? existing.discoveredClues : [],
        completedDialogueIds: Array.isArray(existing.completedDialogueIds) ? existing.completedDialogueIds : [],
        dialogueChoicesMade: existing.dialogueChoicesMade ?? {},
        npcRelationships,
        storyWorldFlags: Array.isArray(existing.storyWorldFlags) ? existing.storyWorldFlags : [],
        unlockedEndings: Array.isArray(existing.unlockedEndings) ? existing.unlockedEndings : [],
        storyJournal: Array.isArray(existing.storyJournal) ? existing.storyJournal : [],
        factionArcStage: existing.factionArcStage ?? {},
        arrayIntegrity:
          typeof existing.arrayIntegrity === 'number' && Number.isFinite(existing.arrayIntegrity)
            ? clamp(existing.arrayIntegrity, 0, 100)
            : 72,
      },
    };
  }

  // Legacy save mapping based on existing originId (never random!)
  const mappedOrigin: NarrativeOriginId =
    player.originId === 'gia_toc'
      ? 'tu_tien_gia_toc'
      : player.originId === 'tan_tu'
        ? 'tan_tu_luu_lac'
        : player.originId === 'co_nhi_tong_mon'
          ? 'tong_mon_ngoai_mon'
          : 'pham_nhan_cau_dao';

  const narrative = createDefaultNarrativeState(mappedOrigin, 'khong_nhan_co_duyen');
  if (npcs) {
    for (const npc of npcs) {
      narrative.npcRelationships[npc.id] = createDefaultNpcRelationship(npc);
    }
  }
  return { ...player, narrative };
}

export function applyOriginAndFateOnCreation(
  player: PlayerState,
  quests: QuestState[],
  npcs: NpcState[],
  worldDay: number,
  narrativeOriginId?: NarrativeOriginId,
  fateId?: FateBoonId,
  originRollSeed?: number
): { player: PlayerState; quests: QuestState[]; npcs: NpcState[] } {
  const chosenOriginId: NarrativeOriginId =
    narrativeOriginId && NARRATIVE_ORIGIN_MAP[narrativeOriginId]
      ? narrativeOriginId
      : player.originId === 'gia_toc'
        ? 'tu_tien_gia_toc'
        : player.originId === 'tan_tu'
          ? 'tan_tu_luu_lac'
          : player.originId === 'co_nhi_tong_mon'
            ? 'tong_mon_ngoai_mon'
            : 'pham_nhan_cau_dao';

  const chosenFateId: FateBoonId =
    fateId && FATE_BOON_MAP[fateId] ? fateId : 'khong_nhan_co_duyen';

  const origin = NARRATIVE_ORIGIN_MAP[chosenOriginId];
  const fate = FATE_BOON_MAP[chosenFateId];

  const stats = { ...player.stats };
  const addStats = (delta?: Partial<PlayerState['stats']>) => {
    if (!delta) return;
    stats.maxHp += delta.maxHp ?? 0;
    stats.hp = Math.min(stats.maxHp, stats.hp + (delta.hp ?? delta.maxHp ?? 0));
    stats.maxMp += delta.maxMp ?? 0;
    stats.mp = Math.min(stats.maxMp, stats.mp + (delta.mp ?? delta.maxMp ?? 0));
    stats.atk += delta.atk ?? 0;
    stats.def += delta.def ?? 0;
    stats.spd += delta.spd ?? 0;
    stats.spiritSense += delta.spiritSense ?? 0;
    stats.comprehension += delta.comprehension ?? 0;
    stats.rootBone += delta.rootBone ?? 0;
    stats.luck += delta.luck ?? 0;
  };
  addStats(origin.statDelta);
  addStats(fate.initialStatBonus);

  const inventory = [...player.inventory];
  for (const it of origin.startingItems) {
    if (!ITEM_MAP[it.itemId]) continue;
    const idx = inventory.findIndex((r) => r.itemId === it.itemId);
    if (idx >= 0) inventory[idx] = { ...inventory[idx], qty: inventory[idx].qty + it.qty };
    else inventory.push({ itemId: it.itemId, qty: it.qty });
  }

  const narrative = createDefaultNarrativeState(chosenOriginId, chosenFateId, originRollSeed);
  narrative.storyJournal.push({
    day: worldDay,
    title: `Khởi nguyên: ${origin.name}`,
    text: `${origin.summary} Cơ duyên đã chọn: ${fate.name}.`,
  });

  // Seed initial multi-dimensional relationships with all NPCs
  const nextNpcs = npcs.map((n) => {
    const dim = createDefaultNpcRelationship(n);
    if (origin.relatedNpcIds.includes(n.id)) {
      dim.affection = clamp(dim.affection + 8, -100, 100);
      dim.trust = clamp(dim.trust + 6, -100, 100);
    }
    if (chosenOriginId === 'ke_bi_truc_xuat' && n.faction === 'Thanh Vân Tông') {
      dim.trust = clamp(dim.trust - 12, -100, 100);
      dim.respect = clamp(dim.respect - 5, -100, 100);
    }
    narrative.npcRelationships[n.id] = dim;
    return n;
  });

  let nextPlayer: PlayerState = {
    ...player,
    spiritStones: Math.max(0, player.spiritStones + origin.startingStonesDelta),
    reputation: chosenOriginId === 'ke_bi_truc_xuat' ? player.reputation - 10 : player.reputation,
    stats,
    inventory,
    narrative,
  };

  // Seed Stage 7 quests cleanly (origin quest & fate quest active only if matching; others locked/active appropriately)
  const existingIds = new Set(quests.map((q) => q.questId));
  const nextQuests = [...quests];
  for (const qDef of STAGE7_QUESTS) {
    if (existingIds.has(qDef.id)) continue;
    let status: QuestState['status'] = 'locked';
    if (qDef.type === 'origin' && qDef.originId === chosenOriginId) {
      status = 'active';
    } else if (qDef.type === 'fate' && qDef.fateId === chosenFateId) {
      status = 'active';
    } else if (qDef.id === 'q7_main_tan_tich' || qDef.id === 'q7_npc_bach_lien' || qDef.id === 'q7_timed_dai_hoi') {
      status = 'active';
    } else if (qDef.type === 'faction' && (qDef.factionId === 'thanh_van' || qDef.factionId === 'huyet_nguyet')) {
      status = 'active';
    } else if (qDef.minRealm !== undefined && nextPlayer.realmIndex >= qDef.minRealm && qDef.type !== 'origin' && qDef.type !== 'fate') {
      status = 'active';
    }
    nextQuests.push({
      questId: qDef.id,
      progress: 0,
      status,
      acceptedDay: status === 'active' ? worldDay : undefined,
      deadlineDay: status === 'active' && qDef.deadlineDays ? worldDay + qDef.deadlineDays : undefined,
    });
  }

  return { player: nextPlayer, quests: nextQuests, npcs: nextNpcs };
}

export function unlockStoryLayer(
  narrative: PlayerNarrativeState,
  layerId: StoryLayerId,
  day: number
): PlayerNarrativeState {
  if (narrative.discoveredLayers.includes(layerId)) return narrative;
  const def = STORY_LAYER_MAP[layerId];
  return {
    ...narrative,
    discoveredLayers: [...narrative.discoveredLayers, layerId],
    storyJournal: [
      {
        day,
        title: `Khám phá tầng bí mật: ${def?.name ?? layerId}`,
        text: def?.description ?? '',
        layerId,
      },
      ...narrative.storyJournal,
    ].slice(0, 120),
  };
}

export function unlockStoryClue(
  narrative: PlayerNarrativeState,
  clueId: string,
  day: number,
  customSource?: string
): PlayerNarrativeState {
  const def = STORY_CLUE_DEFS[clueId];
  if (!def) return narrative;
  const exists = narrative.discoveredClues.find((c) => c.id === clueId);
  if (exists) return narrative;
  const entry: StoryClueEntry = {
    id: def.id,
    layerId: def.layerId,
    title: def.title,
    truthLevel: def.defaultTruthLevel,
    summary: def.summary,
    source: customSource ?? def.sourceHint,
    discoveredDay: day,
  };
  let next: PlayerNarrativeState = {
    ...narrative,
    discoveredClues: [entry, ...narrative.discoveredClues],
    storyJournal: [
      {
        day,
        title: `Manh mối [${def.defaultTruthLevel === 'verified' ? 'Xác thực' : def.defaultTruthLevel === 'suspected' ? 'Suy đoán' : 'Lời đồn'}]: ${def.title}`,
        text: def.summary,
        layerId: def.layerId,
      },
      ...narrative.storyJournal,
    ].slice(0, 120),
  };
  if (def.defaultTruthLevel !== 'rumor') {
    next = unlockStoryLayer(next, def.layerId, day);
  }
  return next;
}

// ---------------------------------------------------------------------------
// MULTI-DIMENSIONAL NPC RELATIONSHIPS & OPTIONAL ROMANCE
// ---------------------------------------------------------------------------

export function getNpcRelationshipDimensions(
  player: PlayerState,
  npcId: string,
  npc?: NpcState
): NpcRelationshipDimensions {
  const existing = player.narrative?.npcRelationships?.[npcId];
  if (existing) return existing;
  return createDefaultNpcRelationship(npc);
}

export function adjustNpcRelationshipDimensions(
  player: PlayerState,
  npcs: NpcState[],
  npcId: string,
  deltas: Partial<{
    affection: number;
    trust: number;
    respect: number;
    grudge: number;
    favor: number;
    interest: number;
    rivalry: number;
  }>,
  options?: { day?: number; memory?: string }
): { player: PlayerState; npcs: NpcState[] } {
  const p0 = ensureNarrativeDefaults(player, npcs);
  const nar = { ...p0.narrative!, npcRelationships: { ...p0.narrative!.npcRelationships } };
  const npcIdx = npcs.findIndex((n) => n.id === npcId);
  const targetNpc = npcIdx >= 0 ? npcs[npcIdx] : undefined;
  const cur = { ...(nar.npcRelationships[npcId] ?? createDefaultNpcRelationship(targetNpc)) };

  cur.affection = clamp(cur.affection + (deltas.affection ?? 0), -100, 100);
  cur.trust = clamp(cur.trust + (deltas.trust ?? 0), -100, 100);
  cur.respect = clamp(cur.respect + (deltas.respect ?? 0), -100, 100);
  cur.grudge = clamp(cur.grudge + (deltas.grudge ?? 0), 0, 100);
  cur.favor = clamp(cur.favor + (deltas.favor ?? 0), -100, 100);
  cur.interest = clamp(cur.interest + (deltas.interest ?? 0), -100, 100);
  cur.rivalry = clamp(cur.rivalry + (deltas.rivalry ?? 0), 0, 100);
  if (options?.day) cur.lastInteractionDay = options.day;

  // Severing check if grudge becomes extreme and trust collapses
  if (cur.grudge >= 75 && cur.trust <= -30) {
    cur.severed = true;
    if (cur.romanceStatus === 'bonded' || cur.romanceStatus === 'courting') {
      cur.romanceStatus = 'broken';
      if (nar.partnerNpcId === npcId) nar.partnerNpcId = null;
    }
  }

  nar.npcRelationships[npcId] = cur;

  const nextNpcs = [...npcs];
  if (npcIdx >= 0) {
    const npcCopy = { ...npcs[npcIdx] };
    // Sync legacy scalar `relation` as a weighted projection so all Stage 5/6/8 code stays coherent
    const projected = Math.round(cur.affection * 0.5 + cur.trust * 0.3 + cur.respect * 0.2 - cur.grudge * 0.35);
    npcCopy.relation = clamp(projected, -100, 100);
    if (options?.memory) {
      npcCopy.memories = [{ day: options.day ?? 1, text: options.memory }, ...npcCopy.memories].slice(0, 12);
    }
    nextNpcs[npcIdx] = npcCopy;
  }

  return {
    player: { ...p0, narrative: nar },
    npcs: nextNpcs,
  };
}

export function betrayNpcAction(
  player: PlayerState,
  npcs: NpcState[],
  logs: LogEntry[],
  npcId: string,
  day: number,
  reason: string
): { player: PlayerState; npcs: NpcState[]; logs: LogEntry[]; message: string } {
  const npc = npcs.find((n) => n.id === npcId);
  if (!npc || !npc.alive) {
    return { player, npcs, logs, message: 'Tu sĩ này không còn trên đời.' };
  }
  const relRes = adjustNpcRelationshipDimensions(
    player,
    npcs,
    npcId,
    { affection: -35, trust: -50, respect: -25, grudge: 45, favor: -30, rivalry: 30 },
    { day, memory: `Bị phản bội: ${reason}` }
  );
  const pNar = { ...relRes.player.narrative!, npcRelationships: { ...relRes.player.narrative!.npcRelationships } };
  const dim = { ...pNar.npcRelationships[npcId] };
  dim.betrayalCount = (dim.betrayalCount ?? 0) + 1;
  dim.refusedUntilDay = day + 60;
  if (dim.romanceStatus === 'bonded' || dim.romanceStatus === 'courting') {
    dim.romanceStatus = 'broken';
    if (pNar.partnerNpcId === npcId) pNar.partnerNpcId = null;
  }
  pNar.npcRelationships[npcId] = dim;
  const msg = `Ngươi đã phản bội ${npc.name} (${reason}). Lòng tin sụp đổ, mối thù khó hóa giải!`;
  return {
    player: { ...relRes.player, narrative: pNar },
    npcs: relRes.npcs,
    logs: makeLog(logs, day, 'nhan_mach', msg),
    message: msg,
  };
}

export function attemptRomanceConfession(
  player: PlayerState,
  npcs: NpcState[],
  logs: LogEntry[],
  npcId: string,
  day: number
): { ok: boolean; accepted: boolean; player: PlayerState; npcs: NpcState[]; logs: LogEntry[]; message: string } {
  const npc = npcs.find((n) => n.id === npcId);
  if (!npc || !npc.alive) {
    return { ok: false, accepted: false, player, npcs, logs, message: 'Tu sĩ này không còn trên đời.' };
  }
  const arc = ROMANCE_ARC_MAP[npcId];
  if (!arc) {
    return {
      ok: false,
      accepted: false,
      player,
      npcs,
      logs,
      message: `${npc.name} chỉ xem đạo hữu là bằng hữu/tiền bối, không có ý định kết thành đạo lữ.`,
    };
  }
  const p0 = ensureNarrativeDefaults(player, npcs);
  const nar = { ...p0.narrative!, npcRelationships: { ...p0.narrative!.npcRelationships } };
  const dim = { ...(nar.npcRelationships[npcId] ?? createDefaultNpcRelationship(npc)) };

  if (nar.partnerNpcId && nar.partnerNpcId !== npcId) {
    return {
      ok: false,
      accepted: false,
      player,
      npcs,
      logs,
      message: `Ngươi đã có đạo lữ rồi (${npcs.find((n) => n.id === nar.partnerNpcId)?.name ?? 'người khác'}). Không thể ép buộc tùy tiện.`,
    };
  }
  if (dim.severed || (dim.betrayalCount ?? 0) > 0 || dim.romanceStatus === 'broken') {
    return {
      ok: true,
      accepted: false,
      player,
      npcs,
      logs,
      message: `${npc.name} lạnh lùng từ chối: "Vết rạn cũ chưa từng lành lại, đừng nhắc chuyện đạo lữ."`,
    };
  }
  if (dim.refusedUntilDay && day < dim.refusedUntilDay) {
    return {
      ok: false,
      accepted: false,
      player,
      npcs,
      logs,
      message: `${npc.name} cần thêm thời gian suy nghĩ (sau ${dim.refusedUntilDay - day} ngày nữa).`,
    };
  }

  const meetsFlag = !arc.requiredFlag || nar.storyFlags.includes(arc.requiredFlag);
  const meetsDims =
    dim.affection >= arc.minAffection &&
    dim.trust >= arc.minTrust &&
    dim.respect >= arc.minRespect &&
    dim.grudge < 20;

  if (!meetsFlag || !meetsDims) {
    dim.romanceStatus = 'rejected';
    dim.refusedUntilDay = day + 30;
    nar.npcRelationships[npcId] = dim;
    const msg = `${npc.name} khẽ lắc đầu từ chối: ${arc.refuseText}`;
    return {
      ok: true,
      accepted: false,
      player: { ...p0, narrative: nar },
      npcs,
      logs: makeLog(logs, day, 'nhan_mach', msg),
      message: msg,
    };
  }

  dim.romanceStatus = 'bonded';
  dim.romanceSinceDay = day;
  dim.affection = clamp(dim.affection + 15, -100, 100);
  dim.trust = clamp(dim.trust + 15, -100, 100);
  nar.npcRelationships[npcId] = dim;
  nar.partnerNpcId = npcId;
  nar.storyJournal = [
    { day, title: `Kết thành đạo lữ: ${npc.name}`, text: arc.acceptText },
    ...nar.storyJournal,
  ].slice(0, 120);

  const nextNpcs = npcs.map((n) =>
    n.id === npcId
      ? { ...n, memories: [{ day, text: `Kết thành đạo lữ cùng ${player.name} (${arc.bondTitle}).` }, ...n.memories].slice(0, 12) }
      : n
  );

  return {
    ok: true,
    accepted: true,
    player: { ...p0, narrative: nar },
    npcs: nextNpcs,
    logs: makeLog(logs, day, 'nhan_mach', arc.acceptText),
    message: arc.acceptText,
  };
}

export function breakRomanceBond(
  player: PlayerState,
  npcs: NpcState[],
  logs: LogEntry[],
  npcId: string,
  day: number,
  reason = 'Đạo lộ bất đồng, hòa bình chia ly'
): { ok: boolean; player: PlayerState; npcs: NpcState[]; logs: LogEntry[]; message: string } {
  const p0 = ensureNarrativeDefaults(player, npcs);
  const nar = { ...p0.narrative!, npcRelationships: { ...p0.narrative!.npcRelationships } };
  const dim = nar.npcRelationships[npcId];
  if (!dim || dim.romanceStatus !== 'bonded') {
    return { ok: false, player, npcs, logs, message: 'Hai người hiện không phải đạo lữ.' };
  }
  const npc = npcs.find((n) => n.id === npcId);
  dim.romanceStatus = 'broken';
  dim.affection = clamp(dim.affection - 20, -100, 100);
  dim.trust = clamp(dim.trust - 15, -100, 100);
  nar.npcRelationships[npcId] = dim;
  if (nar.partnerNpcId === npcId) nar.partnerNpcId = null;

  const msg = `Ngươi và ${npc?.name ?? npcId} chính thức giải trừ đạo lữ: ${reason}.`;
  nar.storyJournal = [{ day, title: `Chia ly cùng ${npc?.name ?? npcId}`, text: msg }, ...nar.storyJournal].slice(0, 120);

  const nextNpcs = npcs.map((n) =>
    n.id === npcId
      ? { ...n, memories: [{ day, text: `Giải trừ quan hệ đạo lữ với ${player.name}: ${reason}.` }, ...n.memories].slice(0, 12) }
      : n
  );
  return {
    ok: true,
    player: { ...p0, narrative: nar },
    npcs: nextNpcs,
    logs: makeLog(logs, day, 'nhan_mach', msg),
    message: msg,
  };
}

// ---------------------------------------------------------------------------
// BRANCHING DIALOGUE SYSTEM
// ---------------------------------------------------------------------------

export function checkDialogueCondition(
  cond: DialogueCondition | undefined,
  player: PlayerState,
  world: WorldState,
  npcs: NpcState[],
  targetNpcId?: string
): { ok: boolean; reason?: string } {
  if (!cond) return { ok: true };
  const nar = player.narrative;
  if (cond.minRealm !== undefined && player.realmIndex < cond.minRealm) {
    return { ok: false, reason: 'Chưa đủ cảnh giới.' };
  }
  if (cond.maxRealm !== undefined && player.realmIndex > cond.maxRealm) {
    return { ok: false, reason: 'Cảnh giới đã vượt mức phù hợp.' };
  }
  if (cond.requiredItemId && !player.inventory.some((i) => i.itemId === cond.requiredItemId && i.qty > 0)) {
    return { ok: false, reason: `Cần vật phẩm: ${ITEM_MAP[cond.requiredItemId]?.name ?? cond.requiredItemId}.` };
  }
  if (cond.requiredOriginIds && (!nar || !cond.requiredOriginIds.includes(nar.narrativeOriginId))) {
    return { ok: false, reason: 'Xuất thân không tương thích.' };
  }
  if (cond.requiredFateIds && (!nar || !cond.requiredFateIds.includes(nar.fateId))) {
    return { ok: false, reason: 'Cần mang cơ duyên tương ứng.' };
  }
  if (cond.requiredFlags && cond.requiredFlags.some((f) => !nar?.storyFlags.includes(f))) {
    return { ok: false, reason: 'Thiếu điều kiện diễn biến cốt truyện.' };
  }
  if (cond.forbiddenFlags && cond.forbiddenFlags.some((f) => nar?.storyFlags.includes(f))) {
    return { ok: false, reason: 'Đã không thể chọn nhánh này do lựa chọn trước đó.' };
  }
  if (cond.minKarma !== undefined && player.karma < cond.minKarma) {
    return { ok: false, reason: 'Nhân quả chưa đủ mức yêu cầu.' };
  }
  if (cond.maxKarma !== undefined && player.karma > cond.maxKarma) {
    return { ok: false, reason: 'Nhân quả quá thiện, không phù hợp lựa chọn này.' };
  }
  if (cond.requiredLayer && !nar?.discoveredLayers.includes(cond.requiredLayer)) {
    return { ok: false, reason: `Chưa khám phá tầng ${STORY_LAYER_MAP[cond.requiredLayer]?.name ?? cond.requiredLayer}.` };
  }
  if (cond.requiredAliveNpcId && !npcs.some((n) => n.id === cond.requiredAliveNpcId && n.alive)) {
    return { ok: false, reason: 'Nhân vật liên quan đã vẫn lạc.' };
  }
  if (cond.requiredFactionAliveId && world.factions?.[cond.requiredFactionAliveId]?.destroyed) {
    return { ok: false, reason: 'Thế lực liên quan đã diệt vong.' };
  }
  if (targetNpcId) {
    const dim = nar?.npcRelationships?.[targetNpcId];
    if (cond.minRelation !== undefined && (dim?.affection ?? 0) < cond.minRelation) {
      return { ok: false, reason: 'Chưa đủ hảo cảm.' };
    }
    if (cond.minTrust !== undefined && (dim?.trust ?? 0) < cond.minTrust) {
      return { ok: false, reason: 'Chưa đủ tin tưởng.' };
    }
    if (cond.minRespect !== undefined && (dim?.respect ?? 0) < cond.minRespect) {
      return { ok: false, reason: 'Chưa đủ tôn trọng.' };
    }
  }
  return { ok: true };
}

export function getEligibleDialoguesForNpc(
  npcId: string,
  player: PlayerState,
  world: WorldState,
  npcs: NpcState[],
  quests: QuestState[]
): DialogueTreeDef[] {
  const completed = new Set(player.narrative?.completedDialogueIds ?? []);
  return DIALOGUE_TREES.filter((dlg) => {
    if (dlg.oneTime && completed.has(dlg.id)) return false;
    const isPrimary = dlg.npcId === npcId;
    const qDef = dlg.questId ? QUEST_MAP[dlg.questId] : undefined;
    const isFallback =
      qDef &&
      qDef.fallbackNpcId === npcId &&
      Boolean(qDef.giverNpcId) &&
      !npcs.some((n) => n.id === qDef.giverNpcId && n.alive);
    if (!isPrimary && !isFallback) return false;
    if (qDef) {
      const qs = quests.find((q) => q.questId === qDef.id);
      if (qs && (qs.status === 'missed' || qs.status === 'failed' || qs.status === 'claimed')) return false;
      if (qDef.factionId && world.factions?.[qDef.factionId]?.destroyed) return false;
    }
    if (qDef && qDef.minRealm !== undefined && player.realmIndex < qDef.minRealm) return false;
    if (qDef?.originId && player.narrative?.narrativeOriginId !== qDef.originId) return false;
    if (qDef?.fateId && player.narrative?.fateId !== qDef.fateId) return false;
    return checkDialogueCondition(dlg.condition, player, world, npcs, npcId).ok;
  });
}

export function applyDialogueChoice(
  input: {
    player: PlayerState;
    world: WorldState;
    npcs: NpcState[];
    quests: QuestState[];
    logs: LogEntry[];
  },
  dialogueId: string,
  nodeId: string,
  choiceId: string,
  activeNpcId?: string
): {
  ok: boolean;
  message: string;
  player: PlayerState;
  world: WorldState;
  npcs: NpcState[];
  quests: QuestState[];
  logs: LogEntry[];
  nextNodeId?: string;
} {
  const dlg = DIALOGUE_MAP[dialogueId];
  const node = dlg?.nodes[nodeId];
  const choice: DialogueChoiceDef | undefined = node?.choices.find((c) => c.id === choiceId);
  if (!dlg || !node || !choice) {
    return { ...input, ok: false, message: 'Hội thoại hoặc lựa chọn không hợp lệ.' };
  }
  if (dlg.oneTime && input.player.narrative?.completedDialogueIds.includes(dlg.id)) {
    return { ...input, ok: false, message: 'Cuộc đối thoại này đã hoàn tất trước đó.' };
  }
  const qDefForDlg = dlg.questId ? QUEST_MAP[dlg.questId] : undefined;
  const primaryAlive = dlg.npcId ? input.npcs.some((n) => n.id === dlg.npcId && n.alive) : false;
  const targetNpcId = activeNpcId
    ? activeNpcId
    : !primaryAlive && qDefForDlg?.fallbackNpcId && input.npcs.some((n) => n.id === qDefForDlg.fallbackNpcId && n.alive)
      ? qDefForDlg.fallbackNpcId
      : dlg.npcId;

  const condCheck = checkDialogueCondition(choice.condition, input.player, input.world, input.npcs, targetNpcId);
  if (!condCheck.ok) {
    return { ...input, ok: false, message: condCheck.reason ?? 'Chưa đủ điều kiện chọn nhánh này.' };
  }

  let player = ensureNarrativeDefaults(input.player, input.npcs);
  let world = { ...input.world };
  let npcs = [...input.npcs];
  let quests = [...input.quests];
  let logs = input.logs;
  let nar = { ...player.narrative! };
  const out = choice.outcome;

  if (out) {
    if (out.spiritStonesDelta && out.spiritStonesDelta < 0 && player.spiritStones < Math.abs(out.spiritStonesDelta)) {
      return { ...input, ok: false, message: `Cần ${Math.abs(out.spiritStonesDelta)} linh thạch để chọn phương án này.` };
    }
    if (out.spiritStonesDelta) {
      player = { ...player, spiritStones: Math.max(0, player.spiritStones + out.spiritStonesDelta) };
    }
    if (out.reputationDelta) {
      player = { ...player, reputation: player.reputation + out.reputationDelta };
    }
    if (out.expDelta) {
      player = { ...player, exp: player.exp + Math.max(0, out.expDelta) };
    }
    if (out.karmaDelta) {
      const kReason = out.karmaReason ?? choice.label;
      player = {
        ...player,
        karma: player.karma + out.karmaDelta,
        karmaHistory: [{ day: world.day, delta: out.karmaDelta, reason: kReason }, ...(player.karmaHistory ?? [])].slice(0, 50),
      };
    }
    if (out.mindsetDelta) {
      player = { ...player, mindset: clamp((player.mindset ?? 75) + out.mindsetDelta, 0, 100) };
    }
    if (out.foundationDelta) {
      player = { ...player, foundationStability: clamp((player.foundationStability ?? 85) + out.foundationDelta, 0, 100) };
    }
    if (out.setFlags) {
      const flagSet = new Set(nar.storyFlags);
      for (const f of out.setFlags) flagSet.add(f);
      nar.storyFlags = Array.from(flagSet);
    }
    if (out.clearFlags) {
      nar.storyFlags = nar.storyFlags.filter((f) => !out.clearFlags!.includes(f));
    }
    if (out.stanceShift) {
      nar.stance = out.stanceShift;
    }
    if (out.unlockLayerIds) {
      for (const lid of out.unlockLayerIds) {
        nar = unlockStoryLayer(nar, lid, world.day);
      }
    }
    if (out.unlockClueIds) {
      for (const cid of out.unlockClueIds) {
        nar = unlockStoryClue(nar, cid, world.day, `Đối thoại: ${dlg.title}`);
      }
    }
    if (out.factionRelationDeltas) {
      const fRels = { ...(player.factionRelations ?? {}) };
      for (const [fid, delta] of Object.entries(out.factionRelationDeltas)) {
        fRels[fid] = clamp((fRels[fid] ?? 0) + delta, -100, 100);
      }
      player = { ...player, factionRelations: fRels };
    }
    if (out.worldTensionDelta) {
      world.worldTension = clamp(world.worldTension + out.worldTensionDelta, 0, 100);
      if (out.worldTensionDelta >= 6) {
        nar.arrayIntegrity = clamp(nar.arrayIntegrity - Math.round(out.worldTensionDelta * 0.6), 0, 100);
      }
    }
    if (out.recordWorldEventTitle) {
      const evRec = recordWorldEvent(world, logs, {
        id: `s7_dlg_ev_${dlg.id}_${choice.id}`,
        kind: 'di_tich_phat_hien',
        title: out.recordWorldEventTitle,
        summary: out.recordWorldEventSummary ?? out.recordWorldEventTitle,
        startDay: world.day,
        locationId: world.locationId,
        status: 'resolved',
        processed: true,
        importance: 'major',
      });
      world = evRec.world;
      logs = evRec.logs;
    }
    if (out.rewardItems) {
      const inv = [...player.inventory];
      for (const it of out.rewardItems) {
        if (!ITEM_MAP[it.itemId]) continue;
        const idx = inv.findIndex((r) => r.itemId === it.itemId);
        if (idx >= 0) inv[idx] = { ...inv[idx], qty: inv[idx].qty + it.qty };
        else inv.push({ itemId: it.itemId, qty: it.qty });
      }
      player = { ...player, inventory: inv };
    }
    if (out.costItems) {
      for (const it of out.costItems) {
        const have = player.inventory.find((r) => r.itemId === it.itemId)?.qty ?? 0;
        if (have < it.qty) {
          return {
            ...input,
            ok: false,
            message: `Thiếu vật phẩm: ${ITEM_MAP[it.itemId]?.name ?? it.itemId} (cần ${it.qty}).`,
          };
        }
      }
      let inv = [...player.inventory];
      for (const it of out.costItems) {
        inv = inv
          .map((r) => (r.itemId === it.itemId ? { ...r, qty: r.qty - it.qty } : r))
          .filter((r) => r.qty > 0);
      }
      player = { ...player, inventory: inv };
    }
    if (out.completeQuestId) {
      const qExists = quests.some((q) => q.questId === out.completeQuestId);
      const qDef = QUEST_MAP[out.completeQuestId];
      const realmOk =
        !qDef ||
        ((qDef.minRealm === undefined || player.realmIndex >= qDef.minRealm) &&
          (qDef.maxRealm === undefined || player.realmIndex <= qDef.maxRealm));
      const prevOk =
        !qDef?.prevQuestId || quests.some((q) => q.questId === qDef.prevQuestId && q.status === 'claimed');
      if (realmOk && prevOk) {
        if (qExists) {
          quests = quests.map((q) =>
            q.questId === out.completeQuestId && q.status !== 'claimed' && q.status !== 'missed' && q.status !== 'failed'
              ? { ...q, progress: qDef?.targetCount ?? 1, status: 'completed', chosenBranchId: choice.id, completedDay: world.day }
              : q
          );
        } else if (qDef) {
          quests.push({
            questId: qDef.id,
            progress: qDef.targetCount,
            status: 'completed',
            chosenBranchId: choice.id,
            completedDay: world.day,
          });
        }
      }
    }
    if (out.failQuestId) {
      quests = quests.map((q) =>
        q.questId === out.failQuestId && q.status === 'active'
          ? { ...q, status: 'failed', outcomeNote: `Thất bại tại lựa chọn: ${choice.label}` }
          : q
      );
    }
  }

  // Mark dialogue record
  nar.dialogueChoicesMade = { ...nar.dialogueChoicesMade, [dlg.id]: choice.id };
  if (!choice.nextNodeId && !nar.completedDialogueIds.includes(dlg.id)) {
    nar.completedDialogueIds = [...nar.completedDialogueIds, dlg.id];
  }

  player = { ...player, narrative: nar };

  // Apply NPC relationship deltas & betrayal to the active/fallback NPC (never a dead NPC)
  const targetNpcAlive = Boolean(targetNpcId && npcs.some((n) => n.id === targetNpcId && n.alive));
  if (targetNpcId && targetNpcAlive && out?.betrayNpc) {
    const bRes = betrayNpcAction(player, npcs, logs, targetNpcId, world.day, dlg.title);
    player = bRes.player;
    npcs = bRes.npcs;
    logs = bRes.logs;
  } else if (targetNpcId && targetNpcAlive && (out?.relationDeltas || out?.npcMemory)) {
    const rRes = adjustNpcRelationshipDimensions(player, npcs, targetNpcId, out.relationDeltas ?? {}, {
      day: world.day,
      memory: out.npcMemory,
    });
    player = rRes.player;
    npcs = rRes.npcs;
  }

  const msg = `[${dlg.title}] Ngươi chọn: "${choice.label}".`;
  logs = makeLog(logs, world.day, 'nhan_mach', msg);

  return {
    ok: true,
    message: msg,
    player,
    world,
    npcs,
    quests,
    logs,
    nextNodeId: choice.nextNodeId,
  };
}

// ---------------------------------------------------------------------------
// QUEST FALLBACKS, DEADLINES & DAILY WORLD STORY SIMULATION
// ---------------------------------------------------------------------------

export function resolveQuestFallbacksAndDeadlines(
  player: PlayerState,
  world: WorldState,
  npcs: NpcState[],
  quests: QuestState[],
  logs: LogEntry[]
): { quests: QuestState[]; logs: LogEntry[] } {
  let nextLogs = logs;
  let changed = false;
  const nextQuests = quests.map((qs) => {
    if (qs.status !== 'active' && qs.status !== 'locked') return qs;
    const def = QUEST_MAP[qs.questId];
    if (!def) return qs;

    // Timed deadline check
    if (qs.status === 'active' && qs.deadlineDay !== undefined && world.day > qs.deadlineDay) {
      changed = true;
      nextLogs = makeLog(nextLogs, world.day, 'the_gioi', `Nhiệm vụ "${def.title}" đã quá hạn và bị bỏ lỡ.`);
      return { ...qs, status: 'missed' as const, outcomeNote: `Quá thời hạn vào ngày ${qs.deadlineDay}.` };
    }

    // Dead NPC fallback check (static fallbackNpcId -> dynamic Stage 11.5 heir/successor -> fallbackLocation -> fail)
    if (def.giverNpcId && !qs.fallbackUsed) {
      const giverAlive = npcs.some((n) => n.id === def.giverNpcId && n.alive);
      if (!giverAlive) {
        if (def.fallbackNpcId && npcs.some((n) => n.id === def.fallbackNpcId && n.alive)) {
          changed = true;
          nextLogs = makeLog(
            nextLogs,
            world.day,
            'the_gioi',
            `Người giao nhiệm vụ "${def.title}" đã vẫn lạc; manh mối được chuyển sang NPC kế nhiệm.`
          );
          return { ...qs, fallbackUsed: true, outcomeNote: 'NPC gốc đã mất — tiếp tục qua NPC thay thế.' };
        }
        const livingSuccessor = findLivingSuccessorForNpc(def.giverNpcId, npcs, world);
        if (livingSuccessor) {
          changed = true;
          nextLogs = makeLog(
            nextLogs,
            world.day,
            'the_gioi',
            `Người giao nhiệm vụ "${def.title}" đã vẫn lạc; di chúc/manh mối được chuyển giao cho người kế thừa ${livingSuccessor.name}.`
          );
          return {
            ...qs,
            fallbackUsed: true,
            outcomeNote: `NPC gốc đã mất — tiếp tục qua người kế thừa ${livingSuccessor.name}.`,
          };
        }
        if (def.fallbackLocationId) {
          changed = true;
          nextLogs = makeLog(
            nextLogs,
            world.day,
            'the_gioi',
            `Người giao nhiệm vụ "${def.title}" đã vẫn lạc; vẫn có thể tìm di vật/manh mối tại ${LOCATION_MAP[def.fallbackLocationId]?.name ?? def.fallbackLocationId}.`
          );
          return { ...qs, fallbackUsed: true, outcomeNote: 'NPC gốc đã mất — manh mối còn lưu tại di tích.' };
        }
        if (qs.status === 'active') {
          changed = true;
          return { ...qs, status: 'failed' as const, outcomeNote: 'NPC giao nhiệm vụ đã vẫn lạc và không còn người kế thừa.' };
        }
      }
    }

    // Destroyed faction check
    if (def.factionId && world.factions?.[def.factionId]?.destroyed && qs.status === 'active') {
      changed = true;
      nextLogs = makeLog(
        nextLogs,
        world.day,
        'the_gioi',
        `Thế lực liên quan tới "${def.title}" đã diệt vong, nhiệm vụ chuyển sang thất bại.`
      );
      return { ...qs, status: 'failed' as const, outcomeNote: 'Thế lực chủ quản đã bị tiêu diệt.' };
    }

    return qs;
  });

  // Unlock realm-gated main story quests gracefully as player progresses
  const finalQuests = nextQuests.map((qs) => {
    if (qs.status !== 'locked') return qs;
    const def = QUEST_MAP[qs.questId];
    if (!def) return qs;
    if (
      (def.id === 'q7_main_dai_kiep' || def.id === 'q7_main_thien_dien' || def.id === 'q7_main_ngoai_kiep' || def.id === 'q7_npc_tuyet_linh') &&
      def.minRealm !== undefined &&
      player.realmIndex >= def.minRealm
    ) {
      changed = true;
      return { ...qs, status: 'active' as const, acceptedDay: world.day };
    }
    return qs;
  });

  return { quests: changed ? finalQuests : quests, logs: nextLogs };
}

/**
 * Deterministic daily Stage 7 story event tick.
 * Reuses Stage 8B `processedEventIds` & `recordWorldEvent` so events are NEVER duplicated
 * across online/offline catch-up or save/load cycles.
 */
export function tickNarrativeWorldDay(
  player: PlayerState,
  world: WorldState,
  npcs: NpcState[],
  quests: QuestState[],
  logs: LogEntry[]
): { player: PlayerState; world: WorldState; quests: QuestState[]; logs: LogEntry[] } {
  let nextPlayer = ensureNarrativeDefaults(player, npcs);
  let nextWorld = world;
  let nextQuests = quests;
  let nextLogs = logs;
  const nar = { ...nextPlayer.narrative! };

  for (const ev of STORY_WORLD_EVENTS) {
    if (world.day < ev.minDay) continue;
    if (hasProcessedWorldEventId(nextWorld.processedEventIds, ev.id)) continue;

    // Emit world history record via Stage 8B canonical recorder (idempotent!)
    const rec = recordWorldEvent(
      nextWorld,
      nextLogs,
      {
        id: ev.id,
        kind: ev.category === 'di_tich' || ev.category === 'co_duyen'
          ? 'di_tich_phat_hien'
          : ev.category === 'thu_trieu'
            ? 'yeu_thu_chiem_dong'
            : ev.category === 'dai_chien' || ev.category === 'ma_dao'
              ? 'chien_tranh_bung_no'
              : 'bien_dong_linh_khi',
        title: ev.title,
        summary: ev.summary,
        startDay: world.day,
        locationId: ev.locationId,
        continentId: ev.continentId,
        affectedFactionIds: ev.factionId ? [ev.factionId] : undefined,
        affectedNpcIds: ev.targetNpcId ? [ev.targetNpcId] : undefined,
        status: 'resolved',
        processed: true,
        importance: ev.layerId ? 'major' : 'normal',
      },
      'the_gioi'
    );
    nextWorld = rec.world;
    nextLogs = rec.logs;
    if (!rec.recorded) continue;

    if (ev.worldFlag && !nar.storyWorldFlags.includes(ev.worldFlag)) {
      nar.storyWorldFlags = [...nar.storyWorldFlags, ev.worldFlag];
    }
    if (ev.tensionDelta) {
      nextWorld = { ...nextWorld, worldTension: clamp(nextWorld.worldTension + ev.tensionDelta, 0, 100) };
      if (ev.tensionDelta > 0) {
        nar.arrayIntegrity = clamp(nar.arrayIntegrity - Math.max(1, Math.round(ev.tensionDelta * 0.45)), 0, 100);
      }
    }
    if (ev.missableQuestId) {
      nextQuests = nextQuests.map((q) =>
        q.questId === ev.missableQuestId && q.status === 'active'
          ? { ...q, status: 'missed', outcomeNote: 'Sự kiện thế giới đã kết thúc trước khi ngươi kịp tham gia.' }
          : q
      );
    }
  }

  nextPlayer = { ...nextPlayer, narrative: nar };

  const fb = resolveQuestFallbacksAndDeadlines(nextPlayer, nextWorld, npcs, nextQuests, nextLogs);
  return {
    player: nextPlayer,
    world: nextWorld,
    quests: fb.quests,
    logs: fb.logs,
  };
}

// ---------------------------------------------------------------------------
// MULTIPLE ENDINGS EVALUATOR (8 ENDINGS WITH EXPLICIT ELIGIBILITY & EXCLUSIONS)
// ---------------------------------------------------------------------------

export interface EndingEvaluationRow {
  endingId: EndingId;
  title: string;
  subtitle: string;
  eligible: boolean;
  excluded: boolean;
  reasons: string[];
}

export function evaluateEndings(
  player: PlayerState,
  world: WorldState,
  _npcs: NpcState[],
  _quests: QuestState[]
): EndingEvaluationRow[] {
  const nar = player.narrative;
  const stance = nar?.stance ?? 'undecided';
  const layersCount = nar?.discoveredLayers.length ?? 0;
  const arrayIntegrity = nar?.arrayIntegrity ?? 72;
  const destroyedCount = Object.values(world.factions ?? {}).filter((f) => f.destroyed).length;
  const mindset = player.mindset ?? 75;
  const hasPartner = Boolean(nar?.partnerNpcId);
  const noFate = nar?.fateId === 'khong_nhan_co_duyen';

  return NARRATIVE_ENDINGS.map((def) => {
    let eligible = false;
    let excluded = false;
    const reasons: string[] = [];

    switch (def.id) {
      case 'truong_sinh_van_dao':
        excluded = arrayIntegrity <= 15;
        eligible = !excluded && player.realmIndex >= 7 && mindset >= 60;
        reasons.push(player.realmIndex >= 7 ? 'Đã đạt Đại Thừa/Độ Kiếp' : 'Cần cảnh giới >= Đại Thừa');
        reasons.push(mindset >= 60 ? 'Đạo tâm vững vàng' : 'Cần Đạo tâm >= 60');
        break;
      case 'tieu_dao_tu_tai':
        eligible = player.realmIndex >= 3 && player.karma >= -40 && (hasPartner || noFate || stance !== 'nghich_thien');
        reasons.push(player.realmIndex >= 3 ? 'Đã đạt Nguyên Anh+' : 'Cần cảnh giới >= Nguyên Anh');
        reasons.push(player.karma >= -40 ? 'Nghiệp lực ôn hòa' : 'Ác nghiệp quá nặng');
        break;
      case 'chap_chuong_thien_ha':
        excluded = player.karma < -80;
        eligible = !excluded && ((player.factionLevel >= 3) || (player.sectRank >= 3)) && player.reputation >= 200;
        reasons.push((player.factionLevel >= 3 || player.sectRank >= 3) ? 'Đã nắm quyền cao' : 'Cần thế lực cấp >= 3 hoặc chức vụ >= 3');
        reasons.push(player.reputation >= 200 ? 'Uy vọng đủ lớn' : 'Cần danh vọng >= 200');
        break;
      case 'ma_chu_duong_the':
        excluded = player.karma > 40;
        eligible = !excluded && player.realmIndex >= 3 && (player.karma <= -80 || player.kills >= 15);
        reasons.push(player.realmIndex >= 3 ? 'Đã đạt Nguyên Anh+' : 'Cần cảnh giới >= Nguyên Anh');
        reasons.push(player.karma <= -80 || player.kills >= 15 ? 'Uy danh ma đạo đủ lớn' : 'Cần karma <= -80 hoặc hạ địch >= 15');
        break;
      case 'nghich_thien_pha_dao':
        excluded = stance === 'thu_thien';
        eligible =
          !excluded &&
          stance === 'nghich_thien' &&
          player.realmIndex >= 4 &&
          Boolean(nar?.discoveredLayers.some((l) => l === 'nghich_thien' || l === 'thien_dien'));
        reasons.push(stance === 'nghich_thien' ? 'Đã chọn lập trường Nghịch Thiên' : 'Cần lập trường Nghịch Thiên');
        reasons.push(player.realmIndex >= 4 ? 'Đã đạt Hóa Thần+' : 'Cần cảnh giới >= Hóa Thần');
        break;
      case 'tan_thien_lap_dao':
        excluded = layersCount === 0;
        eligible = !excluded && stance === 'cai_tao' && layersCount >= 4 && player.realmIndex >= 4;
        reasons.push(stance === 'cai_tao' ? 'Đã chọn lập trường Cải Tạo' : 'Cần lập trường Cải Tạo');
        reasons.push(layersCount >= 4 ? `Đã giải mã ${layersCount}/7 tầng` : `Cần mở >= 4 tầng (hiện ${layersCount}/7)`);
        reasons.push(player.realmIndex >= 4 ? 'Đã đạt Hóa Thần+' : 'Cần cảnh giới >= Hóa Thần');
        break;
      case 'van_gioi_tich_diet':
        excluded = stance === 'cai_tao' && nar?.storyFlags.includes('pledged_reform') === true && layersCount >= 5;
        eligible = !excluded && (arrayIntegrity <= 15 || (world.worldTension >= 95 && destroyedCount >= 2));
        reasons.push(arrayIntegrity <= 15 ? 'Đại trận sắp vỡ' : `Độ toàn vẹn đại trận: ${arrayIntegrity}%`);
        break;
      case 'vo_danh_van_co':
        eligible = player.realmIndex >= 2;
        reasons.push(player.realmIndex >= 2 ? 'Đã đủ tư cách khép lại một kiếp tu hành' : 'Cần cảnh giới >= Kim Đan');
        break;
    }

    return {
      endingId: def.id,
      title: def.title,
      subtitle: def.subtitle,
      eligible,
      excluded,
      reasons,
    };
  });
}

export function buildEndingSummary(
  endingId: EndingId,
  player: PlayerState,
  world: WorldState,
  npcs: NpcState[]
) {
  const def = NARRATIVE_ENDING_MAP[endingId];
  const factionFateSummary = Object.values(world.factions ?? {})
    .slice(0, 6)
    .map((f) =>
      f.destroyed
        ? `${f.name}: Đã suy tàn / diệt vong.`
        : `${f.name} (Cấp ${f.level}): Vẫn tồn tại trong trật tự mới (${f.alignment}).`
    );

  const keyNpcs = ['npc_su_nu', 'npc_to_nga', 'npc_co_thanh', 'w5_npc_11', 'npc_tieu_viem', 'npc_diep_phong'];
  const npcFateSummary = keyNpcs
    .map((id) => npcs.find((n) => n.id === id))
    .filter((n): n is NpcState => Boolean(n))
    .map((n) => {
      if (!n.alive) return `${n.name}: Đã vẫn lạc (${n.deathReason ?? 'biến cố giang hồ'}).`;
      const isPartner = player.narrative?.partnerNpcId === n.id;
      if (isPartner) return `${n.name}: Đạo lữ kề vai đi hết con đường.`;
      return `${n.name}: Còn sống tại ${LOCATION_MAP[n.locationId]?.name ?? 'ngũ châu'} (${FACTION_LORE_MAP[n.faction]?.name ?? n.faction}).`;
    });

  return {
    title: def.title,
    subtitle: def.subtitle,
    epilogue: def.epilogue,
    worldOutcome: def.worldOutcome,
    factionFateSummary,
    npcFateSummary,
  };
}

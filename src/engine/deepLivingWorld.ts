import {
  LOCATION_MAP,
  LOCATIONS,
  NON_SECT_FACTIONS,
  REALMS,
  SECT_MAP,
  TECHNIQUE_MAP,
} from '../data/gameData';
import type {
  ClanHistoryEntry,
  ClanRelationType,
  ClanState,
  ClanStatus,
  DeepLivingWorldMeta,
  FactionState,
  FactionSuccessionMode,
  FactionSuccessionRecord,
  FactionWarState,
  InheritanceRecord,
  LogEntry,
  NonSectFactionLiveState,
  NpcLifeEvent,
  NpcSimTier,
  NpcState,
  PendingWorldSimEvent,
  PlayerState,
  WorldState,
} from '../types/game';
import {
  computeNpcUnifiedCombatPower,
  ensureNpcCultivationDefaults,
  getUnifiedExpRequired,
} from './cultivationSystem';
import {
  ensureSimRngOnWorld,
  hasProcessedWorldEventId,
  nextWorldInt,
  nextWorldRandom,
  recomputeSimFactionPower,
  recordWorldEvent,
} from './worldSimulation';

// ---------------------------------------------------------------------------
// CONSTANTS & DETERMINISTIC NAME POOLS
// ---------------------------------------------------------------------------

export const MAX_CLAN_LIVING_MEMBERS = 10;
export const MAX_TOTAL_CLANS = 10;
export const CLAN_BIRTH_COOLDOWN_DAYS = 1080; // ~3 cultivation years per clan
export const MAX_CLAN_HISTORY_ENTRIES = 60;
export const MAX_NPC_ACTION_HISTORY = 24;
export const MAX_EVENT_QUEUE_SIZE = 120;
export const MAX_GLOBAL_INHERITANCE_RECORDS = 120;
export const MAX_GLOBAL_SUCCESSION_RECORDS = 120;
export const MAX_TIER_S_DAILY_UPDATES = 24;

export const KEY_STORY_NPC_IDS = new Set<string>([
  'npc_su_nu',
  'npc_to_nga',
  'npc_co_thanh',
  'npc_tieu_viem',
  'npc_diep_phong',
  'npc_luc_han',
  'npc_lieu_nhu_yen',
  'w5_npc_10',
  'w5_npc_11',
  'w5_npc_19',
  'w5_npc_23',
]);

const MALE_GIVEN_NAMES = [
  'Thiên', 'Vân', 'Minh', 'Huyền', 'Thanh', 'Phong', 'Lâm', 'Hạo', 'Trần', 'Vũ',
  'Cương', 'Bá', 'Khang', 'Linh', 'Tùng', 'An', 'Khải', 'Long', 'Sơn', 'Uyên',
];

const FEMALE_GIVEN_NAMES = [
  'Nguyệt', 'Tuyết', 'Yên', 'Liên', 'Ngọc', 'Vân', 'Dao', 'Sương', 'Băng', 'Linh',
  'Hà', 'Như', 'Oanh', 'Trúc', 'Cầm', 'Hương', 'Lan', 'Vũ', 'Mai', 'Tâm',
];

const MIDDLE_NAMES = ['Tử', 'Vô', 'Minh', 'Thiên', 'Hàn', 'Thanh', 'Mộc', 'Linh', 'Nhược', 'Cảnh', 'Bách', 'Huyền'];

const BRANCH_SUFFIXES = ['Trưởng Phòng', 'Nhị Phòng', 'Tam Phòng', 'Ngoại Chi', 'Phân Đà', 'Kiếm Chi', 'Đan Chi'];

const BLOODLINE_TRAITS = [
  'Đan Tâm Linh Mạch',
  'Huyền Băng Huyết Mạch',
  'Bất Hoại Chiến Thể',
  'Độc Chướng Chân Huyết',
  'Thanh Mộc Sinh Cơ',
  'Kiếm Ý Truyền Thừa',
  'Linh Giác Mẫn Nhuệ',
];

const NPC_GOALS_BY_STAGE: Record<string, string[]> = {
  youth: [
    'Trúc cơ thành công, bước vào nội môn',
    'Khám phá linh mạch phụ cận để tích lũy linh thạch',
    'Giành được công pháp truyền thừa trong gia tộc',
  ],
  prime: [
    'Xung kích đại cảnh giới cao hơn',
    'Gây dựng uy danh cho gia tộc và tông môn',
    'Tìm kiếm cơ duyên cổ di tích trước các tu sĩ khác',
    'Thu nhận đệ tử tâm đắc để truyền thừa y bát',
  ],
  elder: [
    'Ổn định đạo tâm, kéo dài thọ nguyên',
    'Bồi dưỡng người kế vị đủ tài đức',
    'Bảo toàn truyền thừa và thế lực trước biến động',
  ],
  venerable: [
    'Đoạt thiên địa tạo hóa để đột phá sinh tử quan',
    'An bài di sản và chọn truyền nhân chân chính',
    'Lập tông khai phái lưu danh thiên cổ',
  ],
};

// Map clan non-sect IDs to existing faction IDs (if any)
const CLAN_FACTION_BRIDGE: Record<string, string> = {
  clan_dl_lam_gia: 'lam_gia',
};

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function makeDeepId(world: WorldState, prefix: string): string {
  const seq = Math.floor(nextWorldRandom(world) * 0xffffff)
    .toString(36)
    .padStart(5, '0');
  return `${prefix}_d${world.day}_${seq}`;
}

export function createDefaultDeepSimMeta(day = 1): DeepLivingWorldMeta {
  return {
    initialized: true,
    lastProcessedDay: day,
    lastAggregateYear: Math.floor(Math.max(0, day - 1) / 360),
    lastTierAuditDay: day,
    eventQueue: [],
    totalBirths: 0,
    totalDeaths: 0,
    totalInheritances: 0,
    totalSuccessions: 0,
    totalClansSplit: 0,
    totalClansMerged: 0,
    totalClansExtinct: 0,
    batchCheckpointDay: day,
  };
}

export function computeNpcLifeStage(npc: NpcState): NonNullable<NpcState['lifeStage']> {
  if (!npc.alive) return 'deceased';
  const ratio = npc.lifespan > 0 ? npc.age / npc.lifespan : 0;
  if (ratio >= 0.85) return 'venerable';
  if (ratio >= 0.62) return 'elder';
  if (ratio >= 0.25) return 'prime';
  return 'youth';
}

export function appendNpcLifeEvent(
  npc: NpcState,
  event: NpcLifeEvent
): NpcState {
  const nextHist = [event, ...(npc.actionHistory ?? [])].slice(0, MAX_NPC_ACTION_HISTORY);
  return { ...npc, actionHistory: nextHist };
}

export function appendClanHistory(
  clan: ClanState,
  entry: ClanHistoryEntry
): ClanState {
  return {
    ...clan,
    history: [entry, ...(clan.history ?? [])].slice(0, MAX_CLAN_HISTORY_ENTRIES),
  };
}

function findFactionIdByName(
  factions: Record<string, FactionState>,
  factionName: string
): string | undefined {
  if (!factionName || factionName === 'Tán tu') return undefined;
  const direct = Object.values(factions).find(
    (f) => f.name.toLowerCase() === factionName.toLowerCase()
  );
  if (direct) return direct.id;
  if (SECT_MAP[factionName]) return factionName;
  const bySect = Object.values(SECT_MAP).find(
    (s) => s.name.toLowerCase() === factionName.toLowerCase()
  );
  return bySect?.id;
}

// ---------------------------------------------------------------------------
// 1. NON-SECT FACTIONS STATE (ALL 19 FACTIONS: 10 CITY, 5 CLAN, 4 GUILD)
// ---------------------------------------------------------------------------

export function ensureNonSectFactionsState(
  worldIn: WorldState,
  npcs: NpcState[] = []
): Record<string, NonSectFactionLiveState> {
  const existing = worldIn.nonSectFactions ? { ...worldIn.nonSectFactions } : {};
  const factions = worldIn.factions ?? {};

  for (const def of NON_SECT_FACTIONS) {
    if (existing[def.id]) continue;
    const bridgedFactionId = CLAN_FACTION_BRIDGE[def.id];
    const bridgedFaction = bridgedFactionId ? factions[bridgedFactionId] : undefined;
    const matchedLeader = npcs.find(
      (n) =>
        n.alive &&
        (n.name === def.leaderName ||
          (n.faction === def.name && (n.factionRole === 'leader' || n.title.includes('Tộc Trưởng') || n.title.includes('Thành Chủ'))))
    );
    existing[def.id] = {
      id: def.id,
      name: def.name,
      kind: def.kind,
      continentId: def.continentId,
      hqLocationId: def.hqLocationId,
      leaderName: matchedLeader?.name ?? bridgedFaction?.leaderName ?? def.leaderName,
      leaderNpcId: matchedLeader?.id,
      status: bridgedFaction?.destroyed
        ? 'collapsed'
        : def.kind === 'thanh_chu_phu'
          ? 'stable'
          : 'thriving',
      power: bridgedFaction?.power ?? (def.kind === 'thanh_chu_phu' ? 2400 : def.kind === 'thuong_hoi' ? 2100 : 1650),
      resources: bridgedFaction?.resources ?? (def.kind === 'thuong_hoi' ? 4200 : def.kind === 'thanh_chu_phu' ? 3500 : 2200),
      linkedClanId: def.kind === 'gia_toc' ? def.id : undefined,
      lastUpdatedDay: worldIn.day,
      history: [{ day: worldIn.day, summary: `Ghi nhận thế lực ${def.name} tại ${LOCATION_MAP[def.hqLocationId]?.name ?? def.hqLocationId}.` }],
    };
  }
  return existing;
}

// ---------------------------------------------------------------------------
// 2. NPC DEEP DEFAULTS & DYNAMIC SIMULATION TIERS (S / A / B / C)
// ---------------------------------------------------------------------------

export function classifyNpcSimTier(
  npc: NpcState,
  player: PlayerState | null,
  world: WorldState,
  clans: Record<string, ClanState> = world.clans ?? {}
): NpcSimTier {
  if (!npc.alive) return 'C';

  // Story / romance / high-relation NPCs always stay Tier S
  if (KEY_STORY_NPC_IDS.has(npc.id)) return 'S';
  if (player?.narrative?.partnerNpcId === npc.id) return 'S';
  if (Math.abs(npc.relation ?? 0) >= 45) return 'S';
  if (npc.locationId === world.locationId) return 'S';

  // Clan heads, designated heirs, sect leaders
  if (npc.factionRole === 'leader' || npc.factionRole === 'heir') return 'S';
  for (const c of Object.values(clans)) {
    if (c.status !== 'extinct' && (c.headNpcId === npc.id || c.designatedHeirId === npc.id)) {
      return 'S';
    }
  }

  // Notable living NPCs: same continent, active clan member, or mid-high realm
  const playerCont = LOCATION_MAP[world.locationId]?.continentId;
  const npcCont = LOCATION_MAP[npc.locationId]?.continentId;
  if (npc.realmIndex >= 4 || (playerCont && npcCont === playerCont && npc.realmIndex >= 2)) {
    return 'A';
  }
  if (npc.clanId || Math.abs(npc.relation ?? 0) >= 20) {
    return 'A';
  }
  if (npc.realmIndex >= 1 || (npc.inheritedCount ?? 0) > 0) {
    return 'B';
  }
  return 'C';
}

/**
 * Safe idempotent defaults for Stage 11.5 NPC fields.
 * Never fabricates fake parents/children/clans for legacy NPCs.
 */
export function ensureDeepNpcFields(
  npc: NpcState,
  worldDay: number,
  world?: WorldState,
  player?: PlayerState | null
): NpcState {
  const nextLifeStage = computeNpcLifeStage(npc);
  const nextSimTier =
    world && npc.simTier === undefined
      ? classifyNpcSimTier(npc, player ?? null, world)
      : npc.simTier ?? (npc.alive ? 'B' : 'C');

  const alreadyClean =
    npc.lifeStage === nextLifeStage &&
    npc.simTier === nextSimTier &&
    npc.injuryLevel !== undefined &&
    npc.merit !== undefined &&
    npc.reputation !== undefined &&
    npc.goals !== undefined &&
    npc.actionHistory !== undefined;

  if (alreadyClean) return npc;

  const factionId =
    npc.factionId ?? (world?.factions ? findFactionIdByName(world.factions, npc.faction) : undefined);

  return {
    ...npc,
    simTier: nextSimTier,
    tierUpdatedDay: npc.tierUpdatedDay ?? worldDay,
    lifeStage: nextLifeStage,
    injuryLevel: clamp(npc.injuryLevel ?? 0, 0, 3),
    injuryDaysLeft: Math.max(0, npc.injuryDaysLeft ?? 0),
    bottleneckDays: Math.max(0, npc.bottleneckDays ?? 0),
    merit: npc.merit ?? (npc.realmIndex * 25 + (npc.inheritedCount ?? 0) * 40),
    reputation: npc.reputation ?? (npc.realmIndex * 40 + Math.round(npc.powerScore / 15)),
    goals: npc.goals && npc.goals.length > 0 ? npc.goals : npc.goal ? [npc.goal] : [],
    actionHistory: npc.actionHistory ?? [],
    factionId,
  };
}

// ---------------------------------------------------------------------------
// 3. CLANS, GENEALOGY, GENETICS, ADOPTION & CYCLE GUARDS
// ---------------------------------------------------------------------------

/**
 * Checks whether assigning `candidateParentId` as parent of `childId` would introduce a cycle.
 */
export function hasAncestorCycle(
  npcMap: Map<string, NpcState>,
  candidateParentId: string | undefined,
  childId: string
): boolean {
  if (!candidateParentId) return false;
  if (candidateParentId === childId) return true;
  const visited = new Set<string>([childId]);
  const stack: string[] = [candidateParentId];
  while (stack.length > 0) {
    const curId = stack.pop()!;
    if (curId === childId) return true;
    if (visited.has(curId)) continue;
    visited.add(curId);
    const cur = npcMap.get(curId);
    if (!cur) continue;
    if (cur.fatherId) stack.push(cur.fatherId);
    if (cur.motherId) stack.push(cur.motherId);
  }
  return false;
}

export function extractClanSurname(clanName: string, fallbackNpcName?: string): string {
  const cleaned = clanName.trim();
  const known = ['Độc Cô', 'Thiết Huyết', 'Tuyết Ẩn', 'Thạch', 'Lâm'];
  for (const s of known) {
    if (cleaned.startsWith(s)) return s;
  }
  if (fallbackNpcName) {
    const parts = fallbackNpcName.trim().split(/\s+/);
    if (parts.length >= 2) return parts[0];
  }
  return cleaned.split(/\s+/)[0] || 'Vô Danh';
}

export function recomputeClanMetrics(clan: ClanState, npcMap: Map<string, NpcState>): ClanState {
  const livingMembers: NpcState[] = [];
  const deadIds = new Set<string>(clan.deceasedMemberIds ?? []);

  for (const id of clan.memberIds) {
    const npc = npcMap.get(id);
    if (!npc) continue;
    if (npc.alive) livingMembers.push(npc);
    else deadIds.add(id);
  }

  const nextLivingIds = livingMembers.map((m) => m.id);
  const maxGen = livingMembers.reduce((acc, m) => Math.max(acc, m.generation ?? 1), clan.maxGeneration ?? 1);
  const avgApt =
    livingMembers.length > 0
      ? Math.round(
          livingMembers.reduce((sum, m) => sum + (m.rootAptitudeScore ?? 52), 0) /
            livingMembers.length
        )
      : clan.avgAptitude;

  // Keep valid living head & heir only
  let headNpcId = clan.headNpcId && npcMap.get(clan.headNpcId)?.alive ? clan.headNpcId : undefined;
  if (!headNpcId && livingMembers.length > 0) {
    const best = [...livingMembers].sort(
      (a, b) => (b.powerScore + (b.reputation ?? 0) * 2) - (a.powerScore + (a.reputation ?? 0) * 2)
    )[0];
    headNpcId = best?.id;
  }

  let designatedHeirId =
    clan.designatedHeirId &&
    npcMap.get(clan.designatedHeirId)?.alive &&
    clan.designatedHeirId !== headNpcId
      ? clan.designatedHeirId
      : undefined;
  if (!designatedHeirId && livingMembers.length > 1) {
    const candidate = [...livingMembers]
      .filter((m) => m.id !== headNpcId)
      .sort(
        (a, b) =>
          (b.generation ?? 1) - (a.generation ?? 1) ||
          (b.rootAptitudeScore ?? 50) - (a.rootAptitudeScore ?? 50) ||
          b.powerScore - a.powerScore
      )[0];
    designatedHeirId = candidate?.id;
  }

  return {
    ...clan,
    memberIds: nextLivingIds,
    deceasedMemberIds: Array.from(deadIds),
    headNpcId,
    designatedHeirId,
    avgAptitude: avgApt,
    maxGeneration: maxGen,
  };
}

/**
 * Seeds the 5 canonical cultivation clans from NON_SECT_FACTIONS (`kind: 'gia_toc'`)
 * anchored ONLY to real existing NPCs whose `faction` matches them — never fabricates
 * fake parents/children for unrelated legacy NPCs.
 */
export function bootstrapInitialClansAndLeadership(
  worldIn: WorldState,
  npcsIn: NpcState[]
): { world: WorldState; npcs: NpcState[] } {
  const world: WorldState = {
    ...worldIn,
    clans: worldIn.clans ? { ...worldIn.clans } : {},
    factions: worldIn.factions ? { ...worldIn.factions } : {},
    deepSimMeta: worldIn.deepSimMeta ? { ...worldIn.deepSimMeta } : createDefaultDeepSimMeta(worldIn.day),
  };

  let npcs = npcsIn.map((n) => ensureDeepNpcFields(n, world.day, world));
  const npcMap = new Map(npcs.map((n) => [n.id, n]));

  // 1. Seed canonical gia_toc clans only if not yet created
  const clanDefs = NON_SECT_FACTIONS.filter((f) => f.kind === 'gia_toc');
  for (const def of clanDefs) {
    if (world.clans![def.id]) continue;
    const matched = npcs.filter((n) => n.faction === def.name);
    const livingMatched = matched.filter((n) => n.alive);
    const deadMatched = matched.filter((n) => !n.alive);
    const head = livingMatched.sort((a, b) => b.powerScore - a.powerScore)[0];
    const bridgedFactionId = CLAN_FACTION_BRIDGE[def.id];
    const bridgedFaction = bridgedFactionId ? world.factions![bridgedFactionId] : undefined;

    const clan: ClanState = {
      id: def.id,
      name: def.name,
      continentId: def.continentId,
      hqLocationId: def.hqLocationId,
      status: bridgedFaction?.destroyed ? 'extinct' : livingMatched.length >= 2 ? 'thriving' : 'stable',
      foundedDay: Math.min(world.day, 1),
      founderNpcId: head?.id,
      headNpcId: head?.id,
      memberIds: livingMatched.map((m) => m.id),
      deceasedMemberIds: deadMatched.map((m) => m.id),
      branchNames: ['Trưởng Phòng'],
      affiliatedSectId: def.id === 'clan_dl_lam_gia' ? 'thanh_van' : undefined,
      sectRelation: def.id === 'clan_dl_lam_gia' ? 'allied' : 'independent',
      nonSectFactionId: def.id,
      territories: bridgedFaction?.territories?.length ? [...bridgedFaction.territories] : [def.hqLocationId],
      treasury: bridgedFaction?.resources ?? 1800,
      prestige: bridgedFaction?.reputation ?? 360,
      unity: 78,
      heirloomTechniqueIds: head?.techniqueId ? [head.techniqueId] : [],
      bloodlineTrait:
        def.id === 'clan_dl_lam_gia'
          ? 'Đan Tâm Linh Mạch'
          : def.id === 'clan_dl_thach_gia'
            ? 'Bất Hoại Chiến Thể'
            : def.id === 'clan_bh_tuyet_an'
              ? 'Huyền Băng Huyết Mạch'
              : def.id === 'clan_nv_doc_co'
                ? 'Độc Chướng Chân Huyết'
                : 'Kiếm Ý Truyền Thừa',
      avgAptitude:
        livingMatched.length > 0
          ? Math.round(livingMatched.reduce((s, m) => s + (m.rootAptitudeScore ?? 58), 0) / livingMatched.length)
          : 58,
      maxGeneration: 1,
      history: [
        {
          day: world.day,
          type: 'founded',
          summary: `${def.name} đứng vững tại ${LOCATION_MAP[def.hqLocationId]?.name ?? def.hqLocationId}.`,
          npcIds: head ? [head.id] : undefined,
        },
      ],
    };

    for (const m of matched) {
      const updated: NpcState = {
        ...m,
        clanId: def.id,
        branchName: m.branchName ?? 'Trưởng Phòng',
        lineageType: m.lineageType ?? (m.id === head?.id ? 'founder' : 'blood'),
        generation: m.generation ?? 1,
        heirloomTechniqueIds: m.heirloomTechniqueIds ?? (m.techniqueId ? [m.techniqueId] : []),
      };
      npcMap.set(m.id, updated);
    }

    world.clans![def.id] = recomputeClanMetrics(clan, npcMap);
  }

  npcs = Array.from(npcMap.values());

  // 2. Link living factions to leader/heir/elder NPCs and clans
  for (const [fid, fac] of Object.entries(world.factions!)) {
    const linkedClans = Object.values(world.clans!)
      .filter((c) => c.affiliatedSectId === fid || CLAN_FACTION_BRIDGE[c.id] === fid)
      .map((c) => c.id);

    const factionMembers = npcs.filter(
      (n) => n.alive && (n.factionId === fid || n.faction.toLowerCase() === fac.name.toLowerCase())
    );
    const sorted = [...factionMembers].sort(
      (a, b) => (b.powerScore + (b.reputation ?? 0) * 2) - (a.powerScore + (a.reputation ?? 0) * 2)
    );

    const leaderNpc =
      (fac.leaderNpcId ? npcMap.get(fac.leaderNpcId) : undefined) ??
      sorted.find((n) => n.name === fac.leaderName) ??
      sorted[0];
    const heirNpc =
      (fac.heirNpcId ? npcMap.get(fac.heirNpcId) : undefined) ??
      sorted.find((n) => n.id !== leaderNpc?.id);

    world.factions![fid] = {
      ...fac,
      leaderNpcId: leaderNpc?.alive ? leaderNpc.id : fac.leaderNpcId,
      heirNpcId: heirNpc?.alive ? heirNpc.id : fac.heirNpcId,
      elderNpcIds: fac.elderNpcIds ?? sorted.slice(0, 4).map((m) => m.id),
      linkedClanIds: Array.from(new Set([...(fac.linkedClanIds ?? []), ...linkedClans])),
      successionStability: fac.successionStability ?? (fac.destroyed ? 0 : 78),
      internalTension: fac.internalTension ?? (fac.destroyed ? 100 : 18),
      leadershipHistory: fac.leadershipHistory ?? [],
    };

    if (leaderNpc?.alive) {
      npcMap.set(leaderNpc.id, { ...npcMap.get(leaderNpc.id)!, factionId: fid, factionRole: 'leader' });
    }
    if (heirNpc?.alive && heirNpc.id !== leaderNpc?.id) {
      npcMap.set(heirNpc.id, { ...npcMap.get(heirNpc.id)!, factionId: fid, factionRole: 'heir' });
    }
  }

  world.nonSectFactions = ensureNonSectFactionsState(world, Array.from(npcMap.values()));
  world.deepSimMeta = { ...world.deepSimMeta!, initialized: true };

  return { world, npcs: Array.from(npcMap.values()) };
}

/**
 * Generates a new descendant NPC inside a clan with genetic inheritance, bounded variance,
 * cycle/duplicate guards, and zero Math.random().
 */
export function createClanChild(
  clanIn: ClanState,
  worldIn: WorldState,
  npcsIn: NpcState[],
  options?: {
    fatherId?: string;
    motherId?: string;
    branchName?: string;
    lineageType?: 'blood' | 'adopted';
    customName?: string;
    customGender?: 'Nam' | 'Nữ';
  }
): { child: NpcState | null; clan: ClanState; world: WorldState; npcs: NpcState[] } {
  const world = ensureSimRngOnWorld({ ...worldIn });
  const npcMap = new Map(npcsIn.map((n) => [n.id, n]));

  if (clanIn.status === 'extinct') {
    return { child: null, clan: clanIn, world, npcs: npcsIn };
  }
  const livingCount = clanIn.memberIds.filter((id) => npcMap.get(id)?.alive).length;
  if (livingCount >= MAX_CLAN_LIVING_MEMBERS) {
    return { child: null, clan: clanIn, world, npcs: npcsIn };
  }

  const father = options?.fatherId ? npcMap.get(options.fatherId) : undefined;
  const mother = options?.motherId ? npcMap.get(options.motherId) : undefined;
  const primaryParent =
    father ?? mother ?? (clanIn.headNpcId ? npcMap.get(clanIn.headNpcId) : undefined);

  const gender: 'Nam' | 'Nữ' = options?.customGender ?? (nextWorldRandom(world) < 0.52 ? 'Nam' : 'Nữ');
  const surname = extractClanSurname(clanIn.name, primaryParent?.name);
  const mid = MIDDLE_NAMES[nextWorldInt(world, 0, MIDDLE_NAMES.length - 1)];
  const pool = gender === 'Nam' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES;
  const given = pool[nextWorldInt(world, 0, pool.length - 1)];
  const childName = options?.customName ?? `${surname} ${mid} ${given}`;

  const childId = makeDeepId(world, `npc_${clanIn.id.replace(/[^a-z0-9]/gi, '').slice(0, 8)}`);
  if (npcMap.has(childId)) {
    return { child: null, clan: clanIn, world, npcs: npcsIn };
  }

  // Genetic aptitude inheritance with realistic variance & mutation
  const pAptA = father?.rootAptitudeScore ?? primaryParent?.rootAptitudeScore ?? clanIn.avgAptitude ?? 52;
  const pAptB = mother?.rootAptitudeScore ?? clanIn.avgAptitude ?? pAptA;
  const baseApt = (pAptA + pAptB) / 2;
  const variance = nextWorldInt(world, -12, 12);
  const mutation = nextWorldRandom(world) < 0.08 ? nextWorldInt(world, 8, 18) : 0;
  const rootAptitudeScore = clamp(Math.round(baseApt + variance + mutation), 22, 96);

  const basePot = ((father?.growthPotential ?? primaryParent?.growthPotential ?? 58) + (mother?.growthPotential ?? 56)) / 2;
  const growthPotential = clamp(Math.round(basePot + nextWorldInt(world, -10, 12) + (mutation > 0 ? 6 : 0)), 25, 98);

  const spiritRootId =
    options?.lineageType === 'adopted'
      ? primaryParent?.spiritRootId
      : nextWorldRandom(world) < 0.55
        ? father?.spiritRootId ?? mother?.spiritRootId
        : mother?.spiritRootId ?? father?.spiritRootId;

  const physiqueId =
    options?.lineageType === 'adopted'
      ? undefined
      : (father?.physiqueId || mother?.physiqueId) && nextWorldRandom(world) < 0.22
        ? (father?.physiqueId ?? mother?.physiqueId)
        : undefined;

  const parentGen = Math.max(father?.generation ?? 0, mother?.generation ?? 0, primaryParent?.generation ?? 1);
  const nextGen = parentGen + 1;
  const techId =
    clanIn.heirloomTechniqueIds[0] ?? primaryParent?.techniqueId ?? 'dan_khi_quyet';

  // Safe cycle check before linking parents
  const safeFatherId =
    father && !hasAncestorCycle(npcMap, father.id, childId) ? father.id : undefined;
  const safeMotherId =
    mother && mother.id !== safeFatherId && !hasAncestorCycle(npcMap, mother.id, childId) ? mother.id : undefined;

  const branchName = options?.branchName ?? primaryParent?.branchName ?? clanIn.branchNames[0] ?? 'Trưởng Phòng';
  const locId = clanIn.hqLocationId || primaryParent?.locationId || LOCATIONS[0].id;
  const lineageType = options?.lineageType ?? 'blood';

  let child: NpcState = {
    id: childId,
    name: childName,
    gender,
    title: lineageType === 'adopted' ? `Nghĩa tử ${clanIn.name}` : `Hậu duệ đời ${nextGen} ${clanIn.name}`,
    age: lineageType === 'adopted' ? nextWorldInt(world, 10, 18) : 16,
    lifespan: 100 + Math.round(rootAptitudeScore * 0.25),
    realmIndex: 0,
    stage: rootAptitudeScore >= 75 ? 3 : rootAptitudeScore >= 55 ? 2 : 1,
    exp: 0,
    techniqueId: techId,
    personality: primaryParent?.personality ?? 'Trầm ổn kiên nghị',
    goal: NPC_GOALS_BY_STAGE.youth[nextWorldInt(world, 0, NPC_GOALS_BY_STAGE.youth.length - 1)],
    locationId: locId,
    relation: 0,
    spiritStones: 30 + Math.round(clanIn.treasury * 0.02),
    powerScore: 0,
    alive: true,
    faction: clanIn.name,
    factionId: clanIn.affiliatedSectId ?? CLAN_FACTION_BRIDGE[clanIn.id],
    factionRole: 'member',
    memories: [
      {
        day: world.day,
        text:
          lineageType === 'adopted'
            ? `Được ${clanIn.name} thu nhận làm nghĩa tử.`
            : `Sinh trưởng trong ${clanIn.name}, đời thứ ${nextGen}.`,
      },
    ],
    forSale: [],
    activity: 'tu_luyen',
    lastAction: lineageType === 'adopted' ? 'Nhập tộc làm nghĩa tử' : 'Bắt đầu khai mở linh mạch',
    lastActionDay: world.day,
    rootAptitudeScore,
    spiritRootId,
    physiqueId,
    growthPotential,
    simTier: 'A',
    tierUpdatedDay: world.day,
    lifeStage: 'youth',
    injuryLevel: 0,
    injuryDaysLeft: 0,
    bottleneckDays: 0,
    merit: 0,
    reputation: 10 + nextGen * 5,
    goals: ['Tích lũy tu vi, bảo vệ danh dự gia tộc'],
    actionHistory: [
      {
        day: world.day,
        type: lineageType === 'adopted' ? 'adoption' : 'birth',
        summary:
          lineageType === 'adopted'
            ? `Được ${clanIn.name} thu nhận làm nghĩa tử (tư chất ${rootAptitudeScore}).`
            : `Hậu duệ đời ${nextGen} của ${clanIn.name} chào đời và bước vào con đường tu luyện (tư chất ${rootAptitudeScore}).`,
        locationId: locId,
        relatedClanId: clanIn.id,
        relatedNpcId: safeFatherId ?? safeMotherId,
      },
    ],
    clanId: clanIn.id,
    branchName,
    lineageType,
    generation: nextGen,
    fatherId: safeFatherId,
    motherId: safeMotherId,
    childIds: [],
    heirloomTechniqueIds: clanIn.heirloomTechniqueIds.slice(0, 2),
  };

  child = ensureNpcCultivationDefaults(child);
  child.powerScore = computeNpcUnifiedCombatPower(child);
  npcMap.set(child.id, child);

  if (safeFatherId) {
    const f = npcMap.get(safeFatherId)!;
    npcMap.set(safeFatherId, appendNpcLifeEvent({
      ...f,
      childIds: Array.from(new Set([...(f.childIds ?? []), child.id])),
    }, {
      day: world.day,
      type: lineageType === 'adopted' ? 'adoption' : 'birth',
      summary: `${lineageType === 'adopted' ? 'Thu nhận nghĩa tử' : 'Có hậu duệ'} ${child.name}.`,
      relatedNpcId: child.id,
      relatedClanId: clanIn.id,
    }));
  }
  if (safeMotherId) {
    const m = npcMap.get(safeMotherId)!;
    npcMap.set(safeMotherId, appendNpcLifeEvent({
      ...m,
      childIds: Array.from(new Set([...(m.childIds ?? []), child.id])),
    }, {
      day: world.day,
      type: lineageType === 'adopted' ? 'adoption' : 'birth',
      summary: `${lineageType === 'adopted' ? 'Thu nhận nghĩa tử' : 'Sinh hạ hậu duệ'} ${child.name}.`,
      relatedNpcId: child.id,
      relatedClanId: clanIn.id,
    }));
  }

  let nextClan: ClanState = {
    ...clanIn,
    memberIds: Array.from(new Set([...clanIn.memberIds, child.id])),
    branchNames: Array.from(new Set([...clanIn.branchNames, branchName])),
    maxGeneration: Math.max(clanIn.maxGeneration ?? 1, nextGen),
    birthCooldownUntilDay: world.day + CLAN_BIRTH_COOLDOWN_DAYS,
  };
  nextClan = appendClanHistory(nextClan, {
    day: world.day,
    type: lineageType === 'adopted' ? 'adoption' : 'birth',
    summary: `${child.name} (${lineageType === 'adopted' ? 'nghĩa tử' : `đời ${nextGen}`}, tư chất ${rootAptitudeScore}) gia nhập ${clanIn.name}.`,
    npcIds: [child.id],
  });
  nextClan = recomputeClanMetrics(nextClan, npcMap);

  const meta = world.deepSimMeta ? { ...world.deepSimMeta } : createDefaultDeepSimMeta(world.day);
  meta.totalBirths += 1;

  return {
    child,
    clan: nextClan,
    world: {
      ...world,
      clans: { ...(world.clans ?? {}), [nextClan.id]: nextClan },
      deepSimMeta: meta,
    },
    npcs: Array.from(npcMap.values()),
  };
}

export function adoptNpcIntoClan(
  clanId: string,
  npcId: string,
  worldIn: WorldState,
  npcsIn: NpcState[],
  branchName?: string
): { ok: boolean; world: WorldState; npcs: NpcState[]; message: string } {
  const clans = { ...(worldIn.clans ?? {}) };
  const clan = clans[clanId];
  if (!clan || clan.status === 'extinct') {
    return { ok: false, world: worldIn, npcs: npcsIn, message: 'Gia tộc không tồn tại hoặc đã tuyệt tự.' };
  }
  const npcMap = new Map(npcsIn.map((n) => [n.id, n]));
  const npc = npcMap.get(npcId);
  if (!npc || !npc.alive) {
    return { ok: false, world: worldIn, npcs: npcsIn, message: 'Tu sĩ không còn sống.' };
  }
  if (clan.memberIds.includes(npcId)) {
    return { ok: false, world: worldIn, npcs: npcsIn, message: 'Tu sĩ đã thuộc gia tộc này.' };
  }
  if (clan.headNpcId && hasAncestorCycle(npcMap, clan.headNpcId, npcId)) {
    return { ok: false, world: worldIn, npcs: npcsIn, message: 'Phát hiện xung đột phả hệ vòng lặp.' };
  }

  const assignedBranch = branchName ?? clan.branchNames[0] ?? 'Trưởng Phòng';
  const head = clan.headNpcId ? npcMap.get(clan.headNpcId) : undefined;
  const nextNpc = appendNpcLifeEvent(
    {
      ...npc,
      clanId: clan.id,
      branchName: assignedBranch,
      lineageType: 'adopted',
      generation: (head?.generation ?? 1) + 1,
      fatherId: head?.id,
      faction: clan.name,
    },
    {
      day: worldIn.day,
      type: 'adoption',
      summary: `Được ${clan.name} nhận làm nghĩa tử (${assignedBranch}).`,
      relatedClanId: clan.id,
      relatedNpcId: head?.id,
    }
  );
  npcMap.set(npc.id, nextNpc);

  const nextClan = recomputeClanMetrics(
    appendClanHistory(
      {
        ...clan,
        memberIds: Array.from(new Set([...clan.memberIds, npc.id])),
        branchNames: Array.from(new Set([...clan.branchNames, assignedBranch])),
      },
      {
        day: worldIn.day,
        type: 'adoption',
        summary: `${npc.name} nhập ${clan.name} làm nghĩa tử (${assignedBranch}).`,
        npcIds: [npc.id],
      }
    ),
    npcMap
  );
  clans[clanId] = nextClan;

  return {
    ok: true,
    world: { ...worldIn, clans },
    npcs: Array.from(npcMap.values()),
    message: `${npc.name} đã được nhận làm nghĩa tử của ${clan.name}.`,
  };
}

export interface GenealogyTreeNode {
  npcId: string;
  name: string;
  title: string;
  alive: boolean;
  generation: number;
  lineageType: 'founder' | 'blood' | 'adopted' | 'marriage' | 'branch';
  branchName: string;
  realmName: string;
  realmIndex: number;
  isHead: boolean;
  isHeir: boolean;
  aptitude: number;
  children: GenealogyTreeNode[];
  descendantCount: number;
}

/**
 * Builds a strictly cycle-safe multi-generation genealogy tree for UI rendering & verification.
 */
export function buildGenealogyTree(
  clan: ClanState,
  npcs: NpcState[]
): { roots: GenealogyTreeNode[]; totalNodes: number; maxDepth: number; hasCycleGuardTriggered: boolean } {
  const npcMap = new Map(npcs.map((n) => [n.id, n]));
  const clanIdSet = new Set<string>([...clan.memberIds, ...(clan.deceasedMemberIds ?? [])]);
  const clanNpcs = Array.from(clanIdSet)
    .map((id) => npcMap.get(id))
    .filter((n): n is NpcState => Boolean(n));

  let hasCycleGuardTriggered = false;
  const globalVisited = new Set<string>();
  const childrenByParent = new Map<string, NpcState[]>();

  for (const n of clanNpcs) {
    const parentId =
      n.fatherId && clanIdSet.has(n.fatherId)
        ? n.fatherId
        : n.motherId && clanIdSet.has(n.motherId)
          ? n.motherId
          : undefined;
    if (parentId && parentId !== n.id) {
      const list = childrenByParent.get(parentId) ?? [];
      list.push(n);
      childrenByParent.set(parentId, list);
    }
  }

  const rootNpcs = clanNpcs
    .filter((n) => {
      const hasParentInClan =
        (n.fatherId && clanIdSet.has(n.fatherId) && n.fatherId !== n.id) ||
        (n.motherId && clanIdSet.has(n.motherId) && n.motherId !== n.id);
      return !hasParentInClan;
    })
    .sort((a, b) => (a.generation ?? 1) - (b.generation ?? 1) || (b.id === clan.founderNpcId ? 1 : 0) - (a.id === clan.founderNpcId ? 1 : 0));

  let totalNodes = 0;
  let maxDepth = 0;

  function buildNode(npc: NpcState, depth: number, path: Set<string>): GenealogyTreeNode {
    totalNodes += 1;
    maxDepth = Math.max(maxDepth, depth);
    globalVisited.add(npc.id);
    const nextPath = new Set(path);
    nextPath.add(npc.id);

    const rawKids = childrenByParent.get(npc.id) ?? [];
    const childNodes: GenealogyTreeNode[] = [];
    for (const k of rawKids) {
      if (nextPath.has(k.id)) {
        hasCycleGuardTriggered = true;
        continue;
      }
      childNodes.push(buildNode(k, depth + 1, nextPath));
    }

    const descendantCount = childNodes.reduce((s, c) => s + 1 + c.descendantCount, 0);
    return {
      npcId: npc.id,
      name: npc.name,
      title: npc.title,
      alive: npc.alive,
      generation: npc.generation ?? depth,
      lineageType: npc.lineageType ?? 'blood',
      branchName: npc.branchName ?? 'Trưởng Phòng',
      realmName: REALMS[npc.realmIndex]?.shortName ?? `Cảnh ${npc.realmIndex}`,
      realmIndex: npc.realmIndex,
      isHead: clan.headNpcId === npc.id,
      isHeir: clan.designatedHeirId === npc.id,
      aptitude: npc.rootAptitudeScore ?? 50,
      children: childNodes,
      descendantCount,
    };
  }

  const roots: GenealogyTreeNode[] = [];
  for (const r of rootNpcs) {
    if (!globalVisited.has(r.id)) {
      roots.push(buildNode(r, 1, new Set()));
    }
  }
  // Orphaned cycle fallback: include any unvisited clan member safely as a root
  for (const n of clanNpcs) {
    if (!globalVisited.has(n.id)) {
      hasCycleGuardTriggered = true;
      roots.push(buildNode(n, n.generation ?? 1, new Set()));
    }
  }

  return { roots, totalNodes, maxDepth, hasCycleGuardTriggered };
}

// ---------------------------------------------------------------------------
// 4. ATOMIC INHERITANCE ON NPC DEATH
// ---------------------------------------------------------------------------

/**
 * Resolves estate inheritance atomically when an NPC dies:
 *   1. Designated heir (alive)
 *   2. Legal clan heir (eldest/strongest alive descendant or clan member)
 *   3. Clan treasury
 *   4. Living faction/sect treasury
 *   5. Dispute / rumor world event (never auto-dumps to player!)
 */
export function resolveNpcInheritance(
  deadNpcId: string,
  npcsIn: NpcState[],
  worldIn: WorldState,
  logsIn: LogEntry[]
): { record: InheritanceRecord | null; npcs: NpcState[]; world: WorldState; logs: LogEntry[] } {
  const evtId = `evt_inherit_${deadNpcId}`;
  if (hasProcessedWorldEventId(worldIn.processedEventIds, evtId)) {
    return { record: null, npcs: npcsIn, world: worldIn, logs: logsIn };
  }

  const npcMap = new Map(npcsIn.map((n) => [n.id, n]));
  const dead = npcMap.get(deadNpcId);
  if (!dead || dead.alive) {
    return { record: null, npcs: npcsIn, world: worldIn, logs: logsIn };
  }

  let world: WorldState = {
    ...worldIn,
    clans: worldIn.clans ? { ...worldIn.clans } : {},
    factions: worldIn.factions ? { ...worldIn.factions } : {},
    inheritanceRecords: [...(worldIn.inheritanceRecords ?? [])],
    deepSimMeta: worldIn.deepSimMeta ? { ...worldIn.deepSimMeta } : createDefaultDeepSimMeta(worldIn.day),
  };
  let logs = logsIn;

  const estateStones = Math.max(0, dead.estateStones ?? dead.spiritStones ?? 0);
  const heirloomTechs = Array.from(
    new Set([...(dead.heirloomTechniqueIds ?? []), ...(dead.techniqueId ? [dead.techniqueId] : [])])
  );

  // Zero out dead NPC's transferable estate atomically
  npcMap.set(dead.id, { ...dead, spiritStones: 0, estateStones: 0 });

  const clan = dead.clanId ? world.clans![dead.clanId] : undefined;
  const factionId = dead.factionId ?? findFactionIdByName(world.factions!, dead.faction);
  const faction = factionId ? world.factions![factionId] : undefined;

  let resolutionType: InheritanceRecord['resolutionType'] = 'dispute';
  let heirNpc: NpcState | undefined;
  let beneficiaryClanId: string | undefined;
  let beneficiaryFactionId: string | undefined;
  let summary = '';

  // Priority 1: Designated heir
  if (dead.designatedHeirId) {
    const candidate = npcMap.get(dead.designatedHeirId);
    if (candidate && candidate.alive) {
      heirNpc = candidate;
      resolutionType = 'designated_heir';
    }
  }

  // Priority 2: Legal heir (living direct children -> disciples -> clan members)
  if (!heirNpc) {
    const childCandidates = (dead.childIds ?? [])
      .map((id) => npcMap.get(id))
      .filter((n): n is NpcState => Boolean(n && n.alive))
      .sort((a, b) => (b.rootAptitudeScore ?? 50) - (a.rootAptitudeScore ?? 50) || b.powerScore - a.powerScore);
    if (childCandidates.length > 0) {
      heirNpc = childCandidates[0];
      resolutionType = 'legal_heir';
    } else if (clan && clan.status !== 'extinct') {
      const clanHeir = clan.memberIds
        .filter((id) => id !== dead.id)
        .map((id) => npcMap.get(id))
        .filter((n): n is NpcState => Boolean(n && n.alive))
        .sort((a, b) => (b.powerScore + (b.reputation ?? 0)) - (a.powerScore + (a.reputation ?? 0)))[0];
      if (clanHeir) {
        heirNpc = clanHeir;
        resolutionType = 'legal_heir';
      }
    }
  }

  if (heirNpc) {
    const nextHeir = appendNpcLifeEvent(
      {
        ...heirNpc,
        spiritStones: heirNpc.spiritStones + estateStones,
        inheritedCount: (heirNpc.inheritedCount ?? 0) + 1,
        heirloomTechniqueIds: Array.from(
          new Set([...(heirNpc.heirloomTechniqueIds ?? []), ...heirloomTechs])
        ),
        heirToNpcIds: Array.from(new Set([...(heirNpc.heirToNpcIds ?? []), dead.id])),
        memories: [
          { day: world.day, text: `Kế thừa di sản của ${dead.name} (+${estateStones} linh thạch).` },
          ...heirNpc.memories,
        ].slice(0, 8),
      },
      {
        day: world.day,
        type: 'inheritance',
        summary: `Kế thừa di sản của ${dead.name} (+${estateStones} linh thạch${heirloomTechs.length > 0 ? `, ${heirloomTechs.length} bí pháp` : ''}).`,
        relatedNpcId: dead.id,
        relatedClanId: clan?.id,
      }
    );
    npcMap.set(heirNpc.id, nextHeir);
    summary = `${heirNpc.name} ${resolutionType === 'designated_heir' ? '(người được chỉ định)' : '(người kế thừa hợp pháp)'} tiếp nhận ${estateStones} linh thạch và truyền thừa từ ${dead.name}.`;
  } else if (clan && clan.status !== 'extinct') {
    resolutionType = 'clan_treasury';
    beneficiaryClanId = clan.id;
    const nextClan = appendClanHistory(
      {
        ...clan,
        treasury: clan.treasury + estateStones,
        heirloomTechniqueIds: Array.from(new Set([...clan.heirloomTechniqueIds, ...heirloomTechs])),
      },
      {
        day: world.day,
        type: 'succession',
        summary: `Di sản ${dead.name} (+${estateStones} linh thạch) được sung vào tộc khố.`,
        npcIds: [dead.id],
      }
    );
    world.clans![clan.id] = nextClan;
    summary = `Không có hậu duệ trực hệ; di sản ${dead.name} (${estateStones} linh thạch) nhập vào tộc khố ${clan.name}.`;
  } else if (faction && !faction.destroyed) {
    resolutionType = 'faction_treasury';
    beneficiaryFactionId = faction.id;
    world.factions![faction.id] = recomputeSimFactionPower({
      ...faction,
      resources: faction.resources + estateStones,
    });
    summary = `Di sản ${dead.name} (${estateStones} linh thạch) được thu hồi về bảo khố ${faction.name}.`;
  } else {
    resolutionType = 'dispute';
    summary = `Di sản của ${dead.name} (${estateStones} linh thạch) vô chủ, gây tranh đoạt và tin đồn khắp ${LOCATION_MAP[dead.locationId]?.name ?? 'giang hồ'}.`;
  }

  // Update clan headship if deceased was head
  if (clan) {
    world.clans![clan.id] = recomputeClanMetrics(world.clans![clan.id], npcMap);
  }

  const record: InheritanceRecord = {
    id: makeDeepId(world, 'inh'),
    day: world.day,
    deceasedNpcId: dead.id,
    deceasedName: dead.name,
    resolutionType,
    heirNpcId: heirNpc?.id,
    beneficiaryClanId,
    beneficiaryFactionId,
    transferredStones: estateStones,
    transferredTechniqueIds: heirloomTechs,
    summary,
  };

  world.inheritanceRecords = [record, ...(world.inheritanceRecords ?? [])].slice(0, MAX_GLOBAL_INHERITANCE_RECORDS);
  world.deepSimMeta = {
    ...world.deepSimMeta!,
    totalInheritances: (world.deepSimMeta?.totalInheritances ?? 0) + 1,
  };

  const evtRes = recordWorldEvent(
    world,
    logs,
    {
      id: evtId,
      kind: resolutionType === 'dispute' ? 'truyen_thua_tranh_chap' : 'gia_toc_thua_ke',
      title: resolutionType === 'dispute' ? `Di sản ${dead.name} gây tranh chấp` : `Thừa kế di sản ${dead.name}`,
      summary,
      startDay: world.day,
      locationId: dead.locationId,
      status: 'resolved',
      affectedNpcIds: heirNpc ? [dead.id, heirNpc.id] : [dead.id],
      affectedClanIds: clan ? [clan.id] : undefined,
      affectedFactionIds: beneficiaryFactionId ? [beneficiaryFactionId] : undefined,
      cause: dead.deathReason ?? 'Tu sĩ vẫn lạc',
      outcome: resolutionType,
      stateDeltaSummary: `Chuyển giao ${estateStones} linh thạch`,
      impactScore: resolutionType === 'dispute' ? 62 : 48,
      playerKnown: dead.locationId === world.locationId || Math.abs(dead.relation ?? 0) >= 20 || dead.realmIndex >= 3,
      importance: dead.realmIndex >= 3 || resolutionType === 'dispute' ? 'major' : 'normal',
    },
    'nhan_mach'
  );

  return {
    record,
    npcs: Array.from(npcMap.values()),
    world: evtRes.world,
    logs: evtRes.logs,
  };
}

// ---------------------------------------------------------------------------
// 5. SECT & FACTION SUCCESSION
// ---------------------------------------------------------------------------

export function triggerFactionSuccession(
  worldIn: WorldState,
  npcsIn: NpcState[],
  factionId: string,
  cause: string,
  logsIn: LogEntry[]
): { record: FactionSuccessionRecord | null; world: WorldState; npcs: NpcState[]; logs: LogEntry[] } {
  const factions = { ...(worldIn.factions ?? {}) };
  const fac = factions[factionId];
  if (!fac || fac.destroyed) {
    return { record: null, world: worldIn, npcs: npcsIn, logs: logsIn };
  }

  let world = ensureSimRngOnWorld({
    ...worldIn,
    factions,
    successionRecords: [...(worldIn.successionRecords ?? [])],
    deepSimMeta: worldIn.deepSimMeta ? { ...worldIn.deepSimMeta } : createDefaultDeepSimMeta(worldIn.day),
  });
  let logs = logsIn;
  const npcMap = new Map(npcsIn.map((n) => [n.id, n]));

  const prevLeaderName = fac.leaderName;
  const prevLeaderNpcId = fac.leaderNpcId;
  const inWar = (world.wars ?? []).some(
    (w) => (w.status === 'preparing' || w.status === 'active') && (w.attackerId === factionId || w.defenderId === factionId)
  );

  const candidates = Array.from(npcMap.values())
    .filter(
      (n) =>
        n.alive &&
        n.id !== prevLeaderNpcId &&
        (n.factionId === factionId ||
          n.faction.toLowerCase() === fac.name.toLowerCase() ||
          (fac.linkedClanIds ?? []).includes(n.clanId ?? ''))
    )
    .map((n) => {
      const designatedBonus = n.id === fac.heirNpcId ? 650 : 0;
      const elderBonus = (fac.elderNpcIds ?? []).includes(n.id) ? 280 : 0;
      const score =
        n.powerScore +
        (n.reputation ?? 0) * 1.8 +
        (n.merit ?? 0) * 1.2 +
        designatedBonus +
        elderBonus;
      return { npc: n, score };
    })
    .sort((a, b) => b.score - a.score);

  const prevStability = fac.successionStability ?? 75;
  const prevTension = fac.internalTension ?? 18;
  let mode: FactionSuccessionMode = 'elected';
  let newLeader: NpcState | undefined;
  let nextStability = prevStability;
  let nextTension = prevTension;
  let manpowerDelta = 0;
  let resourceDelta = 0;
  let summary = '';

  if (candidates.length === 0) {
    // No living notable candidate left inside faction
    if (inWar && fac.manpower <= 15) {
      mode = 'collapsed';
      nextStability = 0;
      nextTension = 100;
      summary = `${fac.name} mất ${prevLeaderName} giữa chiến loạn, không còn người kế vị và rơi vào tan rã.`;
      factions[factionId] = {
        ...fac,
        destroyed: true,
        destroyedDay: world.day,
        destroyedReason: summary,
        territories: [],
        manpower: 0,
        power: 0,
        successionStability: 0,
        internalTension: 100,
      };
    } else {
      mode = 'weakened';
      nextStability = Math.max(15, prevStability - 32);
      nextTension = Math.min(92, prevTension + 28);
      manpowerDelta = -Math.min(fac.manpower - 1, 6);
      summary = `${fac.name} thiếu người kế vị sau khi ${prevLeaderName} rời vị, trưởng lão tạm nhiếp chính nhưng thế lực suy yếu.`;
      factions[factionId] = recomputeSimFactionPower({
        ...fac,
        leaderName: `Hội Đồng Trưởng Lão ${fac.name}`,
        leaderNpcId: undefined,
        heirNpcId: undefined,
        manpower: Math.max(1, fac.manpower + manpowerDelta),
        successionStability: nextStability,
        internalTension: nextTension,
        lastSuccessionDay: world.day,
      });
    }
  } else {
    const top = candidates[0];
    const second = candidates[1];
    const closeRace = second && second.score >= top.score * 0.85;

    if (top.npc.id === fac.heirNpcId && !closeRace) {
      mode = 'designated';
      newLeader = top.npc;
      nextStability = clamp(prevStability + 4, 45, 95);
      nextTension = Math.max(5, prevTension - 8);
      summary = `${top.npc.name} kế vị ${fac.name} theo di mệnh của ${prevLeaderName}, nội bộ ổn định.`;
    } else if (closeRace && (inWar || prevTension >= 45 || nextWorldRandom(world) < 0.35)) {
      if (prevTension >= 70 && fac.manpower >= 24 && nextWorldRandom(world) < 0.3) {
        mode = 'schism';
        newLeader = top.npc;
        manpowerDelta = -Math.max(4, Math.floor(fac.manpower * 0.22));
        resourceDelta = -Math.max(80, Math.floor(fac.resources * 0.18));
        nextStability = Math.max(18, prevStability - 38);
        nextTension = Math.min(95, prevTension + 25);
        summary = `${fac.name} xảy ra nội loạn kế vị giữa ${top.npc.name} và ${second.npc.name}! ${top.npc.name} giữ ngôi nhưng tông môn tổn hao nguyên khí.`;
      } else {
        mode = 'contested';
        newLeader = top.npc;
        nextStability = Math.max(28, prevStability - 20);
        nextTension = Math.min(85, prevTension + 16);
        manpowerDelta = -Math.min(fac.manpower - 1, 3);
        summary = `Sau tranh chấp khốc liệt với ${second.npc.name}, ${top.npc.name} chính thức tiếp quản ${fac.name}.`;
      }
    } else if (fac.elderNpcIds?.length && top.npc.id !== fac.heirNpcId && nextWorldRandom(world) < 0.3) {
      mode = 'elder_intervention';
      newLeader = top.npc;
      nextStability = clamp(prevStability - 6, 35, 85);
      nextTension = clamp(prevTension + 8, 10, 75);
      summary = `Hội đồng trưởng lão can thiệp, suy cử ${top.npc.name} lên nắm quyền tại ${fac.name}.`;
    } else {
      mode = 'elected';
      newLeader = top.npc;
      nextStability = clamp(prevStability - 4, 40, 88);
      nextTension = clamp(prevTension + 4, 8, 70);
      summary = `${top.npc.name} được chúng tu sĩ suy tôn làm tân chưởng môn của ${fac.name}.`;
    }

    const nextHeir = candidates.find((c) => c.npc.id !== newLeader?.id)?.npc;
    factions[factionId] = recomputeSimFactionPower({
      ...fac,
      leaderName: newLeader.name,
      leaderNpcId: newLeader.id,
      heirNpcId: nextHeir?.id,
      manpower: Math.max(1, fac.manpower + manpowerDelta),
      resources: Math.max(0, fac.resources + resourceDelta),
      successionStability: nextStability,
      internalTension: nextTension,
      lastSuccessionDay: world.day,
    });

    npcMap.set(
      newLeader.id,
      appendNpcLifeEvent(
        {
          ...newLeader,
          factionId,
          factionRole: 'leader',
          reputation: (newLeader.reputation ?? 0) + 80,
          title: `Chưởng quản ${fac.name}`,
        },
        {
          day: world.day,
          type: 'succession',
          summary: `Kế vị ${fac.name} (${mode}).`,
          relatedFactionId: factionId,
        }
      )
    );
    if (nextHeir) {
      npcMap.set(nextHeir.id, { ...npcMap.get(nextHeir.id)!, factionId, factionRole: 'heir' });
    }
  }

  const record: FactionSuccessionRecord = {
    id: makeDeepId(world, 'suc'),
    day: world.day,
    factionId,
    factionName: fac.name,
    previousLeaderName: prevLeaderName,
    previousLeaderNpcId: prevLeaderNpcId,
    newLeaderName: newLeader?.name,
    newLeaderNpcId: newLeader?.id,
    cause,
    mode,
    stabilityAfter: nextStability,
    summary,
  };

  if (!factions[factionId].destroyed) {
    factions[factionId] = {
      ...factions[factionId],
      leadershipHistory: [record, ...(factions[factionId].leadershipHistory ?? [])].slice(0, 20),
    };
  }

  world.factions = factions;
  world.successionRecords = [record, ...(world.successionRecords ?? [])].slice(0, MAX_GLOBAL_SUCCESSION_RECORDS);
  world.deepSimMeta = {
    ...world.deepSimMeta!,
    totalSuccessions: (world.deepSimMeta?.totalSuccessions ?? 0) + 1,
  };

  const evtRes = recordWorldEvent(
    world,
    logs,
    {
      id: `evt_succ_${factionId}_${world.day}_${record.id}`,
      kind: mode === 'schism' || mode === 'contested' ? 'the_luc_noi_loan' : 'the_luc_ke_vi',
      title: mode === 'schism' ? `${fac.name} nội loạn kế vị` : `${fac.name} đổi chủ kế vị`,
      summary,
      startDay: world.day,
      locationId: fac.territories[0],
      status: 'resolved',
      affectedFactionIds: [factionId],
      affectedNpcIds: [prevLeaderNpcId, newLeader?.id].filter((x): x is string => Boolean(x)),
      cause,
      outcome: mode,
      stateDeltaSummary: `Ổn định: ${prevStability}% → ${nextStability}%${manpowerDelta !== 0 ? `, Nhân lực ${manpowerDelta}` : ''}`,
      impactScore: mode === 'schism' || mode === 'collapsed' ? 88 : 68,
      playerKnown: true,
      importance: mode === 'schism' || mode === 'collapsed' ? 'critical' : 'major',
    },
    'tong_mon'
  );

  return {
    record,
    world: evtRes.world,
    npcs: Array.from(npcMap.values()),
    logs: evtRes.logs,
  };
}

// ---------------------------------------------------------------------------
// 6. CLAN LIFECYCLE (THRIVING / WEAKENING / SPLITTING / MIGRATING / MERGING / EXTINCT)
// ---------------------------------------------------------------------------

export function restoreExtinctClan(
  clanId: string,
  restorerNpcId: string,
  worldIn: WorldState,
  npcsIn: NpcState[],
  logsIn: LogEntry[]
): { ok: boolean; world: WorldState; npcs: NpcState[]; logs: LogEntry[]; message: string } {
  const clans = { ...(worldIn.clans ?? {}) };
  const clan = clans[clanId];
  if (!clan || clan.status !== 'extinct') {
    return { ok: false, world: worldIn, npcs: npcsIn, logs: logsIn, message: 'Chỉ có thể phục hưng gia tộc đã tuyệt tự.' };
  }
  const npcMap = new Map(npcsIn.map((n) => [n.id, n]));
  const restorer = npcMap.get(restorerNpcId);
  if (!restorer || !restorer.alive) {
    return { ok: false, world: worldIn, npcs: npcsIn, logs: logsIn, message: 'Người phục hưng phải còn sống.' };
  }

  npcMap.set(restorer.id, appendNpcLifeEvent({
    ...restorer,
    clanId: clan.id,
    faction: clan.name,
    lineageType: restorer.lineageType ?? 'blood',
  }, {
    day: worldIn.day,
    type: 'clan_event',
    summary: `Phục hưng ${clan.name}!`,
    relatedClanId: clan.id,
  }));

  const restoredClan = recomputeClanMetrics(
    appendClanHistory(
      {
        ...clan,
        status: 'restored',
        extinctDay: undefined,
        extinctReason: undefined,
        memberIds: [restorer.id],
        headNpcId: restorer.id,
        unity: 72,
        prestige: Math.max(80, Math.round(clan.prestige * 0.4)),
      },
      {
        day: worldIn.day,
        type: 'restored',
        summary: `${restorer.name} giương lại cờ hiệu, phục hưng ${clan.name}!`,
        npcIds: [restorer.id],
      }
    ),
    npcMap
  );
  clans[clan.id] = restoredClan;

  const evtRes = recordWorldEvent(
    { ...worldIn, clans },
    logsIn,
    {
      id: `evt_clan_restore_${clan.id}_d${worldIn.day}`,
      kind: 'gia_toc_phuc_hung',
      title: `${clan.name} phục hưng`,
      summary: `${restorer.name} đã tái lập huyết mạch và phục hưng ${clan.name}.`,
      startDay: worldIn.day,
      locationId: clan.hqLocationId,
      status: 'resolved',
      affectedClanIds: [clan.id],
      affectedNpcIds: [restorer.id],
      cause: 'Hậu duệ/người kế thừa tái lập cơ nghiệp',
      outcome: 'restored',
      impactScore: 76,
      playerKnown: true,
      importance: 'major',
    },
    'the_gioi'
  );

  return {
    ok: true,
    world: evtRes.world,
    npcs: Array.from(npcMap.values()),
    logs: evtRes.logs,
    message: `${clan.name} đã được phục hưng dưới sự dẫn dắt của ${restorer.name}.`,
  };
}

export function tickClanLifecycleStep(
  clanId: string,
  worldIn: WorldState,
  npcsIn: NpcState[],
  logsIn: LogEntry[]
): { world: WorldState; npcs: NpcState[]; logs: LogEntry[] } {
  let world = ensureSimRngOnWorld({
    ...worldIn,
    clans: { ...(worldIn.clans ?? {}) },
    deepSimMeta: worldIn.deepSimMeta ? { ...worldIn.deepSimMeta } : createDefaultDeepSimMeta(worldIn.day),
  });
  let logs = logsIn;
  const clan0 = world.clans![clanId];
  if (!clan0 || clan0.status === 'extinct') {
    // Extinct clans NEVER auto-revive
    return { world, npcs: npcsIn, logs };
  }

  let npcs = npcsIn;
  const npcMap = new Map(npcs.map((n) => [n.id, n]));
  let clan = recomputeClanMetrics(clan0, npcMap);
  clan.lastLifecycleDay = world.day;

  // 1. Extinct if zero living members remain
  if (clan.memberIds.length === 0) {
    clan = appendClanHistory(
      {
        ...clan,
        status: 'extinct',
        extinctDay: world.day,
        extinctReason: 'Tất cả thành viên đã vẫn lạc hoặc tọa hóa.',
        unity: 0,
      },
      {
        day: world.day,
        type: 'extinct',
        summary: `${clan.name} chính thức tuyệt tự khỏi lịch sử tu chân giới.`,
      }
    );
    world.clans![clan.id] = clan;
    world.deepSimMeta = {
      ...world.deepSimMeta!,
      totalClansExtinct: (world.deepSimMeta?.totalClansExtinct ?? 0) + 1,
    };
    const evtRes = recordWorldEvent(
      world,
      logs,
      {
        id: `evt_clan_extinct_${clan.id}`,
        kind: 'gia_toc_tuyet_tu',
        title: `${clan.name} tuyệt tự`,
        summary: `${clan.name} không còn hậu duệ sống sót và đã lụi tàn.`,
        startDay: world.day,
        locationId: clan.hqLocationId,
        status: 'resolved',
        affectedClanIds: [clan.id],
        cause: 'Không còn thành viên còn sống',
        outcome: 'extinct',
        impactScore: 80,
        playerKnown: true,
        importance: 'critical',
      },
      'the_gioi'
    );
    return { world: evtRes.world, npcs, logs: evtRes.logs };
  }

  // 2. Treasury & unity drift
  const living = clan.memberIds.map((id) => npcMap.get(id)!).filter(Boolean);
  const netTreasury = Math.round(living.length * 14 + (clan.territories.length * 35) - (living.length > 10 ? 45 : 15));
  clan.treasury = Math.max(0, clan.treasury + netTreasury);
  if (clan.treasury < 150) clan.unity = clamp(clan.unity - 6, 5, 100);
  else if (clan.treasury > 1500) clan.unity = clamp(clan.unity + 2, 5, 100);

  // 3. Determine thriving / stable / weakening status
  let nextStatus: ClanStatus = clan.status === 'restored' ? 'restored' : 'stable';
  if (living.length <= 1 || clan.treasury < 100 || clan.unity < 32) nextStatus = 'weakening';
  else if (living.length >= 4 && clan.treasury >= 1200 && clan.unity >= 65) nextStatus = 'thriving';
  clan.status = nextStatus;

  // 4. Periodic multi-generation birth if cooldown passed & clan has room
  if (
    living.length < MAX_CLAN_LIVING_MEMBERS - 1 &&
    world.day >= (clan.birthCooldownUntilDay ?? 0) &&
    clan.treasury >= 180 &&
    nextWorldRandom(world) < (nextStatus === 'thriving' ? 0.52 : 0.25)
  ) {
    const parents = [...living].sort((a, b) => (b.generation ?? 1) - (a.generation ?? 1));
    const father = parents.find((p) => p.gender === 'Nam') ?? parents[0];
    const mother = parents.find((p) => p.id !== father.id && p.gender === 'Nữ');
    const birthRes = createClanChild(clan, world, Array.from(npcMap.values()), {
      fatherId: father?.id,
      motherId: mother?.id,
    });
    if (birthRes.child) {
      clan = birthRes.clan;
      world = birthRes.world;
      npcs = birthRes.npcs;
      for (const n of npcs) npcMap.set(n.id, n);
    }
  }

  // 5. Split clan into a branch clan when large and low unity
  if (
    living.length >= 8 &&
    clan.unity <= 42 &&
    !clan.parentClanId &&
    Object.keys(world.clans!).length < MAX_TOTAL_CLANS &&
    nextWorldRandom(world) < 0.28
  ) {
    const branchSuffix = BRANCH_SUFFIXES[nextWorldInt(world, 0, BRANCH_SUFFIXES.length - 1)];
    const branchId = `${clan.id}_br_${world.day}`;
    if (!world.clans![branchId]) {
      const splitCount = Math.max(2, Math.floor(living.length * 0.35));
      const leaving = living.filter((m) => m.id !== clan.headNpcId).slice(-splitCount);
      const leavingIds = new Set(leaving.map((m) => m.id));
      const branchHead = leaving[0];

      const branchClan: ClanState = {
        id: branchId,
        name: `${clan.name} · ${branchSuffix}`,
        continentId: clan.continentId,
        hqLocationId: clan.hqLocationId,
        status: 'stable',
        foundedDay: world.day,
        founderNpcId: branchHead.id,
        headNpcId: branchHead.id,
        memberIds: leaving.map((m) => m.id),
        deceasedMemberIds: [],
        branchNames: [branchSuffix],
        parentClanId: clan.id,
        affiliatedSectId: clan.affiliatedSectId,
        sectRelation: 'independent',
        territories: [],
        treasury: Math.floor(clan.treasury * 0.3),
        prestige: Math.max(60, Math.floor(clan.prestige * 0.35)),
        unity: 68,
        heirloomTechniqueIds: [...clan.heirloomTechniqueIds],
        bloodlineTrait: clan.bloodlineTrait,
        avgAptitude: clan.avgAptitude,
        maxGeneration: clan.maxGeneration,
        history: [
          {
            day: world.day,
            type: 'split',
            summary: `Phân tách từ ${clan.name} do nội bộ bất hòa.`,
            npcIds: leaving.map((m) => m.id),
          },
        ],
      };

      for (const m of leaving) {
        npcMap.set(m.id, { ...m, clanId: branchId, branchName: branchSuffix, faction: branchClan.name });
      }
      clan = appendClanHistory(
        {
          ...clan,
          status: 'splitting',
          memberIds: clan.memberIds.filter((id) => !leavingIds.has(id)),
          treasury: Math.max(0, clan.treasury - branchClan.treasury),
          childClanIds: Array.from(new Set([...(clan.childClanIds ?? []), branchId])),
          unity: clamp(clan.unity + 12, 10, 100),
        },
        {
          day: world.day,
          type: 'split',
          summary: `${leaving.length} tộc nhân tách ra lập ${branchClan.name}.`,
          npcIds: leaving.map((m) => m.id),
        }
      );

      world.clans![branchId] = recomputeClanMetrics(branchClan, npcMap);
      world.clans![clan.id] = recomputeClanMetrics(clan, npcMap);
      world.deepSimMeta = {
        ...world.deepSimMeta!,
        totalClansSplit: (world.deepSimMeta?.totalClansSplit ?? 0) + 1,
      };
      const evtRes = recordWorldEvent(
        world,
        logs,
        {
          id: `evt_clan_split_${branchId}`,
          kind: 'gia_toc_chia_nhanh',
          title: `${clan.name} chia nhánh`,
          summary: `${branchClan.name} tách ra từ ${clan.name} (${leaving.length} thành viên).`,
          startDay: world.day,
          locationId: clan.hqLocationId,
          status: 'resolved',
          affectedClanIds: [clan.id, branchId],
          cause: 'Đoàn kết nội bộ suy giảm',
          outcome: 'split',
          impactScore: 70,
          playerKnown: true,
          importance: 'major',
        },
        'the_gioi'
      );
      return { world: evtRes.world, npcs: Array.from(npcMap.values()), logs: evtRes.logs };
    }
  }

  world.clans![clan.id] = clan;
  return { world, npcs: Array.from(npcMap.values()), logs };
}

// ---------------------------------------------------------------------------
// 7. WAR IMPACT & ADAPTIVE STORY BRIDGE
// ---------------------------------------------------------------------------

export function processWarImpactOnLivingWorld(
  worldIn: WorldState,
  npcsIn: NpcState[],
  war: FactionWarState,
  logsIn: LogEntry[]
): { world: WorldState; npcs: NpcState[]; logs: LogEntry[] } {
  const evtId = `evt_war_imp_${war.id}_${war.status}`;
  if (hasProcessedWorldEventId(worldIn.processedEventIds, evtId)) {
    return { world: worldIn, npcs: npcsIn, logs: logsIn };
  }

  let world = ensureSimRngOnWorld({
    ...worldIn,
    factions: worldIn.factions ? { ...worldIn.factions } : {},
    clans: worldIn.clans ? { ...worldIn.clans } : {},
  });
  let logs = logsIn;
  const npcMap = new Map(npcsIn.map((n) => [n.id, n]));
  const involved = [war.attackerId, war.defenderId];

  // Injure or fell exposed combatants belonging to involved factions
  for (const facId of involved) {
    const fac = world.factions![facId];
    if (!fac) continue;
    const isLoser = war.status === 'ended' && war.winnerId && war.winnerId !== facId;
    const members = Array.from(npcMap.values()).filter(
      (n) => n.alive && (n.factionId === facId || n.faction.toLowerCase() === fac.name.toLowerCase())
    );
    for (const m of members.slice(0, 3)) {
      const dmgRoll = nextWorldRandom(world);
      if (isLoser && dmgRoll < 0.28) {
        const injured = appendNpcLifeEvent(
          {
            ...m,
            injuryLevel: Math.min(3, (m.injuryLevel ?? 0) + 1),
            injuryDaysLeft: (m.injuryDaysLeft ?? 0) + nextWorldInt(world, 25, 60),
          },
          {
            day: world.day,
            type: 'war',
            summary: `Trọng thương trong chiến tranh tại ${LOCATION_MAP[war.targetLocationId]?.name ?? war.targetLocationId}.`,
            relatedFactionId: facId,
          }
        );
        npcMap.set(m.id, injured);
      }
    }

    // Check if leader died during/before this war end -> trigger succession
    if (!fac.destroyed && fac.leaderNpcId && npcMap.get(fac.leaderNpcId)?.alive === false) {
      const succRes = triggerFactionSuccession(
        world,
        Array.from(npcMap.values()),
        facId,
        `Chưởng quản vẫn lạc trong chiến sự ${war.cause}`,
        logs
      );
      world = succRes.world;
      logs = succRes.logs;
      for (const n of succRes.npcs) npcMap.set(n.id, n);
    }

    // Impact linked clans
    for (const cid of fac.linkedClanIds ?? []) {
      const c = world.clans![cid];
      if (!c || c.status === 'extinct') continue;
      if (isLoser) {
        world.clans![cid] = appendClanHistory(
          {
            ...c,
            treasury: Math.max(0, Math.round(c.treasury * 0.85)),
            unity: clamp(c.unity - 6, 10, 100),
          },
          {
            day: world.day,
            type: 'war',
            summary: `Liên lụy do thất trận cùng ${fac.name}.`,
          }
        );
      }
    }
  }

  world = {
    ...world,
    processedEventIds: [evtId, ...(world.processedEventIds ?? [])],
  };

  return { world, npcs: Array.from(npcMap.values()), logs };
}

/**
 * Finds the best living successor for a dead NPC so quests/stories adapt cleanly
 * without ever reviving the deceased NPC.
 */
export function findLivingSuccessorForNpc(
  deadNpcId: string,
  npcs: NpcState[],
  world: WorldState
): NpcState | null {
  const npcMap = new Map(npcs.map((n) => [n.id, n]));
  const dead = npcMap.get(deadNpcId);
  if (!dead) return null;

  if (dead.designatedHeirId) {
    const h = npcMap.get(dead.designatedHeirId);
    if (h?.alive) return h;
  }

  for (const cid of dead.childIds ?? []) {
    const child = npcMap.get(cid);
    if (child?.alive) return child;
  }

  if (dead.clanId) {
    const clan = world.clans?.[dead.clanId];
    if (clan && clan.status !== 'extinct') {
      if (clan.headNpcId && npcMap.get(clan.headNpcId)?.alive) return npcMap.get(clan.headNpcId)!;
      if (clan.designatedHeirId && npcMap.get(clan.designatedHeirId)?.alive) {
        return npcMap.get(clan.designatedHeirId)!;
      }
    }
  }

  const facId = dead.factionId ?? (world.factions ? findFactionIdByName(world.factions, dead.faction) : undefined);
  const fac = facId ? world.factions?.[facId] : undefined;
  if (fac && !fac.destroyed) {
    if (fac.leaderNpcId && npcMap.get(fac.leaderNpcId)?.alive) return npcMap.get(fac.leaderNpcId)!;
    if (fac.heirNpcId && npcMap.get(fac.heirNpcId)?.alive) return npcMap.get(fac.heirNpcId)!;
  }

  return null;
}

// ---------------------------------------------------------------------------
// 8. PRIORITY EVENT QUEUE & MAIN DAILY TICK (CALLED FROM advanceTime())
// ---------------------------------------------------------------------------

function enqueueUniqueEvent(
  meta: DeepLivingWorldMeta,
  event: PendingWorldSimEvent
): DeepLivingWorldMeta {
  if (meta.eventQueue.some((e) => e.id === event.id)) return meta;
  const nextQueue = [...meta.eventQueue, event]
    .sort((a, b) => b.priority - a.priority || a.day - b.day)
    .slice(0, MAX_EVENT_QUEUE_SIZE);
  return { ...meta, eventQueue: nextQueue };
}

function processDeepSimEventQueue(
  worldIn: WorldState,
  npcsIn: NpcState[],
  logsIn: LogEntry[]
): { world: WorldState; npcs: NpcState[]; logs: LogEntry[] } {
  let world = worldIn;
  let npcs = npcsIn;
  let logs = logsIn;
  const meta = world.deepSimMeta;
  if (!meta || meta.eventQueue.length === 0) {
    return { world, npcs, logs };
  }

  // Bounded queue budget per day keeps ticks fast even during 100-year seclusion
  const batch = meta.eventQueue.slice(0, 12);
  const remaining = meta.eventQueue.slice(12);
  world = { ...world, deepSimMeta: { ...meta, eventQueue: remaining } };

  for (const ev of batch) {
    if (hasProcessedWorldEventId(world.processedEventIds, ev.id)) continue;

    if (ev.kind === 'inheritance' && ev.npcId) {
      const res = resolveNpcInheritance(ev.npcId, npcs, world, logs);
      world = res.world;
      npcs = res.npcs;
      logs = res.logs;
    } else if (ev.kind === 'succession' && ev.factionId) {
      const res = triggerFactionSuccession(world, npcs, ev.factionId, ev.reason ?? 'Biến cố quyền lực', logs);
      world = res.world;
      npcs = res.npcs;
      logs = res.logs;
    } else if (ev.kind === 'clan_lifecycle' && ev.clanId) {
      const res = tickClanLifecycleStep(ev.clanId, world, npcs, logs);
      world = res.world;
      npcs = res.npcs;
      logs = res.logs;
    } else if (ev.kind === 'war_impact' && ev.warId) {
      const war = (world.wars ?? []).find((w) => w.id === ev.warId);
      if (war) {
        const res = processWarImpactOnLivingWorld(world, npcs, war, logs);
        world = res.world;
        npcs = res.npcs;
        logs = res.logs;
      }
    }
  }

  return { world, npcs, logs };
}

/**
 * Main Stage 11.5 daily simulation entry point invoked exclusively from advanceTimeSingleDay().
 * Strictly deterministic via `world.simRngState` so 1x36000d === 10x3600d identically.
 */
export function tickDeepLivingWorldDay(
  player: PlayerState,
  worldIn: WorldState,
  npcsIn: NpcState[],
  logsIn: LogEntry[],
  yearsPassed: number
): { world: WorldState; npcs: NpcState[]; logs: LogEntry[] } {
  let world = ensureSimRngOnWorld({ ...worldIn });
  let npcs = npcsIn;
  let logs = logsIn;

  // Initialize Stage 11.5 structures idempotently on first tick
  if (!world.deepSimMeta?.initialized) {
    const boot = bootstrapInitialClansAndLeadership(world, npcs);
    world = boot.world;
    npcs = boot.npcs;
  }

  let meta: DeepLivingWorldMeta = {
    ...(world.deepSimMeta ?? createDefaultDeepSimMeta(world.day)),
    eventQueue: [...(world.deepSimMeta?.eventQueue ?? [])],
  };

  // Detect newly dead NPCs & queue atomic inheritance + faction succession (O(N), zero alloc on quiet days)
  let nextNpcsArr: NpcState[] | null = null;
  let npcMapCache: Map<string, NpcState> | null = null;
  const ensureNpcMap = (): Map<string, NpcState> => {
    if (!npcMapCache) {
      npcMapCache = new Map((nextNpcsArr ?? npcs).map((n) => [n.id, n]));
    }
    return npcMapCache;
  };
  const setNpc = (idx: number, updated: NpcState) => {
    if (!nextNpcsArr) nextNpcsArr = [...npcs];
    nextNpcsArr[idx] = updated;
    if (npcMapCache) npcMapCache.set(updated.id, updated);
  };

  for (let i = 0; i < npcs.length; i += 1) {
    const n = npcs[i];
    if (!n.alive) {
      if (n.lifeStage === 'deceased' && n.simTier === 'C') continue;
      if (!hasProcessedWorldEventId(world.processedEventIds, `evt_inherit_${n.id}`)) {
        setNpc(
          i,
          appendNpcLifeEvent(
            { ...n, lifeStage: 'deceased', simTier: 'C', tierUpdatedDay: world.day },
            {
              day: world.day,
              type: 'death',
              summary: n.deathReason ?? 'Đã vẫn lạc.',
              locationId: n.locationId,
              relatedClanId: n.clanId,
            }
          )
        );
        meta.totalDeaths += 1;
        meta = enqueueUniqueEvent(meta, {
          id: `q_inh_${n.id}`,
          priority: 100,
          day: world.day,
          kind: 'inheritance',
          npcId: n.id,
          reason: n.deathReason,
        });
      }
    }
  }

  // Check faction leaders who died or became missing -> queue succession
  for (const [fid, fac] of Object.entries(world.factions ?? {})) {
    if (fac.destroyed || !fac.leaderNpcId) continue;
    const leader = ensureNpcMap().get(fac.leaderNpcId);
    if (leader && !leader.alive) {
      meta = enqueueUniqueEvent(meta, {
        id: `q_succ_${fid}_${leader.id}`,
        priority: 95,
        day: world.day,
        kind: 'succession',
        factionId: fid,
        npcId: leader.id,
        reason: `${leader.name} (${leader.deathReason ?? 'đã vẫn lạc'})`,
      });
    }
  }

  // Check newly ended wars -> queue war impact
  for (const w of world.wars ?? []) {
    if (w.status === 'ended' && w.endDay === world.day) {
      meta = enqueueUniqueEvent(meta, {
        id: `q_war_${w.id}`,
        priority: 85,
        day: world.day,
        kind: 'war_impact',
        warId: w.id,
      });
    }
  }

  // Re-evaluate NPC simulation tiers periodically (every 30 days)
  const shouldAuditTiers = world.day - (meta.lastTierAuditDay ?? 0) >= 30;
  let tierSBudget = MAX_TIER_S_DAILY_UPDATES;
  const runTierA = world.day % 10 === 0;
  const runTierB = world.day % 30 === 0;
  const runTierC = yearsPassed > 0;

  for (let i = 0; i < npcs.length; i += 1) {
    const rawNpc = (nextNpcsArr ?? npcs)[i];
    if (!rawNpc.alive) continue;
    let npc = ensureDeepNpcFields(rawNpc, world.day, world, player);
    let mutated = npc !== rawNpc;

    if (shouldAuditTiers) {
      const nextTier = classifyNpcSimTier(npc, player, world);
      if (nextTier !== npc.simTier) {
        npc = { ...npc, simTier: nextTier, tierUpdatedDay: world.day };
        mutated = true;
      }
    }

    const tier = npc.simTier ?? 'B';
    const shouldProcess =
      (tier === 'S' && tierSBudget > 0) ||
      (tier === 'A' && runTierA) ||
      (tier === 'B' && runTierB) ||
      (tier === 'C' && runTierC);

    if (shouldProcess) {
      if (tier === 'S') tierSBudget -= 1;

      // Injury recovery
      if ((npc.injuryDaysLeft ?? 0) > 0) {
        const dec = tier === 'S' ? 1 : tier === 'A' ? 10 : tier === 'B' ? 30 : 360;
        const left = Math.max(0, (npc.injuryDaysLeft ?? 0) - dec);
        if (left === 0) {
          npc = appendNpcLifeEvent(
            { ...npc, injuryDaysLeft: 0, injuryLevel: 0 },
            { day: world.day, type: 'recovery', summary: 'Thương thế đã bình phục hoàn toàn.' }
          );
        } else {
          npc = { ...npc, injuryDaysLeft: left };
        }
        mutated = true;
      }

      // Track bottleneck pressure & update life stage / goal only when changed
      const reqExp = getUnifiedExpRequired(npc.realmIndex, npc.stage);
      const nextLifeStage = computeNpcLifeStage(npc);
      const nextBottleneck =
        npc.exp >= reqExp
          ? (npc.bottleneckDays ?? 0) + (tier === 'S' ? 1 : tier === 'A' ? 10 : 30)
          : 0;
      const needsGoalRefresh = nextLifeStage !== npc.lifeStage || (npc.goals?.length ?? 0) === 0;
      if (needsGoalRefresh || nextLifeStage !== npc.lifeStage || nextBottleneck !== (npc.bottleneckDays ?? 0)) {
        let nextGoals = npc.goals ?? [];
        if (needsGoalRefresh) {
          const pool = NPC_GOALS_BY_STAGE[nextLifeStage] ?? NPC_GOALS_BY_STAGE.prime;
          nextGoals = [pool[nextWorldInt(world, 0, pool.length - 1)]];
        }
        npc = {
          ...npc,
          lifeStage: nextLifeStage,
          bottleneckDays: nextBottleneck,
          goals: nextGoals,
        };
        mutated = true;
      }
    }

    if (mutated) setNpc(i, npc);
  }

  if (shouldAuditTiers) meta.lastTierAuditDay = world.day;
  if (nextNpcsArr) npcs = nextNpcsArr;

  // Enqueue clan lifecycle ticks on a deterministic 180-day / yearly cadence
  if (world.day % 180 === 0 || yearsPassed > 0) {
    for (const cid of Object.keys(world.clans ?? {})) {
      if (world.clans![cid].status !== 'extinct') {
        meta = enqueueUniqueEvent(meta, {
          id: `q_clan_${cid}_d${world.day}`,
          priority: 50,
          day: world.day,
          kind: 'clan_lifecycle',
          clanId: cid,
        });
      }
    }
  }

  // Yearly aggregate update for Non-Sect Factions (19 factions stay alive)
  if (yearsPassed > 0 && world.nonSectFactions) {
    const npcLookup = ensureNpcMap();
    const nextNonSect: Record<string, NonSectFactionLiveState> = { ...world.nonSectFactions };
    for (const [id, nf] of Object.entries(nextNonSect)) {
      if (nf.status === 'collapsed') continue;
      const linkedClan = nf.linkedClanId ? world.clans?.[nf.linkedClanId] : undefined;
      if (linkedClan?.status === 'extinct') {
        nextNonSect[id] = {
          ...nf,
          status: 'collapsed',
          power: 0,
          lastUpdatedDay: world.day,
          history: [{ day: world.day, summary: `Liên hệ gia tộc ${linkedClan.name} đã tuyệt tự.` }, ...nf.history].slice(0, 12),
        };
      } else {
        const resDelta = nf.kind === 'thuong_hoi' ? 120 : nf.kind === 'thanh_chu_phu' ? 90 : 60;
        const headNpc = linkedClan?.headNpcId ? npcLookup.get(linkedClan.headNpcId) : undefined;
        nextNonSect[id] = {
          ...nf,
          leaderName: headNpc?.name ?? nf.leaderName,
          leaderNpcId: linkedClan?.headNpcId ?? nf.leaderNpcId,
          status: linkedClan?.status === 'weakening' ? 'weakening' : nf.status,
          resources: nf.resources + resDelta,
          power: nf.power + Math.round(resDelta * 0.25),
          lastUpdatedDay: world.day,
        };
      }
    }
    world = { ...world, nonSectFactions: nextNonSect };
    meta.lastAggregateYear = Math.floor((world.day - 1) / 360);
  }

  meta.lastProcessedDay = world.day;
  meta.batchCheckpointDay = world.day;
  world = { ...world, deepSimMeta: meta };

  // Process bounded priority event queue
  return processDeepSimEventQueue(world, npcs, logs);
}

// ---------------------------------------------------------------------------
// 9. SAVE v5 BACKWARD-COMPATIBLE NORMALIZATION (ZERO FAKE FAMILIES)
// ---------------------------------------------------------------------------

/**
 * Normalizes optional Stage 11.5 fields on save load without fabricating fake families
 * for legacy NPCs and without modifying any existing IDs, death states, relations, or RNG state.
 */
export function normalizeDeepLivingWorldState(
  worldIn: WorldState,
  npcsIn: NpcState[]
): { world: WorldState; npcs: NpcState[] } {
  const npcs = npcsIn.map((n) => ensureDeepNpcFields(n, worldIn.day, worldIn));
  const world: WorldState = {
    ...worldIn,
    clans: worldIn.clans ? { ...worldIn.clans } : undefined,
    inheritanceRecords: Array.isArray(worldIn.inheritanceRecords)
      ? worldIn.inheritanceRecords.slice(0, MAX_GLOBAL_INHERITANCE_RECORDS)
      : undefined,
    successionRecords: Array.isArray(worldIn.successionRecords)
      ? worldIn.successionRecords.slice(0, MAX_GLOBAL_SUCCESSION_RECORDS)
      : undefined,
    nonSectFactions: worldIn.nonSectFactions ? { ...worldIn.nonSectFactions } : undefined,
    deepSimMeta: worldIn.deepSimMeta
      ? {
          ...worldIn.deepSimMeta,
          eventQueue: Array.isArray(worldIn.deepSimMeta.eventQueue)
            ? worldIn.deepSimMeta.eventQueue.slice(0, MAX_EVENT_QUEUE_SIZE)
            : [],
        }
      : undefined,
  };
  return { world, npcs };
}

export function getTechniqueLabelSafe(techId?: string): string {
  if (!techId) return 'Chưa rõ';
  return TECHNIQUE_MAP[techId]?.name ?? techId;
}

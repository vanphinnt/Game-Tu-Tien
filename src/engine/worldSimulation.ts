import {
  ITEMS,
  ITEM_MAP,
  LOCATION_MAP,
  LOCATIONS,
  REALMS,
  SECT_MAP,
  TECHNIQUE_MAP,
  WORLD_CONTINENT_MAP,
} from '../data/gameData';
import { SECRET_REALMS } from '../data/phase4Data';
import {
  computeNpcUnifiedCombatPower,
  ensureNpcCultivationDefaults,
  getUnifiedExpRequired,
} from './cultivationSystem';
import type {
  FactionState,
  FactionWarState,
  LocationDef,
  LogEntry,
  NpcActivityMode,
  NpcState,
  PlayerState,
  WorldEventKind,
  WorldEventRecord,
  WorldState,
} from '../types/game';
import { getWorldEventImportance, retainBoundedWorldEvents } from './worldHistory';
import {
  getContinentProgression,
  getFactionContinentId,
  getMaxFactionLevelForContinent,
  isDocumentedRealmException,
} from '../data/worldProgressionConfig';

export const DEFAULT_WORLD_SIM_SEED = 0x9e3779b9;

// ---------------------------------------------------------------------------
// 1. DETERMINISTIC SEEDED PRNG (SCOPED TO AUTONOMOUS WORLD SIMULATION)
// ---------------------------------------------------------------------------

export function normalizeSimSeed(seed: unknown): number {
  if (typeof seed === 'number' && Number.isFinite(seed) && seed >= 0) {
    const u = Math.floor(seed) >>> 0;
    return u === 0 ? DEFAULT_WORLD_SIM_SEED : u;
  }
  return DEFAULT_WORLD_SIM_SEED;
}

export function ensureSimRngOnWorld(world: WorldState, seedOverride?: number): WorldState {
  if (seedOverride !== undefined) {
    return { ...world, simRngState: normalizeSimSeed(seedOverride) };
  }
  if (typeof world.simRngState === 'number' && Number.isFinite(world.simRngState) && world.simRngState > 0) {
    return world;
  }
  return { ...world, simRngState: DEFAULT_WORLD_SIM_SEED };
}

/**
 * Advances Mulberry32 PRNG stored in `world.simRngState` in place on the working world object.
 * Deterministic for identical initial seed and sequence of calls.
 */
export function nextWorldRandom(world: WorldState): number {
  let state = normalizeSimSeed(world.simRngState);
  state = (state + 0x6d2b79f5) >>> 0;
  world.simRngState = state === 0 ? 1 : state;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function nextWorldInt(world: WorldState, minInclusive: number, maxInclusive: number): number {
  if (maxInclusive <= minInclusive) return minInclusive;
  return minInclusive + Math.floor(nextWorldRandom(world) * (maxInclusive - minInclusive + 1));
}

// ---------------------------------------------------------------------------
// 2. CURATED WORLD OPPORTUNITIES / INHERITANCES (CAN BE CLAIMED BY NPCS)
// ---------------------------------------------------------------------------

export interface WorldOpportunityDef {
  id: string;
  title: string;
  locationId: string;
  minRealm: number;
  rewardExp: number;
  rewardStones: number;
  powerGain: number;
  summary: string;
}

export const WORLD_OPPORTUNITIES: WorldOpportunityDef[] = [
  {
    id: 'opp_thanh_van_kiem_y',
    title: 'Kiếm Ý Bi Văn Thanh Vân',
    locationId: 'thanh_van_tong',
    minRealm: 1,
    rewardExp: 140,
    rewardStones: 160,
    powerGain: 45,
    summary: 'Bia đá kiếm ý cổ xưa phát sáng nơi hậu sơn Thanh Vân Tông.',
  },
  {
    id: 'opp_u_minh_linh_hoa',
    title: 'U Minh Huyết Liên Ngàn Năm',
    locationId: 'u_minh_lam',
    minRealm: 1,
    rewardExp: 170,
    rewardStones: 210,
    powerGain: 55,
    summary: 'Đóa U Minh Huyết Liên hiếm thấy kết nụ trong đầm sương sâu thẳm.',
  },
  {
    id: 'opp_lam_gia_co_phuong',
    title: 'Tàn Quyển Đan Đạo Lâm Gia',
    locationId: 'lam_gia_trang',
    minRealm: 0,
    rewardExp: 110,
    rewardStones: 130,
    powerGain: 32,
    summary: 'Mật thất dược điền hé lộ đan phương thất truyền của tiền bối.',
  },
  {
    id: 'opp_co_phai_truyen_thua',
    title: 'Truyền Thừa Cổ Tông Phế Điện',
    locationId: 'loc_dl_co_tong_dai',
    minRealm: 1,
    rewardExp: 220,
    rewardStones: 260,
    powerGain: 75,
    summary: 'Di bảo cổ tông xuất thế giữa phế tích chính điện.',
  },
  {
    id: 'opp_thai_co_di_tich_ngoc',
    title: 'Ngọc Giản Thái Cổ Di Tích',
    locationId: 'di_tich',
    minRealm: 2,
    rewardExp: 320,
    rewardStones: 380,
    powerGain: 110,
    summary: 'Tàn trận thái cổ nứt vỡ, lộ ra ngọc giản công pháp thượng cổ.',
  },
  {
    id: 'opp_huyen_am_bi_bao',
    title: 'Chân Nguyên Ấn Huyền Âm',
    locationId: 'bi_canh',
    minRealm: 2,
    rewardExp: 350,
    rewardStones: 420,
    powerGain: 120,
    summary: 'Thần tàng ẩn sâu trong Huyền Âm Bí Cảnh mở ra bảo quang.',
  },
  {
    id: 'opp_bac_huyen_bang_tinh',
    title: 'Cực Hàn Băng Phách Đàn',
    locationId: 'loc_bh_bang_thanh_khuc',
    minRealm: 3,
    rewardExp: 480,
    rewardStones: 550,
    powerGain: 165,
    summary: 'Cổ thành băng phong giải trừ cấm chế, kết tinh Băng Phách vạn năm.',
  },
  {
    id: 'opp_nam_viem_hoa_tuy',
    title: 'Viêm Đế Hỏa Tủy Di Trạch',
    locationId: 'loc_nv_viem_de_dien',
    minRealm: 3,
    rewardExp: 520,
    rewardStones: 620,
    powerGain: 185,
    summary: 'Tro tàn cổ điện Viêm Đế bùng lên dị hỏa truyền thừa.',
  },
  {
    id: 'opp_tay_kim_kiem_mo',
    title: 'Vạn Kiếm Tàn Hồn Ấn',
    locationId: 'loc_tk_van_kiem_khau',
    minRealm: 3,
    rewardExp: 540,
    rewardStones: 640,
    powerGain: 190,
    summary: 'Thanh cổ kiếm giữa Vạn Kiếm Khâu ngân vang triệu hồi người hữu duyên.',
  },
  {
    id: 'opp_thuong_hai_long_chau',
    title: 'Long Châu Hải Uyên',
    locationId: 'loc_th_hai_ma_di_tich',
    minRealm: 5,
    rewardExp: 900,
    rewardStones: 1100,
    powerGain: 320,
    summary: 'Lăng mộ thủy tộc thượng cổ phóng thích long châu linh khí.',
  },
];

// ---------------------------------------------------------------------------
// 3. SHARED DETERMINISTIC HELPERS
// ---------------------------------------------------------------------------

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function getNpcExpRequired(realmIndex: number, stage: number): number {
  return getUnifiedExpRequired(realmIndex, stage);
}

export function getLocationReqRealm(loc: LocationDef): number {
  const contMin = loc.continentId
    ? (WORLD_CONTINENT_MAP[loc.continentId]?.recommendedRealmMin ?? 0)
    : 0;
  const isSafeHub = Boolean(
    loc.hasShop && !loc.isForbiddenZone && (loc.enemyIds?.length ?? 0) === 0
  );
  const dangerMin = isSafeHub
    ? 0
    : loc.dangerLevel <= 2
      ? 0
      : Math.min(7, loc.dangerLevel - 2);
  return Math.max(loc.unlockMinRealm ?? 0, contMin, dangerMin);
}

export function recomputeSimFactionPower(faction: FactionState): FactionState {
  if (faction.destroyed) {
    return {
      ...faction,
      destroyed: true,
      territories: [],
      manpower: 0,
      power: 0,
    };
  }
  const territoryPower = (faction.territories?.length ?? 0) * 140;
  const resourcePower = Math.floor(Math.min(Math.max(0, faction.resources ?? 0), 25000) * 0.08);
  const levelPower = (faction.level ?? 1) * 260;
  const manpowerPower = (faction.manpower ?? 0) * 18;
  const repPower = Math.floor(Math.max(0, faction.reputation ?? 0) * 0.45);
  return {
    ...faction,
    power: Math.max(100, levelPower + manpowerPower + territoryPower + resourcePower + repPower),
  };
}

function makeSimId(world: WorldState, prefix: string): string {
  const seq = Math.floor(nextWorldRandom(world) * 0xffffff)
    .toString(36)
    .padStart(5, '0');
  return `${prefix}_d${world.day}_${seq}`;
}

function pushSimLog(
  logs: LogEntry[],
  world: WorldState,
  category: LogEntry['category'],
  text: string
): LogEntry[] {
  const entry: LogEntry = {
    id: makeSimId(world, 'log'),
    day: world.day,
    category,
    text,
  };
  return [entry, ...logs].slice(0, 160);
}

const processedIdSetCache = new WeakMap<
  readonly string[],
  { len: number; first: string | undefined; last: string | undefined; set: Set<string> }
>();

function getProcessedEventIdSet(processedIds: readonly string[]): Set<string> | null {
  if (processedIds.length < 64) return null;
  const first = processedIds[0];
  const last = processedIds[processedIds.length - 1];
  const cached = processedIdSetCache.get(processedIds);
  if (cached && cached.len === processedIds.length && cached.first === first && cached.last === last) {
    return cached.set;
  }
  const set = new Set(processedIds);
  processedIdSetCache.set(processedIds, { len: processedIds.length, first, last, set });
  return set;
}

export function hasProcessedWorldEventId(
  processedIds: readonly string[] | undefined,
  eventId: string
): boolean {
  if (!processedIds || processedIds.length === 0) return false;
  const set = getProcessedEventIdSet(processedIds);
  return set ? set.has(eventId) : processedIds.includes(eventId);
}

export function recordWorldEvent(
  world: WorldState,
  logs: LogEntry[],
  event: Omit<WorldEventRecord, 'processed'> & { processed?: boolean },
  logCategory: LogEntry['category'] = 'the_gioi'
): { world: WorldState; logs: LogEntry[]; recorded: boolean } {
  const processedIds = world.processedEventIds ?? [];
  const existingEvents = world.worldEvents ?? [];
  if (hasProcessedWorldEventId(processedIds, event.id) || existingEvents.some((e) => e.id === event.id)) {
    return { world, logs, recorded: false };
  }

  const resolvedContinentId =
    event.continentId ?? (event.locationId ? LOCATION_MAP[event.locationId]?.continentId : undefined);
  const record: WorldEventRecord = {
    ...event,
    continentId: resolvedContinentId,
    importance: getWorldEventImportance(event),
    processed: event.processed ?? true,
  };

  const nextEvents = [record, ...existingEvents];
  const trimmedEvents = retainBoundedWorldEvents(nextEvents, 220);

  // Never prune processedEventIds so historical deduplication stays permanent
  const nextProcessed = [record.id, ...processedIds];
  const nextHistory = [
    { day: record.startDay, title: record.title, summary: record.summary },
    ...(world.worldEventsHistory ?? []),
  ].slice(0, 30);

  const nextLogs = pushSimLog(logs, world, logCategory, `${record.title}: ${record.summary}`);

  return {
    world: {
      ...world,
      worldEvents: trimmedEvents,
      processedEventIds: nextProcessed,
      worldEventsHistory: nextHistory,
    },
    logs: nextLogs,
    recorded: true,
  };
}

// ---------------------------------------------------------------------------
// 4. NPC AUTONOMY ENGINE
// ---------------------------------------------------------------------------

type NpcArchetype = 'warrior' | 'merchant' | 'scholar' | 'explorer';

function classifyNpcArchetype(npc: NpcState): NpcArchetype {
  const p = `${npc.personality} ${npc.goal} ${npc.title}`.toLowerCase();
  if (p.includes('cơ duyên') || p.includes('di tích') || p.includes('bí cảnh') || p.includes('thám') || p.includes('tán tu')) {
    return 'explorer';
  }
  if (p.includes('hiếu chiến') || p.includes('cương liệt') || p.includes('kiếm') || p.includes('ma') || p.includes('bá chủ')) {
    return 'warrior';
  }
  if (p.includes('khôn khéo') || p.includes('thực dụng') || p.includes('chưởng quầy') || p.includes('đan sư') || p.includes('luyện')) {
    return 'merchant';
  }
  return 'scholar';
}

const TELEPORT_CANDIDATE_LOCATIONS: LocationDef[] = LOCATIONS.filter(
  (loc) => Boolean(loc.hasTeleportArray && !loc.unlockItemId && !loc.unlockClueId)
);

const NPC_STOCK_ITEM_POOL = ITEMS.filter(
  (it) =>
    !it.isSectExclusive &&
    !it.exclusiveSectId &&
    (!it.completeness || it.completeness === 'complete') &&
    (it.category === 'dan_duoc' ||
      it.category === 'khoang_thach' ||
      it.category === 'phu_luc' ||
      it.category === 'linh_thao')
);

function getNpcValidDestinations(npc: NpcState, world: WorldState): LocationDef[] {
  const origin = LOCATION_MAP[npc.locationId];
  const neighborIds = origin?.connectedLocationIds ?? [];
  const huyenAmOpen = (world.secretRealms?.sr_huyen_am?.openDaysLeft ?? world.secretRealmOpenDays ?? 0) > 0;
  const occupiedMap = world.locationOccupiedUntilDay ?? {};

  const candidates: LocationDef[] = [];
  for (const id of neighborIds) {
    const dest = LOCATION_MAP[id];
    if (!dest) continue;
    if (dest.unlockItemId || dest.unlockClueId) continue;
    if (npc.realmIndex < getLocationReqRealm(dest)) continue;
    if (dest.id === 'bi_canh' && !huyenAmOpen) continue;
    const isOccupied = (occupiedMap[dest.id] ?? 0) >= world.day;
    if (isOccupied && npc.realmIndex < dest.dangerLevel) continue;
    candidates.push(dest);
  }

  // Teleport array travel between unlocked hub arrays if NPC is Trúc Cơ+ and can afford fee
  if (origin?.hasTeleportArray && npc.realmIndex >= 1 && npc.spiritStones >= 45) {
    for (const loc of TELEPORT_CANDIDATE_LOCATIONS) {
      if (loc.id === npc.locationId) continue;
      if (npc.realmIndex < getLocationReqRealm(loc)) continue;
      if (!candidates.some((c) => c.id === loc.id)) {
        candidates.push(loc);
      }
    }
  }

  return candidates;
}

function refreshNpcForSaleStock(npc: NpcState, world: WorldState): void {
  const curLoc = LOCATION_MAP[npc.locationId];
  const contProg = getContinentProgression(curLoc?.continentId);
  const targetMinRealm = Math.max(0, Math.min(npc.realmIndex, contProg.maxShopItemRealm));
  const pool = NPC_STOCK_ITEM_POOL.filter((it) => (it.minRealm ?? 0) <= targetMinRealm);
  if (pool.length === 0) return;

  const nextStock = npc.forSale.filter((s) => s.qty > 0).slice(0, 4);
  if (nextStock.length < 3) {
    const pick = pool[nextWorldInt(world, 0, pool.length - 1)];
    if (pick && !nextStock.some((s) => s.itemId === pick.id)) {
      nextStock.push({
        itemId: pick.id,
        qty: nextWorldInt(world, 1, 3),
        price: Math.max(10, Math.round(pick.price * (0.95 + nextWorldRandom(world) * 0.2))),
      });
    }
  } else if (curLoc?.hasShop && nextStock.length > 0) {
    const idx = nextWorldInt(world, 0, nextStock.length - 1);
    nextStock[idx] = {
      ...nextStock[idx],
      qty: Math.min(5, nextStock[idx].qty + 1),
    };
  }
  npc.forSale = nextStock;
  npc.lastShopRefreshDay = world.day;
}

export function markNpcDead(
  npc: NpcState,
  world: WorldState,
  logsIn: LogEntry[],
  reason: string,
  eventTitle: string
): { world: WorldState; logs: LogEntry[] } {
  npc.alive = false;
  npc.deathReason = reason;
  npc.deathDay = world.day;
  npc.seclusionDaysLeft = 0;
  npc.activity = 'sinh_hoat';
  npc.lastAction = 'Đã vẫn lạc';
  npc.lastActionDay = world.day;

  let nextWorld = world;
  let nextLogs = pushSimLog(logsIn, world, 'nhan_mach', `Tin dữ từ tu chân giới: ${npc.name} (${reason}).`);

  if (npc.realmIndex >= 1 || npc.id.startsWith('npc_')) {
    const evtRes = recordWorldEvent(
      nextWorld,
      nextLogs,
      {
        id: `evt_npc_death_${npc.id}_d${world.day}`,
        kind: 'cao_thu_van_lac',
        title: eventTitle,
        summary: `${npc.name} (${REALMS[npc.realmIndex]?.shortName ?? 'Tu sĩ'}) ${reason.toLowerCase()}.`,
        startDay: world.day,
        locationId: npc.locationId,
        status: 'resolved',
        affectedNpcIds: [npc.id],
        outcome: reason,
      },
      'nhan_mach'
    );
    nextWorld = evtRes.world;
    nextLogs = evtRes.logs;
  }

  return { world: nextWorld, logs: nextLogs };
}

function attemptNpcBreakthrough(
  npc: NpcState,
  world: WorldState,
  logsIn: LogEntry[]
): { world: WorldState; logs: LogEntry[] } {
  const req = getNpcExpRequired(npc.realmIndex, npc.stage);
  if (npc.exp < req) return { world, logs: logsIn };

  const realm = REALMS[Math.min(npc.realmIndex, REALMS.length - 1)];
  const isMajor = npc.stage >= 9;
  const baseChance = (realm?.baseBreakthroughChance ?? 72) / 100;
  const stoneBonus = npc.spiritStones >= 120 ? 0.08 : 0;
  const chance = clamp(baseChance - (isMajor ? 0.14 : 0) + stoneBonus, 0.25, 0.9);

  if (nextWorldRandom(world) <= chance) {
    if (stoneBonus > 0) {
      npc.spiritStones = Math.max(0, npc.spiritStones - Math.min(npc.spiritStones, 40 + npc.realmIndex * 25));
    }
    npc.exp = 0;
    if (npc.stage < 9) {
      npc.stage += 1;
    } else if (npc.realmIndex < 7) {
      const curLoc = LOCATION_MAP[npc.locationId];
      const contMax = getContinentProgression(curLoc?.continentId).maxNpcBreakthroughRealm;
      // Enforce regional realm ceiling for normal NPCs; preserve documented exceptions
      if (!isDocumentedRealmException(npc.id) && npc.realmIndex >= contMax) {
        npc.exp = req;
        return { world, logs: logsIn };
      }
      npc.realmIndex += 1;
      npc.stage = 1;
      npc.lifespan += REALMS[npc.realmIndex]?.lifespanGain ?? 80;
      // Assign NPC foundation path once upon entering Trúc Cơ
      if (npc.realmIndex === 1 && !npc.foundationPath) {
        const ensured = ensureNpcCultivationDefaults(npc);
        const apt = ensured.rootAptitudeScore ?? 55;
        const r = nextWorldRandom(world);
        npc.foundationPath = r < 0.08 && apt >= 75 ? 'thien' : r < 0.36 ? 'dia' : 'nhan';
      }
      const realmLabel = `${REALMS[npc.realmIndex]?.shortName ?? ''} tầng ${npc.stage}`;
      npc.memories = [{ day: world.day, text: `Đột phá thành công lên ${realmLabel}.` }, ...npc.memories].slice(0, 8);
      const evtRes = recordWorldEvent(
        world,
        logsIn,
        {
          id: `evt_npc_break_${npc.id}_r${npc.realmIndex}_d${world.day}`,
          kind: 'npc_dot_pha',
          title: `${npc.name} đột phá ${REALMS[npc.realmIndex]?.shortName ?? realmLabel}`,
          summary: `${npc.name} (${npc.faction}) xung kích bình cảnh thành công, chính thức bước vào ${realmLabel}.`,
          startDay: world.day,
          locationId: npc.locationId,
          status: 'resolved',
          affectedNpcIds: [npc.id],
          importance: npc.realmIndex >= 3 ? 'critical' : 'major',
        },
        'nhan_mach'
      );
      world = evtRes.world;
      logsIn = evtRes.logs;
    }
    npc.powerScore = computeNpcUnifiedCombatPower(npc);
    return { world, logs: logsIn };
  }

  // Failed breakthrough
  npc.exp = Math.round(req * 0.58);
  const fatalRisk = isMajor ? 0.16 : npc.realmIndex >= 1 ? 0.08 : 0.04;
  if (nextWorldRandom(world) < fatalRisk) {
    return markNpcDead(npc, world, logsIn, 'Tẩu hỏa nhập ma khi xung kích bình cảnh', `${npc.name} tẩu hỏa vẫn lạc`);
  }

  npc.memories = [{ day: world.day, text: 'Xung kích bình cảnh bất thành, kinh mạch chấn động.' }, ...npc.memories].slice(0, 8);
  return { world, logs: logsIn };
}

function getEffectiveQiMultiplier(world: WorldState): number {
  let mod = 0;
  for (const ev of world.worldEvents ?? []) {
    if (ev.status === 'active' && typeof ev.qiModifier === 'number') {
      mod += ev.qiModifier;
    }
  }
  return clamp((world.qiVolatility ?? 1) + mod, 0.72, 1.45);
}

export function stepAutonomousNpcsDay(
  npcsIn: NpcState[],
  worldIn: WorldState,
  logsIn: LogEntry[],
  yearsPassed: number
): { npcs: NpcState[]; world: WorldState; logs: LogEntry[] } {
  let world = ensureSimRngOnWorld({
    ...worldIn,
    locationResources: { ...(worldIn.locationResources ?? {}) },
    factions: worldIn.factions ? { ...worldIn.factions } : undefined,
    claimedWorldOpportunityIds: [...(worldIn.claimedWorldOpportunityIds ?? [])],
    worldEvents: worldIn.worldEvents ?? [],
    processedEventIds: worldIn.processedEventIds ?? [],
    worldEventsHistory: [...(worldIn.worldEventsHistory ?? [])],
  });
  let logs = logsIn;
  const list: NpcState[] = npcsIn.map((n) =>
    n.alive
      ? {
          ...n,
          memories: [...n.memories],
          forSale: n.forSale,
          npcRelations: n.npcRelations ? { ...n.npcRelations } : undefined,
        }
      : n.deathDay !== undefined && n.seclusionDaysLeft === 0 && n.activity === 'sinh_hoat'
        ? n
        : { ...n }
  );

  const factions = world.factions ?? {};
  const factionByName = new Map<string, FactionState>();
  for (const f of Object.values(factions)) {
    factionByName.set(f.name, f);
  }

  const effQi = getEffectiveQiMultiplier(world);
  const resMap = world.locationResources!;
  const occupiedMap = world.locationOccupiedUntilDay ?? {};

  // Build quick lookup for open world opportunities / active ruin discoveries
  const claimedOppSet = new Set(world.claimedWorldOpportunityIds ?? []);
  const oppByLocation = new Map<string, WorldOpportunityDef[]>();
  for (const opp of WORLD_OPPORTUNITIES) {
    if (claimedOppSet.has(opp.id)) continue;
    const arr = oppByLocation.get(opp.locationId) ?? [];
    arr.push(opp);
    oppByLocation.set(opp.locationId, arr);
  }

  for (const npc of list) {
    if (!npc.alive) {
      if (npc.deathDay === undefined) npc.deathDay = world.day;
      npc.seclusionDaysLeft = 0;
      npc.activity = 'sinh_hoat';
      continue;
    }

    if (yearsPassed > 0) {
      npc.age += yearsPassed;
      if (npc.age >= npc.lifespan) {
        const deathRes = markNpcDead(
          npc,
          world,
          logs,
          'Thọ nguyên cạn kiệt, tọa hóa',
          `${npc.name} thọ tận tọa hóa`
        );
        world = deathRes.world;
        logs = deathRes.logs;
        continue;
      }
    }

    // If NPC belongs to a destroyed faction, sever membership cleanly
    const ownFaction = factionByName.get(npc.faction);
    if (ownFaction?.destroyed) {
      npc.faction = 'Tán tu';
      npc.memories = [
        { day: world.day, text: `${ownFaction.name} đã sụp đổ, buộc phải lưu lạc làm tán tu.` },
        ...npc.memories,
      ].slice(0, 8);
    }

    const curLoc = LOCATION_MAP[npc.locationId] ?? LOCATIONS[0];
    const techRarity = TECHNIQUE_MAP[npc.techniqueId]?.rarity;
    const techMult = 1 + (techRarity === 'Tiên' || techRarity === 'Thiên' ? 0.16 : techRarity === 'Địa' ? 0.1 : 0.05);

    // Handle active NPC seclusion
    if ((npc.seclusionDaysLeft ?? 0) > 0) {
      npc.seclusionDaysLeft = Math.max(0, (npc.seclusionDaysLeft ?? 0) - 1);
      npc.activity = 'be_quan';
      npc.lastActionDay = world.day;
      const gain = Math.max(2, Math.round((4.5 + curLoc.qiDensity * 2.2) * effQi * techMult));
      npc.exp += gain;
      const brk = attemptNpcBreakthrough(npc, world, logs);
      world = brk.world;
      logs = brk.logs;
      if (!npc.alive) continue;

      if (npc.seclusionDaysLeft === 0) {
        npc.lastAction = `Xuất quan tại ${curLoc.name}`;
        npc.memories = [{ day: world.day, text: `Kết thúc bế quan tu luyện tại ${curLoc.name}.` }, ...npc.memories].slice(0, 8);
      } else {
        npc.lastAction = `Đang bế quan tĩnh tu (${npc.seclusionDaysLeft} ngày)`;
      }
      continue;
    }

    // Diverse weighted choice by archetype, realm, resources, and nearby opportunities
    const arch = classifyNpcArchetype(npc);
    const localAbundance = resMap[npc.locationId] ?? 100;
    const isOccupiedHere = (occupiedMap[npc.locationId] ?? 0) >= world.day;
    const req = getNpcExpRequired(npc.realmIndex, npc.stage);
    const nearBreak = npc.exp >= req * 0.78;
    const localOpps = (oppByLocation.get(npc.locationId) ?? []).filter((o) => npc.realmIndex >= o.minRealm);
    const hasActiveDiscoveryHere = (world.worldEvents ?? []).some(
      (ev) => ev.status === 'active' && ev.kind === 'di_tich_phat_hien' && ev.locationId === npc.locationId
    );
    const huyenAmOpenHere =
      npc.locationId === 'bi_canh' &&
      (world.secretRealms?.sr_huyen_am?.openDaysLeft ?? world.secretRealmOpenDays ?? 0) > 0;

    let wTrain = arch === 'scholar' ? 42 : arch === 'warrior' ? 38 : arch === 'explorer' ? 30 : 28;
    let wMove = localAbundance <= 15 || isOccupiedHere ? 28 : arch === 'explorer' ? 24 : 14;
    let wGather = isOccupiedHere && npc.realmIndex < curLoc.dangerLevel ? 0 : localAbundance >= 10 ? (arch === 'merchant' ? 24 : 18) : 3;
    let wTrade = curLoc.hasShop ? (arch === 'merchant' ? 30 : 14) : arch === 'merchant' ? 10 : 4;
    let wSocial = arch === 'warrior' ? 18 : 12;
    let wOpp = localOpps.length > 0 || hasActiveDiscoveryHere || huyenAmOpenHere ? (arch === 'explorer' ? 34 : 20) : 0;

    if (nearBreak) wTrain += 18;
    if (npc.spiritStones < 35) {
      wGather += 12;
      wTrade += 8;
    }

    const totalW = wTrain + wMove + wGather + wTrade + wSocial + wOpp;
    const pick = nextWorldRandom(world) * totalW;

    let chosen: NpcActivityMode = 'tu_luyen';
    if (pick < wTrain) chosen = 'tu_luyen';
    else if (pick < wTrain + wMove) chosen = 'di_chuyen';
    else if (pick < wTrain + wMove + wGather) chosen = 'thu_thap';
    else if (pick < wTrain + wMove + wGather + wTrade) chosen = 'giao_dich';
    else if (pick < wTrain + wMove + wGather + wTrade + wSocial) chosen = 'giao_luu';
    else chosen = 'tim_co_duyen';

    npc.lastActionDay = world.day;

    if (chosen === 'tu_luyen') {
      // Chance to enter multi-day seclusion when preparing breakthrough
      if (nearBreak && (arch === 'scholar' || arch === 'warrior') && nextWorldRandom(world) < 0.22) {
        npc.seclusionDaysLeft = nextWorldInt(world, 4, 8);
        npc.activity = 'be_quan';
        npc.lastAction = `Bắt đầu bế quan tại ${curLoc.name}`;
      } else {
        npc.activity = 'tu_luyen';
        const gain = Math.max(1, Math.round((2.4 + curLoc.qiDensity * 1.45) * effQi * techMult * (0.85 + nextWorldRandom(world) * 0.3)));
        npc.exp += gain;
        const brk = attemptNpcBreakthrough(npc, world, logs);
        world = brk.world;
        logs = brk.logs;
        if (npc.alive) {
          npc.lastAction = `Tu luyện linh khí tại ${curLoc.name}`;
        }
      }
    } else if (chosen === 'di_chuyen') {
      const dests = getNpcValidDestinations(npc, world);
      if (dests.length > 0) {
        // Weight toward open opportunity / higher resource / open secret realm
        let chosenDest = dests[0];
        const openOppDest = dests.find((d) =>
          (oppByLocation.get(d.id) ?? []).some((o) => npc.realmIndex >= o.minRealm)
        );
        if (openOppDest && nextWorldRandom(world) < (arch === 'explorer' ? 0.65 : 0.35)) {
          chosenDest = openOppDest;
        } else {
          // Prefer locations with higher resources and safe enough danger
          const sorted = [...dests].sort(
            (a, b) => (resMap[b.id] ?? 100) - (resMap[a.id] ?? 100)
          );
          const poolTop = sorted.slice(0, Math.min(4, sorted.length));
          chosenDest = poolTop[nextWorldInt(world, 0, poolTop.length - 1)];
        }
        const wasConnected = (curLoc.connectedLocationIds ?? []).includes(chosenDest.id);
        if (!wasConnected && curLoc.hasTeleportArray && chosenDest.hasTeleportArray && npc.spiritStones >= 35) {
          npc.spiritStones -= 35;
        }
        npc.locationId = chosenDest.id;
        npc.activity = 'di_chuyen';
        npc.lastAction = `Di chuyển tới ${chosenDest.name}`;
      } else {
        npc.activity = 'tu_luyen';
        npc.exp += 2;
        npc.lastAction = `Tĩnh tọa điều tức tại ${curLoc.name}`;
      }
    } else if (chosen === 'thu_thap') {
      const currentAbundance = resMap[npc.locationId] ?? 100;
      if (currentAbundance >= 6) {
        const extract = Math.min(currentAbundance, nextWorldInt(world, 2, 5));
        resMap[npc.locationId] = clamp(Number((currentAbundance - extract).toFixed(2)), 0, 100);
        const stoneYield = Math.max(
          2,
          Math.round((2 + extract * 1.4 + curLoc.dangerLevel * 2 + npc.realmIndex * 2.5) * (currentAbundance / 100))
        );
        npc.spiritStones += stoneYield;
        npc.activity = 'thu_thap';
        npc.lastAction = `Thu thập linh vật tại ${curLoc.name}`;

        if (curLoc.gatherPool.length > 0 && nextWorldRandom(world) < 0.25 && npc.forSale.length < 5) {
          const drop = curLoc.gatherPool[nextWorldInt(world, 0, curLoc.gatherPool.length - 1)];
          const itemDef = ITEM_MAP[drop.itemId];
          if (itemDef && !npc.forSale.some((s) => s.itemId === drop.itemId)) {
            npc.forSale = [
              ...npc.forSale,
              {
                itemId: drop.itemId,
                qty: 1,
                price: Math.max(12, Math.round(itemDef.price * 1.05)),
              },
            ];
          }
        }

        // Contribute minor resource to NPC's living faction if not destroyed
        if (ownFaction && !ownFaction.destroyed && factions[ownFaction.id]) {
          factions[ownFaction.id] = recomputeSimFactionPower({
            ...factions[ownFaction.id],
            resources: factions[ownFaction.id].resources + 2,
          });
        }
      } else {
        npc.activity = 'sinh_hoat';
        npc.lastAction = `Tài nguyên tại ${curLoc.name} cạn kiệt, chờ cơ hội rời đi`;
      }
    } else if (chosen === 'giao_dich') {
      npc.activity = 'giao_dich';
      if (world.day - (npc.lastShopRefreshDay ?? 0) >= 18) {
        refreshNpcForSaleStock(npc, world);
      }
      const profit = curLoc.hasShop ? nextWorldInt(world, 4, 14) + npc.realmIndex * 2 : nextWorldInt(world, 2, 6);
      npc.spiritStones += profit;
      npc.lastAction = curLoc.hasShop ? `Giao dịch linh vật tại ${curLoc.name}` : 'Trao đổi vật tư với tán tu qua đường';
    } else if (chosen === 'tim_co_duyen') {
      npc.activity = 'tim_co_duyen';
      if (localOpps.length > 0 && nextWorldRandom(world) < 0.55) {
        const opp = localOpps[0];
        claimedOppSet.add(opp.id);
        world.claimedWorldOpportunityIds = Array.from(claimedOppSet);
        oppByLocation.set(
          npc.locationId,
          (oppByLocation.get(npc.locationId) ?? []).filter((o) => o.id !== opp.id)
        );
        npc.exp += opp.rewardExp;
        npc.spiritStones += opp.rewardStones;
        npc.powerScore += opp.powerGain;
        npc.inheritedCount = (npc.inheritedCount ?? 0) + 1;
        npc.lastAction = `Đoạt cơ duyên ${opp.title}`;
        npc.memories = [{ day: world.day, text: `Đoạt được truyền thừa: ${opp.title}!` }, ...npc.memories].slice(0, 8);

        // Resolve matching discovery event if active
        world.worldEvents = (world.worldEvents ?? []).map((ev) =>
          ev.status === 'active' && ev.kind === 'di_tich_phat_hien' && ev.locationId === npc.locationId
            ? {
                ...ev,
                status: 'resolved',
                outcome: `${npc.name} đã đoạt trước ${opp.title}.`,
                affectedNpcIds: [...(ev.affectedNpcIds ?? []), npc.id],
              }
            : ev
        );

        const evtRes = recordWorldEvent(
          world,
          logs,
          {
            id: `evt_opp_claim_${opp.id}`,
            kind: 'npc_doat_co_duyen',
            title: `${npc.name} đoạt truyền thừa`,
            summary: `${npc.name} tại ${curLoc.name} đã đoạt được "${opp.title}" trước các tu sĩ khác!`,
            startDay: world.day,
            locationId: npc.locationId,
            status: 'resolved',
            affectedNpcIds: [npc.id],
            outcome: opp.title,
          },
          'su_kien'
        );
        world = evtRes.world;
        logs = evtRes.logs;
        const brk = attemptNpcBreakthrough(npc, world, logs);
        world = brk.world;
        logs = brk.logs;
      } else {
        npc.exp += 6 + npc.realmIndex * 4;
        npc.lastAction = `Thăm dò cơ duyên quanh ${curLoc.name}`;
      }
    } else {
      // giao_luu: social relation / rivalry / duel with another alive NPC at same location
      npc.activity = 'giao_luu';
      const peers = list.filter((other) => other.id !== npc.id && other.alive && other.locationId === npc.locationId);
      if (peers.length > 0) {
        const peer = peers[nextWorldInt(world, 0, peers.length - 1)];
        const npcRels = npc.npcRelations ?? {};
        const peerRels = peer.npcRelations ?? {};
        const curRel = npcRels[peer.id] ?? 0;

        const sameFaction = npc.faction !== 'Tán tu' && npc.faction === peer.faction;
        const clashTendency = arch === 'warrior' && !sameFaction && (curRel <= -15 || nextWorldRandom(world) < 0.25);

        if (clashTendency && nextWorldRandom(world) < 0.35) {
          const nextRel = clamp(curRel - nextWorldInt(world, 6, 14), -100, 100);
          npc.npcRelations = { ...npcRels, [peer.id]: nextRel };
          peer.npcRelations = { ...peerRels, [npc.id]: nextRel };

          const npcRoll = npc.powerScore * (0.85 + nextWorldRandom(world) * 0.35);
          const peerRoll = peer.powerScore * (0.85 + nextWorldRandom(world) * 0.35);
          const winner = npcRoll >= peerRoll ? npc : peer;
          const loser = winner === npc ? peer : npc;

          const loot = Math.min(loser.spiritStones, 12 + loser.realmIndex * 10);
          winner.spiritStones += loot;
          loser.spiritStones = Math.max(0, loser.spiritStones - loot);
          winner.lastAction = `Giao đấu thắng ${loser.name} tại ${curLoc.name}`;
          loser.memories = [
            { day: world.day, text: `Giao tranh thất bại trước ${winner.name}, mất ${loot} linh thạch.` },
            ...loser.memories,
          ].slice(0, 8);

          // Rare lethal outcome only in bitter mortal feuds
          if (nextRel <= -55 && winner.powerScore >= loser.powerScore * 1.25 && nextWorldRandom(world) < 0.08) {
            const deathRes = markNpcDead(
              loser,
              world,
              logs,
              `Vẫn lạc trong tử chiến với ${winner.name}`,
              `${loser.name} tử chiến vẫn lạc`
            );
            world = deathRes.world;
            logs = deathRes.logs;
          }
        } else {
          const delta = sameFaction || arch === 'scholar' ? nextWorldInt(world, 3, 8) : nextWorldInt(world, -2, 6);
          const nextRel = clamp(curRel + delta, -100, 100);
          npc.npcRelations = { ...npcRels, [peer.id]: nextRel };
          peer.npcRelations = { ...peerRels, [npc.id]: nextRel };
          npc.lastAction = `Luận đạo giao lưu cùng ${peer.name}`;
        }
      } else {
        npc.lastAction = `Du ngoạn quan sát quanh ${curLoc.name}`;
      }
    }
  }

  world.factions = factions;
  return { npcs: list, world, logs };
}

// ---------------------------------------------------------------------------
// 5. INDEPENDENT WORLD EVENTS LIFECYCLE
// ---------------------------------------------------------------------------

export function tickWorldEventsDay(
  worldIn: WorldState,
  npcs: NpcState[],
  logsIn: LogEntry[]
): { world: WorldState; logs: LogEntry[] } {
  let world = ensureSimRngOnWorld({
    ...worldIn,
    locationResources: { ...(worldIn.locationResources ?? {}) },
    worldEvents: worldIn.worldEvents ?? [],
    processedEventIds: worldIn.processedEventIds ?? [],
    worldEventsHistory: [...(worldIn.worldEventsHistory ?? [])],
    locationOccupiedUntilDay: { ...(worldIn.locationOccupiedUntilDay ?? {}) },
    claimedWorldOpportunityIds: [...(worldIn.claimedWorldOpportunityIds ?? [])],
  });
  let logs = logsIn;

  // 1. Expire finished temporary world events & clean occupation flags
  const occMap = world.locationOccupiedUntilDay!;
  for (const locId of Object.keys(occMap)) {
    if (occMap[locId] < world.day) {
      delete occMap[locId];
    }
  }

  let expiredAny = false;
  const nextEvs = (world.worldEvents ?? []).map((ev) => {
    if (ev.status === 'active' && ev.endDay !== undefined && world.day >= ev.endDay) {
      expiredAny = true;
      return {
        ...ev,
        status: 'expired' as const,
        outcome: ev.outcome ?? 'Dị tượng đã tự lắng xuống theo thời gian.',
      };
    }
    return ev;
  });
  if (expiredAny) world.worldEvents = nextEvs;

  // 2. Spawn autonomous world events periodically (deterministic via simRngState, no modal popup!)
  const activeCount = (world.worldEvents ?? []).filter((e) => e.status === 'active').length;
  if (activeCount < 4) {
    const roll = nextWorldRandom(world);

    // A) Qi anomaly (~1.2%/day)
    if (roll < 0.012 && !(world.worldEvents ?? []).some((e) => e.status === 'active' && e.kind === 'bien_dong_linh_khi')) {
      const surge = nextWorldRandom(world) < 0.58;
      const duration = nextWorldInt(world, 10, 18);
      const evtRes = recordWorldEvent(
        world,
        logs,
        {
          id: `evt_qi_d${world.day}_${surge ? 'up' : 'dn'}`,
          kind: 'bien_dong_linh_khi',
          title: surge ? 'Thiên Địa Linh Triều Bộc Phát' : 'Hàn Ám Linh Khí Đóng Băng',
          summary: surge
            ? `Linh khí ngũ châu dâng trào mạnh (+14% mật độ linh khí) trong ${duration} ngày.`
            : `Địa mạch biến động khiến linh khí suy giảm tạm thời (-12%) trong ${duration} ngày.`,
          startDay: world.day,
          endDay: world.day + duration,
          status: 'active',
          qiModifier: surge ? 0.14 : -0.12,
        },
        'the_gioi'
      );
      world = evtRes.world;
      logs = evtRes.logs;
    } else if (roll < 0.022) {
      // B) Discovery of an unclaimed ancient ruin / opportunity (~1.0%/day)
      const claimed = new Set(world.claimedWorldOpportunityIds ?? []);
      const openOpps = WORLD_OPPORTUNITIES.filter(
        (o) =>
          !claimed.has(o.id) &&
          !(world.worldEvents ?? []).some((e) => e.status === 'active' && e.locationId === o.locationId && e.kind === 'di_tich_phat_hien')
      );
      if (openOpps.length > 0) {
        const opp = openOpps[nextWorldInt(world, 0, openOpps.length - 1)];
        const loc = LOCATION_MAP[opp.locationId];
        const evtRes = recordWorldEvent(
          world,
          logs,
          {
            id: `evt_opp_${opp.id}_d${world.day}`,
            kind: 'di_tich_phat_hien',
            title: `Phát hiện truyền thừa: ${opp.title}`,
            summary: `${opp.summary} Địa điểm: ${loc?.name ?? opp.locationId}. Nếu không sớm tới đoạt, tán tu khác có thể chiếm lấy!`,
            startDay: world.day,
            endDay: world.day + 28,
            locationId: opp.locationId,
            continentId: loc?.continentId,
            status: 'active',
          },
          'su_kien'
        );
        world = evtRes.world;
        logs = evtRes.logs;
      }
    } else if (roll < 0.03) {
      // C) Beast tide / monster occupation of a wild region (~0.8%/day)
      const wildLocs = LOCATIONS.filter(
        (l) =>
          l.dangerLevel >= 2 &&
          l.dangerLevel <= 5 &&
          !l.hasShop &&
          (l.enemyIds?.length ?? 0) > 0 &&
          (occMap[l.id] ?? 0) < world.day
      );
      if (wildLocs.length > 0) {
        const loc = wildLocs[nextWorldInt(world, 0, wildLocs.length - 1)];
        const dur = nextWorldInt(world, 10, 16);
        occMap[loc.id] = world.day + dur;
        const curAbundance = world.locationResources?.[loc.id] ?? 100;
        world.locationResources![loc.id] = clamp(curAbundance - 12, 5, 100);
        const evtRes = recordWorldEvent(
          world,
          logs,
          {
            id: `evt_beast_${loc.id}_d${world.day}`,
            kind: 'yeu_thu_chiem_dong',
            title: `Thú Triều Chiếm Đóng ${loc.name}`,
            summary: `Bầy yêu thú hung hãn tràn ra chiếm đóng ${loc.name} trong ${dur} ngày, làm tê liệt tài nguyên khu vực!`,
            startDay: world.day,
            endDay: world.day + dur,
            locationId: loc.id,
            continentId: loc.continentId,
            status: 'active',
            dangerDelta: 1,
          },
          'the_gioi'
        );
        world = evtRes.world;
        logs = evtRes.logs;
      }
    }
  }

  // Note: Secret realm NPC bonus spoils while open & player hasn't entered
  if (world.secretRealms) {
    for (const def of SECRET_REALMS) {
      const entry = world.secretRealms[def.id];
      if (!entry || entry.openDaysLeft <= 0 || entry.enteredInCurrentSession) continue;
      if (entry.npcCompetitorIds.length > 0 && nextWorldRandom(world) < 0.06) {
        const aliveComp = entry.npcCompetitorIds.filter((id) => npcs.some((n) => n.id === id && n.alive));
        if (aliveComp.length > 0) {
          const winnerId = aliveComp[nextWorldInt(world, 0, aliveComp.length - 1)];
          const winner = npcs.find((n) => n.id === winnerId);
          if (winner) {
            winner.exp += 24 + def.dangerTier * 15;
            winner.spiritStones += 18 + def.dangerTier * 12;
          }
        }
      }
    }
  }

  return { world, logs };
}

// ---------------------------------------------------------------------------
// 6. RATIONAL FACTION ECONOMICS, DESTRUCTION & DIPLOMACY
// ---------------------------------------------------------------------------

export function destroyFactionPermanently(
  worldIn: WorldState,
  logsIn: LogEntry[],
  factionId: string,
  reason: string,
  destroyedByFactionId?: string
): { world: WorldState; logs: LogEntry[] } {
  const factions = { ...(worldIn.factions ?? {}) };
  const target = factions[factionId];
  if (!target || target.destroyed) {
    return { world: worldIn, logs: logsIn };
  }

  factions[factionId] = {
    ...target,
    destroyed: true,
    destroyedDay: worldIn.day,
    destroyedReason: reason,
    destroyedByFactionId,
    territories: [],
    manpower: 0,
    power: 0,
  };

  const destroyedList = Array.from(new Set([...(worldIn.destroyedFactionIds ?? []), factionId]));

  // End any remaining active wars involving the destroyed faction
  const wars = (worldIn.wars ?? []).map((w) => {
    if ((w.status === 'preparing' || w.status === 'active') && (w.attackerId === factionId || w.defenderId === factionId)) {
      return {
        ...w,
        status: 'ended' as const,
        endDay: worldIn.day,
        winnerId: w.attackerId === factionId ? w.defenderId : w.attackerId,
        summary: `${target.name} đã diệt vong, chiến sự tự động chấm dứt.`,
      };
    }
    return w;
  });

  const activeWars = wars.filter((w) => w.status === 'preparing' || w.status === 'active').length;

  let nextWorld: WorldState = {
    ...worldIn,
    factions,
    wars,
    sectWarActive: activeWars > 0,
    destroyedFactionIds: destroyedList,
  };

  const evtRes = recordWorldEvent(
    nextWorld,
    logsIn,
    {
      id: `evt_fac_collapse_${factionId}_d${nextWorld.day}`,
      kind: 'the_luc_suy_tuyet',
      title: `${target.name} Diệt Vong`,
      summary: reason,
      startDay: nextWorld.day,
      status: 'resolved',
      affectedFactionIds: destroyedByFactionId ? [factionId, destroyedByFactionId] : [factionId],
      outcome: reason,
    },
    'chien_tranh'
  );
  nextWorld = evtRes.world;
  const nextLogs = evtRes.logs;

  return { world: nextWorld, logs: nextLogs };
}

export function applyPlayerSectMonthlyCycle(
  playerIn: PlayerState,
  worldIn: WorldState,
  logsIn: LogEntry[]
): { player: PlayerState; world: WorldState; logs: LogEntry[] } {
  if (!playerIn.sectId) {
    return { player: playerIn, world: worldIn, logs: logsIn };
  }
  const sectDef = SECT_MAP[playerIn.sectId];
  const livingSect = worldIn.factions?.[playerIn.sectId];
  if (!sectDef || livingSect?.destroyed) {
    return { player: playerIn, world: worldIn, logs: logsIn };
  }
  const lastDay = worldIn.lastPlayerSectStipendDay ?? 1;
  if (worldIn.day - lastDay < 30) {
    return { player: playerIn, world: worldIn, logs: logsIn };
  }

  const tierStep = sectDef.tier === 'dai_tong' ? 16 : sectDef.tier === 'trung_tong' ? 13 : 10;
  const stones = (sectDef.benefitsDetail?.monthlyStonesBase ?? 12) + playerIn.sectRank * tierStep;
  const contrib = (sectDef.benefitsDetail?.monthlyContribBase ?? 6) + playerIn.sectRank * 4;
  const nextPlayer: PlayerState = {
    ...playerIn,
    spiritStones: playerIn.spiritStones + stones,
    sectContrib: playerIn.sectContrib + contrib,
  };
  const nextWorld: WorldState = {
    ...worldIn,
    lastPlayerSectStipendDay: worldIn.day,
  };
  const nextLogs = pushSimLog(
    logsIn,
    worldIn,
    'tong_mon',
    `Bổng lộc định kỳ từ ${sectDef.name}: +${stones} linh thạch, +${contrib} cống hiến.`
  );
  return { player: nextPlayer, world: nextWorld, logs: nextLogs };
}

export function stepFactionsEconomyDay(
  worldIn: WorldState,
  logsIn: LogEntry[]
): { world: WorldState; logs: LogEntry[] } {
  let world = ensureSimRngOnWorld({
    ...worldIn,
    factions: { ...(worldIn.factions ?? {}) },
    resourceGrowthCarry: { ...(worldIn.resourceGrowthCarry ?? {}) },
    locationResources: { ...(worldIn.locationResources ?? {}) },
    locationOccupiedUntilDay: { ...(worldIn.locationOccupiedUntilDay ?? {}) },
    wars: [...(worldIn.wars ?? [])],
  });
  let logs = logsIn;

  const factions = world.factions!;
  const carryMap = world.resourceGrowthCarry!;
  const resMap = world.locationResources!;
  const occMap = world.locationOccupiedUntilDay!;
  const wars = world.wars!;

  for (const id of Object.keys(factions)) {
    const f = factions[id];
    if (!f) continue;

    // Preserve destroyed factions strictly as destroyed!
    if (f.destroyed || (world.destroyedFactionIds ?? []).includes(id)) {
      if (!f.destroyed) {
        factions[id] = { ...f, destroyed: true, territories: [], manpower: 0, power: 0 };
      }
      continue;
    }

    const inActiveWar = wars.some(
      (w) => (w.status === 'preparing' || w.status === 'active') && (w.attackerId === id || w.defenderId === id)
    );

    // Territory income modulated by regional abundance and beast occupation
    let territoryIncome = 0;
    for (const tid of f.territories) {
      const abundance = resMap[tid] ?? 80;
      const occupiedPenalty = (occMap[tid] ?? 0) >= world.day ? 0.35 : 1;
      territoryIncome += (4 + (abundance / 100) * 8) * (1 + f.level * 0.12) * occupiedPenalty;
    }
    const baseManpowerIncome = f.isPlayerFaction ? f.manpower * 0.4 : f.manpower * 0.32;
    const totalIncome = territoryIncome + baseManpowerIncome;

    // Upkeep scales with level, manpower, and wartime logistics
    const upkeep = f.level * 5.2 + f.manpower * 0.28 + (inActiveWar ? 11 + f.manpower * 0.22 : 0);
    const netDaily = totalIncome - upkeep;

    const exact = (carryMap[id] ?? 0) + netDaily;
    const whole = exact >= 0 ? Math.floor(exact) : Math.ceil(exact);
    carryMap[id] = Number((exact - whole).toFixed(4));

    let nextRes = f.resources + whole;
    let nextManpower = f.manpower;
    let nextRep = f.reputation;
    let nextLevel = f.level;
    let upkeepCarry = f.upkeepCarry ?? 0;

    let upgradedLevel: number | null = null;

    if (nextRes < 0) {
      // Deficit causes desertion / manpower loss
      upkeepCarry += Math.abs(nextRes);
      nextRes = 0;
      if (upkeepCarry >= 18) {
        const loss = Math.min(nextManpower, Math.max(1, Math.floor(upkeepCarry / 18)));
        upkeepCarry = upkeepCarry % 18;
        nextManpower = Math.max(0, nextManpower - loss);
        nextRep = Math.max(0, nextRep - loss * 4);
      }
    } else {
      upkeepCarry = Math.max(0, upkeepCarry - 2);
      // Affluent non-war factions steadily recruit manpower (bounded by level cap)
      const capManpower = f.isPlayerFaction ? 40 + f.level * 20 : 60 + f.level * 28;
      if (!inActiveWar && nextRes >= f.level * 1200 && nextManpower < capManpower && nextWorldRandom(world) < 0.04) {
        nextManpower += 1;
        nextRes = Math.max(0, nextRes - 25);
      }
      const factionContinentId = getFactionContinentId(id, f.territories, LOCATION_MAP);
      const maxFactionLevel = getMaxFactionLevelForContinent(factionContinentId);
      if (!inActiveWar && !f.isPlayerFaction && nextLevel < maxFactionLevel && nextRes >= nextLevel * 4800 && nextManpower >= 45 + nextLevel * 12 && nextWorldRandom(world) < 0.008) {
        nextLevel += 1;
        nextRep += 60;
        upgradedLevel = nextLevel;
      }
    }

    // Permanent collapse if non-player faction runs out of manpower & territories
    if (!f.isPlayerFaction && (nextManpower <= 0 || f.territories.length === 0)) {
      factions[id] = { ...f, resources: 0, manpower: nextManpower, upkeepCarry };
      const colRes = destroyFactionPermanently(
        { ...world, factions },
        logs,
        id,
        `${f.name} kiệt quệ nhân lực và linh mạch, chính thức giải tán khỏi bản đồ Đông Vực.`
      );
      world = colRes.world;
      logs = colRes.logs;
      continue;
    }

    factions[id] = recomputeSimFactionPower({
      ...f,
      level: nextLevel,
      reputation: nextRep,
      resources: nextRes,
      manpower: nextManpower,
      upkeepCarry,
    });

    if (upgradedLevel !== null) {
      const evtRes = recordWorldEvent(
        { ...world, factions },
        logs,
        {
          id: `evt_fac_lvl_${id}_l${upgradedLevel}_d${world.day}`,
          kind: 'the_luc_thang_cap',
          title: `${f.name} thăng lên Cấp ${upgradedLevel}`,
          summary: `${f.name} thế lực hưng thịnh, tích tụ đủ linh thạch và nhân lực để mở rộng quy mô lên Cấp ${upgradedLevel}.`,
          startDay: world.day,
          locationId: f.territories[0],
          status: 'resolved',
          affectedFactionIds: [id],
          importance: 'major',
        },
        'the_gioi'
      );
      world = evtRes.world;
      logs = evtRes.logs;
    }
  }

  world.factions = factions;
  world.resourceGrowthCarry = carryMap;
  return { world, logs };
}

export function maybeInitiateRationalWarDay(
  worldIn: WorldState,
  logsIn: LogEntry[]
): { world: WorldState; logs: LogEntry[] } {
  const wars = worldIn.wars ?? [];
  const hasActiveWar = wars.some((w) => w.status === 'preparing' || w.status === 'active');
  if (hasActiveWar || worldIn.day - (worldIn.lastWarDay ?? 0) < 75) {
    return { world: worldIn, logs: logsIn };
  }

  let world = ensureSimRngOnWorld({ ...worldIn });
  // Low daily check (~1.2%/day after cooldown)
  if (nextWorldRandom(world) >= 0.012) {
    return { world, logs: logsIn };
  }

  const factions = world.factions ?? {};
  const alive = Object.values(factions).filter(
    (f) =>
      !f.destroyed &&
      !f.isPlayerFaction &&
      f.territories.length > 0 &&
      f.manpower >= 28 &&
      f.resources >= 500 &&
      world.day >= (f.peaceCooldownUntilDay ?? 0)
  );

  interface WarCandidate {
    atk: FactionState;
    def: FactionState;
    targetLocId: string;
    cause: string;
    score: number;
  }

  const candidates: WarCandidate[] = [];
  for (const atk of alive) {
    for (const def of alive) {
      if (atk.id === def.id) continue;
      if (atk.diplomacy[def.id] === 'ally' || def.diplomacy[atk.id] === 'ally') continue;
      // Do not launch suicidal wars against overwhelming giants
      if (atk.power < def.power * 0.72) continue;

      let score = 0;
      if (atk.diplomacy[def.id] === 'hostile') score += 45;
      else if (atk.alignment !== def.alignment && (atk.alignment === 'Ma đạo' || def.alignment === 'Ma đạo')) score += 25;
      else score -= 25; // Peaceful/same-alignment factions resist pointless wars

      if (atk.power >= def.power * 1.15) score += 20;
      // Border proximity check via connectedLocationIds
      const touchesBorder = atk.territories.some((atId) => {
        const neighbors = LOCATION_MAP[atId]?.connectedLocationIds ?? [];
        return def.territories.some((dtId) => neighbors.includes(dtId));
      });
      if (touchesBorder) score += 18;

      if (score >= 45) {
        const targetLocId = def.territories[0];
        const targetName = LOCATION_MAP[targetLocId]?.name ?? targetLocId;
        const cause =
          atk.alignment === 'Chính đạo' && def.alignment === 'Ma đạo'
            ? `Thảo phạt ma đạo, bảo vệ linh mạch ${targetName}`
            : `Tranh đoạt tài nguyên và quyền kiểm soát ${targetName}`;
        candidates.push({ atk, def, targetLocId, cause, score });
      }
    }
  }

  if (candidates.length === 0) return { world, logs: logsIn };

  candidates.sort((a, b) => b.score - a.score);
  const top = candidates.slice(0, Math.min(2, candidates.length));
  const pick = top[nextWorldInt(world, 0, top.length - 1)];

  const war: FactionWarState = {
    id: makeSimId(world, 'war'),
    attackerId: pick.atk.id,
    defenderId: pick.def.id,
    cause: pick.cause,
    targetLocationId: pick.targetLocId,
    status: 'preparing',
    startDay: world.day,
    warScore: 0,
    attackerCasualties: 0,
    defenderCasualties: 0,
    scoreCarry: 0,
    casualtyCarry: 0,
  };

  const nextFactions = {
    ...factions,
    [pick.atk.id]: { ...pick.atk, diplomacy: { ...pick.atk.diplomacy, [pick.def.id]: 'hostile' as const } },
    [pick.def.id]: { ...pick.def, diplomacy: { ...pick.def.diplomacy, [pick.atk.id]: 'hostile' as const } },
  };

  let nextWorld: WorldState = {
    ...world,
    factions: nextFactions,
    wars: [war, ...wars].slice(0, 20),
    sectWarActive: true,
    lastWarDay: world.day,
    worldTension: clamp(world.worldTension + 14, 0, 100),
  };

  const evtRes = recordWorldEvent(
    nextWorld,
    logsIn,
    {
      id: `evt_war_start_${war.id}`,
      kind: 'chien_tranh_bung_no',
      title: `${pick.atk.name} tuyên chiến ${pick.def.name}`,
      summary: pick.cause,
      startDay: nextWorld.day,
      locationId: pick.targetLocId,
      status: 'resolved',
      affectedFactionIds: [pick.atk.id, pick.def.id],
    },
    'chien_tranh'
  );
  nextWorld = evtRes.world;
  return { world: nextWorld, logs: evtRes.logs };
}

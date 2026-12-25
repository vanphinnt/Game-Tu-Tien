import { LOCATION_MAP, SECT_MAP, WORLD_CONTINENT_MAP } from '../data/gameData';
import type {
  NpcState,
  WorldEventImportance,
  WorldEventKind,
  WorldEventRecord,
  WorldState,
} from '../types/game';

export type WorldHistoryCategory =
  | 'all'
  | 'npc'
  | 'clan'
  | 'faction'
  | 'war'
  | 'world_shift'
  | 'secret_realm'
  | 'player_milestone';

export const WORLD_HISTORY_CATEGORIES: Array<{
  id: WorldHistoryCategory;
  label: string;
}> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'npc', label: 'Nhân mạch & Tu sĩ' },
  { id: 'clan', label: 'Gia tộc & Truyền thừa' },
  { id: 'faction', label: 'Thế lực & Kế vị' },
  { id: 'war', label: 'Chiến tranh' },
  { id: 'world_shift', label: 'Thiên địa dị tượng' },
  { id: 'secret_realm', label: 'Bí cảnh & Di tích' },
  { id: 'player_milestone', label: 'Cột mốc bản thân' },
];

export const WORLD_EVENT_KIND_LABEL: Record<WorldEventKind, string> = {
  bien_dong_linh_khi: 'Biến động linh khí',
  bi_canh_mo: 'Bí cảnh khai mở',
  bi_canh_dong: 'Bí cảnh khép lại',
  di_tich_phat_hien: 'Phát hiện truyền thừa',
  chien_tranh_bung_no: 'Chiến tranh bùng nổ',
  chien_tranh_ket_thuc: 'Chiến tranh kết thúc',
  npc_doat_co_duyen: 'Tu sĩ đoạt cơ duyên',
  yeu_thu_chiem_dong: 'Thú triều chiếm đóng',
  the_luc_suy_tuyet: 'Thế lực diệt vong',
  cao_thu_van_lac: 'Tu sĩ vẫn lạc',
  npc_dot_pha: 'Tu sĩ đột phá đại cảnh giới',
  the_luc_thang_cap: 'Thế lực thăng cấp',
  player_cot_moc: 'Cột mốc tu đạo',
  dau_gia_ket_thuc: 'Đấu giá tất toán',
  truyen_thua_doat: 'Kế thừa di tích',
  gia_toc_thanh_lap: 'Gia tộc thành lập',
  gia_toc_thua_ke: 'Gia tộc thừa kế',
  gia_toc_chia_nhanh: 'Gia tộc chia nhánh',
  gia_toc_sat_nhap: 'Gia tộc sáp nhập',
  gia_toc_di_cu: 'Gia tộc di cư',
  gia_toc_tuyet_tu: 'Gia tộc tuyệt tự',
  gia_toc_phuc_hung: 'Gia tộc phục hưng',
  npc_sinh_ha: 'Hậu duệ chào đời',
  npc_ket_duyen: 'Tu sĩ kết duyên',
  npc_thu_de: 'Thu nhận đệ tử',
  the_luc_ke_vi: 'Thế lực kế vị',
  the_luc_noi_loan: 'Nội loạn kế vị',
  truyen_thua_tranh_chap: 'Di sản tranh chấp',
};

export const IMPORTANCE_LABEL: Record<WorldEventImportance, string> = {
  critical: 'Trọng đại',
  major: 'Nổi bật',
  normal: 'Thông thường',
  low: 'Nhỏ',
};

const IMPORTANCE_WEIGHT: Record<WorldEventImportance, number> = {
  critical: 4,
  major: 3,
  normal: 2,
  low: 1,
};

export function classifyWorldHistoryCategory(
  event: Pick<WorldEventRecord, 'kind'>
): Exclude<WorldHistoryCategory, 'all'> {
  switch (event.kind) {
    case 'npc_dot_pha':
    case 'cao_thu_van_lac':
    case 'npc_doat_co_duyen':
    case 'npc_sinh_ha':
    case 'npc_ket_duyen':
    case 'npc_thu_de':
      return 'npc';
    case 'gia_toc_thanh_lap':
    case 'gia_toc_thua_ke':
    case 'gia_toc_chia_nhanh':
    case 'gia_toc_sat_nhap':
    case 'gia_toc_di_cu':
    case 'gia_toc_tuyet_tu':
    case 'gia_toc_phuc_hung':
    case 'truyen_thua_tranh_chap':
      return 'clan';
    case 'the_luc_suy_tuyet':
    case 'the_luc_thang_cap':
    case 'dau_gia_ket_thuc':
    case 'the_luc_ke_vi':
    case 'the_luc_noi_loan':
      return 'faction';
    case 'chien_tranh_bung_no':
    case 'chien_tranh_ket_thuc':
      return 'war';
    case 'bien_dong_linh_khi':
    case 'yeu_thu_chiem_dong':
      return 'world_shift';
    case 'bi_canh_mo':
    case 'bi_canh_dong':
    case 'di_tich_phat_hien':
    case 'truyen_thua_doat':
      return 'secret_realm';
    case 'player_cot_moc':
      return 'player_milestone';
  }
}

export function getWorldEventImportance(
  event: Pick<WorldEventRecord, 'kind' | 'importance'>
): WorldEventImportance {
  if (event.importance) return event.importance;
  switch (event.kind) {
    case 'the_luc_suy_tuyet':
    case 'chien_tranh_ket_thuc':
    case 'cao_thu_van_lac':
    case 'player_cot_moc':
    case 'gia_toc_tuyet_tu':
    case 'the_luc_noi_loan':
      return 'critical';
    case 'chien_tranh_bung_no':
    case 'bi_canh_mo':
    case 'di_tich_phat_hien':
    case 'npc_doat_co_duyen':
    case 'npc_dot_pha':
    case 'the_luc_thang_cap':
    case 'truyen_thua_doat':
    case 'the_luc_ke_vi':
    case 'gia_toc_chia_nhanh':
    case 'gia_toc_sat_nhap':
    case 'gia_toc_phuc_hung':
    case 'gia_toc_thanh_lap':
    case 'truyen_thua_tranh_chap':
      return 'major';
    case 'bien_dong_linh_khi':
    case 'yeu_thu_chiem_dong':
    case 'dau_gia_ket_thuc':
    case 'bi_canh_dong':
    case 'gia_toc_thua_ke':
    case 'gia_toc_di_cu':
    case 'npc_sinh_ha':
    case 'npc_ket_duyen':
    case 'npc_thu_de':
      return 'normal';
  }
}

/**
 * Keeps ALL active world events, and bounds historical (resolved/expired) events while
 * protecting critical and major milestones from being evicted by routine world churn.
 */
export function retainBoundedWorldEvents(
  events: WorldEventRecord[],
  maxInactive = 220
): WorldEventRecord[] {
  const active: WorldEventRecord[] = [];
  const inactive: WorldEventRecord[] = [];

  for (const ev of events) {
    if (ev.status === 'active') active.push(ev);
    else inactive.push(ev);
  }

  if (inactive.length <= maxInactive) {
    return [...active, ...inactive];
  }

  const indexed = inactive.map((ev, idx) => ({
    ev,
    idx,
    importance: getWorldEventImportance(ev),
  }));

  const critical = indexed.filter((x) => x.importance === 'critical');
  const major = indexed.filter((x) => x.importance === 'major');
  const routine = indexed.filter((x) => x.importance === 'normal' || x.importance === 'low');

  const kept: typeof indexed = [];
  // Keep up to 75% capacity of critical events (newest first by array order / startDay)
  const criticalCap = Math.max(20, Math.floor(maxInactive * 0.75));
  for (const item of critical.slice(0, criticalCap)) {
    kept.push(item);
  }

  // Fill remaining slots with major events first, then routine events
  const remAfterCritical = Math.max(0, maxInactive - kept.length);
  const majorKeepCount = Math.min(major.length, remAfterCritical);
  for (const item of major.slice(0, majorKeepCount)) {
    kept.push(item);
  }

  const remAfterMajor = Math.max(0, maxInactive - kept.length);
  for (const item of routine.slice(0, remAfterMajor)) {
    kept.push(item);
  }

  // Preserve chronological recency (newest first)
  kept.sort((a, b) => {
    if (b.ev.startDay !== a.ev.startDay) return b.ev.startDay - a.ev.startDay;
    return a.idx - b.idx;
  });

  return [...active, ...kept.map((k) => k.ev)];
}

export interface WorldHistoryFilterOptions {
  category?: WorldHistoryCategory;
  search?: string;
  continentId?: string;
  locationId?: string;
  npcId?: string;
  factionId?: string;
  clanId?: string;
  importance?: WorldEventImportance | 'all';
  dayFrom?: number;
  dayTo?: number;
  knownOnly?: boolean;
}

export function resolveEventContinentId(event: WorldEventRecord): string | undefined {
  if (event.continentId) return event.continentId;
  if (event.locationId) return LOCATION_MAP[event.locationId]?.continentId;
  return undefined;
}

export function filterWorldHistoryEvents(
  events: WorldEventRecord[],
  filters: WorldHistoryFilterOptions = {}
): WorldEventRecord[] {
  const {
    category = 'all',
    search = '',
    continentId = '',
    locationId = '',
    npcId = '',
    factionId = '',
    clanId = '',
    importance = 'all',
    dayFrom,
    dayTo,
    knownOnly = false,
  } = filters;

  const q = search.trim().toLowerCase();

  const indexed = events
    .map((ev, idx) => ({ ev, idx }))
    .filter(({ ev }) => {
      if (knownOnly && ev.playerKnown === false) {
        return false;
      }
      if (category !== 'all' && classifyWorldHistoryCategory(ev) !== category) {
        return false;
      }
      if (importance !== 'all' && getWorldEventImportance(ev) !== importance) {
        return false;
      }
      if (continentId) {
        const cId = resolveEventContinentId(ev);
        if (cId !== continentId) return false;
      }
      if (locationId && ev.locationId !== locationId) {
        return false;
      }
      if (npcId && !(ev.affectedNpcIds ?? []).includes(npcId)) {
        return false;
      }
      if (factionId && !(ev.affectedFactionIds ?? []).includes(factionId)) {
        return false;
      }
      if (clanId && !(ev.affectedClanIds ?? []).includes(clanId)) {
        return false;
      }
      if (dayFrom !== undefined && Number.isFinite(dayFrom)) {
        const effectiveEnd = ev.endDay ?? ev.startDay;
        if (effectiveEnd < dayFrom && ev.startDay < dayFrom) return false;
      }
      if (dayTo !== undefined && Number.isFinite(dayTo)) {
        if (ev.startDay > dayTo) return false;
      }
      if (q) {
        const locName = ev.locationId ? LOCATION_MAP[ev.locationId]?.name ?? '' : '';
        const haystack = `${ev.title} ${ev.summary} ${ev.cause ?? ''} ${ev.outcome ?? ''} ${ev.stateDeltaSummary ?? ''} ${ev.sourceInfo ?? ''} ${locName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

  indexed.sort((a, b) => {
    if (b.ev.startDay !== a.ev.startDay) return b.ev.startDay - a.ev.startDay;
    const endA = a.ev.endDay ?? a.ev.startDay;
    const endB = b.ev.endDay ?? b.ev.startDay;
    if (endB !== endA) return endB - endA;
    return a.idx - b.idx;
  });

  return indexed.map((x) => x.ev);
}

export interface ResolvedHistoryNpcTarget {
  id: string;
  name: string;
  alive: boolean;
  canNavigate: boolean;
  disabledReason?: string;
}

export interface ResolvedHistoryFactionTarget {
  id: string;
  name: string;
  destroyed: boolean;
  canNavigate: boolean;
  disabledReason?: string;
}

export interface ResolvedHistoryLocationTarget {
  id: string;
  name: string;
  continentId?: string;
  continentName?: string;
  canNavigate: boolean;
}

export interface ResolvedHistoryTargets {
  npcs: ResolvedHistoryNpcTarget[];
  factions: ResolvedHistoryFactionTarget[];
  location: ResolvedHistoryLocationTarget | null;
}

export function resolveHistoryEntityTargets(
  event: WorldEventRecord,
  world: WorldState,
  npcs: NpcState[]
): ResolvedHistoryTargets {
  const npcTargets: ResolvedHistoryNpcTarget[] = (event.affectedNpcIds ?? []).map((id) => {
    const npc = npcs.find((n) => n.id === id);
    if (!npc) {
      return {
        id,
        name: id,
        alive: false,
        canNavigate: false,
        disabledReason: 'Không còn dữ liệu tu sĩ',
      };
    }
    if (!npc.alive) {
      return {
        id,
        name: npc.name,
        alive: false,
        canNavigate: false,
        disabledReason: 'Đã vẫn lạc',
      };
    }
    return {
      id,
      name: npc.name,
      alive: true,
      canNavigate: true,
    };
  });

  const factionsMap = world.factions ?? {};
  const destroyedSet = new Set(world.destroyedFactionIds ?? []);
  const factionTargets: ResolvedHistoryFactionTarget[] = (event.affectedFactionIds ?? []).map((id) => {
    const fac = factionsMap[id];
    const sectDef = SECT_MAP[id];
    if (!fac) {
      const destroyed = destroyedSet.has(id);
      return {
        id,
        name: sectDef?.name ?? id,
        destroyed,
        canNavigate: false,
        disabledReason: destroyed ? 'Đã diệt vong' : 'Chưa xuất hiện trên bản đồ thế lực',
      };
    }
    if (fac.destroyed || destroyedSet.has(id)) {
      return {
        id,
        name: fac.name,
        destroyed: true,
        canNavigate: false,
        disabledReason: 'Đã diệt vong',
      };
    }
    return {
      id,
      name: fac.name,
      destroyed: false,
      canNavigate: true,
    };
  });

  let locationTarget: ResolvedHistoryLocationTarget | null = null;
  if (event.locationId) {
    const loc = LOCATION_MAP[event.locationId];
    if (loc) {
      const cont = loc.continentId ? WORLD_CONTINENT_MAP[loc.continentId] : undefined;
      locationTarget = {
        id: loc.id,
        name: loc.name,
        continentId: loc.continentId,
        continentName: cont?.name,
        canNavigate: true,
      };
    }
  }

  return {
    npcs: npcTargets,
    factions: factionTargets,
    location: locationTarget,
  };
}

export interface OfflineActivityHighlight {
  event: WorldEventRecord;
  category: Exclude<WorldHistoryCategory, 'all'>;
  importance: WorldEventImportance;
}

export interface OfflineActivitySummaryData {
  fromDay: number;
  toDay: number;
  elapsedDays: number;
  totalEvents: number;
  highlights: OfflineActivityHighlight[];
  categoryCounts: Partial<Record<Exclude<WorldHistoryCategory, 'all'>, number>>;
  isQuiet: boolean;
}

export function getOfflineActivitySummary(
  world: WorldState,
  fromDay: number,
  toDay: number,
  elapsedDaysOverride?: number,
  maxHighlights = 8
): OfflineActivitySummaryData {
  const safeFrom = Math.min(fromDay, toDay);
  const safeTo = Math.max(fromDay, toDay);
  const elapsedDays =
    elapsedDaysOverride !== undefined
      ? Math.max(0, elapsedDaysOverride)
      : Math.max(0, safeTo - safeFrom + 1);

  const matching = (world.worldEvents ?? []).filter(
    (ev) => ev.startDay >= safeFrom && ev.startDay <= safeTo
  );

  const categoryCounts: Partial<Record<Exclude<WorldHistoryCategory, 'all'>, number>> = {};
  const wrapped: OfflineActivityHighlight[] = matching.map((event) => {
    const category = classifyWorldHistoryCategory(event);
    const importance = getWorldEventImportance(event);
    categoryCounts[category] = (categoryCounts[category] ?? 0) + 1;
    return { event, category, importance };
  });

  wrapped.sort((a, b) => {
    const wDiff = IMPORTANCE_WEIGHT[b.importance] - IMPORTANCE_WEIGHT[a.importance];
    if (wDiff !== 0) return wDiff;
    return b.event.startDay - a.event.startDay;
  });

  return {
    fromDay: safeFrom,
    toDay: safeTo,
    elapsedDays,
    totalEvents: matching.length,
    highlights: wrapped.slice(0, maxHighlights),
    categoryCounts,
    isQuiet: matching.length === 0,
  };
}

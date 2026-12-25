import {
  EQUIP_SLOT_META,
  QUALITY_9_META,
} from '../data/equipmentData';
import {
  ALL_ITEMS,
  BEAST_MAP,
  ENEMIES,
  ITEM_CATEGORY_LABEL,
  ITEM_MAP,
  LOCATIONS,
  REALMS,
  RECIPES,
  SECTS,
  SHOP_SELL_MULT,
  TECHNIQUE_MAP,
} from '../data/gameData';
import { ANCIENT_RUINS, SECRET_REALMS } from '../data/phase4Data';
import { getExpandedSectShopEntries, getLocationShopItems } from '../data/shopCatalogData';
import { getRequiredRealmForItem, resolveGradeInfo } from '../data/tierSystem';
import { getRestorationRecipeForFragment } from '../data/fragmentItems';
import { EQUIPMENT_SET_MAP } from '../data/equipmentSetsData';
import {
  computeItemStatBreakdown,
  getEquipmentInstanceState,
  type ItemStatBreakdownRow,
} from './equipmentFoundation';
import { getItemEligibilityReason } from './items/itemEligibility';
import { getQualityMeta } from '../data/items/itemQualityConfig';
import { CANONICAL_GRADE_META } from '../data/items/itemGradeConfig';
import {
  getEffectiveItemBaseStats,
  getItemGradeQualityBadge,
  resolveEffectiveGradeAndQuality,
} from './items/itemStats';
import { getPillPrimaryGroup, isBreakthroughAidPill } from './items/pillToxicity';
import {
  INHERITANCE_TIER_META,
  TECHNIQUE_KIND_LABEL,
  getTechniqueCultivationMultiplier,
  inferInheritanceTier,
  inferMaxCultivationRealmIndex,
  inferTechniqueKind,
} from './techniqueAffinity';
import type { ItemEligibilityResult, ItemGrade, UnifiedItemQuality } from '../types/item';
import type {
  CoreStats,
  EquipSlot,
  EquipmentInstanceState,
  ExtendedStats,
  ForgedEquipmentInstance,
  ItemAcquisitionSource,
  ItemAcquisitionSourceType,
  ItemCategory,
  ItemDef,
  ItemProvenanceEntry,
  ItemQuality,
  PlayerState,
  WeaponArchetype,
  WorldState,
} from '../types/game';

export interface ItemTaxonomyInfo {
  category: ItemCategory;
  categoryLabel: string;
  subtypeCode: string;
  subtypeLabel: string;
  gradeTier: string;
  gradeLabel: string;
  gradeColor: string;
  gradeBgColor: string;
  gradeBorderColor: string;
  levelPath: [string, string, string];
}

export interface ItemLabeledValue {
  label: string;
  value: string;
  tone?: 'neutral' | 'positive' | 'negative' | 'accent';
}

export interface ItemCompareRow {
  label: string;
  nextValue: number;
  currentValue: number;
  delta: number;
  isPct?: boolean;
}

export interface ItemWorldSourceHint {
  kind: 'shop' | 'sect_shop' | 'gather' | 'craft' | 'loot' | 'secret_realm' | 'ruin';
  label: string;
  detail?: string;
}

export interface ItemProvenanceView {
  entries: ItemProvenanceEntry[];
  attributedQty: number;
  unknownQty: number;
  hasRecordedProvenance: boolean;
}

export interface ItemInspectionData {
  id: string;
  name: string;
  description: string;
  isForged: boolean;
  forgedItem?: ForgedEquipmentInstance;
  itemDef?: ItemDef;
  taxonomy: ItemTaxonomyInfo;
  equipSlot?: EquipSlot;
  equipSlotLabel?: string;
  weaponArchetypeLabel?: string;
  element?: string;
  requiredRealmIndex: number;
  requiredRealmLabel: string;
  requirementRows: ItemLabeledValue[];
  statRows: ItemLabeledValue[];
  effectRows: ItemLabeledValue[];
  forgedAffixRows: ItemLabeledValue[];
  specialNote?: string;
  sellPrice: number;
  buyPrice?: number;
  ownedQty: number;
  equippedCount: number;
  isEquippedNow: boolean;
  equippedAtSlotLabel?: string;
  compareTargetName?: string;
  compareDeltaRows: ItemCompareRow[];
  provenance: ItemProvenanceView;
  worldSources: ItemWorldSourceHint[];
  usageHints: string[];
  // Stage 9 fields
  statBreakdowns: ItemStatBreakdownRow[];
  enhanceLevel: number;
  refineLevel: number;
  recommendedRealmLabel?: string;
  effectiveMaxRealmLabel?: string;
  completenessLabel?: string;
  isIncomplete?: boolean;
  restorationHint?: string;
  realmRequirementNote?: string;
  // System Reforge unified grade / quality / eligibility metadata
  unifiedGrade?: ItemGrade;
  unifiedGradeLabel?: string;
  unifiedQuality?: UnifiedItemQuality;
  unifiedQualityLabel?: string;
  unifiedBadgeLabel?: string;
  eligibility?: ItemEligibilityResult;
  isQuestItem?: boolean;
  isTradable?: boolean;
  isCraftable?: boolean;
  isUpgradable?: boolean;
}

const COMPLETENESS_LABEL: Record<string, string> = {
  complete: 'Hoàn chỉnh',
  fragment: 'Mảnh vỡ',
  remnant_manual: 'Tàn quyển',
  damaged_artifact: 'Phôi hư tổn',
  ancient_formula: 'Đan phương cổ',
  sealed: 'Đang phong ấn',
};

export const SOURCE_TYPE_LABEL: Record<ItemAcquisitionSourceType, string> = {
  craft: 'Chế tạo / Luyện khí',
  shop: 'Mua tại Phường thị / Thương điếm',
  sect_shop: 'Đổi tại Tàng Bảo Các Tông môn',
  npc_trade: 'Giao dịch với Tu sĩ',
  auction: 'Đấu giá hội',
  loot_enemy: 'Chiến lợi phẩm đánh quái',
  loot_boss: 'Chiến lợi phẩm hạ Boss',
  gather: 'Thu thập ngoài thế giới',
  garden: 'Thu hoạch Dược viên Động phủ',
  secret_realm: 'Cơ duyên / Kho báu Bí cảnh',
  ruin: 'Truyền thừa Di tích cổ',
  quest: 'Phần thưởng Nhiệm vụ',
  event: 'Kỳ ngộ / Sự kiện thế giới',
  disciple: 'Đệ tử nộp / Luyện chế',
  initial: 'Vật phẩm xuất thân ban đầu',
};

const ARCHETYPE_LABEL: Record<WeaponArchetype, string> = {
  kiem: 'Kiếm khí',
  dao: 'Đao khí',
  thuong: 'Thương khí',
  kich: 'Kích binh',
  cung: 'Cung nỏ',
  phi_kiem: 'Phi kiếm',
  phap_truong: 'Pháp trượng',
  khien: 'Thuẫn / Khiên',
  giap: 'Giáp trụ',
  phap_bao: 'Pháp bảo',
  nhan: 'Nhẫn linh',
  ngoc_boi: 'Ngọc bội',
  ho_than: 'Hộ thân bảo',
};

const QUALITY_LABEL: Record<ItemQuality, string> = {
  ha_pham: 'Hạ phẩm',
  trung_pham: 'Trung phẩm',
  thuong_pham: 'Thượng phẩm',
  cuc_pham: 'Cực phẩm',
  hoan_my: 'Hoàn mỹ',
};

const FORGED_TIER_LABEL: Record<ForgedEquipmentInstance['tier'], string> = {
  pham_khi: 'Phàm khí',
  linh_khi: 'Linh khí',
  phap_bao: 'Pháp bảo',
  co_bao: 'Cổ bảo',
};

const CORE_STAT_LABEL: Record<keyof CoreStats, string> = {
  maxHp: 'Sinh lực tối đa',
  hp: 'Hồi Sinh lực',
  maxMp: 'Linh lực tối đa',
  mp: 'Hồi Linh lực',
  spiritSense: 'Thần thức',
  atk: 'Công kích',
  def: 'Phòng ngự',
  spd: 'Tốc độ',
  comprehension: 'Ngộ tính',
  rootBone: 'Căn cốt',
  luck: 'Khí vận',
};

const EXTENDED_STAT_LABEL: Record<keyof ExtendedStats, string> = {
  accPct: 'Chính xác',
  evaPct: 'Né tránh',
  critPct: 'Bạo kích',
  critResPct: 'Kháng bạo',
  armorPenPct: 'Xuyên giáp',
  statusResPct: 'Kháng hiệu ứng',
  lifestealPct: 'Hút sinh mệnh',
  mpDrainPct: 'Hút linh lực',
  skillDmgPct: 'Sát thương kỹ năng',
  elementDmgPct: 'Sát thương ngũ hành',
  beastDmgPct: 'Khắc chế yêu thú',
  tribulationResistPct: 'Kháng Thiên Kiếp',
  pillEffPct: 'Hiệu lực đan dược',
  detectPct: 'Trinh sát / Thần niệm',
  cultivationPct: 'Tốc độ tu luyện',
  beastStatPct: 'Cường hóa linh thú',
  magPenPct: 'Xuyên kháng pháp',
  critDmgPct: 'Sát thương bạo kích',
  elementResPct: 'Kháng nguyên tố',
  hpRegenFlat: 'Hồi HP mỗi lượt',
  mpRegenFlat: 'Hồi MP mỗi lượt',
};

const PILL_GROUP_SUBTYPE: Record<string, { code: string; label: string }> = {
  hoi_hp: { code: 'dan_hoi_phuc', label: 'Đan hồi sinh lực' },
  hoi_mp: { code: 'dan_hoi_linh', label: 'Đan hồi linh lực' },
  hoi_thuong: { code: 'dan_tri_thuong', label: 'Đan trị thương' },
  giai_doc: { code: 'dan_giai_doc', label: 'Đan giải đan độc' },
  tu_luyen: { code: 'dan_tu_luyen', label: 'Đan trợ tu luyện' },
  ngo_tinh: { code: 'dan_ngo_tinh', label: 'Đan khai ngộ' },
  can_cot: { code: 'dan_can_cot', label: 'Đan tẩy tủy / Căn cốt' },
  dot_pha: { code: 'dan_dot_pha', label: 'Đan trợ đột phá' },
  chien_dau: { code: 'dan_chien_dau', label: 'Đan tăng chiến lực' },
  linh_thu: { code: 'dan_linh_thu', label: 'Đan dưỡng linh thú' },
  thien_kiep: { code: 'dan_thien_kiep', label: 'Đan hộ kiếp' },
  dac_biet: { code: 'dan_dac_biet', label: 'Kỳ đan đặc biệt' },
};

const RESOURCE_SUBTYPE_LABEL: Record<string, string> = {
  linh_thao: 'Linh thảo dược liệu',
  linh_qua: 'Linh quả kỳ trân',
  khoang_thach: 'Khoáng thạch rèn khí',
  kim_loai: 'Kim loại tinh luyện',
  yeu_thu_lieu: 'Nguyên liệu yêu thú',
  linh_thuy: 'Linh thủy tinh túy',
  linh_moc: 'Linh mộc luyện bảo',
  di_hoa: 'Dị hỏa / Hỏa tinh',
  linh_tinh: 'Linh tinh năng lượng',
  tai_lieu_co: 'Cổ thư / Phù bản',
  nguyen_lieu_hiem: 'Kỳ vật hiếm có',
};

const MAX_PROVENANCE_ENTRIES_PER_ITEM = 20;

// ---------------------------------------------------------------------------
// 1. 3-LEVEL ITEM TAXONOMY (Category -> Subtype -> Grade/Rarity)
// ---------------------------------------------------------------------------

export function classifyItemTaxonomy(item: ItemDef): ItemTaxonomyInfo {
  const categoryLabel = ITEM_CATEGORY_LABEL[item.category] ?? item.category;
  const grade = resolveGradeInfo(item);

  let subtypeCode = `${item.category}_chung`;
  let subtypeLabel = categoryLabel;

  switch (item.category) {
    case 'phap_bao': {
      const slot = item.equipSlot ?? 'treasure';
      const slotMeta = EQUIP_SLOT_META[slot];
      const arch = item.weaponArchetype ? ARCHETYPE_LABEL[item.weaponArchetype] : null;
      subtypeCode = item.weaponArchetype ? `equip_${slot}_${item.weaponArchetype}` : `equip_${slot}`;
      subtypeLabel = arch && slot === 'weapon' ? `${slotMeta.shortLabel} (${arch})` : slotMeta.label;
      break;
    }
    case 'dan_duoc': {
      if (item.pillMeta?.group && PILL_GROUP_SUBTYPE[item.pillMeta.group]) {
        subtypeCode = PILL_GROUP_SUBTYPE[item.pillMeta.group].code;
        subtypeLabel = PILL_GROUP_SUBTYPE[item.pillMeta.group].label;
      } else if (item.consumable?.breakthroughBonus) {
        subtypeCode = 'dan_dot_pha';
        subtypeLabel = 'Đan trợ đột phá';
      } else if (item.consumable?.healInjury) {
        subtypeCode = 'dan_tri_thuong';
        subtypeLabel = 'Đan trị thương';
      } else if (item.consumable?.exp) {
        subtypeCode = 'dan_tu_luyen';
        subtypeLabel = 'Đan trợ tu luyện';
      } else if (item.consumable?.lifespan) {
        subtypeCode = 'dan_tho_nguyen';
        subtypeLabel = 'Đan diên thọ';
      } else if (item.consumable?.mp) {
        subtypeCode = 'dan_hoi_linh';
        subtypeLabel = 'Đan hồi linh lực';
      } else if (item.consumable?.hp) {
        subtypeCode = 'dan_hoi_phuc';
        subtypeLabel = 'Đan hồi sinh lực';
      } else {
        subtypeCode = 'dan_dac_biet';
        subtypeLabel = 'Đan dược hỗ trợ';
      }
      break;
    }
    case 'cong_phap': {
      const tech = item.consumable?.teachTechniqueId
        ? TECHNIQUE_MAP[item.consumable.teachTechniqueId]
        : undefined;
      const el = tech?.element ?? item.element;
      subtypeCode = el ? `cong_phap_${el.toLowerCase()}` : 'cong_phap_can_ban';
      subtypeLabel = el ? `Bí tịch hệ ${el}` : 'Công pháp tu luyện';
      break;
    }
    case 'linh_thao': {
      if (item.resourceMeta?.resourceType) {
        subtypeCode = `herb_${item.resourceMeta.resourceType}`;
        subtypeLabel = RESOURCE_SUBTYPE_LABEL[item.resourceMeta.resourceType] ?? 'Linh thảo dược liệu';
      } else {
        subtypeCode = 'herb_duoc_lieu';
        subtypeLabel = 'Linh thảo dược liệu';
      }
      break;
    }
    case 'khoang_thach': {
      if (item.socketStoneStats || item.socketStoneExtended) {
        subtypeCode = 'stone_kham_trang_bi';
        subtypeLabel = 'Bảo thạch khảm trang bị';
      } else if (item.resourceMeta?.resourceType) {
        subtypeCode = `ore_${item.resourceMeta.resourceType}`;
        subtypeLabel = RESOURCE_SUBTYPE_LABEL[item.resourceMeta.resourceType] ?? 'Khoáng thạch rèn khí';
      } else {
        subtypeCode = 'ore_nguyen_lieu';
        subtypeLabel = 'Khoáng thạch & Tinh kim';
      }
      break;
    }
    case 'phu_luc': {
      const scope = item.talismanMeta?.scope;
      if (item.consumable?.fleeBonus || item.talismanMeta?.group === 'toc_hanh' || item.talismanMeta?.group === 'truyen_tong') {
        subtypeCode = 'phu_don_hanh';
        subtypeLabel = 'Phù độn hành / Truyền tống';
      } else if (item.consumable?.shield || item.talismanMeta?.group === 'phong_ngu' || item.talismanMeta?.group === 'ho_than') {
        subtypeCode = 'phu_ho_than';
        subtypeLabel = 'Phù hộ thân / Phòng ngự';
      } else if (item.consumable?.combatDmg || item.consumable?.stunTurns || scope === 'combat') {
        subtypeCode = 'phu_chien_dau';
        subtypeLabel = 'Phù công kích / Khống chế';
      } else {
        subtypeCode = 'phu_phu_tro';
        subtypeLabel = 'Phù lục phụ trợ';
      }
      break;
    }
    case 'tran_ban': {
      const scope = item.formationMeta?.scope;
      if (scope === 'dong_phu') {
        subtypeCode = 'tran_dong_phu';
        subtypeLabel = 'Trận bàn Động phủ';
      } else if (scope === 'chien_dau') {
        subtypeCode = 'tran_chien_dau';
        subtypeLabel = 'Trận bàn Chiến đấu';
      } else if (scope === 'ho_than') {
        subtypeCode = 'tran_ho_than';
        subtypeLabel = 'Trận bàn Hộ thân';
      } else {
        subtypeCode = 'tran_phap_chung';
        subtypeLabel = 'Trận bàn / Trận kỳ';
      }
      break;
    }
    case 'yeu_dan': {
      subtypeCode = 'yeu_dan_thuan_hoa';
      subtypeLabel = 'Yêu đan nguyên hạch';
      break;
    }
    case 'linh_thu': {
      subtypeCode = 'trung_linh_thu';
      subtypeLabel = 'Linh thú / Trứng linh thú';
      break;
    }
    case 'hat_giong': {
      subtypeCode = 'hat_giong_linh_duoc';
      subtypeLabel = 'Hạt giống dược viên';
      break;
    }
    case 'dan_lo': {
      subtypeCode = 'dan_lo_luyen_dan';
      subtypeLabel = 'Đan lô luyện chế';
      break;
    }
    case 'di_vat': {
      if (item.isSpecialRelic || item.unlocksHint) {
        subtypeCode = 'di_vat_truyen_thua';
        subtypeLabel = 'Tín vật / Chìa khóa Di tích';
      } else {
        subtypeCode = 'di_vat_co_vat';
        subtypeLabel = 'Cổ vật tu chân giới';
      }
      break;
    }
    default: {
      subtypeCode = item.category;
      subtypeLabel = categoryLabel;
      break;
    }
  }

  return {
    category: item.category,
    categoryLabel,
    subtypeCode,
    subtypeLabel,
    gradeTier: grade.tier,
    gradeLabel: grade.label,
    gradeColor: grade.color,
    gradeBgColor: grade.bgColor,
    gradeBorderColor: grade.borderColor,
    levelPath: [categoryLabel, subtypeLabel, grade.label],
  };
}

// ---------------------------------------------------------------------------
// 2. REAL ITEM PROVENANCE TRACKING (SCHEMA v5 BACKWARD COMPATIBLE)
// ---------------------------------------------------------------------------

function normalizeProvenanceEntry(entry: ItemProvenanceEntry): ItemProvenanceEntry {
  return {
    sourceType: entry.sourceType,
    sourceLabel: entry.sourceLabel,
    detail: entry.detail ? entry.detail.trim() : undefined,
    locationName: entry.locationName ? entry.locationName.trim() : undefined,
    day: typeof entry.day === 'number' && Number.isFinite(entry.day) ? Math.max(1, Math.floor(entry.day)) : undefined,
    qty: Math.max(1, Math.floor(entry.qty || 1)),
  };
}

function sameSourceMeta(a: ItemProvenanceEntry, b: ItemAcquisitionSource): boolean {
  return (
    a.sourceType === b.sourceType &&
    a.sourceLabel === b.sourceLabel &&
    (a.detail ?? '') === (b.detail ?? '') &&
    (a.locationName ?? '') === (b.locationName ?? '') &&
    (a.day ?? -1) === (b.day ?? -1)
  );
}

export function appendItemProvenance(
  player: PlayerState,
  itemId: string,
  qty: number,
  source?: ItemAcquisitionSource
): PlayerState {
  if (!source || qty <= 0) return player;
  const cleanQty = Math.max(1, Math.floor(qty));
  const currentMap = player.itemProvenance ?? {};
  const existing = (currentMap[itemId] ?? []).map(normalizeProvenanceEntry);

  const matchIdx = existing.findIndex((e) => sameSourceMeta(e, source));
  let updated: ItemProvenanceEntry[];
  if (matchIdx >= 0) {
    updated = existing.map((e, i) => (i === matchIdx ? { ...e, qty: e.qty + cleanQty } : e));
  } else {
    const appended = normalizeProvenanceEntry({ ...source, qty: cleanQty });
    updated = [...existing, appended];
    if (updated.length > MAX_PROVENANCE_ENTRIES_PER_ITEM) {
      updated = updated.slice(updated.length - MAX_PROVENANCE_ENTRIES_PER_ITEM);
    }
  }

  return {
    ...player,
    itemProvenance: {
      ...currentMap,
      [itemId]: updated,
    },
  };
}

export function consumeItemProvenance(
  player: PlayerState,
  itemId: string,
  qty: number,
  remainingQtyAfter?: number
): PlayerState {
  const currentMap = player.itemProvenance;
  if (!currentMap || !currentMap[itemId]) return player;

  if (typeof remainingQtyAfter === 'number' && remainingQtyAfter <= 0) {
    const rest = { ...currentMap };
    delete rest[itemId];
    return {
      ...player,
      itemProvenance: Object.keys(rest).length > 0 ? rest : undefined,
    };
  }

  let toRemove = Math.max(0, Math.floor(qty));
  const nextList: ItemProvenanceEntry[] = [];
  for (const entry of currentMap[itemId]) {
    if (toRemove <= 0) {
      nextList.push(normalizeProvenanceEntry(entry));
      continue;
    }
    if (entry.qty <= toRemove) {
      toRemove -= entry.qty;
    } else {
      nextList.push(normalizeProvenanceEntry({ ...entry, qty: entry.qty - toRemove }));
      toRemove = 0;
    }
  }

  // Cap attributed total to remaining inventory quantity if provided
  let finalEntries = nextList;
  if (typeof remainingQtyAfter === 'number') {
    const targetCap = Math.max(0, Math.floor(remainingQtyAfter));
    let sum = finalEntries.reduce((acc, e) => acc + e.qty, 0);
    while (sum > targetCap && finalEntries.length > 0) {
      const excess = sum - targetCap;
      const head = finalEntries[0];
      if (head.qty <= excess) {
        sum -= head.qty;
        finalEntries = finalEntries.slice(1);
      } else {
        finalEntries = [{ ...head, qty: head.qty - excess }, ...finalEntries.slice(1)];
        sum -= excess;
      }
    }
  }

  const nextMap = { ...currentMap };
  if (finalEntries.length === 0) {
    delete nextMap[itemId];
  } else {
    nextMap[itemId] = finalEntries;
  }

  return {
    ...player,
    itemProvenance: Object.keys(nextMap).length > 0 ? nextMap : undefined,
  };
}

export function getOwnedItemTotalCount(player: PlayerState, itemId: string): {
  bagQty: number;
  equippedCount: number;
  totalQty: number;
} {
  const bagQty = player.inventory.find((i) => i.itemId === itemId)?.qty ?? 0;
  const equippedCount = Object.values(player.equipped ?? {}).filter((id) => id === itemId).length;
  return {
    bagQty,
    equippedCount,
    totalQty: bagQty + equippedCount,
  };
}

export function pruneProvenanceToInventory(player: PlayerState): PlayerState {
  if (!player.itemProvenance) return player;
  const nextMap: Record<string, ItemProvenanceEntry[]> = {};
  for (const [itemId, entries] of Object.entries(player.itemProvenance)) {
    const { totalQty } = getOwnedItemTotalCount(player, itemId);
    if (totalQty <= 0 || !Array.isArray(entries) || entries.length === 0) continue;

    let clean = entries
      .filter((e) => e && typeof e.sourceLabel === 'string' && typeof e.qty === 'number' && e.qty > 0)
      .map(normalizeProvenanceEntry);

    let sum = clean.reduce((acc, e) => acc + e.qty, 0);
    while (sum > totalQty && clean.length > 0) {
      const excess = sum - totalQty;
      const head = clean[0];
      if (head.qty <= excess) {
        sum -= head.qty;
        clean = clean.slice(1);
      } else {
        clean = [{ ...head, qty: head.qty - excess }, ...clean.slice(1)];
        sum -= excess;
      }
    }
    if (clean.length > 0) {
      nextMap[itemId] = clean.slice(-MAX_PROVENANCE_ENTRIES_PER_ITEM);
    }
  }

  return {
    ...player,
    itemProvenance: Object.keys(nextMap).length > 0 ? nextMap : undefined,
  };
}

export function getItemProvenanceSummary(player: PlayerState | undefined, itemId: string): ItemProvenanceView {
  if (!player) {
    return {
      entries: [],
      attributedQty: 0,
      unknownQty: 0,
      hasRecordedProvenance: false,
    };
  }
  const { totalQty } = getOwnedItemTotalCount(player, itemId);
  const raw = player.itemProvenance?.[itemId] ?? [];
  const entries = [...raw].reverse(); // newest acquisitions first for inspection clarity
  const attributedQty = entries.reduce((sum, e) => sum + e.qty, 0);
  const unknownQty = Math.max(0, totalQty - Math.min(totalQty, attributedQty));
  return {
    entries,
    attributedQty,
    unknownQty,
    hasRecordedProvenance: entries.length > 0,
  };
}

export function formatProvenanceLine(entry: ItemProvenanceEntry): string {
  const parts: string[] = [entry.sourceLabel];
  if (entry.detail) parts.push(entry.detail);
  if (entry.locationName) parts.push(`tại ${entry.locationName}`);
  if (typeof entry.day === 'number') parts.push(`Ngày ${entry.day}`);
  return `${parts.join(' · ')} (×${entry.qty})`;
}

// ---------------------------------------------------------------------------
// 3. WORLD SOURCE DISCOVERY (REAL DATA ONLY - NEVER FABRICATES)
// ---------------------------------------------------------------------------

const worldSourceCache = new Map<string, ItemWorldSourceHint[]>();

export function getItemWorldSources(itemId: string): ItemWorldSourceHint[] {
  const cached = worldSourceCache.get(itemId);
  if (cached) return cached;

  const hints: ItemWorldSourceHint[] = [];
  const seen = new Set<string>();
  const pushHint = (hint: ItemWorldSourceHint) => {
    const key = `${hint.kind}::${hint.label}::${hint.detail ?? ''}`;
    if (seen.has(key)) return;
    seen.add(key);
    hints.push(hint);
  };

  // Gather nodes
  for (const loc of LOCATIONS) {
    if (loc.gatherPool.some((g) => g.itemId === itemId)) {
      pushHint({ kind: 'gather', label: `Thu thập tại ${loc.name}` });
    }
    if (loc.hasShop) {
      const shopItems = getLocationShopItems(loc, ALL_ITEMS, 28);
      if (shopItems.some((it) => it.id === itemId)) {
        pushHint({ kind: 'shop', label: `Bán tại ${loc.name}` });
      }
    }
  }

  // Sect shops
  for (const sect of SECTS) {
    const entries = getExpandedSectShopEntries(sect, ALL_ITEMS);
    const hit = entries.find((e) => e.itemId === itemId);
    if (hit) {
      pushHint({
        kind: 'sect_shop',
        label: `Tàng Bảo Các ${sect.name}`,
        detail: `${hit.contribCost} cống hiến`,
      });
    }
  }

  // Crafting recipes
  for (const r of RECIPES) {
    if (r.outputItemId === itemId) {
      pushHint({ kind: 'craft', label: `Công thức: ${r.name}` });
    }
  }

  // Enemy & Boss drops
  for (const en of ENEMIES) {
    const dropsInLoot = en.loot.some((l) => l.itemId === itemId);
    const dropsInFirst = en.firstKillRewards?.items?.some((l) => l.itemId === itemId);
    const dropsInRepeat = en.repeatRewards?.items?.some((l) => l.itemId === itemId);
    if (dropsInLoot || dropsInFirst || dropsInRepeat) {
      pushHint({
        kind: 'loot',
        label: `${en.isBoss ? 'Boss' : 'Yêu thú'}: ${en.name}`,
      });
    }
  }

  // Secret realms
  for (const sr of SECRET_REALMS) {
    if (sr.rareRewards.some((rw) => rw.itemId === itemId)) {
      pushHint({ kind: 'secret_realm', label: `Bí cảnh ${sr.name}` });
    }
  }

  // Ancient ruins
  for (const ruin of ANCIENT_RUINS) {
    if (ruin.rewards.items.some((rw) => rw.itemId === itemId)) {
      pushHint({ kind: 'ruin', label: `Di tích ${ruin.name}` });
    }
  }

  // Stage 11 acquisitionSources metadata (breakthrough materials & equipment sets)
  const itemMeta = ITEM_MAP[itemId];
  if (itemMeta?.acquisitionSources?.length) {
    for (const src of itemMeta.acquisitionSources) {
      pushHint({ kind: 'loot', label: src });
    }
  }

  worldSourceCache.set(itemId, hints);
  return hints;
}

function getUsageHints(item: ItemDef): string[] {
  const usedIn = RECIPES.filter((r) => r.ingredients.some((ing) => ing.itemId === item.id))
    .slice(0, 4)
    .map((r) => `Nguyên liệu chế "${r.name}"`);
  if (item.socketStoneStats || item.socketStoneExtended) {
    usedIn.unshift('Khảm nạm vào ô trang bị có lỗ ngọc');
  }
  if (item.category === 'hat_giong') {
    usedIn.unshift('Gieo trồng tại Dược Viên trong Động phủ');
  }
  if (item.category === 'dan_lo') {
    usedIn.unshift('Dùng khi luyện đan để tăng tỷ lệ thành công & phẩm chất');
  }
  if (item.isBreakthroughMaterial) {
    usedIn.unshift('Nguyên liệu đột phá đại cảnh giới (từ Trúc Cơ trở lên)');
  }
  if (item.setId) {
    const sDef = EQUIPMENT_SET_MAP[item.setId];
    const sName = sDef?.name ?? item.setId;
    usedIn.unshift(`Thuộc bộ trang bị ${sName} (${item.setTier === 'thuong' ? 'Thượng cấp' : item.setTier === 'trung' ? 'Trung cấp' : 'Hạ cấp'})`);
  }
  return usedIn;
}

// ---------------------------------------------------------------------------
// 4. CLEAN ATTRIBUTE / EFFECT / COMPARISON BUILDER
// ---------------------------------------------------------------------------

function extractStatRows(
  stats: Partial<CoreStats> | undefined,
  instState?: EquipmentInstanceState
): ItemLabeledValue[] {
  if (!stats) return [];
  const enhanceMult = instState ? 1 + (instState.enhanceLevel ?? 0) * 0.08 : 1;
  const rows: ItemLabeledValue[] = [];
  for (const key of Object.keys(CORE_STAT_LABEL) as Array<keyof CoreStats>) {
    const raw = stats[key];
    if (typeof raw !== 'number' || raw === 0) continue;
    const boosted = Math.round(raw * enhanceMult);
    rows.push({
      label: CORE_STAT_LABEL[key],
      value: `${boosted > 0 ? '+' : ''}${boosted}`,
      tone: boosted > 0 ? 'positive' : 'negative',
    });
  }
  return rows;
}

function extractExtendedRows(ext: ExtendedStats | undefined): ItemLabeledValue[] {
  if (!ext) return [];
  const rows: ItemLabeledValue[] = [];
  for (const key of Object.keys(EXTENDED_STAT_LABEL) as Array<keyof ExtendedStats>) {
    const raw = ext[key];
    if (typeof raw !== 'number' || raw === 0) continue;
    const isFlat = key === 'hpRegenFlat' || key === 'mpRegenFlat';
    rows.push({
      label: EXTENDED_STAT_LABEL[key],
      value: `${raw > 0 ? '+' : ''}${raw}${isFlat ? '' : '%'}`,
      tone: raw > 0 ? 'positive' : 'negative',
    });
  }
  return rows;
}

function getEffectiveCoreStatsForItem(
  item: ItemDef | undefined,
  forged: ForgedEquipmentInstance | undefined,
  instState?: EquipmentInstanceState
): Partial<CoreStats> {
  if (forged) return forged.statBonus ?? {};
  if (!item?.statBonus) return {};
  const baseStats = getEffectiveItemBaseStats(item);
  const mult = instState ? 1 + (instState.enhanceLevel ?? 0) * 0.08 + (instState.refineLevel ?? 0) * 0.1 : 1;
  const out: Partial<CoreStats> = {};
  for (const [k, v] of Object.entries(baseStats)) {
    if (typeof v === 'number' && v !== 0) {
      out[k as keyof CoreStats] = Math.round(v * mult);
    }
  }
  return out;
}

function buildCompareDeltaRows(
  player: PlayerState | undefined,
  slot: EquipSlot | undefined,
  candidateCoreStats: Partial<CoreStats>,
  candidateIsAlreadyEquipped: boolean
): { compareTargetName?: string; rows: ItemCompareRow[] } {
  if (!player || !slot || candidateIsAlreadyEquipped) {
    return { rows: [] };
  }

  const equippedForgedUid = player.equippedForged?.[slot];
  const equippedItemId = player.equipped?.[slot];

  let currentStats: Partial<CoreStats> = {};
  let compareTargetName: string | undefined;

  if (equippedForgedUid) {
    const forged = (player.forgedEquipments ?? []).find((f) => f.uid === equippedForgedUid);
    if (forged) {
      compareTargetName = forged.name;
      currentStats = forged.statBonus ?? {};
    }
  } else if (equippedItemId) {
    const eqItem = ITEM_MAP[equippedItemId];
    if (eqItem) {
      compareTargetName = eqItem.name;
      currentStats = getEffectiveCoreStatsForItem(eqItem, undefined, player.equipmentStates?.[slot]);
    }
  }

  const keys = new Set<keyof CoreStats>([
    ...(Object.keys(candidateCoreStats) as Array<keyof CoreStats>),
    ...(Object.keys(currentStats) as Array<keyof CoreStats>),
  ]);

  const rows: ItemCompareRow[] = [];
  for (const key of keys) {
    const nextValue = candidateCoreStats[key] ?? 0;
    const currentValue = currentStats[key] ?? 0;
    if (nextValue === 0 && currentValue === 0) continue;
    rows.push({
      label: CORE_STAT_LABEL[key] ?? key,
      nextValue,
      currentValue,
      delta: nextValue - currentValue,
    });
  }
  return { compareTargetName, rows };
}

export function buildItemInspectionData(params: {
  itemId?: string;
  itemDef?: ItemDef;
  forgedItem?: ForgedEquipmentInstance;
  player?: PlayerState;
  world?: WorldState;
  customPriceLabel?: string;
}): ItemInspectionData | null {
  const { forgedItem, player } = params;
  const itemDef = params.itemDef ?? (forgedItem ? ITEM_MAP[forgedItem.baseItemId] : params.itemId ? ITEM_MAP[params.itemId] : undefined);

  if (!forgedItem && !itemDef) return null;

  const baseTaxonomy: ItemTaxonomyInfo = itemDef
    ? classifyItemTaxonomy(itemDef)
    : {
        category: 'phap_bao',
        categoryLabel: 'Pháp bảo & Trang bị',
        subtypeCode: `equip_${forgedItem!.slot}`,
        subtypeLabel: EQUIP_SLOT_META[forgedItem!.slot].label,
        gradeTier: 'pham',
        gradeLabel: `${forgedItem!.rarity} cấp`,
        gradeColor: '#d4a853',
        gradeBgColor: 'rgba(212, 168, 83, 0.12)',
        gradeBorderColor: 'rgba(212, 168, 83, 0.48)',
        levelPath: ['Pháp bảo & Trang bị', EQUIP_SLOT_META[forgedItem!.slot].label, `${forgedItem!.rarity} cấp`],
      };

  const id = forgedItem ? forgedItem.uid : itemDef!.id;
  const name = forgedItem ? forgedItem.name : itemDef!.name;
  const equipSlot = forgedItem ? forgedItem.slot : itemDef?.equipSlot;
  const equipSlotLabel = equipSlot ? EQUIP_SLOT_META[equipSlot]?.label : undefined;

  const requiredRealmIndex = itemDef ? getRequiredRealmForItem(itemDef) : 0;
  const requiredRealmLabel = REALMS[requiredRealmIndex]?.name ?? 'Luyện Khí';

  const requirementRows: ItemLabeledValue[] = [];
  if (requiredRealmIndex > 0) {
    const met = !player || player.realmIndex >= requiredRealmIndex;
    requirementRows.push({
      label: 'Cảnh giới tối thiểu',
      value: requiredRealmLabel,
      tone: met ? 'positive' : 'negative',
    });
  }
  if (itemDef?.reqRootBone) {
    const met = !player || player.stats.rootBone >= itemDef.reqRootBone;
    requirementRows.push({
      label: 'Yêu cầu Căn cốt',
      value: String(itemDef.reqRootBone),
      tone: met ? 'positive' : 'negative',
    });
  }
  if (itemDef?.reqElement) {
    requirementRows.push({
      label: 'Linh căn tương hợp',
      value: `Hệ ${itemDef.reqElement}`,
      tone: 'accent',
    });
  }

  let equippedSlotKey: EquipSlot | undefined;
  if (!forgedItem && itemDef && player) {
    const hit = (Object.entries(player.equipped ?? {}) as [EquipSlot, string | undefined][]).find(
      ([, itemId]) => itemId === itemDef.id
    );
    if (hit) equippedSlotKey = hit[0];
  }
  const instState =
    !forgedItem && itemDef && player && equippedSlotKey
      ? getEquipmentInstanceState(player, equippedSlotKey, itemDef.id)
      : undefined;
  const statBreakdowns: ItemStatBreakdownRow[] =
    !forgedItem && itemDef && itemDef.statBonus
      ? computeItemStatBreakdown(itemDef, instState)
      : [];
  const coreStats = getEffectiveCoreStatsForItem(itemDef, forgedItem, instState);
  const statRows: ItemLabeledValue[] = [
    ...extractStatRows(coreStats),
    ...extractExtendedRows(itemDef?.extendedStats),
    ...extractStatRows(itemDef?.socketStoneStats),
    ...extractExtendedRows(itemDef?.socketStoneExtended),
  ];

  // Consumable / Pill / Talisman / Formation effects (only non-empty)
  const effectRows: ItemLabeledValue[] = [];
  const cons = itemDef?.consumable;
  if (cons) {
    if (cons.hp) effectRows.push({ label: 'Hồi Sinh lực', value: `+${cons.hp}`, tone: 'positive' });
    if (cons.mp) effectRows.push({ label: 'Hồi Linh lực', value: `+${cons.mp}`, tone: 'positive' });
    if (cons.exp) effectRows.push({ label: 'Tăng Tu vi', value: `+${cons.exp} EXP`, tone: 'positive' });
    if (cons.lifespan) effectRows.push({ label: 'Tăng Thọ nguyên', value: `+${cons.lifespan} năm`, tone: 'accent' });
    if (cons.healInjury) effectRows.push({ label: 'Trị thương', value: 'Chữa lành nội thương', tone: 'positive' });
    if (cons.breakthroughBonus) effectRows.push({ label: 'Trợ đột phá', value: `+${cons.breakthroughBonus}% xác suất`, tone: 'accent' });
    if (cons.combatDmg) effectRows.push({ label: 'Sát thương chiến đấu', value: `${cons.combatDmg}`, tone: 'negative' });
    if (cons.shield) effectRows.push({ label: 'Hộ thuẫn chiến đấu', value: `+${cons.shield}`, tone: 'positive' });
    if (cons.stunTurns) effectRows.push({ label: 'Khống chế', value: `Choáng ${cons.stunTurns} lượt`, tone: 'accent' });
    if (cons.fleeBonus) effectRows.push({ label: 'Tỷ lệ đào thoát', value: `+${cons.fleeBonus}%`, tone: 'accent' });
    if (cons.teachTechniqueId) {
      const t = TECHNIQUE_MAP[cons.teachTechniqueId];
      effectRows.push({
        label: 'Truyền thụ Công pháp',
        value: t ? `${t.name} (Hệ ${t.element})` : cons.teachTechniqueId,
        tone: 'accent',
      });
      if (t) {
        const kind = inferTechniqueKind(t);
        const tier = inferInheritanceTier(t);
        const maxR = inferMaxCultivationRealmIndex(t);
        effectRows.push({ label: 'Loại công pháp', value: TECHNIQUE_KIND_LABEL[kind], tone: 'neutral' });
        effectRows.push({ label: 'Cấp truyền thừa', value: INHERITANCE_TIER_META[tier].label, tone: 'accent' });
        effectRows.push({
          label: 'Giới hạn tu luyện',
          value: `Tối đa ${REALMS[maxR]?.name ?? `Cảnh giới ${maxR}`} viên mãn`,
          tone: 'accent',
        });
        if (player) {
          const aff = getTechniqueCultivationMultiplier(player, t);
          effectRows.push({
            label: 'Hệ số gốc × tương hợp',
            value: `×${aff.baseCultivationMultiplier.toFixed(2)} × ×${aff.elementalAffinityMultiplier.toFixed(2)} = ×${aff.finalMultiplier.toFixed(2)} (${aff.relationLabel})`,
            tone: aff.relation === 'conflicting' ? 'negative' : aff.relation === 'same' || aff.relation === 'generating' ? 'positive' : 'neutral',
          });
        } else {
          effectRows.push({
            label: 'Hệ số hấp thu cơ bản',
            value: `×${(t.cultivationMult ?? 1).toFixed(2)}`,
            tone: 'neutral',
          });
        }
      }
    }
    if (cons.tameBeastId) {
      const b = BEAST_MAP[cons.tameBeastId];
      effectRows.push({
        label: 'Ấp nở Linh thú',
        value: b ? `${b.name} (Hệ ${b.element})` : cons.tameBeastId,
        tone: 'accent',
      });
    }
  }

  if (itemDef?.category === 'dan_duoc') {
    const pg = getPillPrimaryGroup(itemDef);
    const pgLabel: Record<string, string> = {
      recovery: 'Hồi phục',
      cultivation: 'Tu vi',
      breakthrough: 'Trợ đột phá',
      support: 'Phụ trợ',
    };
    effectRows.push({ label: 'Nhóm đan dược', value: pgLabel[pg] ?? 'Phụ trợ', tone: pg === 'breakthrough' ? 'accent' : 'neutral' });
    if (isBreakthroughAidPill(itemDef)) {
      effectRows.push({ label: 'Hiệu lực', value: '1 lần đột phá kế tiếp · Không cộng dồn', tone: 'accent' });
      effectRows.push({ label: 'Đan độc / Phản phệ', value: '0 độc tố · Không tác dụng phụ', tone: 'positive' });
    }
  }

  if (itemDef?.pillMeta) {
    const pm = itemDef.pillMeta;
    if (pm.durationDays) effectRows.push({ label: 'Thời hạn hiệu lực', value: `${pm.durationDays} ngày` });
    if (pm.cultivationMultBonus) effectRows.push({ label: 'Tốc độ tu luyện', value: `+${Math.round(pm.cultivationMultBonus * 100)}%`, tone: 'positive' });
    if (pm.comprehensionPerm) effectRows.push({ label: 'Ngộ tính vĩnh viễn', value: `+${pm.comprehensionPerm}`, tone: 'accent' });
    if (pm.rootBoneTemp) effectRows.push({ label: 'Căn cốt', value: `+${pm.rootBoneTemp}`, tone: 'positive' });
    if (pm.detoxAmount) effectRows.push({ label: 'Giải đan độc', value: `-${pm.detoxAmount}`, tone: 'positive' });
    if (pm.toxinGain && (!itemDef || !isBreakthroughAidPill(itemDef))) {
      effectRows.push({ label: 'Tích tụ đan độc', value: `+${pm.toxinGain}`, tone: 'negative' });
    }
    if (pm.tribulationResistPct) effectRows.push({ label: 'Kháng Thiên Kiếp', value: `+${pm.tribulationResistPct}%`, tone: 'accent' });
    if (pm.beastExpGain) effectRows.push({ label: 'Linh thú EXP', value: `+${pm.beastExpGain}`, tone: 'positive' });
    if (pm.beastHeal) effectRows.push({ label: 'Hồi phục Linh thú', value: 'Chữa lành thương thế', tone: 'positive' });
  }

  if (itemDef?.talismanMeta) {
    const tm = itemDef.talismanMeta;
    if (tm.powerMult) effectRows.push({ label: 'Uy lực phù lục', value: `×${tm.powerMult}`, tone: 'accent' });
    if (tm.statusId && tm.statusTurns) effectRows.push({ label: 'Hiệu ứng kèm', value: `${tm.statusId} (${tm.statusTurns} lượt)` });
  }

  if (itemDef?.formationMeta) {
    const fm = itemDef.formationMeta;
    effectRows.push({ label: 'Thời gian duy trì', value: `${fm.durationDays} ngày` });
    effectRows.push({ label: 'Chi phí duy trì', value: `${fm.maintenanceStones} LT/ngày` });
    if (fm.qiBonus) effectRows.push({ label: 'Tụ linh động phủ', value: `+${Math.round(fm.qiBonus * 100)}%`, tone: 'positive' });
    if (fm.combatAtkPct) effectRows.push({ label: 'Công kích trận pháp', value: `+${fm.combatAtkPct}%`, tone: 'positive' });
    if (fm.combatDefPct) effectRows.push({ label: 'Phòng ngự trận pháp', value: `+${fm.combatDefPct}%`, tone: 'positive' });
    if (fm.tribulationResistPct) effectRows.push({ label: 'Hộ kiếp trận pháp', value: `+${fm.tribulationResistPct}%`, tone: 'accent' });
  }

  if (itemDef?.talentModMeta) {
    const tm = itemDef.talentModMeta;
    const kindLabel: Record<string, string> = {
      improve_root_aptitude: 'Cải thiện căn cơ',
      improve_spirit_root_quality: 'Nâng phẩm linh căn',
      improve_harmony: 'Tăng tương hợp linh căn',
      mutate_spirit_root: 'Biến dị linh căn',
      add_spirit_root: 'Bổ sung hệ linh căn',
      fuse_spirit_root: 'Dung hợp linh căn',
      modify_physique: 'Cải tạo thể chất',
      awaken_physique: 'Thức tỉnh thể chất',
      repair_foundation: 'Khôi phục căn cơ / kinh mạch',
    };
    effectRows.push({ label: 'Cải tạo thiên phú', value: kindLabel[tm.kind] ?? tm.kind, tone: 'accent' });
    effectRows.push({ label: 'Tỷ lệ thành công gốc', value: `${tm.successRatePct}%`, tone: 'positive' });
    effectRows.push({ label: 'Cảnh giới tối thiểu', value: REALMS[tm.minRealm]?.name ?? `Cảnh giới ${tm.minRealm}`, tone: 'neutral' });
    effectRows.push({ label: 'Giới hạn dùng', value: `${tm.maxUses} lần (hồi ${tm.cooldownDays} ngày)`, tone: 'neutral' });
    if (tm.aptitudeGain) effectRows.push({ label: 'Điểm căn cơ', value: `+${tm.aptitudeGain}`, tone: 'positive' });
    if (tm.harmonyGain) effectRows.push({ label: 'Độ tương hợp', value: `+${tm.harmonyGain}%`, tone: 'positive' });
    if (tm.repairAmount) effectRows.push({ label: 'Hồi phục nền tảng', value: `+${tm.repairAmount}`, tone: 'positive' });
    const risks: string[] = [];
    if (tm.sideEffectToxin) risks.push(`+${tm.sideEffectToxin} đan độc`);
    if (tm.sideEffectStabilityLoss) risks.push(`-${tm.sideEffectStabilityLoss} căn cơ (thất bại)`);
    if (tm.sideEffectMeridianLoss) risks.push(`-${tm.sideEffectMeridianLoss} kinh mạch (thất bại)`);
    if (tm.sideEffectLifespanLoss) risks.push(`-${tm.sideEffectLifespanLoss} năm thọ (thất bại)`);
    if (risks.length > 0) effectRows.push({ label: 'Rủi ro / Phản phệ', value: risks.join(', '), tone: 'negative' });
    if (tm.worldSources?.length) effectRows.push({ label: 'Nguồn cơ duyên', value: tm.worldSources.join(' · '), tone: 'neutral' });
  }

  if (instState) {
    if (instState.enhanceLevel > 0) {
      effectRows.push({ label: 'Cường hóa hiện tại', value: `+${instState.enhanceLevel}`, tone: 'accent' });
    }
    if (instState.refineLevel > 0) {
      effectRows.push({ label: 'Tinh luyện hiện tại', value: `Tầng ${instState.refineLevel}`, tone: 'accent' });
    }
    effectRows.push({
      label: 'Độ bền',
      value: `${instState.durability}/${instState.maxDurability}`,
    });
  }

  const forgedAffixRows: ItemLabeledValue[] = [];
  if (forgedItem) {
    forgedAffixRows.push({
      label: 'Phẩm chất luyện chế',
      value: `${FORGED_TIER_LABEL[forgedItem.tier]} · ${QUALITY_LABEL[forgedItem.quality]}`,
      tone: 'accent',
    });
    forgedAffixRows.push({
      label: 'Độ bền pháp bảo',
      value: `${forgedItem.durability}/${forgedItem.maxDurability}`,
    });
    for (const aff of forgedItem.affixes ?? []) {
      forgedAffixRows.push({
        label: `Thuộc tính: ${aff.name}`,
        value: aff.description,
        tone: 'positive',
      });
    }
    if (forgedItem.flaw) {
      forgedAffixRows.push({
        label: 'Khiếm khuyết',
        value: forgedItem.flaw,
        tone: 'negative',
      });
    }
  }

  // Ownership & equipped state
  const counts = forgedItem
    ? {
        bagQty: (player?.forgedEquipments ?? []).some((f) => f.uid === forgedItem.uid) ? 1 : 0,
        equippedCount: Object.values(player?.equippedForged ?? {}).includes(forgedItem.uid) ? 1 : 0,
        totalQty: (player?.forgedEquipments ?? []).some((f) => f.uid === forgedItem.uid) ? 1 : 0,
      }
    : getOwnedItemTotalCount(player ?? ({ inventory: [], equipped: {} } as unknown as PlayerState), id);

  let equippedAtSlotLabel: string | undefined;
  if (player) {
    if (forgedItem) {
      const hit = (Object.entries(player.equippedForged ?? {}) as [EquipSlot, string | undefined][]).find(
        ([, uid]) => uid === forgedItem.uid
      );
      if (hit) equippedAtSlotLabel = EQUIP_SLOT_META[hit[0]]?.label;
    } else {
      const hit = (Object.entries(player.equipped ?? {}) as [EquipSlot, string | undefined][]).find(
        ([, itemId]) => itemId === id
      );
      if (hit) equippedAtSlotLabel = EQUIP_SLOT_META[hit[0]]?.label;
    }
  }

  const isEquippedNow = Boolean(equippedAtSlotLabel);
  const { compareTargetName, rows: compareDeltaRows } = buildCompareDeltaRows(
    player,
    equipSlot,
    coreStats,
    isEquippedNow
  );

  const basePrice = itemDef?.price ?? 0;
  const sellPrice = forgedItem
    ? Math.max(10, Math.round((basePrice || 120) * 0.65))
    : Math.max(1, Math.floor(basePrice * SHOP_SELL_MULT));

  const provenance: ItemProvenanceView = forgedItem
    ? forgedItem.provenance
      ? {
          entries: [forgedItem.provenance],
          attributedQty: 1,
          unknownQty: 0,
          hasRecordedProvenance: true,
        }
      : {
          entries: [],
          attributedQty: 0,
          unknownQty: counts.totalQty > 0 ? 1 : 0,
          hasRecordedProvenance: false,
        }
    : getItemProvenanceSummary(player, id);

  const description = itemDef?.description || (forgedItem ? `Pháp bảo được rèn từ ${itemDef?.name ?? forgedItem.baseItemId}.` : 'Chưa có ghi chép chi tiết.');
  const setNote = itemDef?.setId
    ? `Bộ ${EQUIPMENT_SET_MAP[itemDef.setId]?.name ?? itemDef.setId} · ${itemDef.setTier === 'thuong' ? 'Thượng cấp (độc quyền Boss/Bí cảnh)' : itemDef.setTier === 'trung' ? 'Trung cấp' : 'Hạ cấp'}`
    : undefined;
  const specialNote = [itemDef?.specialEffectDesc, itemDef?.unlocksHint, setNote].filter(Boolean).join(' · ') || undefined;

  return {
    id,
    name,
    description,
    isForged: Boolean(forgedItem),
    forgedItem,
    itemDef,
    taxonomy: baseTaxonomy,
    equipSlot,
    equipSlotLabel,
    weaponArchetypeLabel: itemDef?.weaponArchetype ? ARCHETYPE_LABEL[itemDef.weaponArchetype] : undefined,
    element: itemDef?.element,
    requiredRealmIndex,
    requiredRealmLabel,
    requirementRows,
    statRows,
    effectRows,
    forgedAffixRows,
    specialNote,
    sellPrice,
    buyPrice: basePrice > 0 ? basePrice : undefined,
    ownedQty: counts.totalQty,
    equippedCount: counts.equippedCount,
    isEquippedNow,
    equippedAtSlotLabel,
    compareTargetName,
    compareDeltaRows,
    provenance,
    worldSources: itemDef ? getItemWorldSources(itemDef.id) : [],
    usageHints: itemDef ? getUsageHints(itemDef) : [],
    statBreakdowns,
    enhanceLevel: instState?.enhanceLevel ?? 0,
    refineLevel: instState?.refineLevel ?? 0,
    recommendedRealmLabel:
      itemDef?.recommendedRealm !== undefined ? REALMS[itemDef.recommendedRealm]?.name : undefined,
    effectiveMaxRealmLabel:
      itemDef?.effectiveMaxRealm !== undefined ? REALMS[itemDef.effectiveMaxRealm]?.name : undefined,
    completenessLabel: itemDef?.completeness ? COMPLETENESS_LABEL[itemDef.completeness] : 'Hoàn chỉnh',
    isIncomplete: Boolean(itemDef?.completeness && itemDef.completeness !== 'complete'),
    restorationHint: (() => {
      if (!itemDef || !itemDef.completeness || itemDef.completeness === 'complete') return undefined;
      const targetName = itemDef.restoresToItemId ? ITEM_MAP[itemDef.restoresToItemId]?.name : undefined;
      const rec = getRestorationRecipeForFragment(itemDef.id);
      if (rec && targetName) {
        const ingList = rec.ingredients
          .map((ing) => `${ing.qty}× ${ITEM_MAP[ing.itemId]?.name ?? ing.itemId}`)
          .join(' + ');
        return `Cần ${ingList} tại Chế tạo để khôi phục thành ${targetName}.`;
      }
      if (targetName && itemDef.fragmentCountRequired) {
        return `Tập hợp đủ ${itemDef.fragmentCountRequired} mảnh để khôi phục thành ${targetName}.`;
      }
      return itemDef.realmRequirementNote;
    })(),
    realmRequirementNote: itemDef?.realmRequirementNote,
    ...(itemDef
      ? (() => {
          const gq = resolveEffectiveGradeAndQuality(itemDef);
          const qMeta = getQualityMeta(gq.quality);
          const gMeta = CANONICAL_GRADE_META[gq.grade];
          const eligibility = player ? getItemEligibilityReason(player, itemDef, 'inspect') : undefined;
          return {
            unifiedGrade: gq.grade,
            unifiedGradeLabel: gMeta.label,
            unifiedQuality: gq.quality,
            unifiedQualityLabel: qMeta.label,
            unifiedBadgeLabel: getItemGradeQualityBadge(itemDef),
            eligibility,
            isQuestItem: Boolean(itemDef.isQuestItem),
            isTradable: !itemDef.sellOnly && itemDef.tradable !== false && !itemDef.isFoundationTreasure,
            isCraftable: Boolean(itemDef.craftable),
            isUpgradable: Boolean(itemDef.upgradable),
          };
        })()
      : {}),
  };
}

export function getQuality9Label(q?: ItemDef['equipmentQuality9']): string | undefined {
  return q ? QUALITY_9_META[q]?.label : undefined;
}

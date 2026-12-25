import React, { useMemo, useState } from 'react';
import { Backpack, Compass, Hammer, Heart, Info, Plus, Search, Shield, Sparkles, Swords, Trash2, Wrench } from 'lucide-react';
import { CreaturePixelSprite, ElementPixelIcon } from './pixel';
import {
  BEAST_SPECIES_META,
  DEFAULT_SPECIES_META,
} from '../data/companionData';
import {
  EQUIP_SLOT_META,
  QUALITY_9_META,
  QUALITY_9_ORDER,
} from '../data/equipmentData';
import {
  BEAST_MAP,
  ITEM_CATEGORY_LABEL,
  ITEM_MAP,
  RARITY_COLOR,
  REALMS,
  SHOP_SELL_MULT,
  TECHNIQUE_MAP,
} from '../data/gameData';
import { FORGING_TIER_META, ITEM_QUALITY_META } from '../data/phase4Data';
import { resolveGradeInfo } from '../data/tierSystem';
import {
  MAX_CUSTOM_BEAST_SKILLS,
  getBeastSkillById,
} from '../engine/companionCombat';
import { getForgedSalvageValue, getPillQualityBreakdown } from '../engine/deepCrafting';
import {
  checkItemRequirements,
  computeItemStatBreakdown,
  countEquippedCopies,
  getEquipmentInstanceState,
} from '../engine/equipmentFoundation';
import {
  getBeastEffectiveStats,
  getBeastExpRequired,
  getBeastMaxSlots,
} from '../engine/livingWorld';
import { CANONICAL_GRADE_META, CANONICAL_GRADE_ORDER } from '../data/items/itemGradeConfig';
import { getQualityMeta, MAIN_QUALITY_ORDER, ORDINARY_QUALITY_ORDER } from '../data/items/itemQualityConfig';
import { getItemEligibilityReason, isQuestLockedItem } from '../engine/items/itemEligibility';
import {
  getEffectiveItemPrice,
  getItemGradeQualityBadge,
  resolveEffectiveGradeAndQuality,
} from '../engine/items/itemStats';
import { evaluatePillConsumptionPlan } from '../engine/items/itemUsage';
import { getPillPrimaryGroup, isBreakthroughAidPill } from '../engine/items/pillToxicity';
import {
  INHERITANCE_TIER_META,
  TECHNIQUE_KIND_LABEL,
  getTechniqueCultivationMultiplier,
  inferInheritanceTier,
  inferMaxCultivationRealmIndex,
  inferTechniqueKind,
} from '../engine/techniqueAffinity';
import type { ItemGrade, UnifiedItemQuality } from '../types/item';
import type {
  BeastSkillDef,
  CustomBeastSkillInput,
  ElementType,
  EquipSlot,
  ForgedEquipmentInstance,
  ItemCategory,
  ItemQuality,
  PillPrimaryGroup,
  PlayerState,
  Rarity,
  WorldState,
} from '../types/game';
import { EquipmentPanel } from './EquipmentPanel';
import { ItemDetailModal } from './ItemDetailModal';
import { ConfirmDialog } from './ui/ConfirmDialog';

const RARITY_RANK: Record<Rarity, number> = {
  Phàm: 1,
  Hoàng: 2,
  Huyền: 3,
  Địa: 4,
  Thiên: 5,
  Tiên: 6,
};

interface Props {
  player: PlayerState;
  world: WorldState;
  onUseItem: (itemId: string, chosenQuality?: ItemQuality) => void;
  onSellItem: (itemId: string, qty: number) => void;
  onToggleBeast: (uid: string) => void;
  onCareBeast?: (uid: string, action: 'feed_herb' | 'feed_core' | 'train' | 'heal' | 'toggle_role') => void;
  onEvolveBeast?: (uid: string) => void;
  onReleaseBeast?: (uid: string) => void;
  onAddCustomBeastSkill?: (uid: string, input: CustomBeastSkillInput) => void;
  onRemoveCustomBeastSkill?: (uid: string, skillId: string) => void;
  onEquipForged?: (uid: string) => void;
  onUnequipForged?: (slot: EquipSlot) => void;
  onRepairForged?: (uid: string) => void;
  onSalvageForged?: (uid: string) => void;
  onEquipSlot?: (itemId: string, slot: EquipSlot) => void;
  onUnequipSlot?: (slot: EquipSlot) => void;
  onEnhanceSlot?: (slot: EquipSlot) => void;
  onRefineSlot?: (slot: EquipSlot) => void;
  onSocketStone?: (slot: EquipSlot, stoneItemId: string) => void;
  onUnsocketStone?: (slot: EquipSlot) => void;
  onAppraiseSlot?: (slot: EquipSlot) => void;
  onRepairSlot?: (slot: EquipSlot) => void;
  onToggleAutoEquip?: (enabled: boolean) => void;
  onAutoEquipAll?: () => void;
  controlledSubTab?: 'equip' | 'bag' | 'beasts';
  onSubTabChange?: (tab: 'equip' | 'bag' | 'beasts') => void;
  hideSubTabs?: boolean;
}

export const InventoryPanel: React.FC<Props> = ({
  player,
  world,
  onUseItem,
  onSellItem,
  onToggleBeast,
  onCareBeast,
  onEvolveBeast,
  onReleaseBeast,
  onAddCustomBeastSkill,
  onRemoveCustomBeastSkill,
  onEquipForged,
  onUnequipForged,
  onRepairForged,
  onSalvageForged,
  onEquipSlot,
  onUnequipSlot,
  onEnhanceSlot,
  onRefineSlot,
  onSocketStone,
  onUnsocketStone,
  onAppraiseSlot,
  onRepairSlot,
  onToggleAutoEquip,
  onAutoEquipAll,
  controlledSubTab,
  onSubTabChange,
  hideSubTabs = false,
}) => {
  const [internalSubTab, setInternalSubTab] = useState<'equip' | 'bag' | 'beasts'>('bag');
  const subTab = controlledSubTab ?? internalSubTab;
  const setSubTab = (next: 'equip' | 'bag' | 'beasts') => {
    if (onSubTabChange) onSubTabChange(next);
    else setInternalSubTab(next);
  };
  const [filter, setFilter] = useState<'all' | ItemCategory>('all');
  const [gradeFilter, setGradeFilter] = useState<'all' | ItemGrade>('all');
  const [qualityFilter, setQualityFilter] = useState<'all' | UnifiedItemQuality>('all');
  const [eligibilityFilter, setEligibilityFilter] = useState<
    'all' | 'eligible' | 'equippable' | 'usable' | 'quest' | 'locked'
  >('all');
  const [pillGroupFilter, setPillGroupFilter] = useState<'all' | PillPrimaryGroup>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'rarity' | 'price' | 'qty'>('default');
  const [pendingOverRealmPill, setPendingOverRealmPill] = useState<{
    itemId: string;
    itemName: string;
    chosenQuality?: ItemQuality;
    description: string;
  } | null>(null);
  const [skillFormBeastUid, setSkillFormBeastUid] = useState<string | null>(null);
  const [skName, setSkName] = useState('');
  const [skCategory, setSkCategory] = useState<CustomBeastSkillInput['category']>('phap_thuat');
  const [skElement, setSkElement] = useState<ElementType>('Hỏa');
  const [skTier, setSkTier] = useState<CustomBeastSkillInput['powerTier']>('medium');
  const [skEffect, setSkEffect] = useState<string>('');
  const [skDesc, setSkDesc] = useState('');
  const [inspectTarget, setInspectTarget] = useState<{ itemId?: string; forgedItem?: ForgedEquipmentInstance } | null>(null);
  const forgedList = player.forgedEquipments ?? [];

  const handleRequestUseItem = (itemId: string, chosenQuality?: ItemQuality) => {
    const def = ITEM_MAP[itemId];
    if (def && def.category === 'dan_duoc') {
      const plan = evaluatePillConsumptionPlan(player, def, { chosenQuality });
      if (plan.ok && plan.isOverRealm && plan.backlash.severity !== 'none') {
        setPendingOverRealmPill({
          itemId,
          itemName: def.name,
          chosenQuality,
          description: `${def.name} vượt +${plan.realmDelta} đại cảnh giới (${REALMS[def.minRealm ?? 0]?.name ?? ''}). Phản phệ dự kiến: ${plan.backlash.summary}${plan.toxinGain > 0 ? ` (+${plan.toxinGain} đan độc)` : ' (+0 đan độc)'}. Đạo hữu vẫn muốn phục đan?`,
        });
        return;
      }
    }
    onUseItem(itemId, chosenQuality);
  };

  const equippedCount = useMemo(() => {
    const slots = new Set<string>();
    for (const [k, v] of Object.entries(player.equipped)) {
      if (v) slots.add(k);
    }
    for (const [k, v] of Object.entries(player.equippedForged ?? {})) {
      if (v && !player.equipped[k as EquipSlot]) slots.add(k);
    }
    return slots.size;
  }, [player.equipped, player.equippedForged]);

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = player.inventory.filter((it) => {
      const def = ITEM_MAP[it.itemId];
      if (!def) return false;
      if (filter !== 'all' && def.category !== filter) return false;
      if (filter === 'dan_duoc' && pillGroupFilter !== 'all' && getPillPrimaryGroup(def) !== pillGroupFilter) {
        return false;
      }
      const gq = resolveEffectiveGradeAndQuality(def);
      if (gradeFilter !== 'all' && gq.grade !== gradeFilter) return false;
      if (qualityFilter !== 'all' && gq.quality !== qualityFilter) return false;
      if (eligibilityFilter !== 'all') {
        const elig = getItemEligibilityReason(player, def);
        if (eligibilityFilter === 'quest' && !isQuestLockedItem(def)) return false;
        if (eligibilityFilter === 'equippable' && (!def.equipSlot || !elig.ok)) return false;
        if (eligibilityFilter === 'eligible' && !elig.ok) return false;
        if (eligibilityFilter === 'locked' && elig.ok) return false;
        if (eligibilityFilter === 'usable') {
          const isUsableNow =
            Boolean(def.equipSlot || def.category === 'dan_duoc' || def.category === 'cong_phap' || def.category === 'tran_ban' || def.category === 'dan_lo' || def.category === 'linh_thu') &&
            elig.ok;
          if (!isUsableNow) return false;
        }
      }
      if (q && !def.name.toLowerCase().includes(q) && !def.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    if (sortBy === 'default') return list;
    return [...list].sort((a, b) => {
      const da = ITEM_MAP[a.itemId];
      const db = ITEM_MAP[b.itemId];
      if (!da || !db) return 0;
      if (sortBy === 'qty') return b.qty - a.qty;
      if (sortBy === 'price') return db.price - da.price;
      const ra = da.equipmentQuality9 ? QUALITY_9_ORDER.indexOf(da.equipmentQuality9) + 1 : RARITY_RANK[da.rarity] ?? 0;
      const rb = db.equipmentQuality9 ? QUALITY_9_ORDER.indexOf(db.equipmentQuality9) + 1 : RARITY_RANK[db.rarity] ?? 0;
      return rb - ra || db.price - da.price;
    });
  }, [player, filter, pillGroupFilter, gradeFilter, qualityFilter, eligibilityFilter, search, sortBy]);

  const maxSlots = getBeastMaxSlots(player.realmIndex);
  const herbQty = player.inventory.find((i) => i.itemId === 'linh_cuc_thao')?.qty ?? 0;
  const coreQty = player.inventory.find((i) => i.itemId === 'yeu_dan_1')?.qty ?? 0;
  const pillQty = player.inventory.find((i) => i.itemId === 'hoi_xuan_dan')?.qty ?? 0;

  return (
    <div className="space-y-5">
      {/* Sub-tabs (hidden when controlled by parent Character navigation) */}
      {!hideSubTabs && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('bag')}
            className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors ${
              subTab === 'bag'
                ? 'bg-[#d4a853] text-[#0c0b09]'
                : 'border border-[#574534] bg-[#181511] text-[#c8ba9f] hover:text-[#f2d99b]'
            }`}
          >
            <Backpack className="h-4 w-4" />
            <span>Túi trữ vật ({player.inventory.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('equip')}
            className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors ${
              subTab === 'equip'
                ? 'bg-[#d4a853] text-[#0c0b09]'
                : 'border border-[#574534] bg-[#181511] text-[#c8ba9f] hover:text-[#f2d99b]'
            }`}
          >
            <Shield className="h-4 w-4" />
            <span>Trang bị ({equippedCount}/12)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('beasts')}
            className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors ${
              subTab === 'beasts'
                ? 'bg-[#d4a853] text-[#0c0b09]'
                : 'border border-[#574534] bg-[#181511] text-[#c8ba9f] hover:text-[#f2d99b]'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Linh thú ({player.beasts.length}/{maxSlots})</span>
          </button>
        </div>
      )}

      {subTab === 'equip' ? (
        <EquipmentPanel
          player={player}
          world={world}
          onEquipSlot={(itemId, slot) => (onEquipSlot ? onEquipSlot(itemId, slot) : onUseItem(itemId))}
          onUnequipSlot={(slot) => onUnequipSlot?.(slot)}
          onEnhanceSlot={(slot) => onEnhanceSlot?.(slot)}
          onRefineSlot={(slot) => onRefineSlot?.(slot)}
          onSocketStone={(slot, stoneId) => onSocketStone?.(slot, stoneId)}
          onUnsocketStone={(slot) => onUnsocketStone?.(slot)}
          onAppraiseSlot={(slot) => onAppraiseSlot?.(slot)}
          onRepairSlot={(slot) => onRepairSlot?.(slot)}
          onEquipForged={onEquipForged}
          onUnequipForged={onUnequipForged}
          onRepairForged={onRepairForged}
          onToggleAutoEquip={onToggleAutoEquip}
          onAutoEquipAll={onAutoEquipAll}
        />
      ) : subTab === 'bag' ? (
        <>
          {/* Compact Equipped Summary Banner */}
          <div className="surface-panel rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#d4a853]" />
                <span className="font-display text-base font-semibold text-[#f2d99b]">
                  Đang trang bị {equippedCount}/12 vị trí
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('equip')}
                className="h-8 rounded-lg border border-[#a87f31]/65 bg-[#1f1914] px-3 text-xs font-medium text-[#f2d99b] hover:border-[#d4a853]"
              >
                Mở bảng 12 ô trang bị
              </button>
            </div>
          </div>

          {/* Forged Equipment Vault */}
          {forgedList.length > 0 && (
            <div className="surface-panel rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#574534]/40 pb-2.5">
                <h3 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#f2d99b]">
                  <Hammer className="h-4 w-4" />
                  <span>Pháp Bảo Rèn Đúc ({forgedList.length})</span>
                </h3>
                <span className="text-xs text-[#9d8e76]">Từ tố · Phẩm chất · Độ bền</span>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {forgedList.map((eq) => {
                  const isEq = !player.equipped[eq.slot] && player.equippedForged?.[eq.slot] === eq.uid;
                  const qMeta = ITEM_QUALITY_META[eq.quality];
                  const tMeta = FORGING_TIER_META[eq.tier];
                  return (
                    <div
                      key={eq.uid}
                      className={`flex flex-col justify-between gap-2.5 rounded-lg border p-3.5 text-xs ${
                        isEq ? 'border-[#4fd1b0] bg-[#144d3e]/20' : 'border-[#574534]/50 bg-[#0c0b09]/75'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectTarget({ forgedItem: eq })}
                            className="inline-flex min-w-0 items-center gap-1.5 text-left font-semibold hover:underline"
                            style={{ color: qMeta?.color ?? '#f2d99b' }}
                          >
                            <span className="truncate">{eq.name}</span>
                            <Info className="h-3.5 w-3.5 shrink-0 opacity-75" />
                          </button>
                          <span className="text-[11px] text-[#9d8e76] font-tabular">
                            Bền {eq.durability}/{eq.maxDurability}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#c8ba9f]">
                          {tMeta?.label} · {qMeta?.label} ·{' '}
                          {Object.entries(eq.statBonus)
                            .map(([k, v]) => `${k.toUpperCase()} +${v}`)
                            .join(' · ')}
                        </div>
                        {eq.affixes.length > 0 && (
                          <div className="text-[11px] text-[#4fd1b0]">
                            Từ tố: {eq.affixes.map((a) => `${a.name} (${a.description})`).join(' · ')}
                          </div>
                        )}
                        {eq.flaw && <div className="text-[11px] text-[#e59a54]">Khuyết điểm: {eq.flaw}</div>}
                      </div>

                      <div className="flex gap-2">
                        {onEquipForged && (
                          <button
                            type="button"
                            disabled={isEq || eq.durability <= 0}
                            onClick={() => onEquipForged(eq.uid)}
                            className="h-8 flex-1 rounded-lg bg-[#2da687] font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] disabled:opacity-45"
                          >
                            {isEq ? 'Đang đeo' : eq.durability <= 0 ? 'Hư hỏng' : 'Trang bị'}
                          </button>
                        )}
                        {onRepairForged && eq.durability < eq.maxDurability && (
                          <button
                            type="button"
                            onClick={() => onRepairForged(eq.uid)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#a87f31] px-3 text-[#f2d99b] hover:bg-[#29211a]"
                          >
                            <Wrench className="h-3 w-3" />
                            <span>Tu bổ</span>
                          </button>
                        )}
                        {onSalvageForged && !isEq && (
                          <button
                            type="button"
                            onClick={() => onSalvageForged(eq.uid)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#574534] px-3 text-[#c8ba9f] hover:border-[#d4a853] hover:text-[#f2d99b] font-tabular"
                          >
                            <span>Bán ({getForgedSalvageValue(eq)} LT)</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Inventory Bag */}
          <div className="surface-panel rounded-xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#574534]/40 pb-3">
              <h3 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#f2d99b]">
                <Backpack className="h-4 w-4" />
                <span>Túi trữ vật ({player.inventory.length} loại)</span>
              </h3>
              <div className="text-xs text-[#d4a853] font-tabular">
                Linh thạch: {player.spiritStones}
              </div>
            </div>

            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9d8e76]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm vật phẩm theo tên hoặc mô tả..."
                  className="h-9 w-full rounded-lg border border-[#574534]/70 bg-[#0c0b09]/80 pl-9 pr-3 text-xs text-[#ede4d3] placeholder:text-[#6e614d] focus:border-[#d4a853] focus:outline-none"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'default' | 'rarity' | 'price' | 'qty')}
                className="h-9 rounded-lg border border-[#574534]/70 bg-[#0c0b09]/80 px-3 text-xs text-[#c8ba9f] focus:border-[#d4a853] focus:outline-none"
              >
                <option value="default">Sắp xếp: Mặc định</option>
                <option value="rarity">Sắp xếp: Phẩm chất</option>
                <option value="price">Sắp xếp: Giá trị</option>
                <option value="qty">Sắp xếp: Số lượng</option>
              </select>
            </div>

            <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value as 'all' | ItemGrade)}
                className="h-9 rounded-lg border border-[#574534]/70 bg-[#0c0b09]/80 px-3 text-xs text-[#c8ba9f] focus:border-[#d4a853] focus:outline-none"
              >
                <option value="all">Phẩm giai: Tất cả</option>
                {CANONICAL_GRADE_ORDER.map((g) => (
                  <option key={g} value={g}>
                    Phẩm giai: {CANONICAL_GRADE_META[g].label}
                  </option>
                ))}
              </select>
              <select
                value={qualityFilter}
                onChange={(e) => setQualityFilter(e.target.value as 'all' | UnifiedItemQuality)}
                className="h-9 rounded-lg border border-[#574534]/70 bg-[#0c0b09]/80 px-3 text-xs text-[#c8ba9f] focus:border-[#d4a853] focus:outline-none"
              >
                <option value="all">Phẩm chất: Tất cả</option>
                {[...ORDINARY_QUALITY_ORDER, ...MAIN_QUALITY_ORDER].map((qKey) => (
                  <option key={qKey} value={qKey}>
                    Phẩm chất: {getQualityMeta(qKey).label}
                  </option>
                ))}
              </select>
              <select
                value={eligibilityFilter}
                onChange={(e) =>
                  setEligibilityFilter(
                    e.target.value as 'all' | 'eligible' | 'equippable' | 'usable' | 'quest' | 'locked'
                  )
                }
                className="h-9 rounded-lg border border-[#574534]/70 bg-[#0c0b09]/80 px-3 text-xs text-[#c8ba9f] focus:border-[#d4a853] focus:outline-none"
              >
                <option value="all">Điều kiện: Tất cả</option>
                <option value="eligible">Hợp cảnh giới / Dùng được</option>
                <option value="equippable">Trang bị được ngay</option>
                <option value="usable">Dùng được ngay</option>
                <option value="quest">Vật phẩm nhiệm vụ</option>
                <option value="locked">Đang bị khóa</option>
              </select>
            </div>

            <div className="mb-4 flex flex-wrap gap-1.5">
              {[
                ['all', 'Tất cả'],
                ['dan_duoc', 'Đan dược'],
                ['phap_bao', 'Pháp bảo'],
                ['phu_luc', 'Phù lục'],
                ['tran_ban', 'Trận bàn'],
                ['cong_phap', 'Bí tịch'],
                ['linh_thao', 'Linh thảo'],
                ['hat_giong', 'Hạt giống'],
                ['dan_lo', 'Đan lô'],
                ['di_vat', 'Di vật'],
                ['khoang_thach', 'Nguyên liệu'],
                ['yeu_dan', 'Yêu đan'],
                ['linh_thu', 'Linh thú'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key as 'all' | ItemCategory)}
                  className={`h-9 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                    filter === key
                      ? 'bg-[#d4a853] text-[#0c0b09]'
                      : 'bg-[#0c0b09]/70 text-[#c8ba9f] hover:text-[#f2d99b]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {filter === 'dan_duoc' && (
              <div className="mb-4 flex flex-wrap items-center gap-1.5 border-t border-[#574534]/35 pt-2.5">
                <span className="mr-1 text-[11px] font-semibold text-[#9d8e76]">Nhóm đan:</span>
                {([
                  ['all', 'Tất cả'],
                  ['recovery', 'Hồi phục'],
                  ['cultivation', 'Tu vi'],
                  ['breakthrough', 'Trợ đột phá'],
                  ['support', 'Phụ trợ'],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPillGroupFilter(key)}
                    className={`h-8 rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      pillGroupFilter === key
                        ? 'border border-[#2da687] bg-[#14332b] text-[#7ee3c7]'
                        : 'border border-[#574534]/50 bg-[#0c0b09]/70 text-[#c8ba9f] hover:text-[#f2d99b]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {items.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#9d8e76]">
                Không có vật phẩm nào trong mục này.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {items.map((it) => {
                  const def = ITEM_MAP[it.itemId];
                  const equippedCopies = countEquippedCopies(player, it.itemId);
                  const isFurnaceEquipped = def.category === 'dan_lo' && player.ownedFurnaceId === it.itemId;
                  const isEquipped = equippedCopies > 0 || isFurnaceEquipped;
                  const questLocked = isQuestLockedItem(def);
                  const canSellOne = it.qty - equippedCopies > 0 && !isFurnaceEquipped && !questLocked;
                  const gradeInfo = resolveGradeInfo(def);
                  const itemColor = gradeInfo.color;
                  const unifiedBadge = getItemGradeQualityBadge(def);
                  const { grade: uGrade } = resolveEffectiveGradeAndQuality(def);
                  const elig = getItemEligibilityReason(player, def);
                  const pillPlan = def.category === 'dan_duoc' ? evaluatePillConsumptionPlan(player, def) : null;
                  const isDualRing = Boolean(def.acceptDualRing || def.equipSlot === 'ring_left' || def.equipSlot === 'ring_right');
                  const reqCheck = def.equipSlot ? checkItemRequirements(player, def) : { ok: true, reasons: [] };
                  const pillCdKey = def.pillMeta?.stackGroup ?? def.id;
                  const pillCdLeft = def.pillMeta ? player.pillCooldowns?.[pillCdKey] ?? 0 : 0;

                  const isCombatOnly =
                    def.category === 'phu_luc' ||
                    Boolean(
                      def.consumable &&
                        (def.consumable.combatDmg ||
                          def.consumable.shield ||
                          def.consumable.fleeBonus ||
                          def.consumable.stunTurns) &&
                        !def.consumable.hp &&
                        !def.consumable.mp &&
                        !def.consumable.exp &&
                        !def.consumable.breakthroughBonus
                    );
                  const usable = Boolean(
                    def.equipSlot ||
                      def.category === 'tran_ban' ||
                      def.category === 'dan_lo' ||
                      (def.consumable && !isCombatOnly) ||
                      def.pillMeta
                  );
                  const effectivePrice = getEffectiveItemPrice(def);
                  const sellPrice = Math.max(1, Math.round(effectivePrice * SHOP_SELL_MULT));
                  const qualityBreakdown =
                    def.category === 'dan_duoc' ? getPillQualityBreakdown(player, it.itemId) : [];
                  const useDisabled =
                    (def.equipSlot
                      ? !reqCheck.ok || equippedCopies >= it.qty
                      : def.category === 'dan_duoc'
                        ? !(pillPlan?.ok ?? false)
                        : !elig.ok || isEquipped) || pillCdLeft > 0;

                  return (
                    <div
                      key={it.itemId}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-[#574534]/50 bg-[#0c0b09]/75 p-3.5"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setInspectTarget({ itemId: it.itemId })}
                              className="inline-flex items-center gap-1 text-left text-sm font-semibold hover:underline"
                              style={{ color: itemColor }}
                            >
                              <span>{def.name}</span>
                              <Info className="h-3.5 w-3.5 shrink-0 opacity-75" />
                            </button>
                            <span className="text-xs text-[#9d8e76] font-tabular">x{it.qty}</span>
                            <span
                              className="rounded border border-[#574534]/60 px-1.5 py-0.5 text-[10px] font-semibold"
                              style={{ color: CANONICAL_GRADE_META[uGrade]?.color ?? itemColor }}
                            >
                              {unifiedBadge}
                            </span>
                            {questLocked && (
                              <span className="rounded border border-[#d4a853]/55 bg-[#2a2112] px-1.5 py-0.5 text-[10px] font-semibold text-[#f2d99b]">
                                Nhiệm vụ
                              </span>
                            )}
                            {equippedCopies > 0 && (
                              <span className="text-xs text-[#4fd1b0] font-tabular">
                                · Đang đeo ({equippedCopies})
                              </span>
                            )}
                            {isFurnaceEquipped && <span className="text-xs text-[#4fd1b0]">· Đang chọn</span>}
                            {pillCdLeft > 0 && (
                              <span className="text-[11px] text-[#e59a54] font-tabular">· Hồi {pillCdLeft} ngày</span>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs text-[#9d8e76]">
                            {ITEM_CATEGORY_LABEL[def.category] ?? def.category}
                            {` · Yêu cầu ${REALMS[elig.requiredRealm]?.shortName ?? `CG ${elig.requiredRealm}`}`}
                            {def.equipSlot ? ` · ${EQUIP_SLOT_META[def.equipSlot]?.shortLabel ?? def.equipSlot}` : ''}
                            {def.element ? ` · Hệ ${def.element}` : ''}
                            {!questLocked && ` · Bán ${sellPrice} LT`}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#c8ba9f]">{def.description}</p>
                          {def.category === 'dan_duoc' && (() => {
                            const pg = getPillPrimaryGroup(def);
                            const pgLabel: Record<PillPrimaryGroup, string> = {
                              recovery: 'Hồi phục',
                              cultivation: 'Tu vi',
                              breakthrough: 'Trợ đột phá',
                              support: 'Phụ trợ',
                            };
                            const isBt = isBreakthroughAidPill(def);
                            const toxinText = isBt
                              ? '0 độc tố'
                              : pillPlan
                                ? `+${pillPlan.toxinGain} độc tố`
                                : `+${def.pillMeta?.toxinGain ?? 0} độc tố`;
                            const durText = isBt
                              ? '1 lần đột phá · không cộng dồn'
                              : def.pillMeta?.durationDays
                                ? `${def.pillMeta.durationDays} ngày`
                                : 'Tức thì';
                            return (
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-tabular">
                                <span
                                  className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                    isBt
                                      ? 'border-[#d4a853]/60 bg-[#2a2112] text-[#f2d99b]'
                                      : 'border-[#574534]/50 bg-[#14120f] text-[#c8ba9f]'
                                  }`}
                                >
                                  {pgLabel[pg]}
                                </span>
                                <span className={isBt ? 'text-[#4fd1b0]' : 'text-[#e59a54]'}>{toxinText}</span>
                                <span className="text-[#9d8e76]">· {durText}</span>
                              </div>
                            );
                          })()}
                          {def.category === 'cong_phap' && def.consumable?.teachTechniqueId && (() => {
                            const tDef = TECHNIQUE_MAP[def.consumable.teachTechniqueId];
                            if (!tDef) return null;
                            const activeTech = TECHNIQUE_MAP[player.activeTechniqueId];
                            const aff = getTechniqueCultivationMultiplier(player, tDef);
                            const curAff = activeTech ? getTechniqueCultivationMultiplier(player, activeTech) : null;
                            const tier = inferInheritanceTier(tDef);
                            const kind = inferTechniqueKind(tDef);
                            const maxR = inferMaxCultivationRealmIndex(tDef);
                            const delta = curAff ? Number((aff.finalMultiplier - curAff.finalMultiplier).toFixed(2)) : 0;
                            const learned = player.knownTechniqueIds.includes(tDef.id);
                            const isCurrent = player.activeTechniqueId === tDef.id;
                            return (
                              <div className="mt-1.5 rounded border border-[#574534]/45 bg-[#12100d] px-2.5 py-1.5 text-[11px] font-tabular space-y-0.5">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                  <span className="font-semibold text-[#f2d99b]">{INHERITANCE_TIER_META[tier].label}</span>
                                  <span className="text-[#9d8e76]">· {TECHNIQUE_KIND_LABEL[kind]}</span>
                                  <span className="text-[#7ee3c7]">· Tối đa {REALMS[maxR]?.name ?? `CG ${maxR}`}</span>
                                  {isCurrent ? (
                                    <span className="text-[#4fd1b0]">· Đang chủ tu</span>
                                  ) : learned ? (
                                    <span className="text-[#c8ba9f]">· Đã lĩnh ngộ</span>
                                  ) : null}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#c8ba9f]">
                                  <span>
                                    Gốc ×{aff.baseCultivationMultiplier.toFixed(2)} × Tương hợp ×{aff.elementalAffinityMultiplier.toFixed(2)} ={' '}
                                    <strong className={aff.relation === 'conflicting' ? 'text-[#df6464]' : 'text-[#4fd1b0]'}>
                                      ×{aff.finalMultiplier.toFixed(2)}
                                    </strong>{' '}
                                    ({aff.relationLabel})
                                  </span>
                                  {curAff && !isCurrent && (
                                    <span className={delta > 0 ? 'text-[#4fd1b0]' : delta < 0 ? 'text-[#df6464]' : 'text-[#9d8e76]'}>
                                      · So với chủ tu: {delta > 0 ? `+${delta.toFixed(2)}` : delta.toFixed(2)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                          {def.equipSlot && def.statBonus && (() => {
                            const hitSlot = (Object.entries(player.equipped ?? {}) as [EquipSlot, string | undefined][]).find(
                              ([, iid]) => iid === it.itemId
                            )?.[0];
                            const inst = hitSlot ? getEquipmentInstanceState(player, hitSlot, it.itemId) : null;
                            const rows = computeItemStatBreakdown(def, inst).slice(0, 3);
                            if (rows.length === 0) return null;
                            return (
                              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-tabular">
                                {rows.map((b) => {
                                  const hasExtra = b.enhanceBonus !== 0 || b.refineBonus !== 0 || b.gemBonus !== 0 || b.affixBonus !== 0;
                                  return (
                                    <span key={b.key} className="inline-flex items-center gap-0.5 text-[#9d8e76]">
                                      <span>{b.label}:</span>
                                      <span className="text-[#ede4d3]">{b.base}</span>
                                      {b.enhanceBonus !== 0 && <span className="text-[#5ce2bf]">(+{b.enhanceBonus})</span>}
                                      {b.refineBonus !== 0 && <span className="text-[#c084fc]">(+{b.refineBonus})</span>}
                                      {hasExtra && <span className="font-semibold text-[#f2d99b]">={b.isBroken ? 0 : b.total}</span>}
                                    </span>
                                  );
                                })}
                              </div>
                            );
                          })()}
                          {def.equipSlot && !reqCheck.ok && (
                            <p className="mt-1 text-[11px] text-[#e59a54]">Chưa đủ: {reqCheck.reasons.join(' · ')}</p>
                          )}
                          {!def.equipSlot && !elig.ok && elig.reason && (
                            <p className="mt-1 text-[11px] text-[#e59a54]">{elig.reason}</p>
                          )}
                          {pillPlan?.ok && pillPlan.isOverRealm && pillPlan.warning && (
                            <p className="mt-1 text-[11px] text-[#f2c48d]">Vượt +1 cảnh giới: {pillPlan.warning}</p>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          {isCombatOnly && (
                            <span className="inline-flex h-9 items-center rounded-lg border border-[#574534]/50 bg-[#13110e] px-2.5 text-[11px] text-[#9d8e76] whitespace-nowrap">
                              Chỉ dùng trong chiến đấu
                            </span>
                          )}
                          {isDualRing && onEquipSlot ? (
                            <>
                              <button
                                type="button"
                                disabled={!reqCheck.ok || player.equipped.ring_left === it.itemId || equippedCopies >= it.qty}
                                onClick={() => onEquipSlot(it.itemId, 'ring_left')}
                                className="inline-flex h-9 items-center rounded-lg bg-[#2da687] px-2.5 text-[11px] font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] disabled:opacity-45 whitespace-nowrap"
                              >
                                {player.equipped.ring_left === it.itemId ? 'Đang đeo T' : 'Nhẫn T'}
                              </button>
                              <button
                                type="button"
                                disabled={!reqCheck.ok || player.equipped.ring_right === it.itemId || equippedCopies >= it.qty}
                                onClick={() => onEquipSlot(it.itemId, 'ring_right')}
                                className="inline-flex h-9 items-center rounded-lg bg-[#2da687] px-2.5 text-[11px] font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] disabled:opacity-45 whitespace-nowrap"
                              >
                                {player.equipped.ring_right === it.itemId ? 'Đang đeo P' : 'Nhẫn P'}
                              </button>
                            </>
                          ) : (
                            usable && (
                              <button
                                type="button"
                                disabled={useDisabled}
                                onClick={() =>
                                  def.equipSlot && onEquipSlot
                                    ? onEquipSlot(it.itemId, def.equipSlot)
                                    : handleRequestUseItem(it.itemId)
                                }
                                className="inline-flex h-9 items-center rounded-lg bg-[#2da687] px-3 text-xs font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] disabled:opacity-45 whitespace-nowrap"
                              >
                                {def.equipSlot
                                  ? equippedCopies > 0 && equippedCopies >= it.qty
                                    ? 'Đang đeo'
                                    : 'Trang bị'
                                  : def.category === 'dan_lo'
                                    ? isFurnaceEquipped
                                      ? 'Đang chọn'
                                      : 'Chọn Lô'
                                    : def.category === 'tran_ban'
                                      ? 'Bày trận'
                                      : def.category === 'cong_phap'
                                        ? 'Lĩnh ngộ'
                                        : def.category === 'linh_thu'
                                          ? 'Ấp nở'
                                          : 'Sử dụng'}
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            disabled={!canSellOne}
                            title={
                              questLocked
                                ? 'Không thể bán vật phẩm nhiệm vụ'
                                : !canSellOne
                                  ? 'Không thể bán vật phẩm đang trang bị'
                                  : 'Bán 1'
                            }
                            onClick={() => onSellItem(it.itemId, 1)}
                            className="inline-flex h-9 items-center rounded-lg border border-[#574534] px-3 text-xs text-[#c8ba9f] hover:border-[#d4a853] hover:text-[#f2d99b] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                          >
                            Bán 1
                          </button>
                        </div>
                      </div>

                      {qualityBreakdown.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 border-t border-[#574534]/35 pt-2">
                          {qualityBreakdown.map((qb) => {
                            const meta = ITEM_QUALITY_META[qb.quality];
                            return (
                              <button
                                key={qb.quality}
                                type="button"
                                disabled={pillCdLeft > 0 || !(pillPlan?.ok ?? true)}
                                onClick={() => handleRequestUseItem(it.itemId, qb.quality)}
                                className="inline-flex h-7 items-center gap-1 rounded border border-[#574534]/60 bg-[#13110e] px-2 text-[11px] hover:border-[#d4a853] disabled:opacity-45"
                                style={{ color: meta.color }}
                              >
                                <span>Dùng {meta.label}</span>
                                <span className="font-tabular">x{qb.qty}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : (
        /* Spirit Beasts Management Tab */
        <div className="surface-panel rounded-xl p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#574534]/40 pb-3">
            <div>
              <h3 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#f2d99b]">
                <Sparkles className="h-4 w-4" />
                <span>Linh Thú Viên ({player.beasts.length}/{maxSlots})</span>
              </h3>
              <p className="mt-0.5 text-xs text-[#9d8e76]">
                Chăm sóc, huấn luyện, chuyển vai trò và tiến hóa huyết mạch cho linh thú hộ mệnh.
              </p>
            </div>
            <div className="text-[11px] text-[#c8ba9f] font-tabular">
              Linh Cúc Thảo: {herbQty} · Yêu Đan I: {coreQty} · Hồi Xuân Đan: {pillQty} · {player.spiritStones} LT
            </div>
          </div>

          {player.beasts.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#9d8e76]">
              Chưa có linh thú nào. Có thể tìm trứng linh thú tại Đấu Giá Hội hoặc khám phá bí cảnh, rồi vào Túi trữ vật để ấp nở.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {player.beasts.map((b) => {
                const def = BEAST_MAP[b.beastId];
                if (!def) return null;
                const eff = getBeastEffectiveStats(b);
                const reqExp = getBeastExpRequired(b.level);
                const expPct = Math.min(100, Math.round((b.exp / Math.max(1, reqExp)) * 100));
                const injury = b.injury ?? 0;
                const role = b.role ?? def.roleHint ?? 'combat';
                const evolveTarget = def.evolveIntoId ? BEAST_MAP[def.evolveIntoId] : null;
                const reqItemDef = def.evolveReqItemId ? ITEM_MAP[def.evolveReqItemId] : null;
                const hasReqItem = !def.evolveReqItemId || (player.inventory.find((i) => i.itemId === def.evolveReqItemId)?.qty ?? 0) >= 1;
                const canEvolve =
                  Boolean(evolveTarget) &&
                  b.level >= (def.evolveReqLevel ?? 6) &&
                  player.realmIndex >= (def.evolveReqRealm ?? 1) &&
                  injury === 0 &&
                  player.spiritStones >= (def.evolveReqStones ?? 300) &&
                  hasReqItem;

                return (
                  <div
                    key={b.uid}
                    className={`rounded-xl border p-4 space-y-3 ${
                      b.active ? 'border-[#4fd1b0]/65 bg-[#144d3e]/20' : 'border-[#574534]/55 bg-[#0c0b09]/75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[#574534]/50 bg-[#14110e] p-1">
                          <CreaturePixelSprite
                            enemyId={def.id}
                            name={b.nickname || def.name}
                            element={def.element}
                            showShadow={false}
                            className="h-12 w-12 animate-pixel-bob"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate font-display text-base font-bold text-[#f4ecdd]">
                              {b.nickname || def.name}
                            </span>
                            <span className="text-xs text-[#f2d99b] font-tabular">Lv.{b.level}</span>
                            {def.isEvolved && (
                              <span className="text-[11px] font-medium text-[#7ee3c7]">· Đã tiến hóa</span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-[#9d8e76]">
                            <ElementPixelIcon element={def.element} className="h-3 w-3" />
                            <span>Hệ {def.element} · {REALMS[b.realmIndex ?? def.realmIndex]?.name ?? 'Tu chân'} · Hiệu suất {eff.effectiveness}%</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleBeast(b.uid)}
                        className={`h-8 rounded-lg px-3 text-xs font-semibold whitespace-nowrap ${
                          b.active
                            ? 'bg-[#2da687] text-[#0c0b09]'
                            : 'border border-[#574534] text-[#c8ba9f] hover:border-[#4fd1b0]'
                        }`}
                      >
                        {b.active ? 'Đang xuất chiến' : 'Triệu hồi'}
                      </button>
                    </div>

                    {/* Exp Bar */}
                    <div className="space-y-1 text-[11px]">
                      <div className="flex justify-between text-[#9d8e76] font-tabular">
                        <span>Kinh nghiệm</span>
                        <span>{b.exp} / {reqExp}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[#29211a]">
                        <div className="h-full bg-[#4fd1b0]" style={{ width: `${expPct}%` }} />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-lg border border-[#574534]/35 bg-[#13110e]/70 p-2.5 text-center text-xs font-tabular">
                      <div>
                        <div className="text-[11px] text-[#9d8e76]">Công / Thủ</div>
                        <div className="font-semibold text-[#ede4d3]">+{eff.atkBonus} / +{eff.defBonus}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[#9d8e76]">Trung thành</div>
                        <div className="font-semibold text-[#f2d99b]">{b.loyalty}/100</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[#9d8e76]">Thương tích</div>
                        <div className={`font-semibold ${injury > 0 ? 'text-[#df6464]' : 'text-[#7ee3c7]'}`}>
                          {injury === 0 ? 'Khỏe mạnh' : `Mức ${injury}/3`}
                        </div>
                      </div>
                    </div>

                    {def.passiveDesc && (
                      <p className="text-[11px] leading-relaxed text-[#c8ba9f]">
                        <strong className="text-[#f2d99b]">Thiên phú ({def.skillName}):</strong> {def.passiveDesc}
                      </p>
                    )}

                    {/* Beast Skills & Custom Skill Creator */}
                    {(() => {
                      const meta = BEAST_SPECIES_META[b.beastId] ?? DEFAULT_SPECIES_META;
                      const customSkills = b.customSkills ?? [];
                      const allIds = Array.from(
                        new Set([...(b.skillIds?.length ? b.skillIds : meta.skillIds), ...customSkills.map((s) => s.id)])
                      );
                      const skills = allIds
                        .map((id) => getBeastSkillById(id, customSkills))
                        .filter((sk): sk is BeastSkillDef => Boolean(sk) && !sk!.isPassive);
                      const isFormOpen = skillFormBeastUid === b.uid;
                      const canCreateMore = customSkills.length < MAX_CUSTOM_BEAST_SKILLS;
                      return (
                        <div className="space-y-2 rounded-lg border border-[#574534]/45 bg-[#12100d]/80 p-2.5 text-[11px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#ede4d3]">
                              Kỹ năng chiến đấu ({skills.length}) · Tự tạo ({customSkills.length}/{MAX_CUSTOM_BEAST_SKILLS})
                            </span>
                            {onAddCustomBeastSkill && canCreateMore && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (isFormOpen) {
                                    setSkillFormBeastUid(null);
                                  } else {
                                    setSkillFormBeastUid(b.uid);
                                    setSkElement(def.element);
                                    setSkName('');
                                    setSkDesc('');
                                    setSkEffect('');
                                  }
                                }}
                                className="inline-flex h-7 items-center gap-1 rounded border border-[#d4a853]/60 px-2 text-[10px] font-medium text-[#f2d99b] hover:bg-[#d4a853]/15"
                              >
                                <Plus className="h-3 w-3" />
                                <span>{isFormOpen ? 'Đóng' : 'Tự tạo chiêu'}</span>
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                            {skills.map((sk) => (
                              <div
                                key={sk.id}
                                className={`flex items-start justify-between gap-1.5 rounded border px-2 py-1.5 ${
                                  sk.isCustom
                                    ? 'border-[#d4a853]/50 bg-[#231b11]'
                                    : 'border-[#574534]/40 bg-[#0c0b09]/70'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="truncate font-semibold text-[#f4ecdd]">{sk.name}</span>
                                    {sk.isCustom && (
                                      <span className="shrink-0 text-[9px] text-[#f2d99b]">Tự tạo</span>
                                    )}
                                  </div>
                                  <div className="truncate text-[10px] text-[#9d8e76]">
                                    {sk.mpCost} MP{sk.powerMult > 0 ? ` · x${sk.powerMult}` : ''} · Hồi {sk.cooldown}L · {sk.element}
                                  </div>
                                </div>
                                {sk.isCustom && onRemoveCustomBeastSkill && (
                                  <button
                                    type="button"
                                    onClick={() => onRemoveCustomBeastSkill(b.uid, sk.id)}
                                    title="Xóa kỹ năng tự tạo"
                                    className="shrink-0 p-1 text-[#9d8e76] hover:text-[#df6464]"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>

                          {isFormOpen && onAddCustomBeastSkill && (
                            <div className="space-y-2 border-t border-[#574534]/40 pt-2">
                              <input
                                type="text"
                                value={skName}
                                maxLength={28}
                                onChange={(e) => setSkName(e.target.value)}
                                placeholder="Tên kỹ năng (vd: Phần Thiên Trảo)"
                                className="h-8 w-full rounded border border-[#574534]/70 bg-[#0c0b09] px-2.5 text-xs text-[#ede4d3] placeholder:text-[#786b58] focus:border-[#d4a853] focus:outline-none"
                              />
                              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                                <select
                                  value={skCategory}
                                  onChange={(e) => setSkCategory(e.target.value as CustomBeastSkillInput['category'])}
                                  className="h-8 rounded border border-[#574534]/70 bg-[#0c0b09] px-2 text-[11px] text-[#ede4d3]"
                                >
                                  <option value="vat_ly">Vật lý</option>
                                  <option value="phap_thuat">Pháp thuật</option>
                                  <option value="khong_che">Khống chế</option>
                                  <option value="hoi_phuc">Hồi phục chủ</option>
                                  <option value="phong_thu">Phòng thủ</option>
                                  <option value="ho_tro">Hỗ trợ chủ</option>
                                </select>
                                <select
                                  value={skElement}
                                  onChange={(e) => setSkElement(e.target.value as ElementType)}
                                  className="h-8 rounded border border-[#574534]/70 bg-[#0c0b09] px-2 text-[11px] text-[#ede4d3]"
                                >
                                  {(['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ', 'Lôi', 'Băng', 'Phong', 'Ám', 'Quang', 'Vô'] as ElementType[]).map((el) => (
                                    <option key={el} value={el}>Hệ {el}</option>
                                  ))}
                                </select>
                                <select
                                  value={skTier}
                                  onChange={(e) => setSkTier(e.target.value as CustomBeastSkillInput['powerTier'])}
                                  className="col-span-2 h-8 rounded border border-[#574534]/70 bg-[#0c0b09] px-2 text-[11px] text-[#ede4d3] sm:col-span-1"
                                >
                                  <option value="light">Nhẹ (10 MP · 0L)</option>
                                  <option value="medium">Vừa (18 MP · 2L)</option>
                                  <option value="heavy">Mạnh (28 MP · 3L)</option>
                                </select>
                              </div>
                              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                <select
                                  value={skEffect}
                                  onChange={(e) => setSkEffect(e.target.value)}
                                  className="h-8 rounded border border-[#574534]/70 bg-[#0c0b09] px-2 text-[11px] text-[#ede4d3]"
                                >
                                  <option value="">Hiệu ứng kèm (mặc định)</option>
                                  <option value="burn">Thiêu đốt (địch)</option>
                                  <option value="poison">Trúng độc (địch)</option>
                                  <option value="armor_break">Phá giáp (địch)</option>
                                  <option value="weak">Suy yếu (địch)</option>
                                  <option value="slow">Làm chậm (địch)</option>
                                  <option value="stun">Choáng (địch)</option>
                                  <option value="freeze">Đóng băng (địch)</option>
                                  <option value="shield">Hộ thuẫn (đồng minh)</option>
                                  <option value="atk_up">Tăng công (đồng minh)</option>
                                  <option value="def_up">Tăng thủ (đồng minh)</option>
                                </select>
                                <input
                                  type="text"
                                  value={skDesc}
                                  maxLength={120}
                                  onChange={(e) => setSkDesc(e.target.value)}
                                  placeholder="Mô tả ngắn (tùy chọn)"
                                  className="h-8 rounded border border-[#574534]/70 bg-[#0c0b09] px-2.5 text-xs text-[#ede4d3] placeholder:text-[#786b58] focus:border-[#d4a853] focus:outline-none"
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSkillFormBeastUid(null)}
                                  className="h-8 rounded border border-[#574534] px-3 text-[11px] text-[#c8ba9f]"
                                >
                                  Hủy
                                </button>
                                <button
                                  type="button"
                                  disabled={skName.trim().length < 2}
                                  onClick={() => {
                                    onAddCustomBeastSkill(b.uid, {
                                      name: skName,
                                      description: skDesc || undefined,
                                      category: skCategory,
                                      element: skElement,
                                      powerTier: skTier,
                                      effectId: (skEffect || undefined) as CustomBeastSkillInput['effectId'],
                                    });
                                    setSkillFormBeastUid(null);
                                    setSkName('');
                                    setSkDesc('');
                                    setSkEffect('');
                                  }}
                                  className="h-8 rounded bg-[#d4a853] px-3 text-[11px] font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:opacity-45"
                                >
                                  Lưu kỹ năng
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Care actions */}
                    {onCareBeast && (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => onCareBeast(b.uid, 'toggle_role')}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#574534] bg-[#181511] px-2.5 text-[11px] text-[#ede4d3] hover:border-[#d4a853]"
                        >
                          {role === 'combat' ? <Swords className="h-3 w-3 text-[#df6464]" /> : <Compass className="h-3 w-3 text-[#4fd1b0]" />}
                          <span>Vai trò: {role === 'combat' ? 'Trợ chiến' : 'Thám hiểm'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={herbQty < 1 || b.level >= 20}
                          onClick={() => onCareBeast(b.uid, 'feed_herb')}
                          className="h-8 rounded-lg border border-[#574534] px-2.5 text-[11px] text-[#c8ba9f] hover:border-[#4fd1b0] disabled:opacity-40"
                        >
                          Cho ăn Thảo
                        </button>
                        <button
                          type="button"
                          disabled={coreQty < 1 || b.level >= 20}
                          onClick={() => onCareBeast(b.uid, 'feed_core')}
                          className="h-8 rounded-lg border border-[#574534] px-2.5 text-[11px] text-[#c8ba9f] hover:border-[#4fd1b0] disabled:opacity-40"
                        >
                          Cho ăn Yêu Đan
                        </button>
                        <button
                          type="button"
                          disabled={player.spiritStones < 35 || injury >= 2 || b.level >= 20}
                          onClick={() => onCareBeast(b.uid, 'train')}
                          className="h-8 rounded-lg border border-[#a87f31]/60 px-2.5 text-[11px] text-[#f2d99b] hover:bg-[#29211a] disabled:opacity-40"
                        >
                          Huấn luyện (35 LT)
                        </button>
                        <button
                          type="button"
                          disabled={injury === 0 || (pillQty < 1 && player.spiritStones < 40)}
                          onClick={() => onCareBeast(b.uid, 'heal')}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#2da687]/60 px-2.5 text-[11px] text-[#7ee3c7] hover:bg-[#144d3e]/40 disabled:opacity-40"
                        >
                          <Heart className="h-3 w-3" />
                          <span>Chữa trị</span>
                        </button>
                        {onReleaseBeast && (
                          <button
                            type="button"
                            onClick={() => onReleaseBeast(b.uid)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#752727] px-2.5 text-[11px] text-[#df6464] hover:bg-[#752727]/20"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Phóng sinh</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Evolution section */}
                    {evolveTarget && onEvolveBeast && (
                      <div className="rounded-lg border border-[#a87f31]/35 bg-[#1f1914]/70 p-2.5 text-[11px]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-semibold text-[#f2d99b]">
                              Tiến hóa: {evolveTarget.name}
                            </div>
                            <div className="text-[#9d8e76]">
                              Cần Lv.{def.evolveReqLevel} · {REALMS[def.evolveReqRealm ?? 1]?.name} ·{' '}
                              {reqItemDef?.name ?? def.evolveReqItemId} x1 · {def.evolveReqStones} LT · Khỏe mạnh
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!canEvolve}
                            onClick={() => onEvolveBeast(b.uid)}
                            className="h-8 rounded-lg bg-[#d4a853] px-3 font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:bg-[#29211a] disabled:text-[#9d8e76] whitespace-nowrap"
                          >
                            Tiến hóa
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ItemDetailModal
        open={Boolean(inspectTarget)}
        itemId={inspectTarget?.itemId}
        forgedItem={inspectTarget?.forgedItem}
        player={player}
        world={world}
        onClose={() => setInspectTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(pendingOverRealmPill)}
        title={`Cảnh báo phục đan vượt cảnh: ${pendingOverRealmPill?.itemName ?? ''}`}
        description={pendingOverRealmPill?.description ?? ''}
        confirmLabel="Cưỡng ép phục đan"
        cancelLabel="Hủy bỏ"
        danger
        onConfirm={() => {
          if (pendingOverRealmPill) {
            onUseItem(pendingOverRealmPill.itemId, pendingOverRealmPill.chosenQuality);
            setPendingOverRealmPill(null);
          }
        }}
        onCancel={() => setPendingOverRealmPill(null)}
      />
    </div>
  );
};

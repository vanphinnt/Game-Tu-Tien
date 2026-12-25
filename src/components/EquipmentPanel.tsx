import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Gem,
  Hammer,
  Info,
  Search,
  Shield,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  APPRAISE_COST_BASE,
  EQUIP_SLOTS_12,
  EQUIP_SLOT_META,
  EQUIPMENT_HIDDEN_AFFIX_MAP,
  QUALITY_9_META,
  REFINE_MAX_LEVEL,
  SOCKETABLE_STONES,
  SOCKETABLE_STONE_MAP,
  SOCKET_COST_STONES,
  UNSOCKET_COST_STONES,
  getEnhanceRule,
  getRefineRule,
} from '../data/equipmentData';
import { ITEM_MAP, RARITY_COLOR } from '../data/gameData';
import { FORGING_TIER_META, ITEM_QUALITY_META } from '../data/phase4Data';
import { resolveGradeInfo } from '../data/tierSystem';
import {
  canEquipItemInSlot,
  checkItemRequirements,
  computeItemStatBreakdown,
  countEquippedCopies,
  getEquipmentInstanceState,
} from '../engine/equipmentFoundation';
import { getItemGradeQualityBadge } from '../engine/items/itemStats';
import { getEffectiveStats, getExtendedStats } from '../engine/simulation';
import { checkSetBonusBreakRisk, getOwnedEquipmentSetProgress } from '../engine/equipmentSetEngine';
import type { CoreStats, EquipSlot, ExtendedStats, ForgedEquipmentInstance, ItemDef, PlayerState, WorldState } from '../types/game';
import { EquipmentPixelIcon } from './pixel';
import { ItemDetailModal } from './ItemDetailModal';
import { ConfirmDialog } from './ui/ConfirmDialog';

interface Props {
  player: PlayerState;
  world: WorldState;
  onEquipSlot: (itemId: string, slot: EquipSlot) => void;
  onUnequipSlot: (slot: EquipSlot) => void;
  onEnhanceSlot: (slot: EquipSlot) => void;
  onRefineSlot: (slot: EquipSlot) => void;
  onSocketStone: (slot: EquipSlot, stoneItemId: string) => void;
  onUnsocketStone: (slot: EquipSlot) => void;
  onAppraiseSlot: (slot: EquipSlot) => void;
  onRepairSlot: (slot: EquipSlot) => void;
  onEquipForged?: (uid: string) => void;
  onUnequipForged?: (slot: EquipSlot) => void;
  onRepairForged?: (uid: string) => void;
  onToggleAutoEquip?: (enabled: boolean) => void;
  onAutoEquipAll?: () => void;
}

const STAT_LABELS: Array<{ key: keyof CoreStats; label: string }> = [
  { key: 'maxHp', label: 'Sinh mệnh' },
  { key: 'maxMp', label: 'Linh lực' },
  { key: 'atk', label: 'Công kích' },
  { key: 'def', label: 'Phòng ngự' },
  { key: 'spd', label: 'Thân pháp' },
  { key: 'spiritSense', label: 'Thần thức' },
  { key: 'comprehension', label: 'Ngộ tính' },
  { key: 'luck', label: 'Khí vận' },
];

const EXT_LABELS: Array<{ key: keyof ExtendedStats; label: string }> = [
  { key: 'critPct', label: 'Bạo kích' },
  { key: 'critResPct', label: 'Kháng bạo' },
  { key: 'accPct', label: 'Chính xác' },
  { key: 'evaPct', label: 'Né tránh' },
  { key: 'armorPenPct', label: 'Xuyên giáp' },
  { key: 'statusResPct', label: 'Kháng hiệu ứng' },
  { key: 'lifestealPct', label: 'Hút máu' },
  { key: 'mpDrainPct', label: 'Hút linh lực' },
  { key: 'skillDmgPct', label: 'ST kỹ năng' },
  { key: 'elementDmgPct', label: 'ST ngũ hành' },
  { key: 'beastDmgPct', label: 'ST yêu thú' },
  { key: 'tribulationResistPct', label: 'Kháng lôi kiếp' },
  { key: 'pillEffPct', label: 'Hiệu quả đan' },
  { key: 'detectPct', label: 'Cảm tri' },
];

function getItemQualityColor(def: ItemDef): string {
  return resolveGradeInfo(def).color || RARITY_COLOR[def.rarity] || '#ede4d3';
}

function getItemQualityLabel(def: ItemDef): string {
  return getItemGradeQualityBadge(def);
}

function formatStatDelta(before: number, after: number): string {
  const diff = after - before;
  if (diff === 0) return '';
  return diff > 0 ? `+${diff}` : `${diff}`;
}

export const EquipmentPanel: React.FC<Props> = ({
  player,
  world,
  onEquipSlot,
  onUnequipSlot,
  onEnhanceSlot,
  onRefineSlot,
  onSocketStone,
  onUnsocketStone,
  onAppraiseSlot,
  onRepairSlot,
  onEquipForged,
  onUnequipForged,
  onRepairForged,
  onToggleAutoEquip,
  onAutoEquipAll,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<EquipSlot>('weapon');
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const [selectedStoneId, setSelectedStoneId] = useState<string>(SOCKETABLE_STONES[0]?.id ?? '');
  const [inspectTarget, setInspectTarget] = useState<{ itemId?: string; forgedItem?: ForgedEquipmentInstance } | null>(null);
  const [pendingSetBreak, setPendingSetBreak] = useState<{
    actionType: 'equip' | 'unequip';
    itemId?: string;
    slot: EquipSlot;
    message: string;
  } | null>(null);
  const ownedSetProgress = useMemo(() => getOwnedEquipmentSetProgress(player), [player]);

  const handleRequestEquip = (itemId: string, slot: EquipSlot) => {
    const risk = checkSetBonusBreakRisk(player, slot, itemId);
    if (risk.breaksMilestone) {
      setPendingSetBreak({
        actionType: 'equip',
        itemId,
        slot,
        message: `Thay thế trang bị này sẽ làm mất mốc ${risk.lostRequiredPieces} món (${risk.lostMilestoneName}) của bộ ${risk.setName}. Bạn vẫn muốn trang bị?`,
      });
      return;
    }
    onEquipSlot(itemId, slot);
    setPreviewItemId(null);
  };

  const handleRequestUnequip = (slot: EquipSlot) => {
    const risk = checkSetBonusBreakRisk(player, slot, '');
    if (risk.breaksMilestone) {
      setPendingSetBreak({
        actionType: 'unequip',
        slot,
        message: `Tháo trang bị này sẽ làm mất mốc ${risk.lostRequiredPieces} món (${risk.lostMilestoneName}) của bộ ${risk.setName}. Bạn vẫn muốn tháo?`,
      });
      return;
    }
    onUnequipSlot(slot);
  };

  const currentStats = useMemo(() => getEffectiveStats(player, world), [player, world]);
  const extStats = useMemo(() => getExtendedStats(player, world), [player, world]);

  const forgedList = player.forgedEquipments ?? [];
  const activeItemId = player.equipped[selectedSlot];
  const activeItem = activeItemId ? ITEM_MAP[activeItemId] : null;
  const activeInst = activeItemId ? getEquipmentInstanceState(player, selectedSlot, activeItemId) : null;
  const activeForgedUid = !activeItemId ? player.equippedForged?.[selectedSlot] : undefined;
  const activeForged = activeForgedUid ? forgedList.find((f) => f.uid === activeForgedUid) ?? null : null;

  const ownedSocketStones = useMemo(
    () =>
      SOCKETABLE_STONES.map((s) => ({
        def: s,
        qty: player.inventory.find((i) => i.itemId === s.id)?.qty ?? 0,
      })).filter((s) => s.qty > 0),
    [player.inventory]
  );

  const effectiveSelectedStoneId = useMemo(() => {
    if (ownedSocketStones.some((s) => s.def.id === selectedStoneId)) return selectedStoneId;
    return ownedSocketStones[0]?.def.id ?? '';
  }, [ownedSocketStones, selectedStoneId]);

  const candidates = useMemo(() => {
    return player.inventory
      .map((inv) => ({ inv, def: ITEM_MAP[inv.itemId] }))
      .filter((x): x is { inv: { itemId: string; qty: number }; def: ItemDef } => Boolean(x.def && canEquipItemInSlot(x.def, selectedSlot)));
  }, [player.inventory, selectedSlot]);

  const forgedCandidates = useMemo(
    () => forgedList.filter((f) => f.slot === selectedSlot),
    [forgedList, selectedSlot]
  );

  const previewStats = useMemo(() => {
    if (!previewItemId || !ITEM_MAP[previewItemId]) return null;
    const simulatedPlayer: PlayerState = {
      ...player,
      equipped: { ...player.equipped, [selectedSlot]: previewItemId },
      equippedForged: { ...(player.equippedForged ?? {}) },
      equipmentStates: { ...(player.equipmentStates ?? {}) },
    };
    if (simulatedPlayer.equippedForged?.[selectedSlot]) {
      delete simulatedPlayer.equippedForged[selectedSlot];
    }
    const maxDur = ITEM_MAP[previewItemId].maxDurability ?? 100;
    if (player.equipped[selectedSlot] !== previewItemId) {
      simulatedPlayer.equipmentStates![selectedSlot] = {
        enhanceLevel: 0,
        refineLevel: 0,
        durability: maxDur,
        maxDurability: maxDur,
        socketedStoneId: null,
        appraised: false,
        hiddenAffixIds: [],
      };
    }
    return getEffectiveStats(simulatedPlayer, world);
  }, [player, previewItemId, selectedSlot, world]);

  const handleSelectSlot = (slot: EquipSlot) => {
    setSelectedSlot(slot);
    setPreviewItemId(null);
  };

  const oreHuyenQty = 0;
  const oreTinhQty = player.inventory.find((i) => i.itemId === 'tinh_thiet')?.qty ?? 0;

  return (
    <div className="space-y-5">
      {player.legacyEquippedNotices && player.legacyEquippedNotices.length > 0 && (
        <div className="rounded-xl border border-[#e59a54]/60 bg-[#2a1a0e]/85 p-3.5 text-xs space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-[#f2c48d]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Trang bị vượt cảnh giới từ bản lưu cũ (đang giữ hiệu lực tới khi tháo)</span>
          </div>
          <ul className="space-y-1 text-[11px] text-[#e6d5bc]">
            {player.legacyEquippedNotices.map((notice) => (
              <li key={`${notice.slot}-${notice.itemId}`}>
                • <strong>{EQUIP_SLOT_META[notice.slot]?.shortLabel ?? notice.slot}</strong>: {notice.itemName} — {notice.reason}. Nếu tháo ra sẽ không thể mặc lại cho tới khi đạt cảnh giới yêu cầu.
              </li>
            ))}
          </ul>
        </div>
      )}
      {/* 12-Slot Grid + Selected Detail */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="surface-panel rounded-xl p-4 sm:p-5 xl:col-span-7">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#574534]/40 pb-2.5">
            <h3 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#f2d99b]">
              <Shield className="h-4 w-4" />
              <span>Thập Nhị Trang Bị (12 ô)</span>
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              {onToggleAutoEquip && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#3a4a57]/70 bg-[#141a20] px-2 py-1 text-[11px] text-[#c3cdd6]">
                  <input
                    type="checkbox"
                    checked={Boolean(player.autoEquipStrongest)}
                    onChange={(e) => onToggleAutoEquip(e.target.checked)}
                    className="accent-[#2da687]"
                  />
                  <span className="whitespace-nowrap">Tự mặc mạnh nhất</span>
                </label>
              )}
              {onAutoEquipAll && (
                <button
                  type="button"
                  onClick={onAutoEquipAll}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#2da687]/65 bg-[#122e27] px-2.5 text-[11px] font-semibold text-[#7bf0cf] transition-colors hover:bg-[#173d34] whitespace-nowrap"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Mặc nhanh</span>
                </button>
              )}
              <span className="text-xs text-[#d4a853] font-tabular whitespace-nowrap">LT: {player.spiritStones}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {EQUIP_SLOTS_12.map((meta) => {
              const itemId = player.equipped[meta.slot];
              const def = itemId ? ITEM_MAP[itemId] : null;
              const inst = itemId ? getEquipmentInstanceState(player, meta.slot, itemId) : null;
              const fUid = !itemId ? player.equippedForged?.[meta.slot] : undefined;
              const fInst = fUid ? forgedList.find((f) => f.uid === fUid) ?? null : null;
              const isSelected = selectedSlot === meta.slot;
              const isBroken = Boolean((inst && inst.durability <= 0) || (fInst && fInst.durability <= 0));
              const durPct = inst
                ? Math.max(0, Math.min(100, Math.round((inst.durability / Math.max(1, inst.maxDurability)) * 100)))
                : fInst
                  ? Math.max(0, Math.min(100, Math.round((fInst.durability / Math.max(1, fInst.maxDurability)) * 100)))
                  : 0;
              const titleColor = def
                ? getItemQualityColor(def)
                : fInst
                  ? ITEM_QUALITY_META[fInst.quality]?.color ?? '#f2d99b'
                  : '#9d8e76';

              return (
                <button
                  key={meta.slot}
                  type="button"
                  onClick={() => handleSelectSlot(meta.slot)}
                  className={`flex min-h-[104px] flex-col justify-between rounded-xl border p-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[#d4a853] bg-[#29211a]'
                      : isBroken
                        ? 'border-[#df6464]/75 bg-[#331616]/35 hover:border-[#df6464]'
                        : def || fInst
                          ? 'border-[#574534]/70 bg-[#14110e] hover:border-[#a87f31]'
                          : 'border-[#574534]/35 bg-[#0c0b09]/70 hover:border-[#574534]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-[#9d8e76]">
                      <span className={def || fInst ? '' : 'opacity-45'}>
                        <EquipmentPixelIcon
                          iconKey={meta.iconKey}
                          color={def || fInst ? titleColor : '#807563'}
                          accentColor={def || fInst ? '#fff3c4' : '#c8ba9f'}
                          className="h-6 w-6"
                        />
                      </span>
                      <span className="truncate">{meta.shortLabel}</span>
                    </span>
                    {inst && (inst.enhanceLevel > 0 || inst.refineLevel > 0) && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold font-tabular">
                        {inst.enhanceLevel > 0 && (
                          <span className="text-[#5ce2bf]">+{inst.enhanceLevel}</span>
                        )}
                        {inst.refineLevel > 0 && (
                          <span className="text-[#c084fc]">TL{inst.refineLevel}</span>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="my-1 min-w-0">
                    {def ? (
                      <>
                        <div className="truncate text-xs font-semibold" style={{ color: titleColor }}>
                          {def.name}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-[#9d8e76]">
                          <span>{getItemQualityLabel(def)}</span>
                          {inst && inst.refineLevel > 0 && <span className="text-[#4fd1b0]">· TL{inst.refineLevel}</span>}
                          {inst?.socketedStoneId && <span className="text-[#60b5f5]">· Khảm</span>}
                        </div>
                      </>
                    ) : fInst ? (
                      <>
                        <div className="truncate text-xs font-semibold" style={{ color: titleColor }}>
                          {fInst.name}
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#9d8e76]">
                          Rèn · {FORGING_TIER_META[fInst.tier]?.label}
                        </div>
                      </>
                    ) : (
                      <div className="text-[11px] text-[#6e614d]">Trống</div>
                    )}
                  </div>

                  {(inst || fInst) && (
                    <div className="space-y-1">
                      {isBroken && (
                        <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#df6464]">
                          <AlertTriangle className="h-3 w-3" />
                          <span>Hư hỏng (0 chỉ số)</span>
                        </div>
                      )}
                      <div className="h-1.5 overflow-hidden rounded-full bg-[#0c0b09]">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${durPct}%`,
                            backgroundColor: durPct <= 0 ? '#df6464' : durPct < 35 ? '#e59a54' : '#4fd1b0',
                          }}
                        />
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Slot Detail & Actions */}
        <div className="surface-panel rounded-xl p-4 sm:p-5 xl:col-span-5 space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-[#574534]/40 pb-2.5">
            <div>
              <div className="text-[11px] text-[#9d8e76]">Ô đang chọn</div>
              <h4 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#f2d99b]">
                <EquipmentPixelIcon
                  iconKey={EQUIP_SLOT_META[selectedSlot].iconKey}
                  color={activeItem ? getItemQualityColor(activeItem) : activeForged ? ITEM_QUALITY_META[activeForged.quality]?.color ?? '#f2d99b' : '#d4a853'}
                  accentColor="#fff3c4"
                  className="h-7 w-7"
                />
                <span>{EQUIP_SLOT_META[selectedSlot].label}</span>
              </h4>
            </div>
            {activeItem && (
              <button
                type="button"
                onClick={() => handleRequestUnequip(selectedSlot)}
                className="h-8 rounded-lg border border-[#752727] px-3 text-xs font-medium text-[#df6464] hover:bg-[#752727]/20"
              >
                Tháo
              </button>
            )}
            {activeForged && onUnequipForged && (
              <button
                type="button"
                onClick={() => onUnequipForged(selectedSlot)}
                className="h-8 rounded-lg border border-[#752727] px-3 text-xs font-medium text-[#df6464] hover:bg-[#752727]/20"
              >
                Tháo
              </button>
            )}
          </div>

          {activeItem && activeInst ? (
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectTarget({ itemId: activeItem.id })}
                    className="inline-flex items-center gap-1.5 text-left text-base font-semibold hover:underline"
                    style={{ color: getItemQualityColor(activeItem) }}
                  >
                    <span>{activeItem.name}</span>
                    <Info className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  </button>
                  {activeInst.enhanceLevel > 0 && (
                    <span className="font-bold text-[#f2d99b] font-tabular">+{activeInst.enhanceLevel}</span>
                  )}
                  {activeInst.refineLevel > 0 && (
                    <span className="text-[#4fd1b0] font-tabular">Tinh luyện {activeInst.refineLevel}</span>
                  )}
                </div>
                <div className="mt-0.5 text-[11px] text-[#9d8e76]">
                  {getItemQualityLabel(activeItem)}
                  {activeItem.element ? ` · Hệ ${activeItem.element}` : ''}
                  {activeItem.weaponArchetype ? ` · ${activeItem.weaponArchetype}` : ''}
                </div>
                <p className="mt-1.5 text-[#c8ba9f] leading-relaxed">{activeItem.description}</p>
                {activeItem.specialEffectDesc && (
                  <p className="mt-1 text-[11px] text-[#4fd1b0]">Hiệu ứng: {activeItem.specialEffectDesc}</p>
                )}
              </div>

              {/* Split Base / Enhance / Refine / Gem / Total Breakdown */}
              {(() => {
                const rows = computeItemStatBreakdown(activeItem, activeInst);
                if (rows.length === 0) return null;
                return (
                  <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5 space-y-1 font-tabular">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-1 text-[11px]">
                      <span className="text-[#c8ba9f] font-medium">Chỉ số chi tiết</span>
                      <span className="text-[10px] text-[#9d8e76]">
                        <span className="text-[#ede4d3]">Gốc</span>
                        {' · '}
                        <span className="text-[#5ce2bf]">+CH</span>
                        {' · '}
                        <span className="text-[#c084fc]">+TL</span>
                      </span>
                    </div>
                    {rows.map((b) => {
                      const hasExtra = b.enhanceBonus !== 0 || b.refineBonus !== 0 || b.gemBonus !== 0 || b.affixBonus !== 0;
                      return (
                        <div key={b.key} className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-[#9d8e76]">{b.label}</span>
                          <span className="flex flex-wrap items-center gap-1">
                            <span className="text-[#ede4d3]">{b.base}</span>
                            {b.enhanceBonus !== 0 && <span className="text-[#5ce2bf]">(+{b.enhanceBonus})</span>}
                            {b.refineBonus !== 0 && <span className="text-[#c084fc]">(+{b.refineBonus})</span>}
                            {b.gemBonus !== 0 && <span className="text-[#fbbf24]">(+{b.gemBonus})</span>}
                            {b.affixBonus !== 0 && <span className="text-[#38bdf8]">(+{b.affixBonus})</span>}
                            {hasExtra && (
                              <span className="font-bold text-[#f2d99b]">= {b.isBroken ? 0 : b.total}</span>
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Durability bar */}
              <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5">
                <div className="mb-1 flex items-center justify-between font-tabular">
                  <span className="text-[#9d8e76]">Độ bền</span>
                  <span className={activeInst.durability <= 0 ? 'font-semibold text-[#df6464]' : 'text-[#ede4d3]'}>
                    {activeInst.durability}/{activeInst.maxDurability}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#1f1914]">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.max(0, Math.min(100, Math.round((activeInst.durability / Math.max(1, activeInst.maxDurability)) * 100)))}%`,
                      backgroundColor: activeInst.durability <= 0 ? '#df6464' : '#4fd1b0',
                    }}
                  />
                </div>
                {activeInst.durability <= 0 && (
                  <div className="mt-1.5 text-[11px] text-[#df6464]">
                    Trang bị đã hư hỏng nặng — tạm mất toàn bộ chỉ số cho tới khi sửa chữa!
                  </div>
                )}
              </div>

              {/* Appraised Affixes */}
              <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[#9d8e76]">Thuộc tính ẩn</span>
                  {activeInst.appraised ? (
                    <span className="text-[11px] text-[#4fd1b0]">Đã giám định</span>
                  ) : (
                    <span className="text-[11px] text-[#e59a54]">Chưa giám định</span>
                  )}
                </div>
                {activeInst.appraised && activeInst.hiddenAffixIds.length > 0 ? (
                  <div className="space-y-0.5 text-[11px] text-[#f2d99b]">
                    {activeInst.hiddenAffixIds.map((aid) => {
                      const aff = EQUIPMENT_HIDDEN_AFFIX_MAP[aid];
                      return (
                        <div key={aid}>
                          {aff ? `${aff.name}: ${aff.description}` : aid}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-[11px] text-[#6e614d]">Giám định để khai mở 1–2 thuộc tính ẩn.</div>
                )}
              </div>

              {/* Socketed stone */}
              <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[#9d8e76]">Khảm linh thạch</span>
                  {activeInst.socketedStoneId ? (
                    <span className="text-[11px] font-semibold text-[#60b5f5]">
                      {SOCKETABLE_STONE_MAP[activeInst.socketedStoneId]?.name ?? activeInst.socketedStoneId}
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#6e614d]">Chưa khảm</span>
                  )}
                </div>
                {activeInst.socketedStoneId ? (
                  <button
                    type="button"
                    disabled={player.spiritStones < UNSOCKET_COST_STONES}
                    onClick={() => onUnsocketStone(selectedSlot)}
                    className="h-8 w-full rounded-lg border border-[#574534] text-[11px] text-[#c8ba9f] hover:border-[#d4a853] hover:text-[#f2d99b] disabled:opacity-45 font-tabular"
                  >
                    Tháo ngọc về túi ({UNSOCKET_COST_STONES} LT)
                  </button>
                ) : ownedSocketStones.length > 0 ? (
                  <div className="flex gap-2">
                    <select
                      value={effectiveSelectedStoneId}
                      onChange={(e) => setSelectedStoneId(e.target.value)}
                      className="h-8 min-w-0 flex-1 rounded-lg border border-[#574534] bg-[#14110e] px-2 text-[11px] text-[#ede4d3]"
                    >
                      {ownedSocketStones.map((s) => (
                        <option key={s.def.id} value={s.def.id}>
                          {s.def.name} (x{s.qty})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!effectiveSelectedStoneId || player.spiritStones < SOCKET_COST_STONES}
                      onClick={() => effectiveSelectedStoneId && onSocketStone(selectedSlot, effectiveSelectedStoneId)}
                      className="h-8 shrink-0 rounded-lg bg-[#2da687] px-3 text-[11px] font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] disabled:opacity-45 font-tabular"
                    >
                      Khảm ({SOCKET_COST_STONES} LT)
                    </button>
                  </div>
                ) : (
                  <div className="text-[11px] text-[#6e614d]">Chưa có linh thạch khảm (Kim/Mộc/Thủy/Hỏa/Thổ/Lôi) trong túi.</div>
                )}
              </div>

              {/* Action buttons */}
              {(() => {
                const qCap = activeItem.equipmentQuality9 ? QUALITY_9_META[activeItem.equipmentQuality9].enhanceCap : 12;
                const enhRule = getEnhanceRule(activeInst.enhanceLevel + 1);
                const refRule = getRefineRule(activeInst.refineLevel + 1);
                const appraiseCost = APPRAISE_COST_BASE + (activeItem.minRealm ?? 0) * 20;
                const repairCost = Math.max(5, Math.ceil((activeInst.maxDurability - activeInst.durability) * 0.45));
                const hasOre = oreHuyenQty >= refRule.oreCost || oreTinhQty >= refRule.oreCost;

                return (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={activeInst.enhanceLevel >= qCap || player.spiritStones < enhRule.stoneCost}
                      onClick={() => onEnhanceSlot(selectedSlot)}
                      className="flex flex-col items-center justify-center rounded-lg bg-[#d4a853] px-2 py-2 text-[11px] font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:bg-[#29211a] disabled:text-[#9d8e76]"
                    >
                      <span className="inline-flex items-center gap-1">
                        <Hammer className="h-3.5 w-3.5" />
                        <span>{activeInst.enhanceLevel >= qCap ? 'Cường hóa MAX' : `Cường hóa +${activeInst.enhanceLevel + 1}`}</span>
                      </span>
                      {activeInst.enhanceLevel < qCap && (
                        <span className="text-[10px] font-normal font-tabular">
                          {enhRule.stoneCost} LT · {enhRule.successPct}%{enhRule.riskDowngrade ? ' (dễ tụt)' : ''}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={activeInst.refineLevel >= REFINE_MAX_LEVEL || player.spiritStones < refRule.stoneCost || !hasOre}
                      onClick={() => onRefineSlot(selectedSlot)}
                      className="flex flex-col items-center justify-center rounded-lg border border-[#2da687]/65 bg-[#144d3e]/40 px-2 py-2 text-[11px] font-semibold text-[#7ee3c7] hover:bg-[#2da687]/30 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <span>{activeInst.refineLevel >= REFINE_MAX_LEVEL ? 'Tinh luyện MAX' : `Tinh luyện bậc ${activeInst.refineLevel + 1}`}</span>
                      {activeInst.refineLevel < REFINE_MAX_LEVEL && (
                        <span className="text-[10px] font-normal font-tabular">
                          {refRule.stoneCost} LT · {refRule.oreCost} quặng
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={activeInst.appraised || player.spiritStones < appraiseCost}
                      onClick={() => onAppraiseSlot(selectedSlot)}
                      className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-[#a87f31]/65 px-2 text-[11px] text-[#f2d99b] hover:bg-[#29211a] disabled:opacity-45 font-tabular"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>{activeInst.appraised ? 'Đã giám định' : `Giám định (${appraiseCost} LT)`}</span>
                    </button>

                    <button
                      type="button"
                      disabled={activeInst.durability >= activeInst.maxDurability || player.spiritStones < repairCost}
                      onClick={() => onRepairSlot(selectedSlot)}
                      className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-[#574534] px-2 text-[11px] text-[#c8ba9f] hover:border-[#4fd1b0] hover:text-[#7ee3c7] disabled:opacity-45 font-tabular"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      <span>{activeInst.durability >= activeInst.maxDurability ? 'Nguyên vẹn' : `Sửa (${repairCost} LT)`}</span>
                    </button>
                  </div>
                );
              })()}
            </div>
          ) : activeForged ? (
            <div className="space-y-3 text-xs">
              <button
                type="button"
                onClick={() => setInspectTarget({ forgedItem: activeForged })}
                className="inline-flex items-center gap-1.5 text-left text-base font-semibold hover:underline"
                style={{ color: ITEM_QUALITY_META[activeForged.quality]?.color ?? '#f2d99b' }}
              >
                <span>{activeForged.name}</span>
                <Info className="h-3.5 w-3.5 shrink-0 opacity-75" />
              </button>
              <div className="text-[11px] text-[#9d8e76] font-tabular">
                Pháp bảo rèn đúc · {FORGING_TIER_META[activeForged.tier]?.label} · Bền {activeForged.durability}/{activeForged.maxDurability}
              </div>
              <div className="text-[#4fd1b0] font-tabular">
                {Object.entries(activeForged.statBonus ?? {})
                  .map(([k, v]) => `${k.toUpperCase()} +${v}`)
                  .join(' · ')}
              </div>
              {activeForged.affixes.length > 0 && (
                <div className="text-[11px] text-[#f2d99b]">
                  Từ tố: {activeForged.affixes.map((a) => `${a.name} (${a.description})`).join(' · ')}
                </div>
              )}
              {onRepairForged && activeForged.durability < activeForged.maxDurability && (
                <button
                  type="button"
                  onClick={() => onRepairForged(activeForged.uid)}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#a87f31] px-3 text-xs text-[#f2d99b] hover:bg-[#29211a]"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  <span>Tu bổ pháp bảo</span>
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-[#574534]/60 bg-[#0c0b09]/50 p-4 text-center text-xs text-[#9d8e76]">
              Ô {EQUIP_SLOT_META[selectedSlot].label} hiện đang trống. Chọn trang bị phù hợp bên dưới để trang bị.
            </div>
          )}
        </div>
      </div>

      {/* Candidate Equipment in Bag for Selected Slot + Before/After Preview */}
      <div className="surface-panel rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#574534]/40 pb-2.5">
          <h4 className="font-display text-base font-semibold text-[#f2d99b]">
            Trang bị khả dụng cho ô {EQUIP_SLOT_META[selectedSlot].label} ({candidates.length + forgedCandidates.length})
          </h4>
          <span className="text-[11px] text-[#9d8e76]">Chạm &ldquo;So sánh&rdquo; để xem trước chỉ số</span>
        </div>

        {previewItemId && previewStats && ITEM_MAP[previewItemId] && (
          <div className="rounded-lg border border-[#4fd1b0]/55 bg-[#144d3e]/25 p-3 text-xs">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-[#7ee3c7]">
                Xem trước khi mặc: <span style={{ color: getItemQualityColor(ITEM_MAP[previewItemId]) }}>{ITEM_MAP[previewItemId].name}</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItemId(null)}
                className="text-[11px] text-[#9d8e76] hover:text-[#ede4d3]"
              >
                Đóng
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-tabular">
              {STAT_LABELS.map(({ key, label }) => {
                const before = currentStats[key];
                const after = previewStats[key];
                const diffStr = formatStatDelta(before, after);
                if (!diffStr) return null;
                const up = after > before;
                return (
                  <div key={key} className="rounded border border-[#574534]/45 bg-[#0c0b09]/70 px-2.5 py-1.5">
                    <div className="text-[10px] text-[#9d8e76]">{label}</div>
                    <div className="mt-0.5 inline-flex items-center gap-1 text-[11px]">
                      <span>{before}</span>
                      <ArrowRight className="h-3 w-3 text-[#9d8e76]" />
                      <span className={up ? 'font-bold text-[#4fd1b0]' : 'font-bold text-[#df6464]'}>
                        {after} ({diffStr})
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {candidates.length === 0 && forgedCandidates.length === 0 ? (
          <div className="py-5 text-center text-xs text-[#9d8e76]">
            Chưa có trang bị nào phù hợp với ô {EQUIP_SLOT_META[selectedSlot].label} trong túi trữ vật.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {candidates.map(({ inv, def }) => {
              const req = checkItemRequirements(player, def);
              const eqCount = countEquippedCopies(player, def.id);
              const isInThisSlot = player.equipped[selectedSlot] === def.id;
              const noSpareCopy = !isInThisSlot && eqCount >= inv.qty;
              const canEquip = req.ok && !noSpareCopy && !isInThisSlot;

              return (
                <div
                  key={def.id}
                  className={`flex flex-col justify-between gap-2 rounded-lg border p-3 text-xs ${
                    isInThisSlot ? 'border-[#4fd1b0]/70 bg-[#144d3e]/20' : 'border-[#574534]/50 bg-[#0c0b09]/75'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectTarget({ itemId: def.id })}
                        className="inline-flex min-w-0 items-center gap-1 text-left font-semibold hover:underline"
                        style={{ color: getItemQualityColor(def) }}
                      >
                        <span className="truncate">{def.name}</span>
                        <Info className="h-3 w-3 shrink-0 opacity-75" />
                      </button>
                      <span className="text-[11px] text-[#9d8e76] font-tabular">x{inv.qty}</span>
                    </div>
                    <div className="text-[11px] text-[#9d8e76]">
                      {getItemQualityLabel(def)}
                      {def.element ? ` · Hệ ${def.element}` : ''}
                      {def.acceptDualRing ? ' · Đeo được hai tay' : ''}
                    </div>
                    {def.statBonus && (
                      <div className="text-[11px] text-[#4fd1b0] font-tabular">
                        {Object.entries(def.statBonus)
                          .map(([k, v]) => `${k.toUpperCase()} +${v}`)
                          .join(' · ')}
                      </div>
                    )}
                    {!req.ok && (
                      <div className="text-[11px] text-[#e59a54]">
                        Chưa đủ: {req.reasons.join(' · ')}
                      </div>
                    )}
                    {noSpareCopy && (
                      <div className="text-[11px] text-[#e59a54]">
                        Đã đeo hết ({eqCount}/{inv.qty}) ở ô khác.
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewItemId(previewItemId === def.id ? null : def.id)}
                      className="h-8 rounded-lg border border-[#574534] px-3 text-[11px] text-[#c8ba9f] hover:border-[#d4a853] hover:text-[#f2d99b]"
                    >
                      So sánh
                    </button>
                    <button
                      type="button"
                      disabled={!canEquip}
                      onClick={() => handleRequestEquip(def.id, selectedSlot)}
                      className="min-h-[38px] flex-1 rounded-lg bg-[#2da687] text-[11px] font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {isInThisSlot ? 'Đang đeo' : 'Trang bị'}
                    </button>
                  </div>
                </div>
              );
            })}

            {forgedCandidates.map((eq) => {
              const isEq = !player.equipped[eq.slot] && player.equippedForged?.[eq.slot] === eq.uid;
              return (
                <div
                  key={eq.uid}
                  className={`flex flex-col justify-between gap-2 rounded-lg border p-3 text-xs ${
                    isEq ? 'border-[#4fd1b0]/70 bg-[#144d3e]/20' : 'border-[#574534]/50 bg-[#0c0b09]/75'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectTarget({ forgedItem: eq })}
                        className="inline-flex min-w-0 items-center gap-1 text-left font-semibold hover:underline"
                        style={{ color: ITEM_QUALITY_META[eq.quality]?.color ?? '#f2d99b' }}
                      >
                        <span className="truncate">{eq.name}</span>
                        <Info className="h-3 w-3 shrink-0 opacity-75" />
                      </button>
                      <span className="text-[11px] text-[#9d8e76] font-tabular">Rèn · Bền {eq.durability}/{eq.maxDurability}</span>
                    </div>
                    <div className="text-[11px] text-[#4fd1b0] font-tabular">
                      {Object.entries(eq.statBonus ?? {})
                        .map(([k, v]) => `${k.toUpperCase()} +${v}`)
                        .join(' · ')}
                    </div>
                  </div>
                  {onEquipForged && (
                    <button
                      type="button"
                      disabled={isEq || eq.durability <= 0}
                      onClick={() => onEquipForged(eq.uid)}
                      className="h-8 w-full rounded-lg bg-[#d4a853] text-[11px] font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:opacity-45"
                    >
                      {isEq ? 'Đang đeo' : eq.durability <= 0 ? 'Hư hỏng' : 'Trang bị pháp bảo rèn'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Extended Stats Summary */}
      <div className="surface-panel rounded-xl p-4 sm:p-5">
        <h4 className="mb-3 font-display text-base font-semibold text-[#f2d99b]">
          Chỉ số mở rộng hiện tại
        </h4>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7 text-xs font-tabular">
          {EXT_LABELS.map(({ key, label }) => {
            const val = extStats[key] ?? 0;
            return (
              <div key={key} className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 px-2.5 py-2">
                <div className="text-[10px] text-[#9d8e76]">{label}</div>
                <div className={`mt-0.5 font-semibold ${val > 0 ? 'text-[#4fd1b0]' : 'text-[#6e614d]'}`}>
                  +{val}%
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Equipment Sets (Stage 11: 27 sets x 12 slots, 3/6/9/12 milestones) */}
      <div className="surface-panel rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-base font-semibold text-[#f2d99b]">
            Bộ Trang Bị ({ownedSetProgress.length} bộ đang có)
          </h4>
          <span className="text-[11px] text-[#9aa6b2]">Mốc kích hoạt: 3 · 6 · 9 · 12 món hợp lệ</span>
        </div>
        {ownedSetProgress.length === 0 ? (
          <div className="rounded-lg border border-[#3a4a57]/50 bg-[#0c0b09]/60 p-3 text-xs text-[#9aa6b2]">
            Chưa sở hữu mảnh bộ trang bị nào. Hãy săn Boss lưu động, vượt Bí cảnh, làm nhiệm vụ hoặc Hợp thành để thu thập.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {ownedSetProgress.map((sp) => (
              <div
                key={sp.setDef.id}
                className="rounded-lg border border-[#574534]/55 bg-[#0c0b09]/75 p-3 text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-display text-sm font-bold text-[#f4ecdd]">{sp.setDef.name}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      sp.setDef.tier === 'thuong'
                        ? 'bg-[#362712] text-[#f2d99b]'
                        : sp.setDef.tier === 'trung'
                          ? 'bg-[#122e27] text-[#4fd1b0]'
                          : 'bg-[#1f262d] text-[#c3cdd6]'
                    }`}
                  >
                    {sp.setDef.tierLabel}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-3 text-[11px] font-tabular text-[#c8ba9f]">
                  <span>Sở hữu: <strong className="text-[#ede4d3]">{sp.ownedCount}/12</strong></span>
                  <span>Đang mặc: <strong className="text-[#4fd1b0]">{sp.equippedCount}/12</strong></span>
                </div>
                <div className="space-y-1">
                  {sp.setDef.milestones.map((ms) => {
                    const active = sp.equippedCount >= ms.requiredPieces;
                    return (
                      <div
                        key={ms.requiredPieces}
                        className={`rounded border px-2 py-1 text-[11px] ${
                          active
                            ? 'border-[#4fd1b0]/60 bg-[#122e27]/70 text-[#7ee3c7]'
                            : 'border-[#3a4a57]/35 bg-[#12161b]/60 text-[#8a94a0]'
                        }`}
                      >
                        <strong className="font-tabular">({ms.requiredPieces})</strong> {ms.name}: {ms.description}
                      </div>
                    );
                  })}
                </div>
                {sp.missingItemIds.length > 0 && (
                  <div className="text-[10px] text-[#9aa6b2]">
                    Còn thiếu {sp.missingItemIds.length} món · Nguồn chính: {sp.setDef.primarySources.join(', ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <ItemDetailModal
        open={Boolean(inspectTarget)}
        itemId={inspectTarget?.itemId}
        forgedItem={inspectTarget?.forgedItem}
        player={player}
        world={world}
        onClose={() => setInspectTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(pendingSetBreak)}
        title="Cảnh báo phá mốc Bộ Trang Bị"
        description={pendingSetBreak?.message ?? ''}
        confirmLabel={pendingSetBreak?.actionType === 'unequip' ? 'Vẫn tháo' : 'Vẫn trang bị'}
        cancelLabel="Hủy bỏ"
        danger
        onCancel={() => setPendingSetBreak(null)}
        onConfirm={() => {
          if (pendingSetBreak) {
            if (pendingSetBreak.actionType === 'unequip') {
              onUnequipSlot(pendingSetBreak.slot);
            } else if (pendingSetBreak.itemId) {
              onEquipSlot(pendingSetBreak.itemId, pendingSetBreak.slot);
              setPreviewItemId(null);
            }
          }
          setPendingSetBreak(null);
        }}
      />
    </div>
  );
};

import React from 'react';
import { Backpack, BookOpen, Shield, Sparkles, X } from 'lucide-react';
import { EQUIP_SLOT_META } from '../data/equipmentData';
import { ITEM_MAP, REALMS, TECHNIQUE_MAP } from '../data/gameData';
import { resolveGradeInfo } from '../data/tierSystem';
import { compareEquipmentCandidates } from '../engine/equipmentScoring';
import { getItemSetPopupInfo } from '../engine/equipmentSetEngine';
import { compareTechniques } from '../engine/cultivationRebalance';
import { getItemGradeQualityBadge } from '../engine/items/itemStats';
import type { EquipSlot, ItemAcquiredPopupEntry, PlayerState } from '../types/game';

interface Props {
  entries: ItemAcquiredPopupEntry[];
  player: PlayerState;
  onDismiss: () => void;
  onEquipNow: (itemId: string, slot: EquipSlot) => void;
  onUseManualNow: (itemId: string) => void;
  onToggleAutoEquip: (enabled: boolean) => void;
}

export const ItemAcquiredPopup: React.FC<Props> = ({
  entries,
  player,
  onDismiss,
  onEquipNow,
  onUseManualNow,
  onToggleAutoEquip,
}) => {
  if (entries.length === 0) return null;

  const primary = entries[0];
  const def = ITEM_MAP[primary.itemId];
  if (!def) return null;
  const grade = resolveGradeInfo(def);
  const reqRealm = def.minRealm !== undefined ? REALMS[def.minRealm]?.name ?? `Cấp ${def.minRealm}` : null;
  const eqCmp = def.equipSlot ? compareEquipmentCandidates(player, def.id) : null;
  const techDef = def.consumable?.teachTechniqueId ? TECHNIQUE_MAP[def.consumable.teachTechniqueId] : null;
  const techCmp = techDef ? compareTechniques(techDef, TECHNIQUE_MAP[player.activeTechniqueId] ?? null, player) : null;
  const isManual = Boolean(techDef);
  const isIncomplete = Boolean(def.completeness && def.completeness !== 'complete');
  const setInfo = getItemSetPopupInfo(player, def.id);

  return (
    <div
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 right-3 z-[85] max-w-sm rounded-xl border border-[#d4a853]/70 bg-[#13181e]/97 p-3.5 shadow-2xl sm:left-auto sm:right-4 lg:bottom-4"
      role="dialog"
      aria-label="Vật phẩm vừa nhận"
    >
      <div className="flex items-start justify-between gap-2 border-b border-[#3a4a57]/60 pb-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#a87f31]/55 bg-[#252017] text-[#f2d99b]">
            {isManual ? <BookOpen className="h-4 w-4" /> : def.equipSlot ? <Shield className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-[#f4ecdd]">
              {def.name} <span className="text-xs font-semibold text-[#5ce2bf]">×{primary.qty}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 text-[11px]">
              <span style={{ color: grade.color }}>{getItemGradeQualityBadge(def)}</span>
              {reqRealm && <span className="text-[#9aa6b2]">· Yêu cầu {reqRealm}</span>}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#9aa6b2] hover:bg-[#1e2730] hover:text-[#f4ecdd]"
          aria-label="Đóng thông báo nhận vật phẩm"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2 space-y-1.5 text-[11px] text-[#c3cdd6]">
        {primary.source?.sourceLabel && (
          <div className="text-[#9aa6b2]">
            Nguồn: <span className="text-[#ede4d3]">{primary.source.sourceLabel}</span>
          </div>
        )}
        {def.specialEffectDesc && (
          <div className="rounded bg-[#1a2229] px-2 py-1 text-[#7ee3c7]">
            Hiệu quả: {def.specialEffectDesc}
          </div>
        )}
        {setInfo && (
          <div className="rounded border border-[#d4a853]/55 bg-[#1f1a12] px-2.5 py-1.5 space-y-0.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#f2d99b]">
              <span className="truncate">Bộ: {setInfo.setName}</span>
              <span className="shrink-0 text-[10px] text-[#4fd1b0] font-tabular">
                {setInfo.tierLabel}
              </span>
            </div>
            <div className="text-[10px] text-[#ede4d3] font-tabular">
              Sở hữu: {setInfo.ownedCount}/{setInfo.totalPieces} · Đang mặc: {setInfo.equippedCount}/{setInfo.totalPieces}
            </div>
            {setInfo.nextMilestone && (
              <div className="text-[10px] text-[#c8ba9f]">
                Mốc kế ({setInfo.nextMilestone.requiredPieces} món): {setInfo.nextMilestone.name} — còn {setInfo.nextMilestone.remaining} món đang mặc.
              </div>
            )}
          </div>
        )}
        {primary.autoEquippedSlot && (
          <div className="rounded border border-[#2da687]/50 bg-[#122e27] px-2 py-1 text-[#7bf0cf]">
            Đã tự động mặc vào ô {EQUIP_SLOT_META[primary.autoEquippedSlot]?.label ?? primary.autoEquippedSlot}
            {primary.autoEquippedReplacedItemId && ITEM_MAP[primary.autoEquippedReplacedItemId]
              ? ` (thay ${ITEM_MAP[primary.autoEquippedReplacedItemId].name})`
              : ''}
            {typeof primary.autoEquippedScoreDelta === 'number' && primary.autoEquippedScoreDelta > 0
              ? ` · +${primary.autoEquippedScoreDelta} điểm hiệu quả.`
              : '.'}
          </div>
        )}
        {eqCmp && !primary.autoEquippedSlot && (
          <div className="rounded border border-[#3a4a57]/60 bg-[#0f1419] p-2">
            <div className="flex items-center justify-between">
              <span className="text-[#9aa6b2]">So với trang bị đang mặc</span>
              <span className={eqCmp.scoreDelta > 0 ? 'font-semibold text-[#5ce2bf]' : eqCmp.scoreDelta < 0 ? 'font-semibold text-[#df6464]' : 'text-[#9aa6b2]'}>
                {eqCmp.scoreDelta > 0 ? `+${eqCmp.scoreDelta} điểm (${eqCmp.powerGainPct > 0 ? `+${eqCmp.powerGainPct}%` : ''})` : eqCmp.scoreDelta < 0 ? `${eqCmp.scoreDelta} điểm` : 'Tương đương'}
              </span>
            </div>
            {eqCmp.recommended && (
              <div className="mt-1 text-[10px] text-[#f2d99b]">Đề xuất: Mạnh hơn trang bị hiện tại!</div>
            )}
            {eqCmp.blockReasons.length > 0 && (
              <div className="mt-1 text-[10px] text-[#df6464]">{eqCmp.blockReasons[0]}</div>
            )}
          </div>
        )}
        {techCmp && (
          <div className="rounded border border-[#3a4a57]/60 bg-[#0f1419] p-2 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[#9aa6b2]">Công pháp: {techCmp.nextTech.name}</span>
              <span className="text-[#f2d99b]">×{techCmp.nextTech.cultivationMult.toFixed(2)}</span>
            </div>
            {!techCmp.canLearn && (
              <div className="text-[10px] text-[#df6464]">{techCmp.blockReasons[0]}</div>
            )}
            {techCmp.alreadyKnown && (
              <div className="text-[10px] text-[#9aa6b2]">Đã lĩnh ngộ công pháp này.</div>
            )}
            {isIncomplete && (
              <div className="text-[10px] text-[#e59a54]">Tàn quyển — cần khôi phục trước khi học.</div>
            )}
          </div>
        )}
        {entries.length > 1 && (
          <div className="flex items-center gap-1.5 text-[10px] text-[#9aa6b2]">
            <Backpack className="h-3 w-3" />
            <span>+ {entries.length - 1} vật phẩm khác vừa nhận cùng lúc</span>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {isManual && techDef && !techCmp?.alreadyKnown && (
          <button
            type="button"
            disabled={!techCmp?.canLearn || isIncomplete}
            onClick={() => onUseManualNow(def.id)}
            className="flex-1 rounded-lg bg-[#d4a853] px-3 py-1.5 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Học ngay
          </button>
        )}
        {eqCmp && !primary.autoEquippedSlot && (
          <button
            type="button"
            disabled={!eqCmp.candidateScore.eligible}
            onClick={() => onEquipNow(def.id, eqCmp.targetSlot)}
            className="flex-1 rounded-lg bg-[#2da687] px-3 py-1.5 text-xs font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Trang bị ngay
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg border border-[#3a4a57] bg-[#1a2229] px-3 py-1.5 text-xs font-medium text-[#ede4d3] hover:border-[#a87f31]"
        >
          {eqCmp || isManual ? 'Để vào túi' : 'Đóng'}
        </button>
      </div>

      {(eqCmp || primary.autoEquippedSlot) && (
        <label className="mt-2.5 flex cursor-pointer items-center gap-2 border-t border-[#3a4a57]/50 pt-2 text-[11px] text-[#9aa6b2]">
          <input
            type="checkbox"
            checked={Boolean(player.autoEquipStrongest)}
            onChange={(e) => onToggleAutoEquip(e.target.checked)}
            className="accent-[#2da687]"
          />
          <span>Tự động trang bị vật phẩm mạnh nhất</span>
        </label>
      )}
    </div>
  );
};

import React, { useEffect, useMemo } from 'react';
import { BookOpen, X, MapPin, Hammer, Sparkles, ShieldCheck, Package, AlertCircle } from 'lucide-react';
import { ITEM_MAP, TECHNIQUE_MAP } from '../data/gameData';
import { compareTechniques, getTechniqueFullInfo } from '../engine/cultivationRebalance';
import type { ForgedEquipmentInstance, ItemDef, PlayerState, WorldState } from '../types/game';
import {
  buildItemInspectionData,
  formatProvenanceLine,
  SOURCE_TYPE_LABEL,
} from '../engine/itemMetadata';

export interface ItemDetailAction {
  label: string;
  disabled?: boolean;
  reason?: string;
  tone?: 'gold' | 'jade' | 'danger';
  onClick: () => void;
}

export interface ItemDetailModalProps {
  open: boolean;
  itemId?: string;
  itemDef?: ItemDef;
  forgedItem?: ForgedEquipmentInstance;
  player?: PlayerState;
  world?: WorldState;
  customPriceLabel?: string;
  primaryAction?: ItemDetailAction | null;
  secondaryAction?: ItemDetailAction | null;
  onClose: () => void;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  open,
  itemId,
  itemDef,
  forgedItem,
  player,
  world,
  customPriceLabel,
  primaryAction,
  secondaryAction,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const data = useMemo(
    () =>
      open
        ? buildItemInspectionData({
            itemId,
            itemDef,
            forgedItem,
            player,
            world,
            customPriceLabel,
          })
        : null,
    [open, itemId, itemDef, forgedItem, player, world, customPriceLabel]
  );

  if (!open || !data) return null;

  const { taxonomy } = data;
  const hasStatsOrEffects =
    data.statRows.length > 0 || data.effectRows.length > 0 || data.forgedAffixRows.length > 0;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết ${data.name}`}
    >
      <div
        className="relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#574534]/85 bg-[#120f0c] text-[#ede4d3] shadow-2xl sm:max-w-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="shrink-0 border-b border-[#574534]/65 px-4 py-3.5 sm:px-5"
          style={{ background: `linear-gradient(135deg, ${taxonomy.gradeBgColor}, rgba(18, 15, 12, 0.96))` }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  className="font-display text-base font-bold sm:text-lg"
                  style={{ color: taxonomy.gradeColor }}
                >
                  {data.name}
                </h3>
                {data.isEquippedNow && (
                  <span className="text-[11px] font-semibold text-[#4fd1b0]">
                    · Đang trang bị{data.equippedAtSlotLabel ? ` (${data.equippedAtSlotLabel})` : ''}
                  </span>
                )}
              </div>

              {/* 3-level taxonomy + separated Grade / Quality */}
              <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#c8ba9f]">
                <span>{taxonomy.levelPath[0]}</span>
                <span className="text-[#786b58]">·</span>
                <span className="text-[#ede4d3]">{taxonomy.levelPath[1]}</span>
                {data.unifiedGradeLabel && (
                  <>
                    <span className="text-[#786b58]">·</span>
                    <span className="font-semibold" style={{ color: taxonomy.gradeColor }}>
                      Phẩm giai: {data.unifiedGradeLabel}
                    </span>
                  </>
                )}
                {data.unifiedQualityLabel && (
                  <>
                    <span className="text-[#786b58]">·</span>
                    <span className="font-semibold text-[#f2d99b]">
                      Phẩm chất: {data.unifiedQualityLabel}
                    </span>
                  </>
                )}
                {!data.unifiedGradeLabel && (
                  <>
                    <span className="text-[#786b58]">·</span>
                    <span className="font-semibold" style={{ color: taxonomy.gradeColor }}>
                      {taxonomy.levelPath[2]}
                    </span>
                  </>
                )}
                {data.element && (
                  <>
                    <span className="text-[#786b58]">·</span>
                    <span className="text-[#7ee3c7]">Hệ {data.element}</span>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng chi tiết vật phẩm"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#574534]/75 bg-[#1b1611] text-[#c8ba9f] hover:border-[#d4a853] hover:text-[#f2d99b]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-3.5 text-xs sm:px-5 sm:py-4">
          {/* Quick status strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#574534]/50 bg-[#1a1612] px-3 py-2 text-[11px] font-tabular">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#c8ba9f]">
              {player && (
                <span>
                  Đang sở hữu: <strong className="text-[#ede4d3]">{data.ownedQty}</strong>
                </span>
              )}
              {customPriceLabel ? (
                <span className="text-[#f2d99b]">{customPriceLabel}</span>
              ) : data.buyPrice ? (
                <span>
                  Thị giá: <strong className="text-[#f2d99b]">{data.buyPrice} LT</strong>
                </span>
              ) : null}
              {!data.itemDef?.sellOnly && data.sellPrice > 0 && (
                <span>
                  Giá bán: <strong className="text-[#c8ba9f]">{data.sellPrice} LT</strong>
                </span>
              )}
            </div>
            {data.equipSlotLabel && (
              <span className="text-[#9d8e76]">Ô: {data.equipSlotLabel}</span>
            )}
          </div>

          {/* Description */}
          <p className="leading-relaxed text-[#d6cbb7]">{data.description}</p>
          {data.specialNote && (
            <div className="rounded-lg border border-[#a87f31]/40 bg-[#211a12] px-3 py-2 text-[11px] text-[#f2d99b]">
              {data.specialNote}
            </div>
          )}

          {/* Separated Grade / Quality + Flags + Eligibility */}
          {(data.eligibility || data.unifiedBadgeLabel || data.isQuestItem) && (
            <div className="rounded-lg border border-[#574534]/50 bg-[#17130f] px-3 py-2 text-[11px] space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {data.unifiedBadgeLabel && (
                  <span className="rounded border border-[#a87f31]/55 bg-[#231b12] px-2 py-0.5 font-semibold text-[#f2d99b]">
                    {data.unifiedBadgeLabel}
                  </span>
                )}
                {data.isQuestItem && (
                  <span className="rounded border border-[#d4a853]/60 bg-[#2c2112] px-2 py-0.5 font-semibold text-[#f2d99b]">
                    Vật phẩm nhiệm vụ (Không thể bán)
                  </span>
                )}
                {data.isTradable === false && !data.isQuestItem && (
                  <span className="rounded border border-[#752727]/60 bg-[#261414] px-2 py-0.5 text-[#f2a0a0]">
                    Không thể giao dịch
                  </span>
                )}
                {data.isCraftable && (
                  <span className="rounded border border-[#2da687]/45 bg-[#10241f] px-2 py-0.5 text-[#7ee3c7]">
                    Chế tạo được
                  </span>
                )}
                {data.itemDef?.isSectExclusive && (
                  <span className="rounded border border-[#d4a853]/70 bg-[#2b2012] px-2 py-0.5 font-semibold text-[#f2d99b]">
                    Độc quyền tông môn{data.itemDef.exclusiveSectName ? `: ${data.itemDef.exclusiveSectName}` : ''}
                  </span>
                )}
                {data.itemDef?.isSectStarterGear && (
                  <span className="rounded border border-[#4fd1b0]/55 bg-[#102922] px-2 py-0.5 text-[#7ee3c7]">
                    Trang bị nhập môn (4 món)
                  </span>
                )}
                {typeof data.itemDef?.itemPowerBudget === 'number' && data.itemDef.itemPowerBudget > 0 && (
                  <span className="rounded border border-[#574534]/60 bg-[#1e1914] px-2 py-0.5 font-tabular text-[#c8ba9f]">
                    Ngân sách sức mạnh: {data.itemDef.itemPowerBudget.toFixed(1)}
                  </span>
                )}
                {data.isUpgradable && (
                  <span className="rounded border border-[#60b5f5]/45 bg-[#10202b] px-2 py-0.5 text-[#9ed0fa]">
                    Nâng cấp được
                  </span>
                )}
              </div>
              {data.eligibility && (
                <div
                  className={
                    !data.eligibility.ok
                      ? 'text-[#df6464]'
                      : data.eligibility.isOverRealm
                        ? 'text-[#f2c48d]'
                        : 'text-[#4fd1b0]'
                  }
                >
                  {!data.eligibility.ok
                    ? `Trạng thái: ${data.eligibility.reason ?? 'Chưa đủ điều kiện'}`
                    : data.eligibility.isOverRealm
                      ? `Có thể dùng vượt +${data.eligibility.realmDelta} cảnh giới${data.eligibility.warning ? ` — ${data.eligibility.warning}` : ''}`
                      : 'Đủ điều kiện cảnh giới & thuộc tính sử dụng.'}
                </div>
              )}
              {data.eligibility?.backlash && data.eligibility.backlash.severity !== 'none' && (
                <div className="text-[#e59a54]">
                  Phản phệ đan vượt cảnh: {data.eligibility.backlash.summary}
                </div>
              )}
            </div>
          )}

          {/* Stage 9: Independent Cultivation Tier & Completeness */}
          {(data.recommendedRealmLabel || data.isIncomplete || data.realmRequirementNote) && (
            <div className="rounded-lg border border-[#574534]/45 bg-[#14110e] px-3 py-2 text-[11px] space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#c8ba9f]">
                <span>
                  Tầng cảnh giới:{' '}
                  <strong className="text-[#ede4d3]">{data.requiredRealmLabel}</strong>
                  {data.effectiveMaxRealmLabel && data.effectiveMaxRealmLabel !== data.requiredRealmLabel
                    ? ` – ${data.effectiveMaxRealmLabel}`
                    : ''}
                </span>
                {data.completenessLabel && (
                  <span className={data.isIncomplete ? 'text-[#e59a54] font-semibold' : 'text-[#4fd1b0]'}>
                    · {data.completenessLabel}
                  </span>
                )}
              </div>
              {data.restorationHint && (
                <div className="text-[#f2d99b] leading-relaxed">{data.restorationHint}</div>
              )}
              {!data.restorationHint && data.realmRequirementNote && (
                <div className="text-[#9d8e76] leading-relaxed">{data.realmRequirementNote}</div>
              )}
            </div>
          )}

          {/* Requirements (only if non-empty) */}
          {data.requirementRows.length > 0 && (
            <div className="rounded-lg border border-[#574534]/50 bg-[#181410] p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#c8ba9f]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#d4a853]" />
                <span>Điều kiện sử dụng</span>
              </div>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {data.requirementRows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#9d8e76]">{row.label}</span>
                    <span
                      className={
                        row.tone === 'negative'
                          ? 'font-semibold text-[#df6464]'
                          : row.tone === 'positive'
                            ? 'font-semibold text-[#4fd1b0]'
                            : 'font-semibold text-[#f2d99b]'
                      }
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stats / Effects / Forged Affixes (omitted cleanly if empty) */}
          {hasStatsOrEffects && (
            <div className="rounded-lg border border-[#574534]/55 bg-[#181410] p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#c8ba9f]">
                  <Sparkles className="h-3.5 w-3.5 text-[#4fd1b0]" />
                  <span>Thuộc tính & Công hiệu</span>
                </div>
                {data.statBreakdowns.some((b) => b.enhanceBonus !== 0 || b.refineBonus !== 0) && (
                  <div className="text-[10px] text-[#9d8e76]">
                    <span className="text-[#ede4d3]">Gốc</span>
                    {' · '}
                    <span className="text-[#5ce2bf]">Cường hóa</span>
                    {' · '}
                    <span className="text-[#c084fc]">Tinh luyện</span>
                  </div>
                )}
              </div>

              {data.statBreakdowns.length > 0 && (
                <div className="mb-2 space-y-1 font-tabular">
                  {data.statBreakdowns.map((b) => {
                    const hasBonus = b.enhanceBonus !== 0 || b.refineBonus !== 0 || b.gemBonus !== 0 || b.affixBonus !== 0;
                    return (
                      <div
                        key={b.key}
                        className="flex flex-wrap items-center justify-between gap-2 border-b border-[#574534]/25 py-1 text-[11px]"
                      >
                        <span className="text-[#b3a58c]">{b.label}</span>
                        <span className="flex flex-wrap items-center gap-1">
                          <span className="text-[#ede4d3]">{b.base}</span>
                          {b.enhanceBonus !== 0 && (
                            <span className="text-[#5ce2bf]">(+{b.enhanceBonus})</span>
                          )}
                          {b.refineBonus !== 0 && (
                            <span className="text-[#c084fc]">(+{b.refineBonus})</span>
                          )}
                          {b.gemBonus !== 0 && (
                            <span className="text-[#fbbf24]">(+{b.gemBonus})</span>
                          )}
                          {b.affixBonus !== 0 && (
                            <span className="text-[#38bdf8]">(+{b.affixBonus})</span>
                          )}
                          {hasBonus && (
                            <span className="font-bold text-[#f2d99b]">
                              = {b.isBroken ? 0 : b.total}
                            </span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {data.statRows.length > 0 && (
                <div className="grid grid-cols-1 gap-x-4 gap-y-1 font-tabular sm:grid-cols-2">
                  {data.statRows
                    .filter((row) => !data.statBreakdowns.some((b) => b.label === row.label))
                    .map((row) => (
                      <div key={row.label} className="flex items-center justify-between gap-2 border-b border-[#574534]/25 py-1 text-[11px]">
                        <span className="text-[#b3a58c]">{row.label}</span>
                        <span className={row.tone === 'negative' ? 'font-semibold text-[#df6464]' : 'font-semibold text-[#4fd1b0]'}>
                          {row.value}
                        </span>
                      </div>
                    ))}
                </div>
              )}

              {data.effectRows.length > 0 && (
                <div className={data.statRows.length > 0 ? 'mt-2.5 space-y-1 border-t border-[#574534]/40 pt-2' : 'space-y-1'}>
                  {data.effectRows.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#b3a58c]">{row.label}</span>
                      <span
                        className={
                          row.tone === 'negative'
                            ? 'font-medium text-[#df6464]'
                            : row.tone === 'accent'
                              ? 'font-medium text-[#f2d99b]'
                              : 'font-medium text-[#4fd1b0]'
                        }
                      >
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {data.forgedAffixRows.length > 0 && (
                <div className={data.statRows.length > 0 || data.effectRows.length > 0 ? 'mt-2.5 space-y-1 border-t border-[#574534]/40 pt-2' : 'space-y-1'}>
                  {data.forgedAffixRows.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#b3a58c]">{row.label}</span>
                      <span
                        className={
                          row.tone === 'negative'
                            ? 'font-medium text-[#df6464]'
                            : row.tone === 'accent'
                              ? 'font-medium text-[#f2d99b]'
                              : 'font-medium text-[#4fd1b0]'
                        }
                      >
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Equip Comparison Delta */}
          {data.compareDeltaRows.length > 0 && (
            <div className="rounded-lg border border-[#2da687]/40 bg-[#10211d]/75 p-3">
              <div className="mb-1.5 text-[11px] font-semibold text-[#7ee3c7]">
                So sánh với trang bị đang mặc ({data.compareTargetName ?? 'Ô trống'})
              </div>
              <div className="grid grid-cols-1 gap-x-4 gap-y-1 font-tabular sm:grid-cols-2">
                {data.compareDeltaRows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#c8ba9f]">{row.label}</span>
                    <span>
                      <span className="text-[#9d8e76]">{row.currentValue} → {row.nextValue}</span>{' '}
                      <span
                        className={
                          row.delta > 0
                            ? 'font-semibold text-[#4fd1b0]'
                            : row.delta < 0
                              ? 'font-semibold text-[#df6464]'
                              : 'text-[#9d8e76]'
                        }
                      >
                        ({row.delta > 0 ? `+${row.delta}` : row.delta})
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Technique / Manual full metadata & comparison */}
          {(() => {
            const rawDef = itemDef ?? (itemId ? ITEM_MAP[itemId] : undefined);
            const techId = rawDef?.consumable?.teachTechniqueId;
            const techDef = techId ? TECHNIQUE_MAP[techId] : undefined;
            if (!techDef || !player) return null;
            const info = getTechniqueFullInfo(techDef, player);
            const cmp = compareTechniques(techDef, TECHNIQUE_MAP[player.activeTechniqueId] ?? null, player);
            return (
              <div className="rounded-lg border border-[#d4a853]/45 bg-[#1b1712] p-3 space-y-2 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#f2d99b]">
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Chi tiết bí tịch · {techDef.name}</span>
                  </span>
                  <span className={cmp.isActive ? 'text-[#4fd1b0]' : cmp.alreadyKnown ? 'text-[#f2d99b]' : 'text-[#9d8e76]'}>
                    {cmp.isActive ? 'Đang chủ tu' : cmp.alreadyKnown ? 'Đã lĩnh ngộ' : 'Chưa học'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 font-tabular text-[#c8ba9f] sm:grid-cols-4">
                  <div>Tu luyện: <strong className="text-[#4fd1b0]">×{techDef.cultivationMult.toFixed(2)}</strong></div>
                  <div>ATK: <strong className="text-[#ede4d3]">+{techDef.atkBonus}</strong></div>
                  <div>DEF: <strong className="text-[#ede4d3]">+{techDef.defBonus}</strong></div>
                  <div>MP: <strong className="text-[#ede4d3]">+{techDef.mpBonus}</strong></div>
                </div>
                <div className="text-[#c8ba9f]">{info.elementSynergy}</div>
                <div className="text-[#7ee3c7]">Chiến đấu: {info.combatNote}</div>
                <div className="text-[#f2d99b]">Hỗ trợ: {info.utilityNote}</div>
                <div className="text-[#9d8e76]">Ưu điểm: {info.strengths} · Hạn chế: {info.limitations}</div>
                {rawDef?.completeness && rawDef.completeness !== 'complete' && (
                  <div className="rounded border border-[#e59a54]/50 bg-[#261b10] px-2 py-1 text-[#f2c48d]">
                    Trạng thái: Tàn quyển / chưa hoàn chỉnh — cần khôi phục trước khi lĩnh ngộ.
                  </div>
                )}
                {cmp.currentTech && cmp.currentTech.id !== techDef.id && (
                  <div className="border-t border-[#574534]/40 pt-2 space-y-1">
                    <div className="font-semibold text-[#d4a853]">So với công pháp chủ tu ({cmp.currentTech.name})</div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 font-tabular">
                      <span className={cmp.cultMultDelta >= 0 ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>
                        Hệ số: {cmp.cultMultDelta >= 0 ? `+${cmp.cultMultDelta}` : cmp.cultMultDelta}
                      </span>
                      <span className={cmp.atkDelta >= 0 ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>
                        ATK: {cmp.atkDelta >= 0 ? `+${cmp.atkDelta}` : cmp.atkDelta}
                      </span>
                      <span className={cmp.defDelta >= 0 ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>
                        DEF: {cmp.defDelta >= 0 ? `+${cmp.defDelta}` : cmp.defDelta}
                      </span>
                    </div>
                    {cmp.addedPassives.length > 0 && (
                      <div className="text-[#4fd1b0]">Thêm hiệu quả: {cmp.addedPassives.join(', ')}</div>
                    )}
                    {cmp.lostPassives.length > 0 && (
                      <div className="text-[#df6464]">Mất hiệu quả: {cmp.lostPassives.join(', ')}</div>
                    )}
                    {!cmp.canLearn && cmp.blockReasons.length > 0 && (
                      <div className="text-[#df6464]">Chưa đủ điều kiện: {cmp.blockReasons.join('; ')}</div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Real Owned Provenance */}
          {(data.ownedQty > 0 || data.provenance.hasRecordedProvenance) && (
            <div className="rounded-lg border border-[#574534]/55 bg-[#181410] p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#c8ba9f]">
                <Package className="h-3.5 w-3.5 text-[#f2d99b]" />
                <span>Nguồn gốc vật phẩm đang giữ</span>
              </div>

              {data.provenance.entries.length > 0 ? (
                <ul className="space-y-1 text-[11px] text-[#ded3be]">
                  {data.provenance.entries.map((entry, idx) => (
                    <li key={`${entry.sourceType}-${entry.sourceLabel}-${entry.day ?? 'na'}-${idx}`} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d4a853]" />
                      <div>
                        <span className="text-[#9d8e76]">{SOURCE_TYPE_LABEL[entry.sourceType]}: </span>
                        <span>{formatProvenanceLine(entry)}</span>
                      </div>
                    </li>
                  ))}
                  {data.provenance.unknownQty > 0 && (
                    <li className="flex items-start gap-2 text-[#9d8e76]">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#786b58]" />
                      <span>Vật phẩm có sẵn / Chưa ghi nhận nguồn gốc (×{data.provenance.unknownQty})</span>
                    </li>
                  )}
                </ul>
              ) : (
                <div className="flex items-center gap-1.5 text-[11px] text-[#9d8e76]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>Vật phẩm có sẵn từ bản lưu cũ hoặc chưa có lịch sử nhận (×{data.ownedQty}).</span>
                </div>
              )}
            </div>
          )}

          {/* World Acquisition & Usage Hints */}
          {(data.worldSources.length > 0 || data.usageHints.length > 0) && (
            <div className="rounded-lg border border-[#574534]/50 bg-[#15120f] p-3 space-y-2">
              {data.worldSources.length > 0 && (
                <div>
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#c8ba9f]">
                    <MapPin className="h-3.5 w-3.5 text-[#60b5f5]" />
                    <span>Cách tìm / Sở hữu trong thế giới</span>
                  </div>
                  <div className="space-y-1 text-[11px] text-[#c8ba9f]">
                    {data.worldSources.slice(0, 6).map((ws, idx) => (
                      <div key={`${ws.kind}-${ws.label}-${idx}`} className="flex items-center justify-between gap-2">
                        <span>• {ws.label}</span>
                        {ws.detail && <span className="text-[#f2d99b]">{ws.detail}</span>}
                      </div>
                    ))}
                    {data.worldSources.length > 6 && (
                      <div className="text-[10px] text-[#9d8e76]">
                        Và +{data.worldSources.length - 6} nguồn xuất hiện khác.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {data.usageHints.length > 0 && (
                <div className={data.worldSources.length > 0 ? 'border-t border-[#574534]/35 pt-2' : ''}>
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#c8ba9f]">
                    <Hammer className="h-3.5 w-3.5 text-[#e59a54]" />
                    <span>Ứng dụng luyện chế</span>
                  </div>
                  <div className="space-y-0.5 text-[11px] text-[#c8ba9f]">
                    {data.usageHints.map((hint) => (
                      <div key={hint}>• {hint}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {(primaryAction || secondaryAction) && (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#574534]/65 bg-[#16120e] px-4 py-3 sm:px-5">
            {primaryAction?.reason && primaryAction.disabled && (
              <span className="mr-auto text-[11px] text-[#df6464]">{primaryAction.reason}</span>
            )}
            {secondaryAction && (
              <button
                type="button"
                disabled={secondaryAction.disabled}
                onClick={secondaryAction.onClick}
                className="h-9 rounded-lg border border-[#574534] bg-[#211b15] px-3.5 text-xs font-semibold text-[#ede4d3] hover:border-[#d4a853] disabled:opacity-45"
              >
                {secondaryAction.label}
              </button>
            )}
            {primaryAction && (
              <button
                type="button"
                disabled={primaryAction.disabled}
                onClick={primaryAction.onClick}
                className={`h-9 rounded-lg px-4 text-xs font-bold disabled:opacity-45 ${
                  primaryAction.tone === 'jade'
                    ? 'bg-[#2da687] text-[#090c11] hover:bg-[#4fd1b0]'
                    : primaryAction.tone === 'danger'
                      ? 'bg-[#df6464] text-[#090c11] hover:bg-[#ff8282]'
                      : 'bg-[#d4a853] text-[#090c11] hover:bg-[#e8c474]'
                }`}
              >
                {primaryAction.label}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

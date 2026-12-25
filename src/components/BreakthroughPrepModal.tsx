import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Info,
  Lock,
  ShieldAlert,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { ITEM_MAP, REALMS, getFullRealmName } from '../data/gameData';
import {
  FOUNDATION_PATHS,
  FOUNDATION_PATH_MAP,
  MAJOR_REALM_REQUIREMENTS,
} from '../data/cultivationOverhaulData';
import {
  TRUC_CO_FOUNDATION_BUNDLES,
  getBreakthroughRequirementBundle,
} from '../data/breakthroughMaterialsData';
import { resolveGradeInfo } from '../data/tierSystem';
import {
  checkFoundationPathBreakthroughReadiness,
  getMajorRealmRequirementChecklist,
  getTribulationWavesForTargetRealm,
} from '../engine/cultivationSystem';
import { getBreakthroughBreakdown } from '../engine/cultivationRebalance';
import {
  getBreakthroughButtonState,
  getEffectiveStats,
  getExpRequired,
} from '../engine/simulation';
import { getTribulationMitigation } from '../engine/tribulationMind';
import { getActiveTechniqueMaxRealm } from '../engine/techniqueAffinity';
import type { FoundationPathId, PlayerState, WorldState } from '../types/game';
import { ItemDetailModal } from './ItemDetailModal';

interface BreakthroughPrepModalProps {
  open: boolean;
  player: PlayerState;
  world: WorldState;
  onClose: () => void;
  onChooseFoundationPath: (pathId: FoundationPathId) => void;
  onConfirmBreakthrough: () => void;
}

export const BreakthroughPrepModal: React.FC<BreakthroughPrepModalProps> = ({
  open,
  player,
  world,
  onClose,
  onChooseFoundationPath,
  onConfirmBreakthrough,
}) => {
  const [confirmingPath, setConfirmingPath] = useState<FoundationPathId | null>(null);
  const [inspectItemId, setInspectItemId] = useState<string | null>(null);

  // Reset confirmation step when modal re-opens or foundationPath locks
  useEffect(() => {
    if (!open || player.foundationPath) {
      setConfirmingPath(null);
    }
  }, [open, player.foundationPath]);

  // Lock background scroll cleanly while fullscreen modal is open, restoring exact position on close
  useEffect(() => {
    if (!open) return;
    const prevScrollY = window.scrollY;
    const prevBodyOverflow = document.body.style.overflow;
    const prevDocOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevDocOverflow;
      window.scrollTo({ top: prevScrollY });
    };
  }, [open]);

  // Close modal on Escape only when ItemDetailModal is not currently layered above
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !inspectItemId) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, inspectItemId, onClose]);

  if (!open) return null;

  const isTrucCoStep = player.realmIndex === 0;
  const needsFoundationChoice = isTrucCoStep && !player.foundationPath;
  const targetRealmIndex = Math.min(9, player.realmIndex + 1);
  const currentRealmLabel = getFullRealmName(player.realmIndex, player.stage);
  const targetRealmLabel =
    player.realmIndex >= 9 ? 'Phi Thăng Tiên Giới' : REALMS[targetRealmIndex]?.name ?? 'Cảnh giới kế tiếp';

  const req = getExpRequired(player.realmIndex, player.stage);
  const eff = getEffectiveStats(player, world);
  const buttonState = getBreakthroughButtonState(player, world);
  const breakdown = getBreakthroughBreakdown(player, req, eff, world);
  const majorReq = MAJOR_REALM_REQUIREMENTS[targetRealmIndex];
  const specialChecks =
    targetRealmIndex >= 2 ? getMajorRealmRequirementChecklist(player, targetRealmIndex, eff) : [];
  const mit = getTribulationMitigation(player, eff, world);
  const waves = getTribulationWavesForTargetRealm(targetRealmIndex);
  const activeBundle = getBreakthroughRequirementBundle(targetRealmIndex, player.foundationPath);
  const activeTechCap = getActiveTechniqueMaxRealm(player);
  const pendingPill = player.pendingBreakthroughPill;
  const legacyPillBonus = !pendingPill && (player.breakthroughBonus ?? 0) > 0 ? player.breakthroughBonus : 0;
  const techCapBlocked = !isTrucCoStep && player.realmIndex < 9 && targetRealmIndex > activeTechCap.maxRealmIndex;

  const confirmingDef = confirmingPath ? FOUNDATION_PATH_MAP[confirmingPath] : null;
  const confirmingReadiness = confirmingPath
    ? checkFoundationPathBreakthroughReadiness(player, confirmingPath)
    : null;

  return (
    <div
      className="fixed inset-0 z-[60] flex h-[100dvh] w-full flex-col bg-[#0c1014] sm:items-center sm:justify-center sm:bg-black/80 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Chuẩn bị đột phá"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full flex-col overflow-hidden bg-[#12161b] text-[#ede4d3] sm:h-auto sm:max-h-[90dvh] sm:max-w-3xl sm:rounded-xl sm:border sm:border-[#a87f31]/55 sm:shadow-2xl">
        {/* Sticky Modal Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#2e3b46]/90 bg-[#141a20] px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-6 sm:pt-4">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold tracking-wide text-[#f2d99b] sm:text-xl">
              CHUẨN BỊ ĐỘT PHÁ
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#9aa6b2] font-tabular">
              <span className="text-[#ede4d3]">{currentRealmLabel}</span>
              <span aria-hidden="true">→</span>
              <span className="font-semibold text-[#4fd1b0]">{targetRealmLabel}</span>
              {waves > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#f2d99b]">{waves} đạo Thiên Kiếp</span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#3a4a57] bg-[#161e24] text-[#c3cdd6] transition-colors hover:border-[#d4a853] hover:text-[#f4ecdd]"
            aria-label="Đóng cửa sổ chuẩn bị đột phá"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
          {/* Case A1: Choosing Nhân / Địa / Thiên Đạo Cơ for Trúc Cơ */}
          {needsFoundationChoice && !confirmingPath && (
            <>
              <div className="rounded-xl border border-[#a87f31]/45 bg-[#19150f] p-3.5 text-xs leading-relaxed text-[#c8ba9f]">
                <div className="font-semibold text-[#f2d99b]">
                  Lựa chọn Đạo Cơ Trúc Cơ (Xác lập 1 lần duy nhất)
                </div>
                <p className="mt-1">
                  Mỗi Đạo Cơ yêu cầu bộ nguyên liệu và Linh Thạch riêng. Nút chọn chỉ mở khóa khi đạo hữu sở hữu{' '}
                  <strong className="text-[#ede4d3]">đầy đủ 100% nguyên liệu, Linh Thạch và chỉ số</strong> của Đạo Cơ đó.
                  Khi đủ điều kiện, đột phá Trúc Cơ thành công <strong className="text-[#4fd1b0]">100% xác định</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                {FOUNDATION_PATHS.map((fp) => {
                  const readiness = checkFoundationPathBreakthroughReadiness(player, fp.id);
                  const fpBundle = TRUC_CO_FOUNDATION_BUNDLES[fp.id];
                  const extraBossMats = fpBundle.materials.filter((m) => m.itemId !== 'truc_co_dan');
                  return (
                    <div
                      key={fp.id}
                      className={`flex flex-col justify-between rounded-xl border p-3.5 text-xs transition-colors ${
                        readiness.ok
                          ? 'border-[#d4a853] bg-[#1b1710]'
                          : 'border-[#3a4550] bg-[#101418]'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-base font-bold text-[#f4ecdd]">{fp.name}</span>
                            <span className="font-tabular font-bold text-[#4fd1b0]">
                              ×{fp.growthMultiplier.toFixed(2)}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px]">
                            <span className="text-[#d4a853]">{fp.difficultyLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className={readiness.ok ? 'font-semibold text-[#4fd1b0]' : 'text-[#df6464]'}>
                              {readiness.ok ? 'Đủ điều kiện' : 'Chưa đủ'}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[11px] leading-relaxed text-[#9aa6b2]">{fp.description}</p>
                        </div>

                        <div className="border-t border-[#2e3b46]/70 pt-2 text-[11px] font-tabular space-y-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                            <span className="text-[#9aa6b2]">Chỉ số cần</span>
                            <span className={readiness.statsOk ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>
                              Căn cơ {Math.round(player.foundationStability ?? 85)}/{fp.minStability} · Tâm cảnh{' '}
                              {Math.round(player.mindset ?? 75)}/{fp.minMindset}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                            <span className="text-[#9aa6b2]">Linh thạch</span>
                            <span className={readiness.stonesOk ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>
                              {readiness.ownedStones.toLocaleString('vi-VN')}/
                              {readiness.requiredStones.toLocaleString('vi-VN')} LT (
                              {readiness.stonesOk ? 'Đủ' : 'Thiếu'})
                            </span>
                          </div>
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-[#c8ba9f]">
                            <span>Độ khó nguyên liệu</span>
                            <span>
                              {extraBossMats.length === 0
                                ? 'Không cần Boss'
                                : `${extraBossMats.length} kỳ vật Boss`}
                            </span>
                          </div>
                        </div>

                        {/* Separate bundle material list strictly per Đạo Cơ */}
                        <div className="space-y-1.5 border-t border-[#2e3b46]/70 pt-2">
                          <div className="text-[11px] font-semibold text-[#f2d99b]">
                            Nguyên liệu {fp.name}:
                          </div>
                          {readiness.materialStatuses.map((ms) => {
                            const def = ITEM_MAP[ms.itemId];
                            const grade = def ? resolveGradeInfo(def) : null;
                            return (
                              <div
                                key={ms.itemId}
                                className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${
                                  ms.ok
                                    ? 'border-[#2da687]/45 bg-[#0e1c18]'
                                    : 'border-[#2e3b46]/70 bg-[#0b0e12]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 font-tabular">
                                  <button
                                    type="button"
                                    onClick={() => setInspectItemId(ms.itemId)}
                                    className="inline-flex min-w-0 items-center gap-1 text-left font-medium hover:underline"
                                    style={{ color: grade?.color ?? '#ede4d3' }}
                                  >
                                    <span className="truncate">{ms.name}</span>
                                    <Info className="h-3 w-3 shrink-0 opacity-75" />
                                  </button>
                                  <span className={`shrink-0 font-semibold ${ms.ok ? 'text-[#4fd1b0]' : 'text-[#df6464]'}`}>
                                    {ms.owned}/{ms.required} ({ms.ok ? 'Đủ' : 'Thiếu'})
                                  </span>
                                </div>
                                <div className="mt-0.5 text-[10px] text-[#9aa6b2]">Nguồn: {ms.sourceText}</div>
                              </div>
                            );
                          })}
                        </div>

                        {!readiness.ok && readiness.missingSummary.length > 0 && (
                          <div className="rounded-lg border border-[#752727]/60 bg-[#231214] px-2.5 py-1.5 text-[11px] text-[#f2b8b8]">
                            Thiếu: {readiness.missingSummary.join(' · ')}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!readiness.ok}
                        onClick={() => {
                          if (readiness.ok) setConfirmingPath(fp.id);
                        }}
                        className={`mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                          readiness.ok
                            ? 'bg-[#d4a853] text-[#0c0b09] hover:bg-[#e8c474]'
                            : 'cursor-not-allowed border border-[#3a4550] bg-[#14191f] text-[#7a8691]'
                        }`}
                      >
                        {readiness.ok ? (
                          <Sparkles className="h-4 w-4 shrink-0" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>{readiness.ok ? `Chọn ${fp.name}` : `Chưa đủ cho ${fp.shortName}`}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* Case A2: Final One-Time Confirmation for Chosen Đạo Cơ */}
          {needsFoundationChoice && confirmingPath && confirmingDef && confirmingReadiness && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#d4a853] bg-[#20190f] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-[#f2d99b]">
                    Xác nhận cuối cùng · {confirmingDef.name}
                  </h3>
                  <span className="font-tabular text-sm font-bold text-[#4fd1b0]">
                    ×{confirmingDef.growthMultiplier.toFixed(2)}
                  </span>
                </div>
                <div className="rounded-lg border border-[#e59a54]/50 bg-[#2b1e10] p-3 text-xs text-[#f4d993]">
                  <strong>Lưu ý quan trọng:</strong> Lựa chọn <strong>{confirmingDef.name}</strong> chỉ được xác lập{' '}
                  <strong>MỘT LẦN DUY NHẤT</strong> cho nhân vật này và <strong>không thể thay đổi</strong> sau khi lưu.
                  Việc xác lập Đạo Cơ chưa trừ nguyên liệu; vật phẩm chỉ tiêu hao 1 lần khi bấm đột phá.
                </div>
                <p className="text-xs leading-relaxed text-[#c8ba9f]">{confirmingDef.description}</p>
                <div className="grid grid-cols-1 gap-2 pt-1 text-xs sm:grid-cols-2">
                  <div className="space-y-1 text-[#7ee3c7]">
                    {confirmingDef.pros.map((pro) => (
                      <div key={pro}>+ {pro}</div>
                    ))}
                  </div>
                  <div className="space-y-1 text-[#c8ba9f]">
                    {confirmingDef.cons.map((con) => (
                      <div key={con}>• {con}</div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#2e3b46] bg-[#0e1216] p-4 space-y-2.5 text-xs">
                <div className="font-semibold text-[#f2d99b]">
                  Nguyên liệu sẽ dùng để đột phá Trúc Cơ ({confirmingDef.name})
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 border-b border-[#2e3b46]/60 pb-2 font-tabular">
                  <span className="text-[#9aa6b2]">Linh thạch tiêu hao khi đột phá</span>
                  <span className="font-semibold text-[#4fd1b0]">
                    {confirmingReadiness.ownedStones.toLocaleString('vi-VN')} /{' '}
                    {confirmingReadiness.requiredStones.toLocaleString('vi-VN')} LT (Đủ)
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {confirmingReadiness.materialStatuses.map((ms) => (
                    <div
                      key={ms.itemId}
                      className="flex items-center justify-between rounded-lg border border-[#2da687]/45 bg-[#0e1c18] px-3 py-2 font-tabular"
                    >
                      <span className="font-medium text-[#ede4d3]">{ms.name}</span>
                      <span className="font-semibold text-[#4fd1b0]">
                        {ms.owned}/{ms.required} (Đủ)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Case B: Locked Trúc Cơ Đạo Cơ OR Realms 2..9 (Kim Đan -> Đăng Tiên) */}
          {!needsFoundationChoice && (
            <div className="space-y-4">
              {/* Method & Overview */}
              <div className="rounded-xl border border-[#a87f31]/45 bg-[#181510] p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display text-base font-bold text-[#f2d99b]">
                    {isTrucCoStep && player.foundationPath
                      ? `Phương thức: ${FOUNDATION_PATH_MAP[player.foundationPath].name}`
                      : majorReq?.title ?? `Đột phá ${targetRealmLabel}`}
                  </div>
                  <div className="font-tabular font-bold">
                    {isTrucCoStep ? (
                      <span className={buttonState.canExecuteNow ? 'text-[#4fd1b0]' : 'text-[#f2d99b]'}>
                        {buttonState.canExecuteNow ? 'Thành công 100% (Xác định)' : '100% khi đủ nguyên liệu'}
                      </span>
                    ) : (
                      <span
                        className={
                          breakdown.clampedChance >= 70
                            ? 'text-[#4fd1b0]'
                            : breakdown.clampedChance >= 45
                              ? 'text-[#f2d99b]'
                              : 'text-[#df6464]'
                        }
                      >
                        Dự kiến thành công: {breakdown.clampedChance}%
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-[#c8ba9f] leading-relaxed">
                  {isTrucCoStep && player.foundationPath
                    ? FOUNDATION_PATH_MAP[player.foundationPath].description
                    : majorReq?.notes ?? activeBundle?.note}
                </p>
                {!isTrucCoStep && majorReq && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-[#7ee3c7] font-tabular">
                    <span>Thiên Kiếp: {waves} đạo</span>
                    <span aria-hidden="true">·</span>
                    <span>Kháng kiếp hiện tại: {mit.totalResistPct}%</span>
                    <span aria-hidden="true">·</span>
                    <span>Khuyến nghị: {majorReq.preferredItemLabel}</span>
                  </div>
                )}
              </div>

              {/* Mandatory Materials & Spirit Stones */}
              {activeBundle && (
                <div className="rounded-xl border border-[#2e3b46] bg-[#0e1216] p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#f2d99b]">
                      Nguyên liệu bắt buộc · {targetRealmLabel}
                    </span>
                    <span className="text-[11px] text-[#9aa6b2]">Tiêu hao 1 lần khi đột phá</span>
                  </div>

                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 border-b border-[#2e3b46]/70 pb-2 font-tabular">
                    <span className="text-[#c8ba9f]">Linh thạch tiêu hao</span>
                    <span
                      className={`font-semibold ${
                        player.spiritStones >= activeBundle.spiritStones ? 'text-[#4fd1b0]' : 'text-[#df6464]'
                      }`}
                    >
                      {player.spiritStones.toLocaleString('vi-VN')} /{' '}
                      {activeBundle.spiritStones.toLocaleString('vi-VN')} LT (
                      {player.spiritStones >= activeBundle.spiritStones ? 'Đủ' : 'Thiếu'})
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeBundle.materials.map((rm) => {
                      const owned = player.inventory.find((i) => i.itemId === rm.itemId)?.qty ?? 0;
                      const def = ITEM_MAP[rm.itemId];
                      const ok = owned >= rm.qty;
                      const grade = def ? resolveGradeInfo(def) : null;
                      const sources =
                        def?.acquisitionSources?.join(' · ') ??
                        (def?.category === 'dan_duoc' ? 'Phường thị / Tông môn / Luyện đan' : 'Thám hiểm / Boss');
                      return (
                        <div
                          key={rm.itemId}
                          className={`rounded-lg border p-2.5 text-[11px] ${
                            ok
                              ? 'border-[#2da687]/45 bg-[#0e1c18]'
                              : 'border-[#752727]/60 bg-[#171012]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 font-tabular">
                            <button
                              type="button"
                              onClick={() => setInspectItemId(rm.itemId)}
                              className="inline-flex min-w-0 items-center gap-1 text-left font-semibold hover:underline"
                              style={{ color: grade?.color ?? '#ede4d3' }}
                            >
                              <span className="truncate">{def?.name ?? rm.itemId}</span>
                              <Info className="h-3 w-3 shrink-0 opacity-75" />
                            </button>
                            <span className={`shrink-0 font-semibold ${ok ? 'text-[#4fd1b0]' : 'text-[#df6464]'}`}>
                              {owned}/{rm.qty} ({ok ? 'Đủ' : 'Thiếu'})
                            </span>
                          </div>
                          <div className="mt-1 text-[10px] text-[#9aa6b2]">Nguồn: {sources}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Conditions & Tribulation Checklist */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#2e3b46] bg-[#0e1216] p-3.5 space-y-2 text-xs">
                  <div className="font-semibold text-[#f2d99b]">Điều kiện cảnh giới &amp; Trạng thái</div>
                  {breakdown.prerequisites.map((r) => (
                    <div key={r.label} className="flex items-center justify-between gap-2 font-tabular">
                      <span className="inline-flex items-center gap-1.5 text-[#c8ba9f]">
                        {r.ok ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#4fd1b0]" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#df6464]" />
                        )}
                        <span>{r.label}</span>
                      </span>
                      <span className={`font-semibold ${r.ok ? 'text-[#4fd1b0]' : 'text-[#df6464]'}`}>
                        {r.detail}
                      </span>
                    </div>
                  ))}
                  {specialChecks
                    .filter((c) => !breakdown.prerequisites.some((p) => p.label === c.label))
                    .map((c) => (
                      <div key={c.label} className="flex items-center justify-between gap-2 font-tabular">
                        <span className="inline-flex items-center gap-1.5 text-[#c8ba9f]">
                          {c.ok ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#4fd1b0]" />
                          ) : (
                            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#e59a54]" />
                          )}
                          <span>{c.label}</span>
                        </span>
                        <span className={`font-semibold ${c.ok ? 'text-[#4fd1b0]' : 'text-[#e59a54]'}`}>
                          {c.detail}
                        </span>
                      </div>
                    ))}
                </div>

                <div className="rounded-xl border border-[#2e3b46] bg-[#0e1216] p-3.5 space-y-1.5 text-xs">
                  <div className="font-semibold text-[#f2d99b]">
                    {isTrucCoStep ? 'Đảm bảo Trúc Cơ' : 'Chi tiết tỷ lệ & Thiên kiếp'}
                  </div>
                  {isTrucCoStep ? (
                    <p className="text-[11px] leading-relaxed text-[#c8ba9f]">
                      Đủ Trúc Cơ Đan, Linh Thạch và kỳ vật Boss theo Đạo Cơ sẽ đột phá thành công{' '}
                      <strong className="text-[#4fd1b0]">100% xác định</strong>, không bị Tâm Ma hay RNG làm thất bại.
                    </p>
                  ) : (
                    <>
                      <div className="max-h-36 space-y-1 overflow-y-auto pr-1 text-[11px] font-tabular">
                        {breakdown.factors.map((f) => (
                          <div key={f.id} className="flex justify-between gap-2">
                            <span className={f.id === 'pill' ? 'font-semibold text-[#f2d99b]' : 'text-[#9aa6b2]'}>
                              {f.label}
                            </span>
                            <span
                              className={
                                f.category === 'positive'
                                  ? 'text-[#4fd1b0]'
                                  : f.delta < 0
                                    ? 'text-[#df6464]'
                                    : 'text-[#ede4d3]'
                              }
                            >
                              {f.delta > 0 ? `+${f.delta}%` : `${f.delta}%`}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="border-t border-[#2e3b46]/70 pt-1.5 text-[11px] font-tabular">
                        {pendingPill || legacyPillBonus > 0 ? (
                          <div className="rounded border border-[#2da687]/45 bg-[#0e1c18] px-2 py-1 text-[#7ee3c7]">
                            Đan trợ đột phá đang kích hoạt:{' '}
                            <strong>{pendingPill?.name ?? 'Đan dược đột phá'}</strong>{' '}
                            (+{pendingPill?.bonusPct ?? legacyPillBonus}% · 0 độc tố · không cộng dồn · giữ lại nếu đóng cửa sổ).
                          </div>
                        ) : (
                          <div className="text-[#9aa6b2]">
                            Chưa dùng đan trợ đột phá (có thể dùng 1 viên trong Túi đồ trước khi xung kích).
                          </div>
                        )}
                      </div>
                      {techCapBlocked && (
                        <div className="rounded border border-[#752727]/70 bg-[#231214] px-2 py-1 text-[11px] text-[#f2b8b8]">
                          Công pháp &quot;{activeTechCap.tech.name}&quot; chỉ hỗ trợ đến {activeTechCap.maxRealmName} viên mãn.
                          Đan trợ đột phá không thể vượt qua giới hạn truyền thừa này.
                        </div>
                      )}
                      <div className="border-t border-[#2e3b46]/70 pt-1.5 text-[11px] text-[#e59a54]">
                        {breakdown.riskSummary[0]}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {!buttonState.canExecuteNow && buttonState.reason && (
                <div className="rounded-xl border border-[#752727]/70 bg-[#231214] p-3 text-xs text-[#f2b8b8]">
                  <strong>Chưa thể tiến hành đột phá:</strong> {buttonState.reason}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Modal Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[#2e3b46]/90 bg-[#141a20] px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
          {needsFoundationChoice && confirmingPath ? (
            <>
              <button
                type="button"
                onClick={() => setConfirmingPath(null)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#3a4a57] bg-[#161e24] px-4 text-xs font-semibold text-[#ede4d3] transition-colors hover:border-[#d4a853]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Chọn lại</span>
              </button>
              <div className="flex flex-1 justify-end gap-2 sm:flex-none">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#3a4a57] bg-[#161e24] px-4 text-xs font-medium text-[#c3cdd6] hover:text-[#f4ecdd]"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  disabled={!confirmingReadiness?.ok}
                  onClick={() => {
                    if (confirmingPath && confirmingReadiness?.ok) {
                      onChooseFoundationPath(confirmingPath);
                      setConfirmingPath(null);
                    }
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#d4a853] px-5 text-xs font-bold text-[#0c0b09] transition-colors hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Xác lập {confirmingDef?.name}</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#3a4a57] bg-[#161e24] px-4 text-xs font-semibold text-[#ede4d3] transition-colors hover:border-[#d4a853]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Quay lại</span>
              </button>
              {!needsFoundationChoice && (
                <button
                  type="button"
                  disabled={!buttonState.canExecuteNow}
                  onClick={onConfirmBreakthrough}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-5 text-xs font-bold transition-colors ${
                    buttonState.canExecuteNow
                      ? 'bg-[#d4a853] text-[#0c0b09] hover:bg-[#e8c474]'
                      : 'cursor-not-allowed border border-[#3a4550] bg-[#161c22] text-[#7a8691]'
                  }`}
                >
                  {buttonState.canExecuteNow ? (
                    <Zap className="h-4 w-4" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isTrucCoStep ? 'Tiến hành đột phá Trúc Cơ (100%)' : 'Tiến hành đột phá'}
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <ItemDetailModal
        open={Boolean(inspectItemId)}
        itemId={inspectItemId ?? undefined}
        player={player}
        world={world}
        onClose={() => setInspectItemId(null)}
      />
    </div>
  );
};

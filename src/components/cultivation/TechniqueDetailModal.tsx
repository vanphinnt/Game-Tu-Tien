import React, { useEffect } from 'react';
import { BookOpen, CheckCircle2, MapPin, Sparkles, Swords, X } from 'lucide-react';
import { LOCATION_MAP, REALMS, TECHNIQUE_MAP } from '../../data/gameData';
import { TECHNIQUE_FUSION_RECIPE_MAP } from '../../data/items/techniqueFusionData';
import { resolveGradeInfo } from '../../data/tierSystem';
import { getTechniqueFullInfo } from '../../engine/cultivationRebalance';
import { getItemGradeQualityBadge } from '../../engine/items/itemStats';
import { canEquipTechnique } from '../../engine/items/itemEligibility';
import {
  INHERITANCE_TIER_META,
  TECHNIQUE_KIND_LABEL,
  getLocationAffinityBreakdown,
  getTechniqueCultivationMultiplier,
  getTechniqueEffectiveElements,
  inferInheritanceTier,
  inferMaxCultivationRealmIndex,
  inferTechniqueKind,
  inferTechniqueSources,
} from '../../engine/techniqueAffinity';
import {
  COMPREHENSION_LEVEL_META,
  COMPREHENSION_LEVEL_ORDER,
  getTechniqueComprehensionStatus,
} from '../../engine/techniqueComprehension';
import type { PlayerState, TechniqueDef, WorldState } from '../../types/game';
import { ComprehensionProgressBar } from './ComprehensionProgressBar';

interface TechniqueDetailModalProps {
  open: boolean;
  technique: TechniqueDef | null;
  player: PlayerState;
  world: WorldState;
  onClose: () => void;
  onSwitchMain?: (techId: string) => void;
  onToggleSecondary?: (techId: string) => void;
  onSetSecretArt?: (techId: string | null) => void;
  onToggleCompare?: (techId: string) => void;
  isCompared?: boolean;
}

export const TechniqueDetailModal: React.FC<TechniqueDetailModalProps> = ({
  open,
  technique,
  player,
  world,
  onClose,
  onSwitchMain,
  onToggleSecondary,
  onSetSecretArt,
  onToggleCompare,
  isCompared = false,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open || !technique) return null;

  const t = technique;
  const grade = resolveGradeInfo({ gradeTier: t.gradeTier, rarity: t.rarity });
  const badgeLabel = getItemGradeQualityBadge({
    grade: t.grade,
    quality: t.quality,
    rarity: t.rarity,
    minRealm: t.minRealm,
  });
  const kind = inferTechniqueKind(t);
  const tier = inferInheritanceTier(t);
  const maxRealm = inferMaxCultivationRealmIndex(t);
  const elements = getTechniqueEffectiveElements(t);
  const aff = getTechniqueCultivationMultiplier(player, t);
  const loc = LOCATION_MAP[world.locationId];
  const locAff = loc ? getLocationAffinityBreakdown(loc, t, player) : null;
  const comp = getTechniqueComprehensionStatus(player, t);
  const info = getTechniqueFullInfo(t, player);
  const sources = inferTechniqueSources(t);

  const isMain = player.activeTechniqueId === t.id;
  const isSec = (player.secondaryTechniqueIds ?? []).includes(t.id);
  const isSecret = player.activeSecretArtId === t.id;
  const isKnown = isMain || isSec || isSecret || (player.knownTechniqueIds ?? []).includes(t.id);
  const inSeclusion = Boolean(player.seclusion?.active);

  const mainCheck = !isMain && isKnown ? canEquipTechnique(player, t, 'primary') : null;
  const secCheck = !isMain && !isSec && isKnown ? canEquipTechnique(player, t, 'secondary') : null;
  const secretCheck =
    !isMain && !isSecret && isKnown && t.role === 'bi_thuat'
      ? canEquipTechnique(player, t, 'secret_art')
      : null;

  const fusionRecipe = t.fusionRecipeId ? TECHNIQUE_FUSION_RECIPE_MAP[t.fusionRecipeId] : null;
  const fusionTarget = t.fusionResultId ? TECHNIQUE_MAP[t.fusionResultId] : null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết công pháp ${t.name}`}
    >
      <div
        className="animate-modal-in relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#3a4a57] bg-[#11161b] text-[#ede4d3] shadow-2xl sm:max-w-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="shrink-0 border-b border-[#2e3b46] px-4 py-3.5 sm:px-5"
          style={{ background: `linear-gradient(135deg, ${grade.bgColor}, rgba(17, 22, 27, 0.96))` }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h3 className="font-display text-lg font-bold text-[#f4ecdd] sm:text-xl" style={{ color: grade.color }}>
                  {t.name}
                </h3>
                {isMain && <span className="text-xs font-semibold text-[#f2d99b]">· Đang chủ tu</span>}
                {isSec && <span className="text-xs font-semibold text-[#4fd1b0]">· Đang phụ tu</span>}
                {isSecret && <span className="text-xs font-semibold text-[#cbb6ff]">· Bí thuật</span>}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#c8ba9f] font-tabular">
                <span style={{ color: grade.color }}>{badgeLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{TECHNIQUE_KIND_LABEL[kind]}</span>
                <span aria-hidden="true">·</span>
                <span>Hệ {elements.join(' · ')}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#f2d99b]">{INHERITANCE_TIER_META[tier].label}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng chi tiết công pháp"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[#3a4a57] bg-[#161e24] text-[#c8ba9f] hover:border-[#d4a853] hover:text-[#f4ecdd]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Independent scroll body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 text-xs sm:px-5">
          <p className="leading-relaxed text-[#c8ba9f]">{t.description}</p>

          {/* Cultivation Inheritance & Affinity Breakdown */}
          <div className="rounded-xl border border-[#2e3b46] bg-[#161e24]/80 p-3.5 space-y-2.5 font-tabular">
            <div className="flex items-center gap-1.5 font-semibold text-[#f2d99b]">
              <BookOpen className="h-4 w-4 text-[#d4a853]" />
              <span>Truyền thừa &amp; Tương hợp Linh căn</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex justify-between gap-2 border-b border-[#24303a] pb-1.5">
                <span className="text-[#9aa6b2]">Yêu cầu tu luyện</span>
                <span className="font-semibold text-[#ede4d3]">{REALMS[t.minRealm ?? 0]?.name ?? 'Luyện Khí'}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#24303a] pb-1.5">
                <span className="text-[#9aa6b2]">Giới hạn truyền thừa</span>
                <span className="font-semibold text-[#4fd1b0]">{REALMS[maxRealm]?.name ?? `Cảnh giới ${maxRealm}`}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#24303a] pb-1.5">
                <span className="text-[#9aa6b2]">Hệ số gốc công pháp</span>
                <span className="font-semibold text-[#ede4d3]">×{aff.baseCultivationMultiplier.toFixed(2)}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#24303a] pb-1.5">
                <span className="text-[#9aa6b2]">Tương hợp linh căn ({aff.relationLabel})</span>
                <span
                  className={`font-semibold ${
                    aff.relation === 'conflicting'
                      ? 'text-[#df6464]'
                      : aff.relation === 'same' || aff.relation === 'generating'
                        ? 'text-[#4fd1b0]'
                        : 'text-[#ede4d3]'
                  }`}
                >
                  ×{aff.elementalAffinityMultiplier.toFixed(2)}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-0.5 text-sm">
              <span className="font-medium text-[#c8ba9f]">Hiệu suất công pháp tổng hợp</span>
              <span className="font-bold text-[#4fd1b0]">×{aff.finalMultiplier.toFixed(2)}</span>
            </div>
            <p className="text-[11px] text-[#9aa6b2]">{aff.note}</p>
          </div>

          {/* Location environmental compatibility */}
          {loc && locAff && (
            <div className="rounded-xl border border-[#2e3b46] bg-[#161e24]/80 p-3.5 space-y-1.5 font-tabular">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#7ee3c7]">
                  <MapPin className="h-4 w-4 text-[#4fd1b0]" />
                  <span>Tương hợp tại {loc.name}</span>
                </span>
                <span
                  className={`font-bold ${
                    locAff.multiplier > 1.05
                      ? 'text-[#4fd1b0]'
                      : locAff.multiplier < 0.95
                        ? 'text-[#df6464]'
                        : 'text-[#ede4d3]'
                  }`}
                >
                  ×{locAff.multiplier.toFixed(2)} ({locAff.relationLabel})
                </span>
              </div>
              <p className="text-[11px] text-[#c8ba9f]">{locAff.note}</p>
            </div>
          )}

          {/* 4-Stage Comprehension */}
          <div className="rounded-xl border border-[#2e3b46] bg-[#161e24]/80 p-3.5 space-y-3">
            <div className="flex items-center gap-1.5 font-semibold text-[#f2d99b]">
              <Sparkles className="h-4 w-4 text-[#d4a853]" />
              <span>Tiến độ Lĩnh ngộ (4 tầng)</span>
            </div>
            <ComprehensionProgressBar player={player} tech={t} currentDay={world.day} />
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {COMPREHENSION_LEVEL_ORDER.map((lv) => {
                const m = COMPREHENSION_LEVEL_META[lv];
                const reached = comp.entry.xp >= m.minXp;
                const bonusLine =
                  kind === 'cultivation'
                    ? `+${m.cultivationBonusPct}% hấp thu · +${m.combatEffectivenessPct}% chiêu thức`
                    : `+${m.combatEffectivenessPct}% uy lực chiêu thức (0% tu luyện)`;
                return (
                  <div
                    key={lv}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] ${
                      comp.level === lv
                        ? 'border-[#d4a853]/70 bg-[#251e14]'
                        : reached
                          ? 'border-[#2da687]/45 bg-[#11211d]/70'
                          : 'border-[#2e3b46]/70 bg-[#0c0f12]/70 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between font-tabular">
                      <span className="font-semibold" style={{ color: m.color }}>
                        {m.label} ({m.minXp} XP)
                      </span>
                      {reached && <CheckCircle2 className="h-3.5 w-3.5 text-[#4fd1b0]" />}
                    </div>
                    <div className="mt-0.5 text-[#c8ba9f]">{bonusLine}</div>
                  </div>
                );
              })}
            </div>
            <div className="text-[11px] text-[#9aa6b2]">{comp.unlockHint}</div>
          </div>

          {/* Stats & Skills */}
          <div className="rounded-xl border border-[#2e3b46] bg-[#161e24]/80 p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 font-semibold text-[#ede4d3]">
              <Swords className="h-4 w-4 text-[#df6464]" />
              <span>Chỉ số &amp; Chiêu thức</span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-tabular text-[#7ee3c7]">
              <span>Công: +{t.atkBonus}</span>
              <span>Thủ: +{t.defBonus}</span>
              <span>Linh lực: +{t.mpBonus}</span>
              <span>· {info.combatNote}</span>
              {info.utilityNote && <span>· {info.utilityNote}</span>}
            </div>
            {(t.skills ?? []).length > 0 && (
              <div className="space-y-1.5 pt-1">
                {t.skills.map((sk) => (
                  <div key={sk.id} className="rounded-lg border border-[#2e3b46]/75 bg-[#0c0f12]/80 p-2.5 text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-tabular">
                      <span className="font-semibold text-[#f4ecdd]">{sk.name}</span>
                      <span className="text-[#4fd1b0]">
                        Uy lực ×{sk.powerMult.toFixed(2)} · Tiêu hao {sk.mpCost} MP
                        {(sk.cooldown ?? 0) > 0 ? ` · Hồi ${sk.cooldown} lượt` : ''}
                      </span>
                    </div>
                    <p className="mt-1 text-[#9aa6b2]">{sk.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Fusion lineage & world sources */}
          {(fusionRecipe || fusionTarget || t.isFusedTechnique) && (
            <div className="rounded-xl border border-[#a87f31]/55 bg-[#1b1610] p-3 text-[11px] space-y-1">
              <div className="font-semibold text-[#f2d99b]">Mối liên hệ Dung hợp</div>
              {t.isFusedTechnique ? (
                <div className="text-[#7ee3c7]">
                  Đây là Công pháp Dung hợp cấp cao, kết tinh từ nhiều truyền thừa nhánh Viên Mãn.
                </div>
              ) : (
                <div className="text-[#c8ba9f]">
                  Nhánh thuộc bộ dung hợp <strong className="text-[#f4ecdd]">{fusionRecipe?.name ?? t.techniqueFamilyId}</strong>
                  {fusionTarget ? ` → hợp thành "${fusionTarget.name}" khi mọi nhánh đạt Viên Mãn.` : '.'}
                </div>
              )}
            </div>
          )}

          {sources.length > 0 && (
            <div className="rounded-xl border border-[#2e3b46] bg-[#0c0f12]/70 p-3 text-[11px]">
              <div className="font-semibold text-[#c8ba9f]">Nguồn xuất hiện / Lịch luyện:</div>
              <div className="mt-1 text-[#9aa6b2]">{sources.join(' · ')}</div>
            </div>
          )}
        </div>

        {/* Action footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#2e3b46] bg-[#12181d] px-4 py-3 sm:px-5">
          {onToggleCompare && isKnown && (
            <button
              type="button"
              onClick={() => onToggleCompare(t.id)}
              className={`min-h-[44px] rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                isCompared
                  ? 'border-[#4fd1b0] bg-[#144d3e]/40 text-[#7ee3c7]'
                  : 'border-[#3a4a57] bg-[#161e24] text-[#ede4d3] hover:border-[#d4a853]'
              }`}
            >
              {isCompared ? 'Bỏ khỏi so sánh' : 'Thêm vào so sánh'}
            </button>
          )}
          {onSwitchMain && isKnown && !isMain && t.role !== 'bi_thuat' && (
            <button
              type="button"
              disabled={inSeclusion || Boolean(mainCheck && !mainCheck.ok)}
              title={mainCheck?.reason ?? undefined}
              onClick={() => {
                onSwitchMain(t.id);
                onClose();
              }}
              className="min-h-[44px] rounded-lg bg-[#d4a853] px-4 text-xs font-bold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Chọn làm Chủ tu
            </button>
          )}
          {onToggleSecondary && isKnown && !isMain && t.role !== 'bi_thuat' && (
            <button
              type="button"
              disabled={inSeclusion || (!isSec && Boolean(secCheck && !secCheck.ok))}
              title={!isSec ? secCheck?.reason ?? undefined : undefined}
              onClick={() => onToggleSecondary(t.id)}
              className="min-h-[44px] rounded-lg border border-[#2da687]/70 bg-[#122e27] px-3.5 text-xs font-semibold text-[#7ee3c7] hover:bg-[#173d34] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isSec ? 'Gỡ phụ tu' : 'Đặt phụ tu'}
            </button>
          )}
          {onSetSecretArt && isKnown && !isMain && t.role === 'bi_thuat' && (
            <button
              type="button"
              disabled={inSeclusion || (!isSecret && Boolean(secretCheck && !secretCheck.ok))}
              title={!isSecret ? secretCheck?.reason ?? undefined : undefined}
              onClick={() => onSetSecretArt(isSecret ? null : t.id)}
              className="min-h-[44px] rounded-lg border border-[#8a6ad6]/70 bg-[#1f1933] px-3.5 text-xs font-semibold text-[#cbb6ff] hover:bg-[#2b2247] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isSecret ? 'Gỡ bí thuật' : 'Trang bị bí thuật'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-[#3a4a57] px-4 text-xs font-semibold text-[#c8ba9f] hover:text-[#f4ecdd]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Flame,
  History,
  Home,
  Info,
  Lock,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  ITEM_MAP,
  LOCATION_MAP,
  PHYSIQUE_MAP,
  RARITY_COLOR,
  REALMS,
  SPIRIT_ROOT_MAP,
  TALENT_MAP,
  TECHNIQUE_MAP,
  getFullRealmName,
} from '../data/gameData';
import {
  getBreakthroughRequirementBundle,
} from '../data/breakthroughMaterialsData';
import { ItemDetailModal } from './ItemDetailModal';
import { ComprehensionProgressBar } from './cultivation/ComprehensionProgressBar';
import { TechniqueDetailModal } from './cultivation/TechniqueDetailModal';
import { TechniqueLibrarySection } from './cultivation/TechniqueLibrarySection';
import {
  DAO_FORTUNE_MAP,
  FOUNDATION_PATHS,
  FOUNDATION_PATH_MAP,
  SPIRIT_ROOT_QUALITY_META,
} from '../data/cultivationOverhaulData';
import { resolveGradeInfo } from '../data/tierSystem';
import {
  getBreakthroughBreakdown,
  getCultivationBonusPctFromGearAndTech,
  getEnlightenmentEffects,
} from '../engine/cultivationRebalance';
import {
  getCultivationProgressSummary,
  getDaoFortuneAggregate,
  getRealmSubStageInfo,
  getRegionalCultivationMultiplier,
  getTribulationWavesForTargetRealm,
} from '../engine/cultivationSystem';
import { getFormationAggregate } from '../engine/deepCrafting';
import {
  computePlayerCombatPower,
  getBreakthroughButtonState,
  getCultivationRateBreakdown,
  getEffectiveStats,
  getExpRequired,
} from '../engine/simulation';
import { getTribulationMitigation } from '../engine/tribulationMind';
import {
  INHERITANCE_TIER_META,
  TECHNIQUE_KIND_LABEL,
  getActiveTechniqueMaxRealm,
  inferInheritanceTier,
  inferTechniqueKind,
} from '../engine/techniqueAffinity';
import {
  getLifespanSummary,
  getSeclusionEfficiencyInfo,
} from '../data/cultivationBalanceConfig';
import type { FoundationPathId, PlayerState, TechniqueDef, WorldState } from '../types/game';

interface Props {
  player: PlayerState;
  world: WorldState;
  onCultivate: (days: number) => void;
  onBreakthrough: () => void;
  onSwitchTechnique: (techId: string) => void;
  onToggleSecondaryTechnique?: (techId: string) => void;
  onSetSecretArt?: (techId: string | null) => void;
  onChooseFoundationPath?: (pathId: FoundationPathId) => void;
  onSelectDaoFortune?: (fortuneId: string) => void;
  onApplyTechniqueTalentMod?: (techId: string) => void;
  onFuseTechnique?: (recipeId: string, autoEquip?: boolean) => void;
  onOpenCave?: () => void;
}

type CultTab = 'overview' | 'talents' | 'techniques' | 'dao_fortune' | 'tribulation' | 'history';

export const CultivationPanel: React.FC<Props> = ({
  player,
  world,
  onCultivate,
  onBreakthrough,
  onSwitchTechnique,
  onToggleSecondaryTechnique,
  onSetSecretArt,
  onSelectDaoFortune,
  onApplyTechniqueTalentMod,
  onFuseTechnique,
  onOpenCave,
}) => {
  const [activeTab, setActiveTab] = useState<CultTab>('overview');
  const [previewFoundationPath, setPreviewFoundationPath] = useState<FoundationPathId>(
    player.foundationPath ?? 'nhan'
  );
  const [inspectItemId, setInspectItemId] = useState<string | null>(null);
  const [inspectTechnique, setInspectTechnique] = useState<TechniqueDef | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const activeFoundationPreview: FoundationPathId = player.foundationPath ?? previewFoundationPath;

  const handleToggleCompare = (techId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(techId)) return prev.filter((id) => id !== techId);
      if (prev.length >= 2) return [prev[1], techId];
      return [...prev, techId];
    });
  };

  const realm = REALMS[player.realmIndex] ?? REALMS[0];
  const subInfo = getRealmSubStageInfo(player.realmIndex, player.stage);
  const loc = LOCATION_MAP[world.locationId];
  const root = SPIRIT_ROOT_MAP[player.spiritRootId];
  const rootDetail = player.spiritRoots;
  const apt = player.rootAptitude;
  const phys = PHYSIQUE_MAP[player.physiqueId];
  const tal = TALENT_MAP[player.talentId];
  const tech = TECHNIQUE_MAP[player.activeTechniqueId];
  const req = getExpRequired(player.realmIndex, player.stage);
  const cultProgress = getCultivationProgressSummary(player);
  const pct = cultProgress.pct;
  const eff = getEffectiveStats(player, world);
  const rateBreakdown = useMemo(() => getCultivationRateBreakdown(player, world), [player, world]);
  const rate = rateBreakdown.dailyRate;
  const combatPower = computePlayerCombatPower(player, world);
  const breakdown = getBreakthroughBreakdown(player, req, eff, world);
  const btState = getBreakthroughButtonState(player, world);
  const mit = getTribulationMitigation(player, eff, world);
  const formAgg = getFormationAggregate(player, world);
  const enl = getEnlightenmentEffects(player);
  const daoAgg = getDaoFortuneAggregate(player);
  const gearTechCultPct = getCultivationBonusPctFromGearAndTech(player);
  const regionalTier = getRegionalCultivationMultiplier(loc?.qiDensity ?? 1);
  const lifeSum = getLifespanSummary(player);
  const secEffInfo = getSeclusionEfficiencyInfo(player.continuousSeclusionDays ?? 0);
  const inSeclusion = Boolean(player.seclusion?.active);
  const stability = Math.round(player.foundationStability ?? 85);
  const meridian = Math.round(player.meridianStability ?? stability);
  const soul = Math.round(player.soulStability ?? (player.mindset ?? 75));
  const qiPurity = Math.round(player.qiPurity ?? (apt?.purityPct ?? 55));
  const mindset = Math.round(player.mindset ?? 75);
  const toxin = Math.round(player.pillToxin ?? 0);
  const weakened = player.weakenedDays ?? 0;
  const activeTechAff = rateBreakdown.techniqueAffinity;
  const activeTechCap = getActiveTechniqueMaxRealm(player);
  const history = player.breakthroughHistory ?? [];
  const modHistory = player.talentModificationHistory ?? [];
  const tribHistory = player.tribulationHistory ?? [];
  const targetRealmIndex = Math.min(9, player.realmIndex + (player.stage >= 9 ? 1 : 0));
  const targetWaves = getTribulationWavesForTargetRealm(targetRealmIndex);
  const nextSubStageLabel =
    player.stage >= 9
      ? player.realmIndex >= 9
        ? 'Phi Thăng Tiên Giới'
        : REALMS[player.realmIndex + 1]?.name ?? 'Đại cảnh giới tiếp'
      : `${realm.name} · Tầng ${player.stage + 1}`;
  const fPathDef = player.foundationPath ? FOUNDATION_PATH_MAP[player.foundationPath] : null;
  const pendingOffer = player.pendingDaoFortuneOffer;
  const defState = player.defianceState;

  const tabs: Array<{ id: CultTab; label: string; alert?: boolean }> = [
    { id: 'overview', label: 'Tổng quan & Đột phá', alert: btState.isLit },
    { id: 'talents', label: 'Căn cơ · Linh căn · Thể chất' },
    { id: 'techniques', label: 'Công pháp' },
    { id: 'dao_fortune', label: 'Đạo Vận', alert: Boolean(pendingOffer) },
    { id: 'tribulation', label: 'Thiên kiếp & Nghịch Thiên' },
    { id: 'history', label: 'Lịch sử' },
  ];

  return (
    <div className="space-y-4">
      {/* Sub-navigation bar */}
      <div className="flex max-w-full gap-1.5 overflow-x-auto rounded-xl border border-[#2e3b46] bg-[#12181d] p-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`relative inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === t.id
                ? 'border border-[#d4a853]/70 bg-[#2a2117] text-[#f2d99b]'
                : 'border border-transparent text-[#9d8e76] hover:bg-[#1b1713] hover:text-[#ede4d3]'
            }`}
          >
            <span>{t.label}</span>
            {t.alert && (
              <span className="text-[11px] font-bold text-[#4fd1b0]">· Sẵn sàng</span>
            )}
          </button>
        ))}
      </div>

      {pendingOffer && (
        <div className="rounded-xl border border-[#4fd1b0] bg-[#10241f] p-4 space-y-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-[#7ee3c7]">
              Cơ Duyên Đạo Vận · {REALMS[pendingOffer.milestoneRealmIndex]?.name}
            </div>
            <p className="mt-1 text-xs text-[#c8ba9f]">
              Thiên địa cảm ứng! Chọn 1 trong 3 Đạo Vận dưới đây để gia trì vĩnh viễn cho đại đạo:
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {pendingOffer.offeredIds.map((fid) => {
              const df = DAO_FORTUNE_MAP[fid];
              if (!df) return null;
              return (
                <div
                  key={fid}
                  className="flex flex-col justify-between rounded-lg border border-[#4fd1b0]/55 bg-[#0c0b09]/80 p-3 text-xs space-y-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-sm font-bold text-[#f4ecdd]">{df.name}</span>
                      <span className="text-[11px] font-semibold" style={{ color: RARITY_COLOR[df.rarity] ?? '#d4a853' }}>
                        {df.rarity}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#c8ba9f] leading-relaxed">{df.description}</p>
                    <div className="mt-1.5 text-[11px] text-[#4fd1b0]">{df.gameplayNote}</div>
                  </div>
                  <button
                    type="button"
                    disabled={!onSelectDaoFortune}
                    onClick={() => onSelectDaoFortune?.(fid)}
                    className="h-9 w-full rounded-lg bg-[#2da687] text-xs font-bold text-[#0c0b09] hover:bg-[#4fd1b0] disabled:opacity-40"
                  >
                    Lĩnh ngộ Đạo Vận này
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 1: STRICT ORDER: 1. TỔNG QUAN CẢNH GIỚI -> 2. ĐỘT PHÁ CẢNH GIỚI -> 3. NGỘ TÍNH & TU LUYỆN */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* 1. Tổng quan cảnh giới */}
          <section className="surface-panel rounded-xl p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#d4a853]">
                  1. Tổng quan cảnh giới · Tiểu cảnh giới
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#f4ecdd] sm:text-3xl">
                  {getFullRealmName(player.realmIndex, player.stage)}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#c8ba9f] font-tabular">
                  <span>Đại cảnh giới: <strong className="text-[#f2d99b]">{realm.name}</strong> ({player.realmIndex + 1}/10)</span>
                  <span>·</span>
                  <span>Tầng <strong className="text-[#4fd1b0]">{player.stage}/9 ({subInfo.phase})</strong></span>
                  <span>·</span>
                  <span>Hệ số cảnh giới: <strong className="text-[#f2d99b]">×{subInfo.powerBudget}</strong></span>
                  <span>·</span>
                  <span>Chiến lực: <strong className="text-[#f4ecdd]">{combatPower.toLocaleString('vi-VN')}</strong></span>
                </div>
              </div>
              <div className="rounded-lg border border-[#2e3b46] bg-[#0c0f12]/80 p-3 text-left text-xs font-tabular sm:min-w-[230px] sm:text-right">
                <div className="text-[#9aa6b2]">Hấp thụ linh khí tổng hợp</div>
                <div className="mt-0.5 text-xl font-bold text-[#4fd1b0]">+{rate.toLocaleString('vi-VN')} / ngày</div>
                <div className="mt-1 text-[11px] text-[#f2d99b]">
                  Giới hạn truyền thừa: {activeTechCap.maxRealmName}
                </div>
              </div>
            </div>

            {/* Active Technique Card & Full Cultivation Rate Breakdown */}
            {tech && (
              <div className="mt-3 rounded-xl border border-[#2e3b46] bg-[#0c0f12]/75 p-3.5 text-xs space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#9aa6b2]">Công pháp Chủ tu đang vận hành</div>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-display text-base font-bold text-[#f4ecdd]">{tech.name}</span>
                      <span className="text-[11px] text-[#f2d99b]">
                        {INHERITANCE_TIER_META[inferInheritanceTier(tech)].label}
                      </span>
                      <span className="text-[11px] text-[#9aa6b2]">·</span>
                      <span className="text-[11px] text-[#7ee3c7]">
                        Hệ {activeTechAff.supportedElements.join('/')} · {TECHNIQUE_KIND_LABEL[inferTechniqueKind(tech)]}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setInspectTechnique(tech)}
                      className="min-h-[44px] rounded-lg border border-[#3a4a57] bg-[#161e24] px-3 text-xs font-semibold text-[#ede4d3] hover:border-[#d4a853]"
                    >
                      Chi tiết công pháp
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('techniques')}
                      className="min-h-[44px] rounded-lg border border-[#d4a853]/60 bg-[#251e14] px-3 text-xs font-semibold text-[#f2d99b] hover:bg-[#33291b]"
                    >
                      Đổi / Dung hợp
                    </button>
                  </div>
                </div>

                <ComprehensionProgressBar player={player} tech={tech} currentDay={world.day} />

                {/* 6-row transparent rate breakdown */}
                <div className="grid grid-cols-1 gap-x-4 gap-y-1 border-t border-[#24303a] pt-2.5 text-[11px] font-tabular sm:grid-cols-2">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#9aa6b2]">1. Hệ số gốc công pháp</span>
                    <span className="font-semibold text-[#ede4d3]">×{activeTechAff.baseCultivationMultiplier.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#9aa6b2]">2. Tương hợp linh căn ({activeTechAff.relationLabel})</span>
                    <span className={`font-semibold ${activeTechAff.relation === 'conflicting' ? 'text-[#df6464]' : 'text-[#4fd1b0]'}`}>
                      ×{activeTechAff.elementalAffinityMultiplier.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#9aa6b2]">3. Lĩnh ngộ công pháp</span>
                    <span className="font-semibold text-[#fbbf24]">
                      ×{rateBreakdown.comprehensionMultiplier.toFixed(2)} (+{rateBreakdown.comprehensionBonusPct}%)
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#9aa6b2]">4. Mật độ linh khí ({regionalTier.label})</span>
                    <span className="font-semibold text-[#7ee3c7]">×{rateBreakdown.locationSpiritMultiplier.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#9aa6b2]">
                      5. Tương hợp địa điểm ({rateBreakdown.locationAffinity.specialTraitLabel})
                    </span>
                    <span className={`font-semibold ${rateBreakdown.locationAffinityMultiplier < 0.95 ? 'text-[#df6464]' : 'text-[#4fd1b0]'}`}>
                      ×{rateBreakdown.locationAffinityMultiplier.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#9aa6b2]">6. Căn cơ · Đạo cơ · Trận · Động phủ</span>
                    <span className="font-semibold text-[#ede4d3]">
                      ×{rateBreakdown.otherBonusMultiplier.toFixed(2)}{gearTechCultPct > 0 ? ` (+${gearTechCultPct}% phụ trợ)` : ''}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Stage 11.2 – Trường Sinh Lộ Lifespan Breakdown */}
            <div className="mt-3 rounded-lg border border-[#574534]/50 bg-[#0c0b09]/70 p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#f2d99b]">Trường Sinh Lộ · Thọ Nguyên</span>
                <span
                  className={`font-tabular font-semibold ${
                    lifeSum.warningLevel === 'critical'
                      ? 'text-[#df6464]'
                      : lifeSum.warningLevel === 'warning'
                        ? 'text-[#e59a54]'
                        : lifeSum.warningLevel === 'caution'
                          ? 'text-[#f2d99b]'
                          : 'text-[#7ee3c7]'
                  }`}
                >
                  {lifeSum.age} / {lifeSum.maxLifespan} tuổi · còn {lifeSum.remainingYears} năm
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#29211a]">
                <div
                  className={`h-full transition-all ${
                    lifeSum.warningLevel === 'critical'
                      ? 'bg-[#df6464]'
                      : lifeSum.warningLevel === 'warning'
                        ? 'bg-[#e59a54]'
                        : 'bg-[#2da687]'
                  }`}
                  style={{ width: `${lifeSum.usedPct}%` }}
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#c8ba9f] font-tabular">
                <span>Cơ bản: <strong className="text-[#ede4d3]">{lifeSum.baseLifespan}</strong></span>
                <span>Tăng thêm: <strong className="text-[#7ee3c7]">+{lifeSum.lifespanBonus}</strong></span>
                <span>Tổn hao: <strong className="text-[#df6464]">-{lifeSum.lifespanLost}</strong></span>
                <span>Bế quan liên tục: <strong className="text-[#ede4d3]">{player.continuousSeclusionDays ?? 0} ngày</strong></span>
              </div>
              {(lifeSum.warningText || secEffInfo.label) && (
                <div className="mt-2 space-y-1 text-[11px]">
                  {lifeSum.warningText && (
                    <div className={lifeSum.warningLevel === 'critical' ? 'text-[#df6464]' : 'text-[#e59a54]'}>
                      {lifeSum.warningText}
                    </div>
                  )}
                  {secEffInfo.label && (
                    <div className="text-[#e8c474]">
                      {secEffInfo.label} (hiệu suất ×{secEffInfo.mult.toFixed(2)} — nghỉ ngơi hoặc lịch luyện để hồi phục).
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 9 sub-stage pips */}
            <div className="mt-3 grid grid-cols-9 gap-1">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => {
                const done = s < player.stage;
                const cur = s === player.stage;
                return (
                  <div
                    key={s}
                    className={`rounded py-1 text-center text-[10px] font-tabular font-semibold ${
                      done
                        ? 'bg-[#2da687]/35 text-[#7ee3c7] border border-[#2da687]/50'
                        : cur
                          ? 'bg-[#d4a853]/30 text-[#f2d99b] border border-[#d4a853]'
                          : 'bg-[#0c0b09] text-[#6d6253] border border-[#574534]/30'
                    }`}
                  >
                    T{s}
                  </div>
                );
              })}
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-[#8d806d]">
              <span>Sơ kỳ (1–3)</span>
              <span>Trung kỳ (4–6)</span>
              <span>Hậu kỳ (7–8)</span>
              <span>Đỉnh phong (9)</span>
            </div>

            <div className="mt-3 font-tabular">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#c8ba9f]">
                  {cultProgress.isAscensionMax
                    ? 'Cảnh giới tối đa'
                    : cultProgress.isPeakReady
                      ? `Đỉnh Phong · Đích: ${nextSubStageLabel}`
                      : `Tiến độ tới ${nextSubStageLabel}`}
                </span>
                <span className={cultProgress.isPeakReady || cultProgress.isAscensionMax ? 'font-semibold text-[#f2d99b]' : 'text-[#ede4d3]'}>
                  {cultProgress.isAscensionMax
                    ? 'Đăng Tiên Viên Mãn (Tối đa)'
                    : cultProgress.isPeakReady
                      ? 'Đỉnh Phong · Chuẩn bị đột phá'
                      : `${cultProgress.exp.toLocaleString('vi-VN')} / ${cultProgress.expRequired.toLocaleString('vi-VN')} (${pct}%)`}
                </span>
              </div>
              {!cultProgress.isPeakReady && !cultProgress.isAscensionMax && (
                <div className="h-3 overflow-hidden rounded-full bg-[#0c0b09]">
                  <div
                    className="h-full transition-all duration-200"
                    style={{
                      width: `${pct}%`,
                      background: btState.isLit
                        ? 'linear-gradient(90deg, #a87f31 0%, #f2d99b 100%)'
                        : 'linear-gradient(90deg, #1e7861 0%, #4fd1b0 100%)',
                    }}
                  />
                </div>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {[
                { days: 10, label: 'Bế quan 10 ngày' },
                { days: 30, label: 'Bế quan 30 ngày' },
                { days: 90, label: 'Bế quan 90 ngày' },
              ].map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  disabled={inSeclusion}
                  onClick={() => onCultivate(opt.days)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#2da687]/70 bg-[#122e27] px-3 text-xs font-semibold text-[#7bf0cf] transition-colors hover:bg-[#173d34] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Flame className="h-3.5 w-3.5 shrink-0" />
                  <span>{opt.label}</span>
                </button>
              ))}
              {onOpenCave && (
                <button
                  type="button"
                  onClick={onOpenCave}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#a87f31]/60 bg-[#211a12] px-3 text-xs font-semibold text-[#f2d99b] hover:bg-[#2b2217]"
                >
                  <Home className="h-3.5 w-3.5 shrink-0" />
                  <span>Vào Động Phủ</span>
                </button>
              )}
            </div>
            {inSeclusion && (
              <div className="mt-2.5 flex items-center gap-1.5 text-xs text-[#f2d99b]">
                <Lock className="h-3.5 w-3.5" />
                <span>Đang bế quan trường kỳ — xuất quan tại Động Phủ trước khi thực hiện thao tác thủ công.</span>
              </div>
            )}
          </section>

          {/* 2. Đột phá cảnh giới (Positioned immediately below Section 1 on all viewports) */}
          <section className="surface-panel rounded-xl p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#d4a853]">
                  2. Đột phá cảnh giới
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-[#f4ecdd]">
                  {player.stage >= 9 && player.realmIndex === 0 ? (
                    <>
                      Trúc Cơ xác định:{' '}
                      <span className={btState.materialsReady ? 'text-[#4fd1b0]' : 'text-[#f2d99b]'}>
                        {btState.materialsReady ? '100% (Đủ Đạo Cơ & nguyên liệu)' : 'Đạt 100% khi đủ nguyên liệu'}
                      </span>
                    </>
                  ) : (
                    <>
                      Tỷ lệ thành công:{' '}
                      <span className={breakdown.clampedChance >= 70 ? 'text-[#4fd1b0]' : breakdown.clampedChance >= 45 ? 'text-[#f2d99b]' : 'text-[#df6464]'}>
                        {breakdown.clampedChance}%
                      </span>
                    </>
                  )}
                </h3>
                <div className="mt-0.5 text-xs text-[#9d8e76]">
                  Mục tiêu: {nextSubStageLabel}
                  {player.stage >= 9 && targetWaves > 0 ? ` · ${targetWaves} đạo Thiên Kiếp` : ''}
                </div>
              </div>
              <button
                type="button"
                disabled={!btState.canOpenOrBreak}
                onClick={onBreakthrough}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-4 text-xs font-bold transition-colors ${
                  btState.isLit
                    ? 'bg-[#d4a853] text-[#0c0b09] hover:bg-[#e8c474]'
                    : btState.canOpenOrBreak
                      ? 'border border-[#a87f31]/70 bg-[#211a12] text-[#f2d99b] hover:border-[#d4a853]'
                      : 'cursor-not-allowed bg-[#d4a853]/35 text-[#0c0b09]/70 opacity-50'
                }`}
              >
                {btState.isLit ? (
                  <Zap className="h-4 w-4 shrink-0" />
                ) : (
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{btState.buttonLabel}</span>
              </button>
            </div>

            {!btState.isLit && btState.reason && (
              <div className="mt-2.5 rounded-lg border border-[#a87f31]/40 bg-[#1a1510] px-3 py-2 text-xs text-[#f2d99b]">
                {btState.canOpenOrBreak
                  ? `${btState.reason}. Bấm "${btState.buttonLabel}" để mở bảng chuẩn bị chi tiết.`
                  : btState.reason}
              </div>
            )}

            <div className="mt-3 grid grid-cols-1 gap-4 border-t border-[#574534]/40 pt-3 lg:grid-cols-2">
              <div className="space-y-1.5">
                {breakdown.prerequisites.map((r) => (
                  <div key={r.label} className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#c8ba9f]">
                      {r.ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#4fd1b0]" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 text-[#df6464]" />
                      )}
                      <span>{r.label}</span>
                    </span>
                    <span className={`font-tabular font-semibold ${r.ok ? 'text-[#4fd1b0]' : 'text-[#df6464]'}`}>
                      {r.detail}
                    </span>
                  </div>
                ))}

                {(player.stage >= 9 || player.realmIndex === 0) && targetRealmIndex <= 9 && player.realmIndex < 9 && (() => {
                  const isTrucCoPrep = player.realmIndex === 0;
                  const prepTargetRealm = isTrucCoPrep ? 1 : targetRealmIndex;
                  if (!isTrucCoPrep && player.stage < 9) return null;
                  const displayPathId: FoundationPathId = isTrucCoPrep ? activeFoundationPreview : (player.foundationPath ?? 'nhan');
                  const bundle = getBreakthroughRequirementBundle(prepTargetRealm, displayPathId);
                  if (!bundle) return null;
                  const stonesOk = player.spiritStones >= bundle.spiritStones;
                  return (
                    <div className="mt-2 rounded-lg border border-[#a87f31]/45 bg-[#16120d] p-2.5 space-y-1.5 text-[11px]">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-semibold text-[#f2d99b]">
                          {isTrucCoPrep
                            ? `Nguyên Liệu Đột Phá Trúc Cơ (${FOUNDATION_PATH_MAP[displayPathId].name})`
                            : `Nguyên liệu đột phá ${REALMS[prepTargetRealm]?.name}`}
                          :
                        </span>
                        {isTrucCoPrep && !player.foundationPath && (
                          <div className="flex gap-1">
                            {FOUNDATION_PATHS.map((fp) => (
                              <button
                                key={fp.id}
                                type="button"
                                onClick={() => setPreviewFoundationPath(fp.id)}
                                className={`rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                  displayPathId === fp.id
                                    ? 'border-[#d4a853] bg-[#d4a853]/20 text-[#f2d99b]'
                                    : 'border-[#574534]/50 text-[#9d8e76] hover:text-[#ede4d3]'
                                }`}
                              >
                                {fp.shortName}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      {isTrucCoPrep && !player.foundationPath && (
                        <div className="text-[10px] text-[#e59a54]">
                          Chế độ xem trước — bấm &quot;Xung kích đại cảnh giới&quot; khi sẵn sàng chọn Đạo Cơ &amp; đột phá.
                        </div>
                      )}
                      <div className="flex items-center justify-between font-tabular">
                        <span className="text-[#c8ba9f]">Linh thạch</span>
                        <span className={stonesOk ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>
                          {player.spiritStones.toLocaleString('vi-VN')} / {bundle.spiritStones.toLocaleString('vi-VN')} LT ({stonesOk ? 'Đủ' : 'Thiếu'})
                        </span>
                      </div>
                      {bundle.materials.map((rm) => {
                        const have = player.inventory.find((i) => i.itemId === rm.itemId)?.qty ?? 0;
                        const def = ITEM_MAP[rm.itemId];
                        const ok = have >= rm.qty;
                        const grade = def ? resolveGradeInfo(def) : null;
                        const sourceText = def?.acquisitionSources?.[0] ?? (def?.category === 'dan_duoc' ? 'Phường thị / Tông môn / Luyện đan' : 'Thám hiểm / Boss');
                        return (
                          <div key={rm.itemId} className="space-y-0.5 rounded border border-[#574534]/35 bg-[#0c0b09]/70 px-2 py-1.5">
                            <div className="flex items-center justify-between gap-2 font-tabular">
                              <button
                                type="button"
                                onClick={() => setInspectItemId(rm.itemId)}
                                className="inline-flex min-w-0 items-center gap-1 text-left font-medium hover:underline"
                                style={{ color: grade?.color ?? '#ede4d3' }}
                              >
                                <span className="truncate">{def?.name ?? rm.itemId}</span>
                                <Info className="h-3 w-3 shrink-0 opacity-75" />
                              </button>
                              <span className={`shrink-0 font-semibold ${ok ? 'text-[#4fd1b0]' : 'text-[#df6464]'}`}>
                                {have}/{rm.qty} ({ok ? 'Đủ' : 'Thiếu'})
                              </span>
                            </div>
                            <div className="text-[10px] text-[#9aa6b2]">Nguồn: {sourceText}</div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              <div className="space-y-3">
                <div className="space-y-1 text-xs font-tabular">
                  <div className="mb-1 text-[11px] font-semibold text-[#9d8e76]">
                    {player.stage >= 9 && player.realmIndex === 0 ? 'Cơ chế đột phá Trúc Cơ:' : 'Phân tích xác suất:'}
                  </div>
                  {breakdown.factors.map((f) => (
                    <div key={f.label} className="flex items-center justify-between gap-2">
                      <span className="text-[#b3a58c]">{f.label}</span>
                      <span className={f.category === 'positive' ? 'text-[#4fd1b0]' : f.delta < 0 ? 'text-[#df6464]' : 'text-[#ede4d3]'}>
                        {f.id === 'truc_co_deterministic'
                          ? (breakdown.clampedChance >= 100 ? '100% Xác định' : 'Cần đủ nguyên liệu')
                          : f.delta > 0
                            ? `+${f.delta}%`
                            : `${f.delta}%`}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-[#a87f31]/35 bg-[#1a1510] px-3 py-2 text-[11px] text-[#c8ba9f]">
                  {player.stage >= 9 && player.realmIndex === 0 ? (
                    <>
                      <strong className="text-[#f2d99b]">Đảm bảo đột phá:</strong> Khi đã chọn Đạo Cơ và có đủ Trúc Cơ Đan, linh thạch cùng kỳ vật Boss tương ứng, đột phá Trúc Cơ thành công 100% — không phụ thuộc may rủi hay chỉ số ngẫu nhiên.
                    </>
                  ) : (
                    <>
                      <strong className="text-[#f2d99b]">Rủi ro thất bại:</strong> Hao hụt một phần tu vi (không mất toàn bộ), chịu nội thương, suy yếu vài ngày và giảm nhẹ độ vững căn cơ.
                      {breakdown.failLossReductionPct > 0 && (
                        <span className="block mt-1 text-[#7ee3c7]">
                          Đang giảm {breakdown.failLossReductionPct}% tổn thất tu vi nhờ công pháp &amp; đạo vận.
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Ngộ tính · Đạo tâm · Kinh mạch */}
          <section className="surface-panel rounded-xl p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#d4a853]">
                3. Ngộ tính · Đạo tâm · Kinh mạch
              </div>
              <span className="text-xs text-[#9d8e76] font-tabular">
                {loc?.name ?? 'Vô danh'} · Linh khí {loc?.qiDensity?.toFixed(2) ?? '1.00'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs font-tabular sm:grid-cols-4">
              <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5">
                <div className="text-[#9d8e76]">Độ vững căn cơ</div>
                <div className={`mt-1 text-base font-bold ${stability >= 70 ? 'text-[#4fd1b0]' : stability >= 45 ? 'text-[#f2d99b]' : 'text-[#df6464]'}`}>
                  {stability}/100
                </div>
              </div>
              <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5">
                <div className="text-[#9d8e76]">Tâm cảnh / Đạo tâm</div>
                <div className={`mt-1 text-base font-bold ${mindset >= 70 ? 'text-[#4fd1b0]' : mindset >= 45 ? 'text-[#f2d99b]' : 'text-[#df6464]'}`}>
                  {mindset}/100
                </div>
              </div>
              <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5">
                <div className="text-[#9d8e76]">Kinh mạch</div>
                <div className={`mt-1 text-base font-bold ${meridian >= 70 ? 'text-[#4fd1b0]' : 'text-[#f2d99b]'}`}>
                  {meridian}/100
                </div>
              </div>
              <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5">
                <div className="text-[#9d8e76]">Thần hồn</div>
                <div className={`mt-1 text-base font-bold ${soul >= 70 ? 'text-[#4fd1b0]' : 'text-[#f2d99b]'}`}>
                  {soul}/100
                </div>
              </div>
              <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5">
                <div className="text-[#9d8e76]">Tinh thuần linh lực</div>
                <div className="mt-1 text-base font-bold text-[#7ee3c7]">{qiPurity}%</div>
              </div>
              <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5">
                <div className="text-[#9d8e76]">Ngộ Đạo</div>
                <div className="mt-1 text-base font-bold text-[#f2d99b]">{player.enlightenment ?? 0}</div>
              </div>
              <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5">
                <div className="text-[#9d8e76]">Đan độc</div>
                <div className={`mt-1 text-base font-bold ${toxin >= 60 ? 'text-[#df6464]' : toxin >= 30 ? 'text-[#f2d99b]' : 'text-[#ede4d3]'}`}>
                  {toxin}/100
                </div>
              </div>
              <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5">
                <div className="text-[#9d8e76]">Suy yếu</div>
                <div className="mt-1 text-base font-bold text-[#ede4d3]">{weakened} ngày</div>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#b3a58c]">
              <span className="text-[#9d8e76]">Ngộ tính +{enl.cultivationBonusPct}% tu luyện</span>
              <span>+{enl.breakthroughBonusPct}% đột phá</span>
              <span>+{enl.skillDmgBonusPct}% uy lực chiêu thức</span>
              {fPathDef && <span className="text-[#f2d99b]">Đạo cơ: {fPathDef.name} (×{fPathDef.growthMultiplier.toFixed(2)})</span>}
              {(player.overRealmPillSlowdownDays ?? 0) > 0 && (
                <span className="font-semibold text-[#e59a54]">
                  Phản phệ đan vượt cảnh: -{player.overRealmPillSlowdownPct ?? 25}% tốc độ tu luyện (còn {player.overRealmPillSlowdownDays} ngày)
                </span>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: 3. Căn cơ & Đạo cơ, 4. Linh căn, 5. Thể chất */}
      {activeTab === 'talents' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* 3. Căn cơ & Đạo cơ */}
          <section className="surface-panel rounded-xl p-4 space-y-3 text-xs">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#d4a853]">
              3. Căn cơ &amp; Đạo cơ
            </div>
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[#9d8e76]">Điểm căn cơ</span>
                <span className="font-bold text-[#f2d99b]">{apt?.score ?? 55}/100</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#0c0b09]">
                <div
                  className="h-full bg-gradient-to-r from-[#a87f31] to-[#f2d99b]"
                  style={{ width: `${apt?.score ?? 55}%` }}
                />
              </div>
              <div className="mt-1 text-[11px] text-[#c8ba9f]">
                {apt?.tierLabel ?? 'Trung Bình Chi Tư'} · Tiềm năng {apt?.cultivationPotentialPct ?? 60}%
              </div>
            </div>
            <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-3 space-y-1">
              <div className="text-[#9d8e76]">Đạo cơ Trúc Cơ</div>
              {fPathDef ? (
                <>
                  <div className="font-display text-base font-bold text-[#f4ecdd]">{fPathDef.name}</div>
                  <div className="text-[#4fd1b0]">Hệ số tăng trưởng: ×{fPathDef.growthMultiplier.toFixed(2)} (áp dụng 1 lần)</div>
                  <div className="text-[11px] text-[#9d8e76]">{fPathDef.description}</div>
                </>
              ) : (
                <div className="text-[#c8ba9f]">
                  Chưa ngưng tụ đạo cơ — sẽ lựa chọn duy nhất một lần khi đột phá Trúc Cơ (Nhân / Địa / Thiên Đạo).
                </div>
              )}
            </div>
          </section>

          {/* 4. Linh căn */}
          <section className="surface-panel rounded-xl p-4 space-y-3 text-xs">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#d4a853]">
              4. Linh căn chi tiết
            </div>
            <div>
              <div className="font-display text-base font-bold text-[#f4ecdd]">{root?.name ?? player.spiritRootId}</div>
              <div className="mt-0.5 text-[#4fd1b0]">
                {rootDetail ? SPIRIT_ROOT_QUALITY_META[rootDetail.overallQuality].label : root?.grade} · Tương hợp {rootDetail?.harmonyPct ?? 60}% · ×{(rootDetail?.cultivationMult ?? root?.cultivationMult ?? 1).toFixed(2)}
              </div>
            </div>
            <div className="space-y-1.5">
              {(rootDetail?.entries ?? []).map((entry, idx) => (
                <div
                  key={`${entry.element}-${idx}`}
                  className="flex items-center justify-between rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 px-3 py-2"
                >
                  <span className="font-semibold text-[#ede4d3]">
                    Hệ {entry.element}{entry.mutated ? ' (Biến dị)' : ''}
                  </span>
                  <span className="text-[#4fd1b0]">
                    {SPIRIT_ROOT_QUALITY_META[entry.quality].label} · {entry.purityPct}%
                  </span>
                </div>
              ))}
            </div>
            {root?.specialEffectDesc && (
              <div className="rounded-lg border border-[#2da687]/35 bg-[#10211d]/55 p-2.5 text-[11px] text-[#7ee3c7]">
                {root.specialEffectDesc}
              </div>
            )}
            {root?.drawbacks && root.drawbacks.length > 0 && (
              <div className="text-[11px] text-[#e59a54]">Hạn chế: {root.drawbacks.join(' · ')}</div>
            )}
          </section>

          {/* 5. Thể chất & Thiên phú */}
          <section className="surface-panel rounded-xl p-4 space-y-3 text-xs">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#d4a853]">
              5. Thể chất &amp; Thiên phú bẩm sinh
            </div>
            <div>
              <div className="flex items-center justify-between">
                <span className="font-display text-base font-bold text-[#f4ecdd]">{phys?.name ?? player.physiqueId}</span>
                <span style={{ color: RARITY_COLOR[phys?.rarity ?? 'Phàm'] }}>{phys?.rarity ?? 'Phàm'} phẩm</span>
              </div>
              <p className="mt-1 text-[#9d8e76] leading-relaxed">{phys?.description}</p>
              <div className="mt-2 rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5 space-y-1 text-[#4fd1b0]">
                <div>Sinh mệnh bẩm sinh: ×{(phys?.hpMult ?? 1).toFixed(2)} · Phòng ngự: ×{(phys?.defMult ?? 1).toFixed(2)}</div>
                {phys?.specialEffectDesc && <div className="text-[#7ee3c7]">{phys.specialEffectDesc}</div>}
                {phys?.drawbacks?.[0] && <div className="text-[11px] text-[#e59a54]">Nhược điểm: {phys.drawbacks[0]}</div>}
              </div>
            </div>
            {tal && (
              <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#f2d99b]">Thiên phú: {tal.name}</span>
                  <span style={{ color: RARITY_COLOR[tal.rarity] ?? '#c8ba9f' }}>{tal.rarity} phẩm</span>
                </div>
                <p className="text-[11px] text-[#9d8e76]">{tal.description}</p>
                {tal.specialEffectDesc && <div className="text-[11px] text-[#7ee3c7]">{tal.specialEffectDesc}</div>}
                {tal.activationCondition && <div className="text-[10px] text-[#9aa6b2]">Kích hoạt: {tal.activationCondition}</div>}
              </div>
            )}
            <div className="rounded-lg border border-[#574534]/40 bg-[#14110e] p-2.5 text-[11px] text-[#c8ba9f]">
              {world.day < (player.talentModCooldownUntilDay ?? 0)
                ? `Kinh mạch đang hồi phục sau cải tạo (còn ${(player.talentModCooldownUntilDay ?? 0) - world.day} ngày).`
                : 'Kinh mạch ổn định — có thể dùng kỳ vật hoặc công pháp cải tạo thiên phú khi đủ cảnh giới.'}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: 6. Công pháp, Lĩnh ngộ, So sánh & Dung hợp */}
      {activeTab === 'techniques' && (
        <TechniqueLibrarySection
          player={player}
          world={world}
          onSwitchTechnique={onSwitchTechnique}
          onToggleSecondaryTechnique={onToggleSecondaryTechnique}
          onSetSecretArt={onSetSecretArt}
          onApplyTechniqueTalentMod={onApplyTechniqueTalentMod}
          onFuseTechnique={onFuseTechnique}
          onInspectTechnique={(t) => setInspectTechnique(t)}
          onInspectItem={(id) => setInspectItemId(id)}
          compareIds={compareIds}
          onToggleCompare={handleToggleCompare}
          onSetComparePair={setCompareIds}
        />
      )}

      {/* TAB 4: 8. Đạo Vận */}
      {activeTab === 'dao_fortune' && (
        <section className="surface-panel rounded-xl p-4 sm:p-5 space-y-4">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#d4a853]">
            8. Đạo Vận (Mở tại Nguyên Anh · Hợp Thể · Độ Kiếp)
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {([3, 6, 8] as const).map((milestone) => {
              const owned = (player.daoFortunes ?? []).find((d) => d.milestoneRealmIndex === milestone);
              const def = owned ? DAO_FORTUNE_MAP[owned.fortuneId] : null;
              return (
                <div
                  key={milestone}
                  className={`rounded-lg border p-3 text-xs ${
                    def ? 'border-[#4fd1b0]/60 bg-[#10211d]/70' : 'border-[#574534]/45 bg-[#0c0b09]/70'
                  }`}
                >
                  <div className="text-[#9d8e76]">Mốc {REALMS[milestone]?.name}</div>
                  {def ? (
                    <>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-[#f4ecdd]">{def.name}</span>
                        <span style={{ color: RARITY_COLOR[def.rarity] ?? '#d4a853' }}>{def.rarity}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#c8ba9f]">{def.gameplayNote}</p>
                    </>
                  ) : (
                    <div className="mt-1 text-[#7f7465]">
                      {player.realmIndex >= milestone && pendingOffer?.milestoneRealmIndex === milestone
                        ? 'Đang chờ đạo hữu lựa chọn ở biểu ngữ phía trên.'
                        : 'Chưa mở khóa.'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-3 text-xs text-[#c8ba9f]">
            Tổng cộng từ Đạo Vận: +{daoAgg.cultivationPct}% tu luyện · +{daoAgg.breakthroughPct}% đột phá · +{daoAgg.atkPct}% công · +{daoAgg.defPct}% thủ · +{daoAgg.tribulationResistPct}% kháng kiếp.
          </div>
        </section>
      )}

      {/* TAB 5: 10. Thiên kiếp & Nghịch Thiên */}
      {activeTab === 'tribulation' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="surface-panel rounded-xl p-4 sm:p-5 space-y-2.5 text-xs font-tabular">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#d4a853]">
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>10. Chuẩn bị Thiên kiếp (Giảm dần kháng)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#c8ba9f]">Số đạo kiếp kế tiếp ({REALMS[targetRealmIndex]?.name})</span>
              <span className="font-bold text-[#f2d99b]">{targetWaves} đạo</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#c8ba9f]">Tổng kháng Thiên Kiếp (đã giảm dần, tối đa 72%)</span>
              <span className="font-bold text-[#4fd1b0]">{mit.totalResistPct}%</span>
            </div>
            <div className="space-y-1 border-t border-[#574534]/40 pt-2 text-[11px] text-[#b3a58c]">
              <div className="flex justify-between"><span>Pháp bảo &amp; Đạo vận</span><span>+{mit.gearResistPct}%</span></div>
              <div className="flex justify-between"><span>Trận pháp hộ kiếp</span><span>+{mit.formationResistPct}%</span></div>
              <div className="flex justify-between"><span>Thần thức / Căn cơ</span><span>+{mit.senseResistPct}%</span></div>
              <div className="flex justify-between"><span>Tụ linh trận pháp</span><span>+{Math.round(formAgg.qiBonus * 100)}%</span></div>
            </div>
            <div className="rounded-lg border border-[#a87f31]/35 bg-[#1a1510] p-2.5 text-[11px] text-[#c8ba9f]">
              <Compass className="mr-1 inline h-3.5 w-3.5 text-[#f2d99b]" />
              Kháng thiên kiếp không bao giờ đạt 100% miễn nhiễm. Lôi kiếp từ Nguyên Anh trở lên yêu cầu chuẩn bị đan hộ kiếp &amp; trận pháp kỹ lưỡng.
            </div>
          </section>

          <section className="surface-panel rounded-xl p-4 sm:p-5 space-y-2.5 text-xs">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#df6464]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Nghịch Thiên (Cơ chế sinh tử khẩn cấp)</span>
            </div>
            <div className="grid grid-cols-3 gap-2 font-tabular text-center">
              <div className="rounded border border-[#574534]/45 bg-[#0c0b09]/70 p-2">
                <div className="text-[10px] text-[#9d8e76]">Số lần dùng</div>
                <div className="text-base font-bold text-[#f2d99b]">{defState?.usedCount ?? 0}</div>
              </div>
              <div className="rounded border border-[#574534]/45 bg-[#0c0b09]/70 p-2">
                <div className="text-[10px] text-[#9d8e76]">Đạo Ngân</div>
                <div className="text-base font-bold text-[#df6464]">{defState?.daoScars ?? 0}</div>
              </div>
              <div className="rounded border border-[#574534]/45 bg-[#0c0b09]/70 p-2">
                <div className="text-[10px] text-[#9d8e76]">Thọ đã đốt</div>
                <div className="text-base font-bold text-[#df6464]">{defState?.totalLifespanLost ?? 0} năm</div>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-[#c8ba9f]">
              Chỉ xuất hiện trong chiến đấu khi HP ≤ 28% và đang độ Thiên Kiếp, gặp cường địch vượt cảnh giới hoặc Boss nguy cấp. Mỗi lần kích hoạt để lại Đạo Ngân làm giảm tỷ lệ đột phá về sau.
            </p>
          </section>
        </div>
      )}

      {/* TAB 6: 11. Lịch sử đột phá & cải tạo thiên phú */}
      {activeTab === 'history' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="surface-panel rounded-xl p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#d4a853]">
              <History className="h-3.5 w-3.5" />
              <span>11. Lịch sử đột phá &amp; Thiên kiếp</span>
            </div>
            {history.length === 0 && tribHistory.length === 0 ? (
              <p className="text-xs text-[#9d8e76]">Chưa có lần đột phá hay độ kiếp nào.</p>
            ) : (
              <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1 text-xs">
                {history.map((h, i) => (
                  <div
                    key={`${h.day}-${i}`}
                    className={`rounded-lg border px-2.5 py-2 ${
                      h.success
                        ? 'border-[#2da687]/40 bg-[#10211d]/70 text-[#b6f2e2]'
                        : 'border-[#c44d4d]/40 bg-[#261414]/70 text-[#f2b8b8]'
                    }`}
                  >
                    <div className="flex justify-between font-tabular text-[11px]">
                      <span>Ngày {h.day} · {h.isMajor ? 'Đại cảnh giới' : 'Tiểu cảnh giới'}</span>
                      <span>{h.chance}% · {h.success ? 'Thành công' : 'Thất bại'}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] opacity-90">{h.note}</div>
                  </div>
                ))}
                {tribHistory.map((th, i) => (
                  <div
                    key={`th-${th.day}-${i}`}
                    className="rounded-lg border border-[#a87f31]/40 bg-[#1b1610] px-2.5 py-2 text-[11px] text-[#f2d99b]"
                  >
                    Ngày {th.day} · Thiên Kiếp {REALMS[th.targetRealmIndex]?.name}: {th.wavesCleared}/{th.wavesTotal} đạo ({th.success ? 'Qua kiếp' : 'Thất bại'})
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="surface-panel rounded-xl p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#d4a853]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Lịch sử cải tạo thiên phú (Trước / Sau)</span>
            </div>
            {modHistory.length === 0 ? (
              <p className="text-xs text-[#9d8e76]">Chưa từng cải tạo căn cơ, linh căn hoặc thể chất.</p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1 text-[11px]">
                {modHistory.map((m, i) => (
                  <div
                    key={`${m.day}-${i}`}
                    className={`rounded-lg border p-2.5 space-y-1 ${
                      m.success ? 'border-[#2da687]/45 bg-[#10211d]/70' : 'border-[#c44d4d]/45 bg-[#261414]/70'
                    }`}
                  >
                    <div className="flex justify-between font-semibold text-[#f4ecdd]">
                      <span>{m.sourceLabel}</span>
                      <span>Ngày {m.day} · {m.success ? 'Thành công' : 'Thất bại'}</span>
                    </div>
                    <div className="text-[#9d8e76]">Trước: {m.beforeSummary}</div>
                    <div className="text-[#ede4d3]">Sau: {m.afterSummary}</div>
                    {m.statDeltas.length > 0 && (
                      <div className="text-[#4fd1b0]">{m.statDeltas.join(' · ')}</div>
                    )}
                    <div className="text-[#f2d99b]">{m.sideEffect}</div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
      <ItemDetailModal
        open={Boolean(inspectItemId)}
        itemId={inspectItemId ?? undefined}
        player={player}
        world={world}
        onClose={() => setInspectItemId(null)}
      />
      <TechniqueDetailModal
        open={Boolean(inspectTechnique)}
        technique={inspectTechnique}
        player={player}
        world={world}
        onClose={() => setInspectTechnique(null)}
        onSwitchMain={onSwitchTechnique}
        onToggleSecondary={onToggleSecondaryTechnique}
        onSetSecretArt={onSetSecretArt}
        onToggleCompare={handleToggleCompare}
        isCompared={Boolean(inspectTechnique && compareIds.includes(inspectTechnique.id))}
      />
    </div>
  );
};

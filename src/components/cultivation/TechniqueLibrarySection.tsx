import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  Eye,
  Layers,
  Lock,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { ITEM_MAP, LOCATION_MAP, REALMS, TECHNIQUE_MAP } from '../../data/gameData';
import { TECHNIQUE_TALENT_MOD_MAP } from '../../data/cultivationOverhaulData';
import { resolveGradeInfo } from '../../data/tierSystem';
import { getTechniqueFullInfo } from '../../engine/cultivationRebalance';
import { canEquipTechnique } from '../../engine/items/itemEligibility';
import { getItemGradeQualityBadge } from '../../engine/items/itemStats';
import {
  INHERITANCE_TIER_META,
  TECHNIQUE_KIND_LABEL,
  getLocationAffinityBreakdown,
  getTechniqueCultivationMultiplier,
  getTechniqueEffectiveElements,
  inferInheritanceTier,
  inferMaxCultivationRealmIndex,
  inferTechniqueKind,
} from '../../engine/techniqueAffinity';
import {
  getTechniqueComprehensionStatus,
} from '../../engine/techniqueComprehension';
import {
  listTechniqueFusionStatuses,
  type TechniqueFusionEligibility,
} from '../../engine/techniqueFusion';
import type {
  ElementType,
  PlayerState,
  TechniqueComprehensionLevel,
  TechniqueDef,
  WorldState,
} from '../../types/game';
import { ComprehensionProgressBar } from './ComprehensionProgressBar';

type TechWorkspaceMode = 'library' | 'compare' | 'fusion';
type KindFilter = 'all' | 'cultivation' | 'combat' | 'secret_art' | 'high_tier';
type CompFilter = 'all' | TechniqueComprehensionLevel;
type StatusFilter = 'all' | 'equipped' | 'compatible' | 'fusion_branch';

const ELEMENT_FILTERS: Array<'all' | ElementType> = [
  'all',
  'Kim',
  'Mộc',
  'Thủy',
  'Hỏa',
  'Thổ',
  'Phong',
  'Lôi',
  'Băng',
  'Quang',
  'Ám',
  'Vô',
];

const PAGE_SIZE = 12;

interface TechniqueLibrarySectionProps {
  player: PlayerState;
  world: WorldState;
  onSwitchTechnique: (techId: string) => void;
  onToggleSecondaryTechnique?: (techId: string) => void;
  onSetSecretArt?: (techId: string | null) => void;
  onApplyTechniqueTalentMod?: (techId: string) => void;
  onFuseTechnique?: (recipeId: string, autoEquip?: boolean) => void;
  onInspectTechnique: (tech: TechniqueDef) => void;
  onInspectItem: (itemId: string) => void;
  compareIds: string[];
  onToggleCompare: (techId: string) => void;
  onSetComparePair: (ids: string[]) => void;
}

export const TechniqueLibrarySection: React.FC<TechniqueLibrarySectionProps> = ({
  player,
  world,
  onSwitchTechnique,
  onToggleSecondaryTechnique,
  onSetSecretArt,
  onApplyTechniqueTalentMod,
  onFuseTechnique,
  onInspectTechnique,
  onInspectItem,
  compareIds,
  onToggleCompare,
  onSetComparePair,
}) => {
  const [mode, setMode] = useState<TechWorkspaceMode>('library');
  const [search, setSearch] = useState('');
  const [elementFilter, setElementFilter] = useState<'all' | ElementType>('all');
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [compFilter, setCompFilter] = useState<CompFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [confirmFusion, setConfirmFusion] = useState<TechniqueFusionEligibility | null>(null);
  const [autoEquipAfterFusion, setAutoEquipAfterFusion] = useState(true);

  const inSeclusion = Boolean(player.seclusion?.active);
  const currentLoc = LOCATION_MAP[world.locationId];
  const activeTech = TECHNIQUE_MAP[player.activeTechniqueId];
  const activeTechAff = useMemo(
    () => (activeTech ? getTechniqueCultivationMultiplier(player, activeTech) : null),
    [player, activeTech]
  );

  const knownTechniques = useMemo(() => {
    const ids = Array.from(
      new Set([
        player.activeTechniqueId,
        ...(player.secondaryTechniqueIds ?? []),
        ...(player.activeSecretArtId ? [player.activeSecretArtId] : []),
        ...(player.knownTechniqueIds ?? []),
      ])
    ).filter(Boolean);
    return ids.map((id) => TECHNIQUE_MAP[id]).filter((t): t is TechniqueDef => Boolean(t));
  }, [player]);

  const fusionStatuses = useMemo(() => listTechniqueFusionStatuses(player), [player]);
  const readyFusionCount = useMemo(
    () => fusionStatuses.filter((f) => f.canFuse).length,
    [fusionStatuses]
  );

  const filteredTechniques = useMemo(() => {
    const q = search.trim().toLowerCase();
    return knownTechniques.filter((t) => {
      if (q && !t.name.toLowerCase().includes(q) && !t.description.toLowerCase().includes(q)) {
        return false;
      }
      if (elementFilter !== 'all') {
        const els = getTechniqueEffectiveElements(t);
        if (!els.includes(elementFilter) && t.element !== elementFilter) return false;
      }
      if (kindFilter !== 'all') {
        const kind = inferTechniqueKind(t);
        const tier = inferInheritanceTier(t);
        if (kindFilter === 'high_tier') {
          if (tier === 'nhap_mon' || tier === 'tinh_anh') return false;
        } else if (kind !== kindFilter) {
          return false;
        }
      }
      if (compFilter !== 'all') {
        const comp = getTechniqueComprehensionStatus(player, t);
        if (comp.level !== compFilter) return false;
      }
      if (statusFilter !== 'all') {
        const isMain = player.activeTechniqueId === t.id;
        const isSec = (player.secondaryTechniqueIds ?? []).includes(t.id);
        const isSecret = player.activeSecretArtId === t.id;
        if (statusFilter === 'equipped' && !isMain && !isSec && !isSecret) return false;
        if (statusFilter === 'compatible') {
          const aff = getTechniqueCultivationMultiplier(player, t);
          if (aff.relation !== 'same' && aff.relation !== 'generating') return false;
        }
        if (statusFilter === 'fusion_branch' && !t.fusionEligible && !t.isFusedTechnique) {
          return false;
        }
      }
      return true;
    });
  }, [knownTechniques, search, elementFilter, kindFilter, compFilter, statusFilter, player]);

  const pagedTechniques = useMemo(
    () => filteredTechniques.slice(0, visibleCount),
    [filteredTechniques, visibleCount]
  );

  // Compare selection fallback: default to active + first other technique if user opens Compare directly
  const resolvedComparePair = useMemo(() => {
    const valid = compareIds.filter((id) => Boolean(TECHNIQUE_MAP[id]));
    if (valid.length >= 2) return valid.slice(0, 2);
    const first = valid[0] ?? player.activeTechniqueId;
    const second =
      valid[1] ??
      knownTechniques.find((t) => t.id !== first)?.id ??
      first;
    return [first, second];
  }, [compareIds, player.activeTechniqueId, knownTechniques]);

  const compareTechA = TECHNIQUE_MAP[resolvedComparePair[0]] ?? null;
  const compareTechB = TECHNIQUE_MAP[resolvedComparePair[1]] ?? null;

  return (
    <section className="surface-panel rounded-xl p-3.5 sm:p-5 space-y-4">
      {/* Header & Workspace Switch */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#d4a853]">
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>Công pháp &amp; Truyền thừa</span>
          </div>
          <div className="mt-0.5 text-xs text-[#9aa6b2] font-tabular">
            Đã học {knownTechniques.length} công pháp · 1 chủ tu · tối đa 2 phụ tu · 1 bí thuật
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#2e3b46] bg-[#0c0f12] p-1">
          <button
            type="button"
            onClick={() => setMode('library')}
            className={`min-h-[44px] rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'library'
                ? 'bg-[#202b34] text-[#f2d99b]'
                : 'text-[#9aa6b2] hover:text-[#ede4d3]'
            }`}
          >
            Thư viện ({knownTechniques.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('compare')}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'compare'
                ? 'bg-[#202b34] text-[#7ee3c7]'
                : 'text-[#9aa6b2] hover:text-[#ede4d3]'
            }`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
            <span>So sánh ({compareIds.length}/2)</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('fusion')}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'fusion'
                ? 'bg-[#251e14] text-[#fbbf24]'
                : 'text-[#9aa6b2] hover:text-[#ede4d3]'
            }`}
          >
            <Layers className="h-3.5 w-3.5 shrink-0" />
            <span>Dung hợp{readyFusionCount > 0 ? ` (${readyFusionCount})` : ''}</span>
          </button>
        </div>
      </div>

      {/* MODE 1: LIBRARY */}
      {mode === 'library' && (
        <div className="space-y-3">
          {/* Search + Dropdown Filters */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9aa6b2]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="Tìm tên hoặc mô tả công pháp..."
                className="min-h-[44px] w-full rounded-lg border border-[#2e3b46] bg-[#0c0f12] pr-3 pl-9 text-xs text-[#ede4d3] placeholder:text-[#6d7985] focus:border-[#d4a853] focus:outline-none"
              />
            </div>

            <select
              aria-label="Lọc theo thuộc tính"
              value={elementFilter}
              onChange={(e) => {
                setElementFilter(e.target.value as 'all' | ElementType);
                setVisibleCount(PAGE_SIZE);
              }}
              className="min-h-[44px] w-full rounded-lg border border-[#2e3b46] bg-[#0c0f12] px-2.5 text-xs text-[#ede4d3] focus:border-[#d4a853] focus:outline-none"
            >
              <option value="all">Mọi thuộc tính</option>
              {ELEMENT_FILTERS.filter((e) => e !== 'all').map((el) => (
                <option key={el} value={el}>
                  Hệ {el}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo loại công pháp"
              value={kindFilter}
              onChange={(e) => {
                setKindFilter(e.target.value as KindFilter);
                setVisibleCount(PAGE_SIZE);
              }}
              className="min-h-[44px] w-full rounded-lg border border-[#2e3b46] bg-[#0c0f12] px-2.5 text-xs text-[#ede4d3] focus:border-[#d4a853] focus:outline-none"
            >
              <option value="all">Mọi loại &amp; truyền thừa</option>
              <option value="cultivation">Công pháp tu luyện</option>
              <option value="combat">Công pháp chiến đấu</option>
              <option value="secret_art">Bí thuật</option>
              <option value="high_tier">Truyền thừa Hậu thiên (Kim Đan+)</option>
            </select>

            <select
              aria-label="Lọc theo lĩnh ngộ"
              value={compFilter}
              onChange={(e) => {
                setCompFilter(e.target.value as CompFilter);
                setVisibleCount(PAGE_SIZE);
              }}
              className="min-h-[44px] w-full rounded-lg border border-[#2e3b46] bg-[#0c0f12] px-2.5 text-xs text-[#ede4d3] focus:border-[#d4a853] focus:outline-none"
            >
              <option value="all">Mọi tầng lĩnh ngộ</option>
              <option value="nhap_mon">Nhập Môn</option>
              <option value="tieu_thanh">Tiểu Thành</option>
              <option value="dai_thanh">Đại Thành</option>
              <option value="vien_man">Viên Mãn</option>
            </select>
          </div>

          {/* Interactive quick status filter tabs */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'equipped', label: 'Đang trang bị' },
                { id: 'compatible', label: 'Hợp linh căn' },
                { id: 'fusion_branch', label: 'Nhánh dung hợp' },
              ] as const
            ).map((sf) => (
              <button
                key={sf.id}
                type="button"
                onClick={() => {
                  setStatusFilter(sf.id);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`min-h-[38px] rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === sf.id
                    ? 'border-[#d4a853]/70 bg-[#251e14] text-[#f2d99b]'
                    : 'border-[#2e3b46] bg-[#0c0f12] text-[#9aa6b2] hover:text-[#ede4d3]'
                }`}
              >
                {sf.label}
              </button>
            ))}
          </div>

          {/* Cards */}
          {pagedTechniques.length === 0 ? (
            <div className="rounded-xl border border-[#2e3b46] bg-[#0c0f12]/70 px-4 py-8 text-center text-xs text-[#9aa6b2]">
              Không có công pháp nào khớp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="space-y-3">
              {pagedTechniques.map((t) => {
                const grade = resolveGradeInfo({ gradeTier: t.gradeTier, rarity: t.rarity });
                const techBadge = getItemGradeQualityBadge({
                  grade: t.grade,
                  quality: t.quality,
                  rarity: t.rarity,
                  minRealm: t.minRealm,
                });
                const isMain = player.activeTechniqueId === t.id;
                const isSec = (player.secondaryTechniqueIds ?? []).includes(t.id);
                const isSecret = player.activeSecretArtId === t.id;
                const mainCheck = !isMain ? canEquipTechnique(player, t, 'primary') : null;
                const secCheck = !isMain && !isSec ? canEquipTechnique(player, t, 'secondary') : null;
                const secretCheck =
                  !isMain && !isSecret && t.role === 'bi_thuat'
                    ? canEquipTechnique(player, t, 'secret_art')
                    : null;
                const info = getTechniqueFullInfo(t, player);
                const aff = getTechniqueCultivationMultiplier(player, t);
                const locAff = currentLoc ? getLocationAffinityBreakdown(currentLoc, t, player) : null;
                const tier = inferInheritanceTier(t);
                const kind = inferTechniqueKind(t);
                const maxR = inferMaxCultivationRealmIndex(t);
                const els = getTechniqueEffectiveElements(t);
                const isCompared = compareIds.includes(t.id);
                const cultDelta =
                  activeTechAff && !isMain ? Number((aff.finalMultiplier - activeTechAff.finalMultiplier).toFixed(2)) : 0;
                const reformRule = TECHNIQUE_TALENT_MOD_MAP[t.id];
                const canReform =
                  Boolean(reformRule) &&
                  Boolean(onApplyTechniqueTalentMod) &&
                  player.realmIndex >= (reformRule?.reqRealm ?? 99) &&
                  !inSeclusion;

                return (
                  <article
                    key={t.id}
                    className={`rounded-xl border p-3.5 text-xs space-y-2.5 ${
                      isMain
                        ? 'border-[#d4a853]/70 bg-[#1e1810]'
                        : isSec || isSecret
                          ? 'border-[#2da687]/60 bg-[#10201c]'
                          : 'border-[#2e3b46] bg-[#0f1419]'
                    }`}
                  >
                    {/* Title + unboxed clean metadata */}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="font-display text-base font-bold text-[#f4ecdd] break-words">
                          {t.name}
                        </h4>
                        <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-semibold">
                          {isMain && <span className="text-[#f2d99b]">Chủ tu</span>}
                          {isSec && <span className="text-[#4fd1b0]">Phụ tu</span>}
                          {isSecret && <span className="text-[#cbb6ff]">Bí thuật</span>}
                          {t.isFusedTechnique && <span className="text-[#fbbf24]">Dung hợp</span>}
                          {t.fusionEligible && !t.isFusedTechnique && (
                            <span className="text-[#7ee3c7]">Nhánh dung hợp</span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#c8ba9f] font-tabular">
                        <span className="font-semibold" style={{ color: grade.color }}>
                          {techBadge}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Hệ {els.join('/')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{TECHNIQUE_KIND_LABEL[kind]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#f2d99b]">{INHERITANCE_TIER_META[tier].label}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#7ee3c7]">
                          {REALMS[t.minRealm ?? 0]?.shortName} → {REALMS[maxR]?.shortName ?? `CG ${maxR}`}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] leading-relaxed text-[#9aa6b2]">{t.description}</p>

                    {/* Affinity & Location Summary */}
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-tabular">
                      <span className="text-[#c8ba9f]">
                        Gốc ×{aff.baseCultivationMultiplier.toFixed(2)} × Linh căn ×{aff.elementalAffinityMultiplier.toFixed(2)} ={' '}
                        <strong className={aff.relation === 'conflicting' ? 'text-[#df6464]' : 'text-[#4fd1b0]'}>
                          ×{aff.finalMultiplier.toFixed(2)}
                        </strong>{' '}
                        ({aff.relationLabel})
                      </span>
                      {locAff && (
                        <span className="text-[#9aa6b2]">
                          Địa điểm hiện tại:{' '}
                          <strong className={locAff.multiplier < 0.95 ? 'text-[#df6464]' : 'text-[#7ee3c7]'}>
                            ×{locAff.multiplier.toFixed(2)}
                          </strong>
                        </span>
                      )}
                      {!isMain && activeTechAff && cultDelta !== 0 && (
                        <span className={cultDelta > 0 ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>
                          So với chủ tu: {cultDelta > 0 ? `+${cultDelta.toFixed(2)}` : cultDelta.toFixed(2)}
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-[#9aa6b2]">
                      {info.combatNote}
                      {info.utilityNote ? ` · ${info.utilityNote}` : ''}
                    </div>

                    {/* 4-tier Comprehension Progress Bar */}
                    <div className="rounded-lg border border-[#24303a] bg-[#0c0f12]/70 p-2.5">
                      <ComprehensionProgressBar player={player} tech={t} currentDay={world.day} />
                    </div>

                    {mainCheck && !mainCheck.ok && mainCheck.reason && (
                      <div className="text-[11px] text-[#e59a54]">{mainCheck.reason}</div>
                    )}

                    {reformRule && (
                      <div className="rounded-lg border border-[#a87f31]/40 bg-[#1a1510] px-2.5 py-2 text-[11px] text-[#f2d99b]">
                        Pháp môn cải tạo: {reformRule.note} (Cần {REALMS[reformRule.reqRealm]?.shortName}, {reformRule.stoneCost} LT, {reformRule.requiredDays} ngày).{' '}
                        <span className="text-[#c8ba9f]">{reformRule.sideEffectNote}</span>
                      </div>
                    )}

                    {/* Mobile-friendly action bar (>= 44px touch targets) */}
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onInspectTechnique(t)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#3a4a57] bg-[#161e24] px-3 text-xs font-semibold text-[#ede4d3] hover:border-[#d4a853]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Chi tiết</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleCompare(t.id)}
                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                          isCompared
                            ? 'border-[#4fd1b0] bg-[#144d3e]/40 text-[#7ee3c7]'
                            : 'border-[#3a4a57] bg-[#161e24] text-[#c8ba9f] hover:border-[#4fd1b0]'
                        }`}
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                        <span>{isCompared ? 'Đã chọn so sánh' : 'So sánh'}</span>
                      </button>

                      {!isMain && t.role !== 'bi_thuat' && (
                        <button
                          type="button"
                          disabled={inSeclusion || Boolean(mainCheck && !mainCheck.ok)}
                          title={mainCheck?.reason ?? undefined}
                          onClick={() => onSwitchTechnique(t.id)}
                          className="min-h-[44px] rounded-lg border border-[#d4a853]/70 bg-[#251e14] px-3.5 text-xs font-semibold text-[#f2d99b] hover:bg-[#33291b] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Đặt Chủ tu
                        </button>
                      )}

                      {onToggleSecondaryTechnique && !isMain && t.role !== 'bi_thuat' && (
                        <button
                          type="button"
                          disabled={inSeclusion || (!isSec && Boolean(secCheck && !secCheck.ok))}
                          title={!isSec ? secCheck?.reason ?? undefined : undefined}
                          onClick={() => onToggleSecondaryTechnique(t.id)}
                          className="min-h-[44px] rounded-lg border border-[#2da687]/70 bg-[#122e27] px-3.5 text-xs font-semibold text-[#7ee3c7] hover:bg-[#173d34] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {isSec ? 'Gỡ phụ tu' : 'Phụ tu'}
                        </button>
                      )}

                      {onSetSecretArt && !isMain && t.role === 'bi_thuat' && (
                        <button
                          type="button"
                          disabled={inSeclusion || (!isSecret && Boolean(secretCheck && !secretCheck.ok))}
                          title={!isSecret ? secretCheck?.reason ?? undefined : undefined}
                          onClick={() => onSetSecretArt(isSecret ? null : t.id)}
                          className="min-h-[44px] rounded-lg border border-[#8a6ad6]/70 bg-[#1f1933] px-3.5 text-xs font-semibold text-[#cbb6ff] hover:bg-[#2b2247] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {isSecret ? 'Gỡ bí thuật' : 'Trang bị bí thuật'}
                        </button>
                      )}

                      {reformRule && onApplyTechniqueTalentMod && (
                        <button
                          type="button"
                          disabled={!canReform}
                          onClick={() => onApplyTechniqueTalentMod(t.id)}
                          className="min-h-[44px] rounded-lg border border-[#f2d99b]/70 bg-[#2a2013] px-3.5 text-xs font-semibold text-[#f2d99b] hover:bg-[#3a2c1a] disabled:opacity-40"
                        >
                          Cải tạo thiên phú
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {filteredTechniques.length > visibleCount && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="min-h-[44px] rounded-lg border border-[#3a4a57] bg-[#161e24] px-5 text-xs font-semibold text-[#f2d99b] hover:border-[#d4a853]"
              >
                Xem thêm ({filteredTechniques.length - visibleCount} công pháp nữa)
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: COMPARE 2 TECHNIQUES */}
      {mode === 'compare' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-[#9aa6b2]">Công pháp 1</label>
              <select
                value={compareTechA?.id ?? ''}
                onChange={(e) => onSetComparePair([e.target.value, compareTechB?.id ?? e.target.value])}
                className="min-h-[44px] w-full rounded-lg border border-[#2e3b46] bg-[#0c0f12] px-3 text-xs text-[#ede4d3]"
              >
                {knownTechniques.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (Hệ {t.element})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#9aa6b2]">Công pháp 2</label>
              <select
                value={compareTechB?.id ?? ''}
                onChange={(e) => onSetComparePair([compareTechA?.id ?? e.target.value, e.target.value])}
                className="min-h-[44px] w-full rounded-lg border border-[#2e3b46] bg-[#0c0f12] px-3 text-xs text-[#ede4d3]"
              >
                {knownTechniques.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (Hệ {t.element})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {compareTechA && compareTechB && (() => {
            const items = [compareTechA, compareTechB].map((t) => {
              const aff = getTechniqueCultivationMultiplier(player, t);
              const locAff = currentLoc ? getLocationAffinityBreakdown(currentLoc, t, player) : null;
              const comp = getTechniqueComprehensionStatus(player, t);
              const combinedCult = Number(
                (aff.finalMultiplier * (1 + comp.cultivationBonusPct / 100) * (locAff?.multiplier ?? 1)).toFixed(2)
              );
              const maxR = inferMaxCultivationRealmIndex(t);
              const tier = inferInheritanceTier(t);
              const kind = inferTechniqueKind(t);
              return { t, aff, locAff, comp, combinedCult, maxR, tier, kind };
            });
            const [a, b] = items;
            const speedWinner =
              Math.abs(a.combinedCult - b.combinedCult) < 0.01
                ? 'Tốc độ tu luyện tương đương'
                : a.combinedCult > b.combinedCult
                  ? `${a.t.name} nhanh hơn tại đây (×${a.combinedCult.toFixed(2)} vs ×${b.combinedCult.toFixed(2)})`
                  : `${b.t.name} nhanh hơn tại đây (×${b.combinedCult.toFixed(2)} vs ×${a.combinedCult.toFixed(2)})`;

            return (
              <>
                <div className="rounded-xl border border-[#2da687]/45 bg-[#10211d]/75 p-3 font-tabular">
                  <div className="font-semibold text-[#7ee3c7]">Kết luận đối chiếu nhanh</div>
                  <div className="mt-1 text-[#ede4d3]">{speedWinner}</div>
                  <div className="mt-0.5 text-[11px] text-[#9aa6b2]">
                    Trần cảnh giới: {a.t.name} ({REALMS[a.maxR]?.shortName}) · {b.t.name} ({REALMS[b.maxR]?.shortName})
                  </div>
                </div>

                {/* Mobile vertical stack, Desktop 2 columns */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {items.map((item, idx) => (
                    <div
                      key={`${item.t.id}-${idx}`}
                      className="rounded-xl border border-[#2e3b46] bg-[#0c0f12]/80 p-3.5 space-y-2.5 font-tabular"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-display text-base font-bold text-[#f4ecdd]">{item.t.name}</h4>
                        <button
                          type="button"
                          onClick={() => onInspectTechnique(item.t)}
                          className="min-h-[36px] shrink-0 text-[11px] font-semibold text-[#4fd1b0] hover:underline"
                        >
                          Xem chi tiết
                        </button>
                      </div>

                      <div className="space-y-1.5 text-[11px]">
                        <div className="flex justify-between border-b border-[#24303a] pb-1">
                          <span className="text-[#9aa6b2]">Phân loại &amp; Truyền thừa</span>
                          <span className="text-[#f2d99b]">
                            {TECHNIQUE_KIND_LABEL[item.kind]} · {INHERITANCE_TIER_META[item.tier].label}
                          </span>
                        </div>
                        <div className="flex justify-between border-b border-[#24303a] pb-1">
                          <span className="text-[#9aa6b2]">Thuộc tính hỗ trợ</span>
                          <span className="text-[#ede4d3]">{item.aff.supportedElements.join(' · ')}</span>
                        </div>
                        <div className="flex justify-between border-b border-[#24303a] pb-1">
                          <span className="text-[#9aa6b2]">Trần cảnh giới</span>
                          <span className="text-[#4fd1b0]">{REALMS[item.maxR]?.name}</span>
                        </div>
                        <div className="flex justify-between border-b border-[#24303a] pb-1">
                          <span className="text-[#9aa6b2]">Gốc × Linh căn</span>
                          <span className="text-[#ede4d3]">
                            ×{item.aff.baseCultivationMultiplier.toFixed(2)} × ×{item.aff.elementalAffinityMultiplier.toFixed(2)} = ×{item.aff.finalMultiplier.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between border-b border-[#24303a] pb-1">
                          <span className="text-[#9aa6b2]">Lĩnh ngộ hiện tại</span>
                          <span style={{ color: item.comp.color }}>
                            {item.comp.label} (+{item.kind === 'cultivation' ? item.comp.cultivationBonusPct : item.comp.combatEffectivenessPct}%)
                          </span>
                        </div>
                        {item.locAff && (
                          <div className="flex justify-between border-b border-[#24303a] pb-1">
                            <span className="text-[#9aa6b2]">Tại {currentLoc?.name}</span>
                            <span className="text-[#7ee3c7]">×{item.locAff.multiplier.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between pt-0.5 text-xs">
                          <span className="font-semibold text-[#c8ba9f]">Tổng hệ số tại đây</span>
                          <span className="font-bold text-[#4fd1b0]">×{item.combinedCult.toFixed(2)}</span>
                        </div>
                        <div className="text-[#9aa6b2]">
                          Công +{item.t.atkBonus} · Thủ +{item.t.defBonus} · MP +{item.t.mpBonus}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* MODE 3: TECHNIQUE FUSION (DUNG HỢP CÔNG PHÁP) */}
      {mode === 'fusion' && (
        <div className="space-y-3 text-xs">
          <div className="rounded-xl border border-[#a87f31]/45 bg-[#1b1610] p-3 text-[11px] text-[#c8ba9f]">
            Khi toàn bộ công pháp nhánh trong cùng truyền thừa đạt tầng <strong className="text-[#fbbf24]">Viên Mãn (300 XP)</strong> và chuẩn bị đủ linh vật xúc tác, đạo hữu có thể dung hợp thành công pháp đa thuộc tính cấp cao. Mọi công pháp nhánh và kỹ năng trước đó vẫn được bảo toàn nguyên vẹn.
          </div>

          <div className="space-y-3">
            {fusionStatuses.map((status) => {
              const resultTech = TECHNIQUE_MAP[status.recipe.resultTechniqueId];
              const resultEls = resultTech ? getTechniqueEffectiveElements(resultTech) : [];
              const resultAff = resultTech ? getTechniqueCultivationMultiplier(player, resultTech) : null;
              const resultMaxR = resultTech ? inferMaxCultivationRealmIndex(resultTech) : 9;
              return (
                <article
                  key={status.recipe.id}
                  className={`rounded-xl border p-3.5 space-y-3 ${
                    status.alreadyCompleted
                      ? 'border-[#4fd1b0]/55 bg-[#0f201c]'
                      : status.canFuse
                        ? 'border-[#d4a853] bg-[#211a11]'
                        : 'border-[#2e3b46] bg-[#0f1419]'
                  }`}
                >
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2">
                        <h4 className="font-display text-base font-bold text-[#f4ecdd]">
                          {status.resultName}
                        </h4>
                        {status.alreadyCompleted && (
                          <span className="text-[11px] font-semibold text-[#4fd1b0]">· Đã dung hợp</span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#c8ba9f] font-tabular">
                        Thuộc tính: {resultEls.join(' · ')}
                        {resultTech ? ` · Trần ${REALMS[resultMaxR]?.shortName}` : ''}
                        {resultAff ? ` · Hợp linh căn ×${resultAff.finalMultiplier.toFixed(2)}` : ''}
                      </div>
                    </div>
                    <div className="text-[11px] text-[#f2d99b] font-tabular">
                      Yêu cầu: {status.minRealmName} · {status.recipe.stoneCost.toLocaleString('vi-VN')} LT
                    </div>
                  </div>

                  <p className="text-[11px] leading-relaxed text-[#9aa6b2]">
                    {status.recipe.description}
                  </p>

                  {/* Component branches */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-[#c8ba9f]">
                      Công pháp nhánh cần Viên Mãn ({status.components.filter((c) => c.isVienMan).length}/{status.components.length}):
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {status.components.map((comp) => (
                        <div
                          key={comp.techniqueId}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-[11px] font-tabular ${
                            comp.isVienMan
                              ? 'border-[#2da687]/55 bg-[#10211d]'
                              : comp.learned
                                ? 'border-[#a87f31]/45 bg-[#191510]'
                                : 'border-[#2e3b46] bg-[#0c0f12]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium text-[#ede4d3]">{comp.name}</div>
                            <div className="text-[10px] text-[#9aa6b2]">
                              {comp.learned
                                ? `${comp.comprehensionLabel} (${Math.floor(comp.comprehensionXp)}/300 XP)`
                                : 'Chưa học'}
                            </div>
                          </div>
                          {comp.isVienMan ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4fd1b0]" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 shrink-0 text-[#9aa6b2]" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Catalyst items */}
                  {status.items.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#c8ba9f]">Linh vật xúc tác:</div>
                      <div className="flex flex-wrap gap-2">
                        {status.items.map((it) => (
                          <button
                            key={it.itemId}
                            type="button"
                            onClick={() => onInspectItem(it.itemId)}
                            className={`min-h-[38px] rounded-lg border px-2.5 text-[11px] font-tabular transition-colors ${
                              it.ok
                                ? 'border-[#2da687]/55 bg-[#10211d] text-[#7ee3c7]'
                                : 'border-[#752727]/60 bg-[#231414] text-[#f2b8b8]'
                            }`}
                          >
                            {it.name}: {it.ownedQty}/{it.requiredQty}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {!status.alreadyCompleted && status.missingReasons.length > 0 && (
                    <div className="rounded-lg border border-[#3a4a57]/70 bg-[#0c0f12]/70 px-3 py-2 text-[11px] text-[#e59a54]">
                      Chưa đủ điều kiện: {status.missingReasons[0]}
                    </div>
                  )}

                  {!status.alreadyCompleted && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={!status.canFuse || inSeclusion || !onFuseTechnique}
                        onClick={() => setConfirmFusion(status)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#d4a853] px-4 text-xs font-bold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Sparkles className="h-4 w-4" />
                        <span>Dung hợp thành {status.resultName}</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Confirmation Modal for Technique Fusion */}
      {confirmFusion && (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setConfirmFusion(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận dung hợp công pháp"
        >
          <div
            className="animate-modal-in flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#d4a853]/70 bg-[#12161b] text-[#ede4d3] shadow-2xl sm:max-w-lg sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[#2e3b46] px-4 py-3.5 sm:px-5">
              <h3 className="font-display text-lg font-bold text-[#f2d99b]">
                Xác nhận Dung hợp Công pháp
              </h3>
              <button
                type="button"
                onClick={() => setConfirmFusion(null)}
                aria-label="Đóng"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#3a4a57] text-[#c8ba9f]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-xs sm:px-5">
              <div className="rounded-xl border border-[#2da687]/45 bg-[#10211d]/75 p-3 space-y-1">
                <div className="font-semibold text-[#7ee3c7]">Thành quả dung hợp</div>
                <div className="font-display text-base font-bold text-[#f4ecdd]">
                  {confirmFusion.resultName}
                </div>
                <div className="text-[11px] text-[#c8ba9f]">
                  Hệ:{' '}
                  {(() => {
                    const rt = TECHNIQUE_MAP[confirmFusion.recipe.resultTechniqueId];
                    return rt ? getTechniqueEffectiveElements(rt).join(' · ') : 'Đa thuộc tính';
                  })()}
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl border border-[#2e3b46] bg-[#0c0f12] p-3 font-tabular">
                <div className="font-semibold text-[#ede4d3]">Tiêu hao khi dung hợp:</div>
                <div className="text-[#f2d99b]">
                  · {confirmFusion.recipe.stoneCost.toLocaleString('vi-VN')} Linh thạch
                </div>
                {confirmFusion.items.map((it) => (
                  <div key={it.itemId} className="text-[#c8ba9f]">
                    · {it.name} ×{it.requiredQty}
                  </div>
                ))}
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-[#a87f31]/40 bg-[#1b1610] p-3 text-[11px] text-[#c8ba9f]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#f2d99b]" />
                <span>
                  Toàn bộ công pháp nhánh, tiến độ lĩnh ngộ và kỹ năng đã học trước đó sẽ được bảo toàn hoàn toàn.
                </span>
              </div>

              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border border-[#2e3b46] bg-[#0c0f12] px-3 py-2">
                <input
                  type="checkbox"
                  checked={autoEquipAfterFusion}
                  onChange={(e) => setAutoEquipAfterFusion(e.target.checked)}
                  className="h-4 w-4 accent-[#d4a853]"
                />
                <span className="text-xs text-[#ede4d3]">
                  Tự động chọn làm Công pháp Chủ tu sau khi dung hợp thành công
                </span>
              </label>
            </div>

            <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-[#2e3b46] bg-[#161e24] px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={() => setConfirmFusion(null)}
                className="min-h-[44px] rounded-lg border border-[#3a4a57] px-4 text-xs font-semibold text-[#c8ba9f]"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => {
                  onFuseTechnique?.(confirmFusion.recipe.id, autoEquipAfterFusion);
                  setConfirmFusion(null);
                }}
                className="min-h-[44px] rounded-lg bg-[#d4a853] px-5 text-xs font-bold text-[#0c0b09] hover:bg-[#e8c474]"
              >
                Xác nhận Dung hợp
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

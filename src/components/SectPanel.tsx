import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  Compass,
  Flag,
  Gift,
  Heart,
  Info,
  LogOut,
  MapPin,
  Scale,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trash2,
} from 'lucide-react';
import {
  ALL_ITEMS,
  ITEM_MAP,
  LOCATION_MAP,
  NON_SECT_FACTIONS,
  REALMS,
  SECT_MAP,
  SECTS,
  TECHNIQUE_MAP,
  WORLD_CONTINENTS,
  WORLD_CONTINENT_MAP,
  WORLD_REGION_MAP,
  getFullRealmName,
} from '../data/gameData';
import { getExpandedSectShopEntries } from '../data/shopCatalogData';
import { canPurchaseItemByRealm, resolveGradeInfo } from '../data/tierSystem';
import {
  getRequiredSectRankForTreasuryItem,
  isItemSectExclusive,
} from '../data/wcbr/worldCultivationBalanceData';
import {
  INHERITANCE_TIER_META,
  getTechniqueCultivationMultiplier,
  inferInheritanceTier,
  inferMaxCultivationRealmIndex,
} from '../engine/techniqueAffinity';
import {
  DISCIPLE_GUIDE_COOLDOWN_DAYS,
  WAR_MEDIATE_COOLDOWN_DAYS,
  WAR_MEDIATE_COST,
  createInitialFactions,
  getDiscipleTaskMeta,
} from '../engine/livingWorld';
import {
  canJoinSect,
  formatDate,
  getLeaveSectPreview,
} from '../engine/simulation';
import type { DiscipleTask, PlayerState, QuestState, SectDef, WorldState } from '../types/game';
import { ItemDetailModal } from './ItemDetailModal';

interface Props {
  player: PlayerState;
  world?: WorldState;
  quests?: QuestState[];
  focusSubTab?: 'sect' | 'non_sect' | 'disciples' | 'factions' | 'wars' | null;
  onJoinSect: (sectId: string) => void;
  onLeaveSect?: (mode: 'peaceful' | 'defection') => void;
  onSectMission: () => void;
  onPromoteSect: () => void;
  onBuySectItem: (itemId: string) => void;
  onNavigateToLocation?: (locationId: string) => void;
  onChangeDiscipleTask: (uid: string, task: DiscipleTask) => void;
  onCareDisciple?: (uid: string, action: 'gift' | 'guide' | 'heal') => void;
  onDismissDisciple?: (uid: string) => void;
  onInteractFaction?: (
    factionId: string,
    action: 'donate' | 'befriend' | 'provoke' | 'ally' | 'break_ally'
  ) => void;
  onParticipateWar?: (
    warId: string,
    sideFactionId: string,
    mode: 'skirmish' | 'supply' | 'mediate'
  ) => void;
  // Kept optional for backwards call-site compatibility; Stage 13 UI is not exposed in Stage 11.3
  onFoundFaction?: (name: string) => void;
  onRecruitDisciple?: () => void;
  onUpgradeFaction?: () => void;
  onDeclareWar?: (attackerId: string, defenderId: string, cause: string) => void;
}

const ALL_TASKS: DiscipleTask[] = [
  'tu_luyen',
  'thu_thap',
  'luyen_dan',
  'luyen_khi',
  'tuan_tra',
  'tham_hiem',
  'ho_dong_phu',
];

const TIER_LABEL: Record<string, string> = {
  dai_tong: 'Đại tông môn',
  trung_tong: 'Trung tông môn',
  tieu_tong: 'Tiểu tông môn',
};

const STATUS_LABEL: Record<string, string> = {
  hung_thinh: 'Hưng thịnh',
  on_dinh: 'Ổn định',
  suy_yeu: 'Suy yếu',
  chien_tranh: 'Đang chiến sự',
  an_cu: 'Ẩn cư tĩnh tu',
};

const NON_SECT_KIND_LABEL: Record<'thanh_chu_phu' | 'gia_toc' | 'thuong_hoi', string> = {
  thanh_chu_phu: 'Thành Chủ Phủ',
  gia_toc: 'Thế Gia / Gia Tộc',
  thuong_hoi: 'Thương Hội',
};

type PanelTabId = 'sect' | 'non_sect' | 'factions' | 'disciples';

function mapFocusTab(tab: Props['focusSubTab']): PanelTabId {
  if (tab === 'non_sect') return 'non_sect';
  if (tab === 'factions' || tab === 'wars') return 'factions';
  if (tab === 'disciples') return 'disciples';
  return 'sect';
}

export const SectPanel: React.FC<Props> = ({
  player,
  world,
  quests = [],
  focusSubTab = null,
  onJoinSect,
  onLeaveSect,
  onSectMission,
  onPromoteSect,
  onBuySectItem,
  onNavigateToLocation,
  onChangeDiscipleTask,
  onCareDisciple,
  onDismissDisciple,
  onInteractFaction,
  onParticipateWar,
}) => {
  const effectiveWorld: WorldState = world ?? ({ day: 1, locationId: 'loc_dl_binh_an_thon' } as WorldState);
  const [subTab, setSubTab] = useState<PanelTabId>(() => mapFocusTab(focusSubTab));
  const [sectContinentFilter, setSectContinentFilter] = useState<string>('all');
  const [sectTierFilter, setSectTierFilter] = useState<string>('all');
  const [sectAlignmentFilter, setSectAlignmentFilter] = useState<string>('all');
  const [onlyJoinableHere, setOnlyJoinableHere] = useState<boolean>(false);
  const [sectQuery, setSectQuery] = useState('');
  const [selectedSectId, setSelectedSectId] = useState<string>(() => player.sectId || 'thanh_van');
  const [compareIds, setCompareIds] = useState<string[]>(['thanh_van', 'sect_dl_d2_bach_thao']);
  const [showComparePanel, setShowComparePanel] = useState(false);

  const [nonSectKindFilter, setNonSectKindFilter] = useState<'all' | 'thanh_chu_phu' | 'gia_toc' | 'thuong_hoi'>('all');
  const [nonSectContinentFilter, setNonSectContinentFilter] = useState<string>('all');

  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveMode, setLeaveMode] = useState<'peaceful' | 'defection'>('peaceful');
  const [inspectItem, setInspectItem] = useState<{ itemId: string; priceLabel: string } | null>(null);

  React.useEffect(() => {
    if (focusSubTab) setSubTab(mapFocusTab(focusSubTab));
  }, [focusSubTab]);

  const mySect = player.sectId ? SECT_MAP[player.sectId] : null;
  const trueSects = useMemo(() => SECTS.filter((s) => !s.isNonSectFaction), []);
  const inSeclusion = Boolean(player.seclusion?.active);
  const hasLegacyPersonalFaction = Boolean(player.factionName || player.disciples.length > 0);

  const factionsMap =
    effectiveWorld.factions && Object.keys(effectiveWorld.factions).length > 0
      ? effectiveWorld.factions
      : createInitialFactions();
  const factionList = Object.values(factionsMap);
  const wars = effectiveWorld.wars ?? [];
  const activeWarsCount = wars.filter((w) => w.status === 'preparing' || w.status === 'active').length;

  const filteredSects = useMemo(() => {
    const q = sectQuery.trim().toLowerCase();
    return trueSects.filter((s) => {
      if (sectContinentFilter !== 'all' && s.continentId !== sectContinentFilter) return false;
      if (sectTierFilter !== 'all' && s.tier !== sectTierFilter) return false;
      if (sectAlignmentFilter !== 'all' && s.alignment !== sectAlignmentFilter) return false;
      if (onlyJoinableHere) {
        const chk = canJoinSect(player, s, effectiveWorld);
        if (!chk.atValidLocation) return false;
      }
      if (q) {
        const hqName = LOCATION_MAP[s.headquartersLocationId || s.locationId]?.name.toLowerCase() ?? '';
        const match =
          s.name.toLowerCase().includes(q) ||
          (s.archetype ?? '').toLowerCase().includes(q) ||
          (s.leaderName ?? '').toLowerCase().includes(q) ||
          hqName.includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [trueSects, sectContinentFilter, sectTierFilter, sectAlignmentFilter, onlyJoinableHere, sectQuery, player, effectiveWorld]);

  const selectedSect: SectDef = useMemo(() => {
    return SECT_MAP[selectedSectId] && !SECT_MAP[selectedSectId].isNonSectFaction
      ? SECT_MAP[selectedSectId]
      : filteredSects[0] ?? trueSects[0];
  }, [selectedSectId, filteredSects, trueSects]);

  const selectedJoinCheck = useMemo(
    () => canJoinSect(player, selectedSect, effectiveWorld),
    [player, selectedSect, effectiveWorld]
  );

  const leavePreview = useMemo(
    () => getLeaveSectPreview(player, effectiveWorld, quests, leaveMode),
    [player, effectiveWorld, quests, leaveMode]
  );

  const compareSects = useMemo(
    () => compareIds.map((id) => SECT_MAP[id]).filter((s): s is SectDef => Boolean(s && !s.isNonSectFaction)),
    [compareIds]
  );

  const filteredNonSects = useMemo(() => {
    return NON_SECT_FACTIONS.filter((f) => {
      if (nonSectKindFilter !== 'all' && f.kind !== nonSectKindFilter) return false;
      if (nonSectContinentFilter !== 'all' && f.continentId !== nonSectContinentFilter) return false;
      return true;
    });
  }, [nonSectKindFilter, nonSectContinentFilter]);

  const toggleCompare = (sectId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(sectId)) return prev.filter((id) => id !== sectId);
      if (prev.length >= 3) return [...prev.slice(1), sectId];
      return [...prev, sectId];
    });
  };

  const mySectDiscountPct = mySect
    ? Math.min(25, (mySect.benefitsDetail?.shopDiscountPct ?? 0) + player.sectRank * 2)
    : 0;
  const mySectAtHq = Boolean(
    mySect && effectiveWorld.locationId === (mySect.headquartersLocationId || mySect.locationId)
  );
  const mySectAtControlled = Boolean(
    mySect && !mySectAtHq && (mySect.controlledLocationIds ?? []).includes(effectiveWorld.locationId)
  );

  return (
    <div className="space-y-5">
      {/* Unified Stage 11.3 Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'sect' as const, label: `Tông môn (${trueSects.length})`, icon: <Shield className="h-3.5 w-3.5" /> },
            {
              id: 'non_sect' as const,
              label: `Thế lực phi tông môn (${NON_SECT_FACTIONS.length})`,
              icon: <Building2 className="h-3.5 w-3.5" />,
            },
            {
              id: 'factions' as const,
              label: activeWarsCount > 0 ? `Biến động & Chiến sự (${activeWarsCount})` : 'Biến động & Chiến sự',
              icon: <Flag className="h-3.5 w-3.5" />,
            },
            ...(hasLegacyPersonalFaction
              ? [{ id: 'disciples' as const, label: `Đệ tử di sản (${player.disciples.length})`, icon: <Sparkles className="h-3.5 w-3.5" /> }]
              : []),
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                subTab === t.id
                  ? 'bg-[#d4a853] text-[#0c0b09]'
                  : 'border border-[#574534] bg-[#181511] text-[#c8ba9f] hover:text-[#f2d99b]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {subTab === 'sect' && (
          <button
            type="button"
            onClick={() => setShowComparePanel((v) => !v)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              showComparePanel
                ? 'border-[#4fd1b0] bg-[#144d3e]/40 text-[#7ee3c7]'
                : 'border-[#574534] bg-[#181511] text-[#c8ba9f] hover:border-[#d4a853]'
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
            <span>So sánh tông môn ({compareSects.length}/3)</span>
          </button>
        )}
      </div>

      {/* =================================================================== */}
      {/* TAB 1: UNIFIED 75 SECTS & CURRENT SECT DASHBOARD                    */}
      {/* =================================================================== */}
      {subTab === 'sect' && (
        <div className="space-y-5">
          {/* Current Sect Status & Operations OR Unaffiliated Status Banner */}
          {mySect ? (
            <div className="surface-panel rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#574534]/40 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Shield className="h-4 w-4 text-[#4fd1b0]" />
                    <h2 className="font-display text-xl font-bold text-[#f4ecdd]">{mySect.name}</h2>
                    <span className="rounded border border-[#4fd1b0]/50 bg-[#144d3e]/35 px-2 py-0.5 text-[11px] font-semibold text-[#7ee3c7]">
                      {mySect.alignment}
                    </span>
                    {mySect.tier && (
                      <span className="rounded border border-[#d4a853]/50 bg-[#2a2115] px-2 py-0.5 text-[11px] font-semibold text-[#f2d99b]">
                        {TIER_LABEL[mySect.tier] ?? mySect.tier}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#f2d99b] font-tabular">
                    Thân phận: <strong>{mySect.ranks[player.sectRank]}</strong> · Cống hiến: <strong>{player.sectContrib}</strong>
                    {player.sectJoinedDay ? ` · Nhập môn ngày ${player.sectJoinedDay}` : ''}
                  </div>
                  <div className="text-xs text-[#c8ba9f]">{mySect.perks}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={inSeclusion}
                    onClick={onSectMission}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#d4a853] px-3.5 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Award className="h-3.5 w-3.5" />
                    <span>{inSeclusion ? 'Hãy xuất quan trước' : 'Nhiệm vụ tông môn (8 ngày)'}</span>
                  </button>
                  {(() => {
                    const nextRankIdx = player.sectRank + 1;
                    const isMaxRank = nextRankIdx >= mySect.ranks.length;
                    const reqRealm = !isMaxRank ? (mySect.rankReqRealms?.[nextRankIdx] ?? 0) : 0;
                    const reqContrib = !isMaxRank ? (mySect.rankReqContrib[nextRankIdx] ?? 0) : 0;
                    const canPromote = !isMaxRank && player.realmIndex >= reqRealm && player.sectContrib >= reqContrib;
                    const lockParts: string[] = [];
                    if (!isMaxRank && player.realmIndex < reqRealm) lockParts.push(REALMS[reqRealm]?.shortName ?? `CG ${reqRealm}`);
                    if (!isMaxRank && player.sectContrib < reqContrib) lockParts.push(`${reqContrib} CH`);
                    return (
                      <button
                        type="button"
                        onClick={onPromoteSect}
                        className={`inline-flex min-h-[44px] flex-col items-start justify-center rounded-lg border px-3.5 py-1 text-left text-xs font-medium transition-colors ${
                          canPromote
                            ? 'border-[#4fd1b0]/70 bg-[#144d3e]/35 text-[#7ee3c7] hover:bg-[#144d3e]/55'
                            : 'border-[#a87f31]/70 text-[#f2d99b] hover:bg-[#d4a853]/15'
                        }`}
                      >
                        <span>{isMaxRank ? 'Địa vị tối cao' : `Thăng lên ${mySect.ranks[nextRankIdx]}`}</span>
                        {!isMaxRank && (
                          <span className="text-[10px] font-tabular opacity-85">
                            {canPromote ? 'Đủ điều kiện thăng cấp' : `Cần: ${lockParts.join(' · ')}`}
                          </span>
                        )}
                      </button>
                    );
                  })()}
                  {onLeaveSect && (
                    <button
                      type="button"
                      onClick={() => {
                        setLeaveMode('peaceful');
                        setLeaveModalOpen(true);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#df6464]/70 bg-[#2d1414]/50 px-3.5 text-xs font-semibold text-[#f39b9b] hover:bg-[#752727]/40"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Rời tông môn</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Active Perks Strip */}
              <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-3">
                <div className="rounded-lg border border-[#574534]/50 bg-[#0c0b09]/70 p-3">
                  <div className="text-[11px] text-[#9d8e76]">Hiệu lực tu luyện sơn môn</div>
                  <div className="mt-0.5 font-semibold text-[#7ee3c7]">
                    {mySectAtHq
                      ? `Đang hưởng +${mySect.benefitsDetail?.cultivationBonusPct ?? 15}% tại sơn môn`
                      : mySectAtControlled
                        ? `Đang hưởng +${Math.round((mySect.benefitsDetail?.cultivationBonusPct ?? 15) * 0.5)}% tại lãnh thổ tông môn`
                        : `Về ${LOCATION_MAP[mySect.headquartersLocationId || mySect.locationId]?.name ?? 'trụ sở'} để hưởng +${mySect.benefitsDetail?.cultivationBonusPct ?? 15}%`}
                  </div>
                </div>
                <div className="rounded-lg border border-[#574534]/50 bg-[#0c0b09]/70 p-3">
                  <div className="text-[11px] text-[#9d8e76]">Ưu đãi Tàng Bảo Các</div>
                  <div className="mt-0.5 font-semibold text-[#f2d99b] font-tabular">
                    Giảm {mySectDiscountPct}% cống hiến (Cấp tông +{player.sectRank * 2}% phẩm trật)
                  </div>
                </div>
                <div className="rounded-lg border border-[#574534]/50 bg-[#0c0b09]/70 p-3">
                  <div className="text-[11px] text-[#9d8e76]">Bổng lộc định kỳ (30 ngày)</div>
                  <div className="mt-0.5 font-semibold text-[#ede4d3] font-tabular">
                    +{(mySect.benefitsDetail?.monthlyStonesBase ?? 12) + player.sectRank * (mySect.tier === 'dai_tong' ? 16 : mySect.tier === 'trung_tong' ? 13 : 10)} LT &amp;{' '}
                    +{(mySect.benefitsDetail?.monthlyContribBase ?? 6) + player.sectRank * 4} cống hiến
                  </div>
                </div>
              </div>

              {/* Tàng Bảo Các */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-7 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#f2d99b]">
                    <span>Tàng Bảo Các {mySect.name}</span>
                    <span className="font-normal text-[#9d8e76]">Đan dược vượt +1 cảnh giới · Vật phẩm khác đúng cảnh giới</span>
                  </div>
                  <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                    {getExpandedSectShopEntries(mySect, ALL_ITEMS).map((si) => {
                      const def = ITEM_MAP[si.itemId];
                      if (!def) return null;
                      const grade = resolveGradeInfo(def);
                      const realmCheck = canPurchaseItemByRealm(player.realmIndex, def);
                      const reqRank = getRequiredSectRankForTreasuryItem(mySect, def);
                      const reqRankName = mySect.ranks[reqRank] ?? `Bậc ${reqRank}`;
                      const rankOk = player.sectRank >= reqRank;
                      const exclusive = isItemSectExclusive(def);
                      const effectiveCost = Math.max(5, Math.round(si.contribCost * (1 - mySectDiscountPct / 100)));
                      const reqRealmName = REALMS[realmCheck.requiredRealm]?.name ?? `Cảnh giới ${realmCheck.requiredRealm}`;
                      const canBuy = realmCheck.ok && rankOk && player.sectContrib >= effectiveCost;
                      return (
                        <div
                          key={si.itemId}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                            realmCheck.ok && rankOk
                              ? exclusive
                                ? 'border-[#d4a853]/55 bg-[#1b150e]/85'
                                : 'border-[#574534]/45 bg-[#0c0b09]/70'
                              : 'border-[#574534]/25 bg-[#0c0b09]/40 opacity-70'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setInspectItem({
                                    itemId: si.itemId,
                                    priceLabel: `Đổi: ${effectiveCost} cống hiến${effectiveCost < si.contribCost ? ` (gốc ${si.contribCost})` : ''}`,
                                  })
                                }
                                className="inline-flex min-w-0 items-center gap-1 text-left font-medium hover:underline"
                                style={{ color: grade.color }}
                              >
                                <span className="truncate">{def.name}</span>
                                <Info className="h-3 w-3 shrink-0 opacity-75" />
                              </button>
                              <span
                                className="rounded border px-1.5 py-0.5 text-[10px] font-semibold"
                                style={{
                                  color: grade.color,
                                  backgroundColor: grade.bgColor,
                                  borderColor: grade.borderColor,
                                }}
                              >
                                {grade.shortLabel}
                              </span>
                              {exclusive && (
                                <span className="rounded border border-[#d4a853]/60 bg-[#2d2213] px-1.5 py-0.5 text-[10px] font-semibold text-[#f2d99b]">
                                  Độc quyền tông môn
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[#9d8e76]">
                              <span className={rankOk ? 'text-[#7ee3c7]' : 'text-[#e59a54]'}>
                                Bậc: {reqRankName}
                              </span>
                              {!realmCheck.ok ? (
                                <span className="text-[#df6464]">
                                  · {realmCheck.isPillException
                                    ? `Đan dược ${reqRealmName} (vượt quá +1 CG)`
                                    : `Cần ${reqRealmName}`}
                                </span>
                              ) : def.element ? (
                                <span>· Hệ {def.element}</span>
                              ) : (
                                <span>· {grade.label}</span>
                              )}
                            </div>
                            {def.category === 'cong_phap' && def.consumable?.teachTechniqueId && (() => {
                              const tDef = TECHNIQUE_MAP[def.consumable.teachTechniqueId];
                              if (!tDef) return null;
                              const aff = getTechniqueCultivationMultiplier(player, tDef);
                              const tier = inferInheritanceTier(tDef);
                              const maxR = inferMaxCultivationRealmIndex(tDef);
                              const learned = player.knownTechniqueIds.includes(tDef.id);
                              return (
                                <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] font-tabular text-[#b3a58c]">
                                  <span className="text-[#f2d99b]">{INHERITANCE_TIER_META[tier].label}</span>
                                  <span>· Tối đa {REALMS[maxR]?.shortName ?? `CG ${maxR}`}</span>
                                  <span
                                    className={
                                      aff.relation === 'conflicting'
                                        ? 'text-[#df6464]'
                                        : aff.relation === 'same' || aff.relation === 'generating'
                                          ? 'text-[#4fd1b0]'
                                          : 'text-[#c8ba9f]'
                                    }
                                  >
                                    · Hấp thu ×{aff.finalMultiplier.toFixed(2)} ({aff.relationLabel})
                                  </span>
                                  {learned && <span className="text-[#7ee3c7]">· Đã học</span>}
                                </div>
                              );
                            })()}
                          </div>
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => onBuySectItem(si.itemId)}
                            className="min-h-[44px] shrink-0 rounded border border-[#2da687]/60 px-2.5 text-[11px] font-tabular text-[#7ee3c7] hover:bg-[#2da687]/20 disabled:opacity-40 whitespace-nowrap"
                          >
                            {!rankOk
                              ? `Cần ${reqRankName}`
                              : !realmCheck.ok
                                ? 'Khóa tu vi'
                                : player.sectContrib < effectiveCost
                                  ? `Thiếu (${effectiveCost} CH)`
                                  : `Đổi · ${effectiveCost} CH`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Rules & Rank Progression */}
                <div className="lg:col-span-5 space-y-2.5 rounded-lg border border-[#574534]/45 bg-[#0c0b09]/65 p-3.5 text-xs">
                  <div className="font-semibold text-[#f2d99b]">Hệ thống 5 cấp bậc đệ tử</div>
                  <ul className="space-y-1.5 text-[11px] font-tabular">
                    {mySect.ranks.map((rName, idx) => {
                      const reqR = mySect.rankReqRealms?.[idx] ?? 0;
                      const reqC = mySect.rankReqContrib[idx] ?? 0;
                      const ach = mySect.rankReqAchievements?.[idx];
                      const reached = idx <= player.sectRank;
                      return (
                        <li
                          key={rName}
                          className={`rounded border px-2 py-1.5 ${
                            idx === player.sectRank
                              ? 'border-[#4fd1b0]/55 bg-[#144d3e]/25 text-[#f4ecdd]'
                              : reached
                                ? 'border-[#574534]/35 bg-[#14110e]/60 text-[#d8cbb6]'
                                : 'border-[#574534]/25 bg-[#0f0c09]/60 text-[#8f8069]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-semibold">
                              {reached ? '✓ ' : '○ '}
                              {rName}
                            </span>
                            <span>
                              {REALMS[reqR]?.shortName ?? `CG ${reqR}`} · {reqC} CH
                            </span>
                          </div>
                          {ach && <div className="mt-0.5 text-[10px] opacity-80">{ach}</div>}
                        </li>
                      );
                    })}
                  </ul>
                  {mySect.sectSetId && (
                    <div className="border-t border-[#574534]/35 pt-2 text-[11px] text-[#7ee3c7]">
                      Bộ trang bị nhập môn Phàm cấp 4 món + phụ kiện đủ 12 vị trí (phát duy nhất 1 lần khi bái nhập).
                    </div>
                  )}
                  <div className="border-t border-[#574534]/35 pt-2 font-semibold text-[#f2d99b]">Môn quy</div>
                  <ul className="space-y-1 text-[11px] text-[#c8ba9f]">
                    {(mySect.rules ?? []).map((r, i) => (
                      <li key={i}>• {r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="surface-panel flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 text-xs">
              <div className="space-y-1">
                <div className="font-display text-base font-bold text-[#f2d99b]">
                  Tán Tu Chưa Nhập Tông Môn
                </div>
                <p className="text-[#c8ba9f]">
                  Hãy xem hồ sơ 75 tông môn bên dưới và di chuyển tới <strong>Trụ sở chính</strong> hoặc <strong>Khu vực tuyển nhận</strong> của tông môn mong muốn để bái nhập.
                </p>
                {(player.sectLeaveHistory?.length ?? 0) > 0 && (
                  <p className="text-[#e59a54]">
                    Lịch sử rời tông gần nhất: {player.sectLeaveHistory![0].sectName} ({player.sectLeaveHistory![0].penaltySummary}).
                  </p>
                )}
              </div>
              {player.sectWantedBounty ? (
                <span className="rounded border border-[#df6464]/50 bg-[#2d1414]/60 px-3 py-1.5 font-semibold text-[#df6464] font-tabular">
                  Lệnh truy nã tông môn: {player.sectWantedBounty} LT
                </span>
              ) : null}
            </div>
          )}

          {/* Side-by-Side Sect Comparison Drawer */}
          {showComparePanel && compareSects.length > 0 && (
            <div className="surface-panel rounded-xl p-4 space-y-3 overflow-x-auto">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#f2d99b]">
                  So Sánh Nhanh Tông Môn ({compareSects.length}/3)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowComparePanel(false)}
                  className="text-xs text-[#9d8e76] hover:text-[#f2d99b]"
                >
                  Thu gọn
                </button>
              </div>
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#574534]/50 text-[#f2d99b]">
                    <th className="py-2 pr-3 font-semibold">Tiêu chí</th>
                    {compareSects.map((cs) => (
                      <th key={cs.id} className="py-2 px-2 font-display text-sm font-bold text-[#f4ecdd]">
                        <div className="flex items-center justify-between gap-2">
                          <span>{cs.name}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedSectId(cs.id)}
                            className="rounded border border-[#574534] px-1.5 py-0.5 text-[10px] font-normal text-[#7ee3c7] hover:border-[#4fd1b0]"
                          >
                            Xem hồ sơ
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#574534]/30 text-[#c8ba9f]">
                  <tr>
                    <td className="py-2 pr-3 text-[#9d8e76]">Đại châu · Cấp · Phe</td>
                    {compareSects.map((cs) => (
                      <td key={cs.id} className="py-2 px-2">
                        {WORLD_CONTINENT_MAP[cs.continentId ?? '']?.name ?? ''} · {TIER_LABEL[cs.tier ?? ''] ?? ''} · {cs.alignment}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-[#9d8e76]">Yêu cầu &amp; Độ khó</td>
                    {compareSects.map((cs) => (
                      <td key={cs.id} className="py-2 px-2 font-tabular">
                        {REALMS[cs.joinMinRealm]?.shortName ?? `CG${cs.joinMinRealm}`} · Căn cơ ≥{cs.aptitudeRequirement ?? 0} · Phí {cs.entryCost?.spiritStones ?? 0} LT ({cs.difficultyLabel ?? 'Trung bình'})
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-[#9d8e76]">Đãi ngộ thực tế</td>
                    {compareSects.map((cs) => (
                      <td key={cs.id} className="py-2 px-2 text-[#7ee3c7] font-tabular">
                        +{cs.benefitsDetail?.cultivationBonusPct ?? 12}% tu luyện · -{cs.benefitsDetail?.shopDiscountPct ?? 10}% Tàng Bảo Các · {cs.benefitsDetail?.monthlyStonesBase ?? 12} LT/tháng
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-[#9d8e76]">Sở trường &amp; Hợp mệnh</td>
                    {compareSects.map((cs) => (
                      <td key={cs.id} className="py-2 px-2">
                        {cs.bestArchetype ?? cs.archetype} — {cs.bestRootOrPhysique}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-[#9d8e76]">Điểm mạnh nhất</td>
                    {compareSects.map((cs) => (
                      <td key={cs.id} className="py-2 px-2 text-[#7ee3c7]">{cs.biggestBenefit}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-[#9d8e76]">Hạn chế lớn nhất</td>
                    {compareSects.map((cs) => (
                      <td key={cs.id} className="py-2 px-2 text-[#e59a54]">{cs.biggestDrawback}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Unified 75-Sect Filter Bar + Master-Detail Browser */}
          <div className="surface-panel rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#f2d99b]">
                  Danh Lục &amp; Hồ Sơ 75 Tông Môn ({filteredSects.length} / {trueSects.length})
                </h3>
                <p className="text-xs text-[#9d8e76]">
                  Mỗi đại châu có 3 Đại tông · 5 Trung tông · 7 Tiểu tông. Chọn tông môn để xem toàn bộ thông số trước khi tới trụ sở xin gia nhập.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#574534]/60 bg-[#0c0b09]/70 px-3 py-1.5 text-xs text-[#ede4d3]">
                <input
                  type="checkbox"
                  checked={onlyJoinableHere}
                  onChange={(e) => setOnlyJoinableHere(e.target.checked)}
                  className="accent-[#4fd1b0]"
                />
                <span>Có thể tuyển nhận tại vị trí hiện tại</span>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#9d8e76]" />
                <input
                  type="text"
                  value={sectQuery}
                  onChange={(e) => setSectQuery(e.target.value)}
                  placeholder="Tìm tên, sở trường, tông chủ..."
                  className="h-9 w-full rounded-lg border border-[#574534] bg-[#0c0b09] pr-3 pl-8 text-xs text-[#ede4d3] placeholder:text-[#7d705e]"
                />
              </div>
              <select
                value={sectContinentFilter}
                onChange={(e) => setSectContinentFilter(e.target.value)}
                aria-label="Lọc theo đại châu"
                className="h-9 rounded-lg border border-[#574534] bg-[#0c0b09] px-2.5 text-xs text-[#ede4d3]"
              >
                <option value="all">Tất cả 5 đại châu</option>
                {WORLD_CONTINENTS.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <select
                value={sectTierFilter}
                onChange={(e) => setSectTierFilter(e.target.value)}
                aria-label="Lọc theo cấp tông môn"
                className="h-9 rounded-lg border border-[#574534] bg-[#0c0b09] px-2.5 text-xs text-[#ede4d3]"
              >
                <option value="all">Mọi cấp tông môn</option>
                <option value="dai_tong">Đại tông môn (15)</option>
                <option value="trung_tong">Trung tông môn (25)</option>
                <option value="tieu_tong">Tiểu tông môn (35)</option>
              </select>
              <select
                value={sectAlignmentFilter}
                onChange={(e) => setSectAlignmentFilter(e.target.value)}
                aria-label="Lọc theo lập trường"
                className="h-9 rounded-lg border border-[#574534] bg-[#0c0b09] px-2.5 text-xs text-[#ede4d3]"
              >
                <option value="all">Mọi trận doanh</option>
                <option value="Chính đạo">Chính đạo</option>
                <option value="Trung lập">Trung lập</option>
                <option value="Ma đạo">Ma đạo</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Directory List */}
            <div className="space-y-2 lg:col-span-5 max-h-[720px] overflow-y-auto pr-1">
              {filteredSects.length === 0 ? (
                <div className="surface-panel rounded-xl py-10 text-center text-xs text-[#9d8e76]">
                  Không tìm thấy tông môn phù hợp bộ lọc.
                </div>
              ) : (
                filteredSects.map((s) => {
                  const isSelected = selectedSect?.id === s.id;
                  const isMine = player.sectId === s.id;
                  const chk = canJoinSect(player, s, effectiveWorld);
                  const hqName = LOCATION_MAP[s.headquartersLocationId || s.locationId]?.name ?? s.locationId;
                  const contShort = WORLD_CONTINENT_MAP[s.continentId ?? '']?.name ?? '';
                  const compared = compareIds.includes(s.id);
                  return (
                    <div
                      key={s.id}
                      onClick={() => setSelectedSectId(s.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedSectId(s.id);
                        }
                      }}
                      className={`cursor-pointer rounded-xl border p-3.5 text-xs transition-colors ${
                        isSelected
                          ? 'border-[#f2d99b] bg-[#251e16]'
                          : isMine
                            ? 'border-[#4fd1b0]/70 bg-[#144d3e]/20'
                            : 'border-[#574534]/50 bg-[#14110e]/85 hover:border-[#a87f31]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-display text-sm font-bold text-[#f4ecdd]">{s.name}</span>
                            {isMine && (
                              <span className="rounded bg-[#144d3e]/70 px-1.5 py-0.5 text-[10px] font-semibold text-[#7ee3c7]">
                                Đang thuộc
                              </span>
                            )}
                            {!isMine && chk.atValidLocation && (
                              <span className="rounded bg-[#2da687]/25 px-1.5 py-0.5 text-[10px] font-semibold text-[#4fd1b0]">
                                Tuyển tại đây
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#9d8e76] truncate">
                            {contShort} · {hqName}
                          </div>
                        </div>
                        <span className="shrink-0 rounded border border-[#a87f31]/40 bg-[#1f1914] px-2 py-0.5 text-[10px] text-[#f2d99b]">
                          {s.tier === 'dai_tong' ? 'Đại tông' : s.tier === 'trung_tong' ? 'Trung tông' : 'Tiểu tông'}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#c8ba9f]">
                          {s.alignment} · {s.archetype} · Cần {REALMS[s.joinMinRealm]?.shortName ?? `CG${s.joinMinRealm}`}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCompare(s.id);
                          }}
                          className={`rounded border px-2 py-0.5 text-[10px] ${
                            compared
                              ? 'border-[#4fd1b0] bg-[#144d3e]/50 text-[#7ee3c7]'
                              : 'border-[#574534]/60 text-[#9d8e76] hover:text-[#f2d99b]'
                          }`}
                        >
                          {compared ? 'Đã chọn so sánh' : '+ So sánh'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Right Rich Dossier Panel */}
            {selectedSect && (
              <div className="surface-panel rounded-xl p-5 lg:col-span-7 space-y-4 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#574534]/40 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-2xl font-bold text-[#f4ecdd]">{selectedSect.name}</h3>
                      <span className="rounded border border-[#4fd1b0]/50 bg-[#144d3e]/35 px-2 py-0.5 text-[11px] font-semibold text-[#7ee3c7]">
                        {selectedSect.alignment}
                      </span>
                      {selectedSect.tier && (
                        <span className="rounded border border-[#d4a853]/50 bg-[#2a2115] px-2 py-0.5 text-[11px] font-semibold text-[#f2d99b]">
                          {TIER_LABEL[selectedSect.tier]}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-[11px] text-[#9d8e76]">
                      {WORLD_CONTINENT_MAP[selectedSect.continentId ?? '']?.name ?? ''}
                      {selectedSect.regionId && WORLD_REGION_MAP[selectedSect.regionId]
                        ? ` · ${WORLD_REGION_MAP[selectedSect.regionId].name}`
                        : ''}
                      {selectedSect.archetype ? ` · Sở trường: ${selectedSect.archetype}` : ''}
                    </div>
                  </div>
                  <div className="text-right space-y-0.5">
                    <div className="font-semibold text-[#f2d99b]">
                      Độ khó: {selectedSect.difficultyLabel ?? 'Trung bình'}
                    </div>
                    <div className="text-[11px] text-[#9d8e76]">
                      {STATUS_LABEL[selectedSect.developmentStatus ?? 'on_dinh'] ?? 'Ổn định'} ·{' '}
                      {(selectedSect.discipleCount ?? 300).toLocaleString('vi-VN')} đệ tử
                    </div>
                  </div>
                </div>

                <p className="leading-relaxed text-[#c8ba9f] text-sm">{selectedSect.description}</p>

                {/* Leadership & Fame Grid */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-3 space-y-1">
                    <div className="font-semibold text-[#f2d99b]">Lãnh đạo &amp; Thực lực</div>
                    <div className="text-[#ede4d3]">
                      Tông chủ: <strong>{selectedSect.leaderName ?? 'Ẩn danh'}</strong> (
                      {REALMS[selectedSect.leaderRealm ?? 3]?.name ?? ''})
                    </div>
                    <div className="text-[#c8ba9f]">
                      Trưởng lão: {REALMS[selectedSect.elderRealm ?? 2]?.shortName ?? 'KC'} · Tinh anh:{' '}
                      {REALMS[selectedSect.eliteDiscipleRealm ?? 1]?.shortName ?? 'TC'}
                    </div>
                    <div className="text-[11px] text-[#9d8e76]">Danh vọng: {selectedSect.fameLevel}</div>
                  </div>

                  <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-3 space-y-1">
                    <div className="font-semibold text-[#7ee3c7]">Trụ sở &amp; Tuyển nhận</div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[#ede4d3]">
                      <MapPin className="h-3.5 w-3.5 text-[#4fd1b0]" />
                      <span>
                        Trụ sở: <strong>{LOCATION_MAP[selectedSect.headquartersLocationId || selectedSect.locationId]?.name}</strong>
                      </span>
                      {onNavigateToLocation && (
                        <button
                          type="button"
                          onClick={() => onNavigateToLocation(selectedSect.headquartersLocationId || selectedSect.locationId)}
                          className="text-[11px] text-[#4fd1b0] underline hover:text-[#7ee3c7]"
                        >
                          Xem bản đồ
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {(selectedSect.recruitmentLocationIds ?? []).map((locId) => (
                        <button
                          key={locId}
                          type="button"
                          onClick={() => onNavigateToLocation?.(locId)}
                          className={`rounded border px-1.5 py-0.5 text-[10px] ${
                            locId === effectiveWorld.locationId
                              ? 'border-[#4fd1b0] bg-[#144d3e]/40 text-[#7ee3c7]'
                              : 'border-[#574534]/60 text-[#c8ba9f] hover:border-[#d4a853]'
                          }`}
                        >
                          {LOCATION_MAP[locId]?.name ?? locId}
                        </button>
                      ))}
                    </div>
                    <div className="text-[11px] text-[#9d8e76]">Độ nguy hiểm: {selectedSect.dangerRating}</div>
                  </div>
                </div>

                {/* Techniques, Skills, Resources, Diplomacy */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-3 space-y-1.5">
                    <div className="font-semibold text-[#f2d99b]">Công pháp &amp; Kỹ năng đặc trưng</div>
                    <div className="flex flex-wrap gap-1">
                      {(selectedSect.signatureTechniques ?? []).map((tid) => (
                        <span key={tid} className="rounded border border-[#a87f31]/40 bg-[#1f1914] px-2 py-0.5 text-[11px] text-[#f2d99b]">
                          {TECHNIQUE_MAP[tid]?.name ?? tid}
                        </span>
                      ))}
                    </div>
                    {(selectedSect.signatureSkills?.length ?? 0) > 0 && (
                      <div className="text-[11px] text-[#c8ba9f]">
                        Chiêu thức: {selectedSect.signatureSkills!.slice(0, 4).join(' · ')}
                      </div>
                    )}
                    <div className="text-[11px] text-[#9d8e76]">
                      Tài nguyên chủ lực:{' '}
                      {(selectedSect.resources ?? []).map((id) => ITEM_MAP[id]?.name ?? id).join(', ') || 'Đa dạng'}
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-3 space-y-1.5">
                    <div className="font-semibold text-[#ede4d3]">Yêu cầu &amp; Chi phí nhập môn</div>
                    <div className="text-[#c8ba9f] font-tabular">
                      • Cảnh giới tối thiểu: <strong>{REALMS[selectedSect.joinMinRealm]?.name ?? `Cấp ${selectedSect.joinMinRealm}`}</strong>
                    </div>
                    <div className="text-[#c8ba9f] font-tabular">
                      • Căn cơ tối thiểu: <strong>{selectedSect.aptitudeRequirement ?? 30}/100</strong> (Hiện tại: {player.rootAptitude?.score ?? 50}/100)
                    </div>
                    <div className="text-[#f2d99b] font-tabular">
                      • Phí nhập môn: <strong>{selectedSect.entryCost?.spiritStones ?? 0} linh thạch</strong>
                    </div>
                    <div className="text-[11px] text-[#9d8e76]">
                      Linh căn hợp nhất: {(selectedSect.recommendedRoots ?? []).join(', ')}
                    </div>
                  </div>
                </div>

                {/* Benefits & Rules */}
                {selectedSect.benefitsDetail && (
                  <div className="rounded-lg border border-[#2da687]/40 bg-[#0d1f1b]/65 p-3.5 space-y-2">
                    <div className="font-semibold text-[#7ee3c7]">Đãi ngộ thực tế khi gia nhập</div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-tabular text-[11px]">
                      <div>
                        <span className="text-[#9d8e76]">Tu luyện sơn môn:</span>{' '}
                        <strong className="text-[#7ee3c7]">+{selectedSect.benefitsDetail.cultivationBonusPct}%</strong>
                      </div>
                      <div>
                        <span className="text-[#9d8e76]">Tàng Bảo Các:</span>{' '}
                        <strong className="text-[#f2d99b]">-{selectedSect.benefitsDetail.shopDiscountPct}%</strong>
                      </div>
                      <div>
                        <span className="text-[#9d8e76]">Bổng lộc gốc:</span>{' '}
                        <strong className="text-[#ede4d3]">{selectedSect.benefitsDetail.monthlyStonesBase} LT</strong>
                      </div>
                      <div>
                        <span className="text-[#9d8e76]">Cống hiến gốc:</span>{' '}
                        <strong className="text-[#ede4d3]">{selectedSect.benefitsDetail.monthlyContribBase} CH</strong>
                      </div>
                    </div>
                    <div className="text-[11px] text-[#c8ba9f]">
                      • {selectedSect.benefitsDetail.elderGuidanceNote}
                      {selectedSect.benefitsDetail.secretRealmAccess ? ` · ${selectedSect.benefitsDetail.secretRealmAccess}` : ''}
                    </div>
                  </div>
                )}

                {/* Pros, Cons, Rules, Diplomacy */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/65 p-3 space-y-1">
                    <div className="font-semibold text-[#7ee3c7]">Ưu điểm &amp; Lợi ích lớn nhất</div>
                    <ul className="space-y-1 text-[11px] text-[#c8ba9f]">
                      {(selectedSect.pros ?? []).map((p, i) => (
                        <li key={i}>+ {p}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/65 p-3 space-y-1">
                    <div className="font-semibold text-[#e59a54]">Hạn chế &amp; Phạt vi phạm</div>
                    <ul className="space-y-1 text-[11px] text-[#c8ba9f]">
                      {(selectedSect.cons ?? []).map((c, i) => (
                        <li key={i}>− {c}</li>
                      ))}
                    </ul>
                    <div className="pt-1 text-[11px] text-[#9d8e76]">
                      Đồng minh:{' '}
                      {(selectedSect.allies ?? []).map((id) => SECT_MAP[id]?.name ?? id).join(', ') || 'Không'}
                      {' · '}Đối địch:{' '}
                      {(selectedSect.rivals ?? []).map((id) => SECT_MAP[id]?.name ?? id).join(', ') || 'Không'}
                    </div>
                  </div>
                </div>

                {/* Location-Gated Join Action Footer */}
                <div className="rounded-xl border border-[#574534]/60 bg-[#181410] p-3.5 space-y-2.5">
                  {selectedJoinCheck.ok ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-[#7ee3c7]">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>
                          Bạn đang ở khu vực tuyển nhận ({LOCATION_MAP[effectiveWorld.locationId]?.name}) và đủ mọi điều kiện nhập môn!
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinSect(selectedSect.id)}
                        className="inline-flex h-10 items-center rounded-lg bg-[#2da687] px-4 text-xs font-semibold text-[#0c0b09] hover:bg-[#4fd1b0]"
                      >
                        Xin gia nhập {selectedSect.name}
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-start gap-2 text-xs text-[#e59a54]">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{selectedJoinCheck.reason}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {!selectedJoinCheck.atValidLocation && onNavigateToLocation && (
                          <button
                            type="button"
                            onClick={() =>
                              onNavigateToLocation(selectedSect.headquartersLocationId || selectedSect.locationId)
                            }
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#4fd1b0]/70 bg-[#144d3e]/40 px-3 text-xs font-semibold text-[#7ee3c7] hover:bg-[#144d3e]/70"
                          >
                            <Compass className="h-3.5 w-3.5" />
                            <span>Đi tới {LOCATION_MAP[selectedSect.headquartersLocationId || selectedSect.locationId]?.name}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled
                          className="inline-flex h-9 items-center rounded-lg bg-[#29211a] px-3.5 text-xs font-semibold text-[#8c7e68] cursor-not-allowed"
                        >
                          {player.sectId === selectedSect.id
                            ? 'Đang là đệ tử'
                            : player.sectId
                              ? 'Đã thuộc tông khác'
                              : !selectedJoinCheck.atValidLocation
                                ? 'Cần tới khu vực tuyển nhận'
                                : 'Chưa đủ điều kiện'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: 19 NON-SECT FACTIONS (CITY LORDS / CLANS / GUILDS)           */}
      {/* =================================================================== */}
      {subTab === 'non_sect' && (
        <div className="space-y-4">
          <div className="surface-panel rounded-xl p-4 sm:p-5 space-y-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#f2d99b]">
                Thế Lực Phi Tông Môn ({filteredNonSects.length} / {NON_SECT_FACTIONS.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#9d8e76]">
                Bao gồm 10 Thành Chủ Phủ (Đại thành liên châu), 5 Thế gia / Gia tộc và 4 Thương hội ngầm. Các thế lực này quản lý đô thị, đấu giá, hộ tiêu và quan hệ bản địa — không tính vào 75 tông môn tu luyện.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                value={nonSectKindFilter}
                onChange={(e) => setNonSectKindFilter(e.target.value as typeof nonSectKindFilter)}
                className="h-9 rounded-lg border border-[#574534] bg-[#0c0b09] px-2.5 text-xs text-[#ede4d3]"
              >
                <option value="all">Tất cả 3 nhóm (19)</option>
                <option value="thanh_chu_phu">Thành Chủ Phủ (10)</option>
                <option value="gia_toc">Thế Gia / Gia Tộc (5)</option>
                <option value="thuong_hoi">Thương Hội (4)</option>
              </select>
              <select
                value={nonSectContinentFilter}
                onChange={(e) => setNonSectContinentFilter(e.target.value)}
                className="h-9 rounded-lg border border-[#574534] bg-[#0c0b09] px-2.5 text-xs text-[#ede4d3]"
              >
                <option value="all">Tất cả 5 đại châu</option>
                {WORLD_CONTINENTS.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {filteredNonSects.map((f) => {
              const contName = WORLD_CONTINENT_MAP[f.continentId]?.name ?? f.continentId;
              const locName = LOCATION_MAP[f.hqLocationId]?.name ?? f.hqLocationId;
              return (
                <div key={f.id} className="surface-panel flex flex-col justify-between gap-3 rounded-xl p-4 text-xs">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-[#f4ecdd]">{f.name}</h3>
                      <span className="shrink-0 rounded border border-[#a87f31]/50 bg-[#1f1914] px-2 py-0.5 text-[10px] font-semibold text-[#f2d99b]">
                        {NON_SECT_KIND_LABEL[f.kind]}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#7ee3c7]">
                      {contName} · Trụ sở: {locName}
                    </div>
                    <p className="leading-relaxed text-[#c8ba9f]">{f.description}</p>
                    <div className="text-[11px] text-[#9d8e76]">
                      Người đứng đầu: <strong className="text-[#ede4d3]">{f.leaderName}</strong>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-[#574534]/35 pt-2.5">
                    <span className="text-[11px] text-[#9d8e76]">Thế lực quản trị &amp; giao thương</span>
                    {onNavigateToLocation && (
                      <button
                        type="button"
                        onClick={() => onNavigateToLocation(f.hqLocationId)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#4fd1b0]/50 px-2.5 text-[11px] font-medium text-[#7ee3c7] hover:bg-[#144d3e]/40"
                      >
                        <Compass className="h-3 w-3" />
                        <span>Tới trụ sở</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: WORLD FACTIONS DIPLOMACY & REGIONAL WARS                     */}
      {/* =================================================================== */}
      {subTab === 'factions' && (
        <div className="space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#f2d99b]">
              Quan Hệ Thế Lực Đông Vực ({factionList.length})
            </h2>
            <p className="text-xs text-[#9d8e76]">
              Giao hảo, quyên góp hoặc can dự vào các biến cố chiến sự đang diễn ra giữa các thế lực chủ chốt.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {factionList.map((fac) => {
              const standing = (player.factionRelations ?? {})[fac.id] ?? 0;
              const territoryNames = fac.territories
                .map((tid) => LOCATION_MAP[tid]?.name ?? tid)
                .join(', ');
              return (
                <div
                  key={fac.id}
                  className={`surface-panel space-y-3 rounded-xl p-5 text-xs ${
                    fac.destroyed ? 'opacity-65 border border-[#752727]/45' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-[#f4ecdd]">{fac.name}</h3>
                        <span className="text-[11px] text-[#4fd1b0]">{fac.alignment}</span>
                        {fac.destroyed && (
                          <span className="rounded bg-[#752727]/45 px-1.5 py-0.5 text-[10px] font-semibold text-[#df6464]">
                            Đã diệt vong
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[#9d8e76]">
                        Chưởng quản: {fac.leaderName} · Cấp {fac.level}
                      </div>
                    </div>
                    <div className="text-right font-tabular">
                      <div className="font-semibold text-[#f2d99b]">Chiến lực {fac.power}</div>
                      {!fac.isPlayerFaction && (
                        <div className={standing >= 30 ? 'text-[#7ee3c7]' : standing <= -20 ? 'text-[#df6464]' : 'text-[#c8ba9f]'}>
                          Quan hệ: {standing > 0 ? `+${standing}` : standing}
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="leading-relaxed text-[#c8ba9f]">{fac.description}</p>

                  <div className="grid grid-cols-3 gap-2 rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 p-2.5 text-center font-tabular">
                    <div>
                      <div className="text-[11px] text-[#9d8e76]">Tài nguyên</div>
                      <div className="font-semibold text-[#f2d99b]">{fac.resources}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#9d8e76]">Nhân lực</div>
                      <div className="font-semibold text-[#ede4d3]">{fac.manpower}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#9d8e76]">Danh vọng</div>
                      <div className="font-semibold text-[#7ee3c7]">{fac.reputation}</div>
                    </div>
                  </div>

                  {(fac.successionStability !== undefined || (fac.linkedClanIds?.length ?? 0) > 0 || (fac.leadershipHistory?.length ?? 0) > 0) && (
                    <div className="space-y-1.5 rounded-lg border border-[#574534]/35 bg-[#12100e] p-2.5 text-[11px] text-[#c8ba9f]">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-tabular">
                        {fac.successionStability !== undefined && (
                          <span>Ổn định nội bộ: <strong className={fac.successionStability >= 60 ? 'text-[#4fd1b0]' : 'text-[#e59a54]'}>{fac.successionStability}%</strong></span>
                        )}
                        {fac.internalTension !== undefined && (
                          <span>Căng thẳng: <strong className={fac.internalTension >= 60 ? 'text-[#df6464]' : 'text-[#e8c474]'}>{fac.internalTension}%</strong></span>
                        )}
                      </div>
                      {fac.linkedClanIds && fac.linkedClanIds.length > 0 && (
                        <div>
                          Gia tộc liên minh: <strong className="text-[#ede4d3]">
                            {fac.linkedClanIds.map((cid) => effectiveWorld.clans?.[cid]?.name ?? cid).join(', ')}
                          </strong>
                        </div>
                      )}
                      {fac.leadershipHistory && fac.leadershipHistory.length > 0 && (
                        <div className="border-t border-[#574534]/30 pt-1.5 space-y-0.5">
                          <div className="text-[10px] text-[#9d8e76]">Lịch sử kế vị gần đây</div>
                          {fac.leadershipHistory.slice(0, 2).map((h) => (
                            <div key={h.id} className="break-words">
                              <span className="text-[#9d8e76] font-tabular">N{h.day}:</span> {h.summary}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="text-[11px] text-[#9d8e76]">
                    Lãnh địa kiểm soát: <span className="text-[#c8ba9f]">{territoryNames || 'Chưa có'}</span>
                  </div>

                  {fac.destroyed ? (
                    <div className="rounded-lg border border-[#752727]/35 bg-[#752727]/15 px-3 py-2 text-[11px] text-[#df6464]">
                      {fac.destroyedReason ?? 'Thế lực này đã sụp đổ.'}
                    </div>
                  ) : (
                    !fac.isPlayerFaction &&
                    onInteractFaction && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          disabled={player.spiritStones < 100}
                          onClick={() => onInteractFaction(fac.id, 'donate')}
                          className="h-8 rounded-lg border border-[#a87f31]/60 px-2.5 text-[11px] text-[#f2d99b] hover:bg-[#29211a] disabled:opacity-40"
                        >
                          Quyên góp (100 LT)
                        </button>
                        <button
                          type="button"
                          onClick={() => onInteractFaction(fac.id, 'befriend')}
                          className="h-8 rounded-lg border border-[#4fd1b0]/50 px-2.5 text-[11px] text-[#7ee3c7] hover:bg-[#144d3e]/40"
                        >
                          Giao hảo (3 ngày)
                        </button>
                        <button
                          type="button"
                          onClick={() => onInteractFaction(fac.id, 'provoke')}
                          className="h-8 rounded-lg border border-[#752727] px-2.5 text-[11px] text-[#df6464] hover:bg-[#752727]/20"
                        >
                          Khiêu khích
                        </button>
                      </div>
                    )
                  )}
                </div>
              );
            })}
          </div>

          {/* Regional Wars */}
          <div className="space-y-3 pt-2">
            <h3 className="font-display text-lg font-bold text-[#f2d99b]">Chiến Sự &amp; Xung Đột Đang Diễn Ra</h3>
            {wars.length === 0 ? (
              <div className="surface-panel rounded-xl py-8 text-center text-xs text-[#9d8e76]">
                Thế giới hiện tạm yên bình, chưa có chiến tranh tông môn nào bùng nổ.
              </div>
            ) : (
              wars.map((w) => {
                const atk = factionsMap[w.attackerId];
                const def = factionsMap[w.defenderId];
                const locName = LOCATION_MAP[w.targetLocationId]?.name ?? w.targetLocationId;
                const pct = Math.max(0, Math.min(100, (w.warScore + 100) / 2));
                const active = w.status === 'preparing' || w.status === 'active';
                return (
                  <div key={w.id} className="surface-panel space-y-3 rounded-xl p-4 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-base font-bold text-[#f4ecdd]">
                          {atk?.name ?? w.attackerId} <span className="text-[#df6464]">vs</span> {def?.name ?? w.defenderId}
                        </div>
                        <div className="mt-0.5 text-[#9d8e76]">
                          Mục tiêu: {locName} · Nguyên do: {w.cause}
                        </div>
                      </div>
                      <span
                        className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                          w.status === 'active'
                            ? 'bg-[#752727]/40 text-[#df6464]'
                            : w.status === 'preparing'
                              ? 'bg-[#29211a] text-[#f2d99b]'
                              : 'bg-[#144d3e]/35 text-[#7ee3c7]'
                        }`}
                      >
                        {w.status === 'preparing'
                          ? 'Đang dàn trận'
                          : w.status === 'active'
                            ? 'Đang giao tranh'
                            : w.status === 'truce'
                              ? 'Đình chiến'
                              : 'Đã kết thúc'}
                      </span>
                    </div>

                    <div className="space-y-1 font-tabular">
                      <div className="flex justify-between text-[11px] text-[#c8ba9f]">
                        <span>{atk?.name} (Tổn thất: {w.attackerCasualties})</span>
                        <span>Thế trận: {w.warScore > 0 ? `+${w.warScore}` : w.warScore}</span>
                        <span>{def?.name} (Tổn thất: {w.defenderCasualties})</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#29211a]">
                        <div className="h-full bg-[#d4a853]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>

                    {active && onParticipateWar && (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => onParticipateWar(w.id, w.attackerId, 'skirmish')}
                          className="h-8 rounded-lg border border-[#d4a853]/60 px-2.5 text-[11px] text-[#f2d99b] hover:bg-[#29211a]"
                        >
                          Trợ chiến {atk?.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => onParticipateWar(w.id, w.defenderId, 'skirmish')}
                          className="h-8 rounded-lg border border-[#4fd1b0]/60 px-2.5 text-[11px] text-[#7ee3c7] hover:bg-[#144d3e]/40"
                        >
                          Trợ chiến {def?.name}
                        </button>
                        <button
                          type="button"
                          disabled={player.spiritStones < WAR_MEDIATE_COST}
                          onClick={() => onParticipateWar(w.id, w.defenderId, 'mediate')}
                          className="h-8 rounded-lg border border-[#574534] px-2.5 text-[11px] text-[#c8ba9f] hover:border-[#d4a853] disabled:opacity-40"
                        >
                          Hòa giải ({WAR_MEDIATE_COST} LT · {WAR_MEDIATE_COOLDOWN_DAYS}d)
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* LEGACY SAVES ONLY: DISCIPLES                                        */}
      {/* =================================================================== */}
      {subTab === 'disciples' && hasLegacyPersonalFaction && (
        <div className="space-y-4">
          <div className="surface-panel rounded-xl p-5">
            <h2 className="mb-3 font-display text-lg font-bold text-[#f2d99b]">
              Đệ tử di sản ({player.disciples.length})
            </h2>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {player.disciples.map((d) => {
                const meta = getDiscipleTaskMeta(d.task);
                const prog = d.activeTaskProgress ?? 0;
                const dur = Math.max(1, d.activeTaskDuration ?? meta.durationDays);
                const pct = Math.min(100, Math.round((prog / dur) * 100));
                const injured = d.status === 'bi_thuong';
                const pillQty = player.inventory.find((i) => i.itemId === 'hoi_xuan_dan')?.qty ?? 0;
                const canHeal = pillQty >= 1 || player.spiritStones >= 35;
                const guideCooldownLeft =
                  d.lastGuideDay !== undefined
                    ? Math.max(0, DISCIPLE_GUIDE_COOLDOWN_DAYS - ((world?.day ?? 1) - d.lastGuideDay))
                    : 0;
                return (
                  <div key={d.uid} className="space-y-3 rounded-xl border border-[#574534]/55 bg-[#0c0b09]/75 p-4 text-xs">
                    <div className="flex justify-between">
                      <div>
                        <span className="font-display text-base font-bold text-[#f4ecdd]">{d.name}</span>
                        <div className="text-[#4fd1b0]">{getFullRealmName(d.realmIndex, d.stage)}</div>
                      </div>
                      <div className="text-right font-tabular text-[#f2d99b]">TT: {d.loyalty}/100</div>
                    </div>
                    <select
                      value={d.task}
                      disabled={injured}
                      onChange={(e) => onChangeDiscipleTask(d.uid, e.target.value as DiscipleTask)}
                      className="h-9 w-full rounded-lg border border-[#574534] bg-[#181511] px-2.5 text-xs text-[#ede4d3]"
                    >
                      {ALL_TASKS.map((tk) => (
                        <option key={tk} value={tk}>
                          {getDiscipleTaskMeta(tk).label}
                        </option>
                      ))}
                    </select>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[#29211a]">
                      <div className="h-full bg-[#d4a853]" style={{ width: `${pct}%` }} />
                    </div>
                    {onCareDisciple && (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={player.spiritStones < 30}
                          onClick={() => onCareDisciple(d.uid, 'gift')}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#a87f31]/60 px-2.5 text-[11px] text-[#f2d99b] disabled:opacity-40"
                        >
                          <Gift className="h-3 w-3" /> Thưởng (30 LT)
                        </button>
                        <button
                          type="button"
                          disabled={injured || guideCooldownLeft > 0 || player.stats.mp < 20}
                          onClick={() => onCareDisciple(d.uid, 'guide')}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#4fd1b0]/50 px-2.5 text-[11px] text-[#7ee3c7] disabled:opacity-40"
                        >
                          <Sparkles className="h-3 w-3" /> Chỉ điểm
                        </button>
                        {injured && (
                          <button
                            type="button"
                            disabled={!canHeal}
                            onClick={() => onCareDisciple(d.uid, 'heal')}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#2da687] px-2.5 text-[11px] text-[#7ee3c7] disabled:opacity-40"
                          >
                            <Heart className="h-3 w-3" /> Chữa thương
                          </button>
                        )}
                        {onDismissDisciple && (
                          <button
                            type="button"
                            onClick={() => onDismissDisciple(d.uid)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#752727] px-2.5 text-[11px] text-[#df6464]"
                          >
                            <Trash2 className="h-3 w-3" /> Rời bỏ
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {(player.discipleLogs?.length ?? 0) > 0 && (
              <div className="mt-4 max-h-40 divide-y divide-[#574534]/25 overflow-y-auto text-xs">
                {player.discipleLogs!.map((l, idx) => (
                  <div key={`${l.day}_${idx}`} className="flex gap-3 py-1.5">
                    <span className="shrink-0 font-mono text-[#9d8e76]">{formatDate(l.day)}</span>
                    <span className="text-[#c8ba9f]">{l.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Leave Sect Confirmation Modal */}
      {leaveModalOpen && mySect && onLeaveSect && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="surface-panel max-w-lg w-full rounded-2xl border border-[#df6464]/50 p-5 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <LogOut className="h-5 w-5 text-[#df6464]" />
                <h3 className="font-display text-lg font-bold text-[#f4ecdd]">
                  Xác Nhận Rời {mySect.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLeaveModalOpen(false)}
                className="text-[#9d8e76] hover:text-[#f2d99b]"
              >
                Đóng
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLeaveMode('peaceful')}
                className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  leaveMode === 'peaceful'
                    ? 'border-[#d4a853] bg-[#2a2115] text-[#f2d99b]'
                    : 'border-[#574534] bg-[#0c0b09] text-[#9d8e76]'
                }`}
              >
                Xin rời hòa bình
              </button>
              <button
                type="button"
                onClick={() => setLeaveMode('defection')}
                className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  leaveMode === 'defection'
                    ? 'border-[#df6464] bg-[#2d1414] text-[#f39b9b]'
                    : 'border-[#574534] bg-[#0c0b09] text-[#9d8e76]'
                }`}
              >
                Phản xuất sơn môn
              </button>
            </div>

            <div className="rounded-lg border border-[#574534]/50 bg-[#0c0b09]/75 p-3.5 space-y-1.5">
              <div className="font-semibold text-[#f2d99b]">
                Thân phận: {leavePreview.rankTitle} · Thâm niên: {leavePreview.tenureDays} ngày
              </div>
              <ul className="space-y-1 text-[#c8ba9f]">
                {leavePreview.summaryLines.map((line, idx) => (
                  <li key={idx} className={idx === leavePreview.summaryLines.length - 1 ? 'text-[#7ee3c7] font-medium' : ''}>
                    • {line}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setLeaveModalOpen(false)}
                className="h-10 rounded-lg border border-[#574534] px-4 text-xs text-[#c8ba9f] hover:text-[#f2d99b]"
              >
                Ở lại tông môn
              </button>
              <button
                type="button"
                onClick={() => {
                  onLeaveSect(leaveMode);
                  setLeaveModalOpen(false);
                }}
                className="h-10 rounded-lg bg-[#c04848] px-4 text-xs font-semibold text-white hover:bg-[#df6464]"
              >
                {leaveMode === 'defection' ? 'Xác nhận phản xuất' : 'Xác nhận rời tông môn'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ItemDetailModal
        open={Boolean(inspectItem)}
        itemId={inspectItem?.itemId}
        itemDef={inspectItem ? ITEM_MAP[inspectItem.itemId] : undefined}
        player={player}
        customPriceLabel={inspectItem?.priceLabel}
        onClose={() => setInspectItem(null)}
      />
    </div>
  );
};

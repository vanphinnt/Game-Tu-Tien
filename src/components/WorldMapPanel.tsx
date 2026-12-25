import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Crown,
  Info,
  Leaf,
  Lock,
  Search,
  ShoppingBag,
  Sparkles,
  Swords,
  Users,
} from 'lucide-react';
import {
  ALL_ITEMS,
  ENEMY_MAP,
  ITEM_MAP,
  LOCATION_MAP,
  LOCATIONS,
  NON_SECT_FACTION_MAP,
  REALMS,
  SECT_MAP,
  TECHNIQUE_MAP,
  WORLD_CONTINENT_MAP,
  WORLD_REGIONS_CLEAN,
  WORLD_REGION_MAP,
  getFullRealmName,
} from '../data/gameData';
import { getLocationShopItems } from '../data/shopCatalogData';
import { canPurchaseItemByRealm, resolveGradeInfo } from '../data/tierSystem';
import {
  INHERITANCE_TIER_META,
  getTechniqueCultivationMultiplier,
  inferInheritanceTier,
  inferLocationEnvironment,
  inferMaxCultivationRealmIndex,
} from '../engine/techniqueAffinity';
import { getCultivationRateBreakdown } from '../engine/simulation';
import { getEnemyLootPreview } from '../engine/monsterLoot';
import { compareTravelModes, getJourneyProgressLabel } from '../engine/pathfinding';
import {
  ROUTE_MODE_WEIGHTS,
  TRAVEL_MODE_CONFIG,
  getExpeditionCompanionBonus,
} from '../data/travelConfig';
import { getLocationRealmProfile } from '../data/worldProgressionConfig';
import { SECRET_REALMS } from '../data/phase4Data';
import {
  getLocationSecretNodes,
  getSecretRealmEntry,
  isSecretRealmDiscovered,
  type LocationInspectMode,
} from '../engine/realmsRuins';
import {
  canTravelToLocation,
  getBossAvailability,
  getLocationAccessProfile,
  getLocationRequiredRealm,
  getLocationUnlockReason,
} from '../engine/worldExpansion';
import {
  ACTION_GAME_DAYS,
  formatGameActionDuration,
  formatGameActionDurationRange,
} from '../engine/worldTime';
import { getInnAtLocation } from '../engine/innEngine';
import { getRoamingBossesAtLocation } from '../engine/roamingBossEngine';
import {
  getInterContinentRoutesFromCity,
  getRouteEffectiveStatus,
  isMajorCityForInterContinentTeleport,
} from '../data/stage11_2/interContinentTeleport';
import type { InnRumorTier, LocationType, NpcState, PlayerState, TravelMethod, TravelRouteMode, WorldState } from '../types/game';
import { CreaturePixelSprite, ElementPixelIcon } from './pixel';
import { ContinentMapStage } from './world/ContinentMapStage';
import { ItemDetailModal } from './ItemDetailModal';
import { InnPanel } from './InnPanel';

interface Props {
  player: PlayerState;
  world: WorldState;
  npcs: NpcState[];
  onTravel: (locationId: string, method?: TravelMethod) => void;
  onGather: () => void;
  onExplore: () => void;
  onFightLocal: () => void;
  onFightBoss?: (bossId: string) => void;
  onBuyItem: (itemId: string) => void;
  onSelectNpcTab: () => void;
  onStartJourney?: (destinationId: string, mode?: TravelRouteMode) => void;
  onStepJourney?: () => void;
  onAutoRunJourney?: () => void;
  onPauseJourney?: () => void;
  onCancelJourney?: () => void;
  focusLocationId?: string | null;
  scrollToNavTrigger?: number;
  onChallengeRoamingBoss?: (bossId: string) => void;
  onRestInn?: (days: number) => void;
  onBuyInnItem?: (itemId: string) => void;
  onInquireInnRumor?: (tier: InnRumorTier) => void;
  onRepairTeleportRoute?: (routeId: string) => void;
  onInspectLocationSecrets?: (mode: LocationInspectMode) => void;
  onResolveLocationSecretNode?: (nodeId: string, approach: 'deduce' | 'element' | 'item' | 'force') => void;
  onOpenSecretRealmTab?: () => void;
}

const LOCATION_TYPE_LABEL: Partial<Record<LocationType, string>> = {
  pham_nhan: 'Phàm thành',
  phuong_thi: 'Phường thị',
  tong_mon: 'Tông môn',
  gia_toc: 'Gia tộc',
  rung_yeu_thu: 'Rừng yêu',
  dong_phu: 'Động phủ',
  bi_canh: 'Bí cảnh',
  di_tich: 'Di tích',
  cam_dia: 'Cấm địa',
  thanh_tri: 'Thành trì',
  thon_tran: 'Thôn trấn',
  linh_mach: 'Linh mạch',
  son_mach: 'Sơn mạch',
  dam_lay: 'Đầm lầy',
  sa_mac: 'Sa mạc',
  bien_sau: 'Biển sâu',
  hang_dong: 'Hang động',
  chien_truong_co: 'Chiến trường cổ',
  thien_tai_bao: 'Thiên tai bảo',
};

const TRAVEL_METHOD_ORDER: TravelMethod[] = ['walk', 'fly', 'teleport', 'expedition'];
const TRAVEL_METHOD_BADGE: Record<TravelMethod, string> = {
  walk: 'An toàn · 0 LT',
  fly: 'Nhanh ~45% · MP',
  teleport: '1 ngày · Trận',
  expedition: 'Đội hình · Tu vi',
};

export const WorldMapPanel: React.FC<Props> = ({
  player,
  world,
  npcs,
  onTravel,
  onGather,
  onExplore,
  onFightLocal,
  onFightBoss,
  onBuyItem,
  onSelectNpcTab,
  onStartJourney,
  onStepJourney,
  onAutoRunJourney,
  onPauseJourney,
  onCancelJourney,
  focusLocationId,
  scrollToNavTrigger,
  onChallengeRoamingBoss,
  onRestInn,
  onBuyInnItem,
  onInquireInnRumor,
  onRepairTeleportRoute,
  onInspectLocationSecrets,
  onResolveLocationSecretNode,
  onOpenSecretRealmTab,
}) => {
  const currentLoc = LOCATION_MAP[world.locationId] ?? LOCATIONS[0];
  const [selectedId, setSelectedId] = useState(focusLocationId || world.locationId);
  const [continentId, setContinentId] = useState<string>(
    LOCATION_MAP[focusLocationId || world.locationId]?.continentId ?? currentLoc.continentId ?? 'chau_dong_lam'
  );
  const [regionId, setRegionId] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [travelMethod, setTravelMethod] = useState<TravelMethod>('walk');
  const [routeMode, setRouteMode] = useState<TravelRouteMode>('balanced');
  const [inspectItemId, setInspectItemId] = useState<string | null>(null);
  const [inspectPriceLabel, setInspectPriceLabel] = useState<string | undefined>(undefined);
  const [innOpen, setInnOpen] = useState(false);
  const navPanelRef = useRef<HTMLDivElement | null>(null);
  const localInn = useMemo(() => getInnAtLocation(world.locationId), [world.locationId]);
  const localRoamingBosses = useMemo(
    () => getRoamingBossesAtLocation(world, world.locationId),
    [world]
  );

  useEffect(() => {
    setSelectedId(world.locationId);
    const loc = LOCATION_MAP[world.locationId];
    if (loc?.continentId) {
      setContinentId(loc.continentId);
      setRegionId('all');
    }
  }, [world.locationId]);

  useEffect(() => {
    if (!focusLocationId) return;
    const loc = LOCATION_MAP[focusLocationId];
    if (!loc) return;
    setSelectedId(focusLocationId);
    if (loc.continentId) {
      setContinentId(loc.continentId);
      setRegionId('all');
    }
  }, [focusLocationId]);

  useEffect(() => {
    if (!scrollToNavTrigger) return;
    const t = window.setTimeout(() => {
      navPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
    return () => window.clearTimeout(t);
  }, [scrollToNavTrigger]);

  const selected = LOCATION_MAP[selectedId] ?? currentLoc;
  const isHere = selected.id === world.locationId;
  const inSeclusion = Boolean(player.seclusion?.active);

  const huyenAmEntry = getSecretRealmEntry(world, 'sr_huyen_am');
  const srOpenDays = huyenAmEntry?.openDaysLeft ?? world.secretRealmOpenDays ?? 0;
  const srCooldown = huyenAmEntry?.cooldownDaysLeft ?? world.secretRealmCooldown ?? 0;

  const continentRegions = useMemo(
    () => WORLD_REGIONS_CLEAN.filter((r) => r.continentId === continentId),
    [continentId]
  );

  const filteredLocations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LOCATIONS.filter((loc) => {
      if (loc.continentId !== continentId) return false;
      if (regionId !== 'all' && loc.regionId !== regionId) return false;
      if (typeFilter !== 'all' && loc.type !== typeFilter) return false;
      if (q && !loc.name.toLowerCase().includes(q) && !loc.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [continentId, regionId, typeFilter, search]);

  const handleSelectContinent = (cid: string) => {
    setContinentId(cid);
    setRegionId('all');
  };

  const handleSelectLocation = (locId: string) => {
    setSelectedId(locId);
    const loc = LOCATION_MAP[locId];
    if (loc?.continentId && loc.continentId !== continentId) {
      setContinentId(loc.continentId);
      setRegionId('all');
    }
  };

  const selectedContinent = selected.continentId ? WORLD_CONTINENT_MAP[selected.continentId] : undefined;
  const selectedRegion = selected.regionId ? WORLD_REGION_MAP[selected.regionId] : undefined;
  const localNpcs = npcs.filter((n) => n.alive && n.locationId === selected.id);
  const exploredSet = new Set(player.exploredLocationIds ?? []);
  const visitedSet = new Set(player.visitedLocations ?? []);
  const selectedAccess = getLocationAccessProfile(player, world, selected.id);
  const selectedLockReason = selectedAccess.lockReason;
  const selectedRequiredRealm = selectedAccess.minAccessRealm;
  const selectedRecommendedRealm = selectedAccess.recommendedMinRealm;
  const isRiskyEntry = Boolean(selectedAccess.dangerWarning && !isHere);
  const travelCheck = canTravelToLocation(player, world, selected.id, travelMethod);
  const resourceAbundance = Math.round(world.locationResources?.[selected.id] ?? 100);
  const activeTech = TECHNIQUE_MAP[player.activeTechniqueId] ?? TECHNIQUE_MAP.dan_khi_quyet;
  const currentRateBreakdown = useMemo(
    () => getCultivationRateBreakdown(player, world),
    [player, world]
  );
  const selectedRateBreakdown = useMemo(
    () =>
      selected.id === world.locationId
        ? currentRateBreakdown
        : getCultivationRateBreakdown(player, { ...world, locationId: selected.id }),
    [player, world, selected.id, currentRateBreakdown]
  );
  const selectedLocAff = selectedRateBreakdown.locationAffinity;
  const rateDelta = selectedRateBreakdown.dailyRate - currentRateBreakdown.dailyRate;
  const shopItems = useMemo(
    () => (selected.hasShop ? getLocationShopItems(selected, ALL_ITEMS, 28) : []),
    [selected]
  );

  const selectedEnemies = (selected.enemyIds ?? [])
    .map((eid) => ENEMY_MAP[eid])
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  const selectedBosses = (selected.bossIds ?? [])
    .map((bid) => ENEMY_MAP[bid])
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  const connectedLocs = (selected.connectedLocationIds ?? [])
    .map((cid) => LOCATION_MAP[cid])
    .filter((l): l is NonNullable<typeof l> => Boolean(l));

  return (
    <div className="space-y-5">
      {/* Interactive 5-Continent Map Stage */}
      <ContinentMapStage
        continentId={continentId}
        selectedId={selected.id}
        player={player}
        world={world}
        exploredSet={exploredSet}
        srOpenDays={srOpenDays}
        srCooldown={srCooldown}
        onSelectContinent={handleSelectContinent}
        onSelectLocation={handleSelectLocation}
        onRequestMoveToLocation={(locId) => {
          handleSelectLocation(locId);
          window.setTimeout(() => {
            navPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 50);
        }}
      />

      {/* Region, Filter & Location Browser */}
      <div className="surface-panel rounded-xl p-4">
        <div className="mb-3 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#9d8e76]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm địa điểm..."
              className="min-h-[44px] w-full rounded-lg border border-[#574534]/60 bg-[#0c0b09] pr-3 pl-8 text-xs text-[#ede4d3] placeholder:text-[#786b58] focus:border-[#d4a853] focus:outline-none"
            />
          </div>
          <select
            value={regionId}
            onChange={(e) => setRegionId(e.target.value)}
            className="min-h-[44px] w-full min-w-0 rounded-lg border border-[#574534]/60 bg-[#0c0b09] px-2.5 text-xs text-[#ede4d3] focus:border-[#d4a853] focus:outline-none sm:w-auto"
          >
            <option value="all">Tất cả khu vực ({continentRegions.length})</option>
            {continentRegions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="min-h-[44px] w-full min-w-0 rounded-lg border border-[#574534]/60 bg-[#0c0b09] px-2.5 text-xs text-[#ede4d3] focus:border-[#d4a853] focus:outline-none sm:w-auto"
          >
            <option value="all">Mọi loại địa điểm</option>
            {Object.entries(LOCATION_TYPE_LABEL).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
        </div>

        <div className="grid max-h-[260px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {filteredLocations.length === 0 ? (
            <div className="col-span-full py-6 text-center text-xs text-[#9d8e76]">
              Không tìm thấy địa điểm phù hợp bộ lọc.
            </div>
          ) : (
            filteredLocations.map((loc) => {
              const active = loc.id === selected.id;
              const current = loc.id === world.locationId;
              const explored = exploredSet.has(loc.id);
              const visited = visitedSet.has(loc.id);
              const locked = Boolean(getLocationUnlockReason(player, world, loc.id));
              const reqRealm = getLocationRequiredRealm(loc);
              const realmLocked = player.realmIndex < reqRealm;
              const hasBoss = (loc.bossIds?.length ?? 0) > 0;
              const locEnv = inferLocationEnvironment(loc);
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => handleSelectLocation(loc.id)}
                  className={`min-h-[52px] rounded-lg border p-2.5 text-left transition-colors ${
                    current
                      ? 'border-[#4fd1b0] bg-[#144d3e]/25'
                      : active
                        ? 'border-[#f2d99b] bg-[#29211a]/80'
                        : locked
                          ? 'border-[#574534]/35 bg-[#0c0b09]/50 opacity-70 hover:opacity-90'
                          : 'border-[#574534]/50 bg-[#0c0b09]/70 hover:border-[#a87f31]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <span className="truncate text-xs font-semibold text-[#f4ecdd]">{loc.name}</span>
                    <span className="shrink-0 text-[10px] text-[#d4a853] font-tabular">
                      Lv.{loc.dangerLevel}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] text-[#9d8e76] font-tabular">
                    <span>{LOCATION_TYPE_LABEL[loc.type] ?? loc.type}</span>
                    <span>· x{loc.qiDensity.toFixed(1)}</span>
                    <span className="text-[#c8ba9f]">· Hệ {locEnv.dominantElement}</span>
                    <span>· {locEnv.qiStabilityLabel}</span>
                    {reqRealm > 0 && (
                      <span className={realmLocked ? 'text-[#df6464]' : 'text-[#c8ba9f]'}>
                        · Cần {REALMS[reqRealm]?.shortName ?? `CG${reqRealm}`}
                      </span>
                    )}
                    {current && <span className="text-[#4fd1b0]">· Đang ở</span>}
                    {!current && explored && <span className="text-[#7ee3c7]">Đã khám</span>}
                    {!current && !explored && visited && <span className="text-[#c8ba9f]">Đã tới</span>}
                    {locked && !realmLocked && (
                      <span className="inline-flex items-center gap-0.5 text-[#df6464]">
                        <Lock className="h-2.5 w-2.5" /> Khóa
                      </span>
                    )}
                    {hasBoss && (
                      <span className="inline-flex items-center gap-0.5 text-[#e59a54]">
                        <Crown className="h-2.5 w-2.5" /> Boss
                      </span>
                    )}
                    {loc.hasTeleportArray && (
                      <span className="inline-flex items-center gap-0.5 text-[#6ea8dc]">
                        <Sparkles className="h-2.5 w-2.5" /> TP
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Selected Location Detail & Shop */}
      <div
        id="world-navigation-panel"
        ref={navPanelRef}
        className="grid scroll-mt-20 grid-cols-1 gap-5 lg:grid-cols-12"
      >
        <div className="surface-panel rounded-xl p-4 sm:p-5 lg:col-span-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h3 className="font-display text-xl font-bold text-[#f4ecdd] break-words">{selected.name}</h3>
              <div className="mt-0.5 text-xs text-[#9d8e76]">
                {selectedContinent?.name ?? ''} {selectedRegion ? `· ${selectedRegion.name}` : ''} ·{' '}
                {LOCATION_TYPE_LABEL[selected.type] ?? selected.type}
              </div>
            </div>
            <div className="text-left text-xs font-tabular sm:text-right">
              <div className="text-[#d4a853]">
                Linh khí x{selected.qiDensity.toFixed(2)} · Nguy hiểm {selected.dangerLevel}
              </div>
              {selected.qiBreakdown && (
                <div className="mt-0.5 text-[10px] text-[#a7977e]">
                  Cơ sở {selected.qiBreakdown.baseQi.toFixed(2)}
                  {selected.qiBreakdown.spiritVeinBonus > 0 ? ` · Mạch +${selected.qiBreakdown.spiritVeinBonus.toFixed(2)}` : ''}
                  {selected.qiBreakdown.formationBonus > 0 ? ` · Trận +${selected.qiBreakdown.formationBonus.toFixed(2)}` : ''}
                  {selected.qiBreakdown.terrainBonus !== 0 ? ` · Địa hình ${selected.qiBreakdown.terrainBonus > 0 ? '+' : ''}${selected.qiBreakdown.terrainBonus.toFixed(2)}` : ''}
                  {selected.qiBreakdown.specialBonus > 0 ? ` · Đặc thù +${selected.qiBreakdown.specialBonus.toFixed(2)}` : ''}
                </div>
              )}
              <div className={player.realmIndex < selectedRequiredRealm ? 'text-[#df6464]' : 'text-[#c8ba9f]'}>
                Yêu cầu vào: {REALMS[selectedRequiredRealm]?.name ?? `Cảnh giới ${selectedRequiredRealm}`}
              </div>
              {(() => {
                const minRec = selected.recommendedMinRealm ?? selectedRecommendedRealm;
                const maxRec = selected.recommendedMaxRealm ?? minRec;
                const dangerR = selected.dangerRealm ?? maxRec;
                const factionName = selected.controllingFactionId
                  ? (SECT_MAP[selected.controllingFactionId]?.name ??
                    NON_SECT_FACTION_MAP[selected.controllingFactionId]?.name ??
                    null)
                  : null;
                return (
                  <>
                    <div className={player.realmIndex < minRec ? 'text-[#e59a54]' : 'text-[#9d8e76]'}>
                      Khuyến nghị:{' '}
                      {minRec === maxRec
                        ? REALMS[minRec]?.shortName ?? `CG${minRec}`
                        : `${REALMS[minRec]?.shortName ?? `CG${minRec}`}–${REALMS[maxRec]?.shortName ?? `CG${maxRec}`}`}
                      {dangerR > maxRec ? ` · Rủi ro ${REALMS[dangerR]?.shortName ?? `CG${dangerR}`}` : ''}
                    </div>
                    {factionName && (
                      <div className="text-[#7ee3c7]">Thế lực chủ quản: {factionName}</div>
                    )}
                  </>
                );
              })()}
              <div className="text-[#4fd1b0]">Trữ lượng tài nguyên: {resourceAbundance}%</div>
            </div>
          </div>

          <p className="mt-2.5 text-sm leading-relaxed text-[#c8ba9f]">{selected.description}</p>

          {/* Stage 11.4 Extended: Location Environmental Affinity & Cultivation Forecast */}
          <div className="mt-3 rounded-xl border border-[#2e3b46] bg-[#0c0f12]/80 p-3 text-xs space-y-2 font-tabular">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#f2d99b]">
                Môi trường linh khí · {selectedLocAff.specialTraitLabel}
              </span>
              <span
                className={`font-bold ${
                  selectedLocAff.multiplier > 1.05
                    ? 'text-[#4fd1b0]'
                    : selectedLocAff.multiplier < 0.95
                      ? 'text-[#df6464]'
                      : 'text-[#ede4d3]'
                }`}
              >
                Tương hợp ×{selectedLocAff.multiplier.toFixed(2)} ({selectedLocAff.relationLabel})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#c8ba9f]">
              <span>
                Linh mạch: <strong className="text-[#ede4d3]">Hệ {selectedLocAff.dominantElement}</strong>
                {selectedLocAff.secondaryElement ? ` (phụ ${selectedLocAff.secondaryElement})` : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Độ ổn định:{' '}
                <strong
                  className={
                    selectedLocAff.qiStability === 'chaotic'
                      ? 'text-[#df6464]'
                      : selectedLocAff.qiStability === 'fluctuating'
                        ? 'text-[#e59a54]'
                        : 'text-[#7ee3c7]'
                  }
                >
                  {selectedLocAff.qiStabilityLabel}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>Chủ tu hiện tại: {activeTech.name}</span>
            </div>

            <p className="text-[11px] text-[#9aa6b2]">{selectedLocAff.envCultivationNote}</p>
            <p className="text-[11px] text-[#7ee3c7]">{selectedLocAff.note}</p>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#24303a] pt-2 text-[11px]">
              <span className="text-[#9aa6b2]">
                {isHere ? 'Tốc độ tu luyện hiện tại:' : 'Tốc độ tu luyện dự kiến nếu tới đây:'}
              </span>
              <span className="font-bold text-[#4fd1b0]">
                +{selectedRateBreakdown.dailyRate.toLocaleString('vi-VN')} / ngày
                {!isHere && rateDelta !== 0 && (
                  <span className={rateDelta > 0 ? 'ml-1.5 text-[#7ee3c7]' : 'ml-1.5 text-[#df6464]'}>
                    ({rateDelta > 0 ? `+${rateDelta.toLocaleString('vi-VN')}` : rateDelta.toLocaleString('vi-VN')} so với hiện tại)
                  </span>
                )}
              </span>
            </div>
          </div>

          {selectedLockReason && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#df6464]/50 bg-[#2d1414]/40 px-3 py-2 text-xs text-[#df6464]">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>{selectedLockReason}</span>
            </div>
          )}

          {isRiskyEntry && selectedAccess.dangerWarning && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#e59a54]/45 bg-[#2d1e10]/40 px-3 py-2 text-xs text-[#e59a54]">
              <span>{selectedAccess.dangerWarning}</span>
            </div>
          )}

          {/* Resources */}
          <div className="mt-4 border-t border-[#574534]/40 pt-3">
            <div className="mb-1.5 text-xs text-[#9d8e76]">Tài nguyên có thể thu thập</div>
            {selected.gatherPool.length === 0 ? (
              <div className="text-xs text-[#9d8e76]">Chưa ghi nhận tài nguyên nổi bật.</div>
            ) : (
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#4fd1b0]">
                {selected.gatherPool.map((g) => (
                  <button
                    key={g.itemId}
                    type="button"
                    onClick={() => {
                      setInspectPriceLabel(undefined);
                      setInspectItemId(g.itemId);
                    }}
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    <span>{ITEM_MAP[g.itemId]?.name ?? g.itemId}</span>
                    <Info className="h-3 w-3 opacity-70" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Stage 11.2 – City Urban Tier / Economy / Services & Inter-Continent Teleport Hub */}
          {(selected.urbanTier || selected.economyTrait || isMajorCityForInterContinentTeleport(selected)) && (
            <div className="mt-4 space-y-3 border-t border-[#574534]/40 pt-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {selected.urbanTier && (
                  <span className="rounded border border-[#d4a853]/60 bg-[#2a2115] px-2 py-0.5 text-[11px] font-semibold text-[#f2d99b]">
                    {selected.urbanTier === 'dai_thanh'
                      ? 'Đại Thành Thị'
                      : selected.urbanTier === 'trung_thanh'
                        ? 'Trung Thành Thị'
                        : 'Tiểu Thành Thị'}
                  </span>
                )}
                {selected.hasInterContinentTeleport && (
                  <span className="rounded border border-[#4fd1b0]/60 bg-[#144d3e]/35 px-2 py-0.5 text-[11px] font-semibold text-[#7ee3c7]">
                    Có Đại Trận Truyền Tống Liên Châu
                  </span>
                )}
              </div>
              {selected.economyTrait && (
                <p className="text-[#c8ba9f] leading-relaxed">{selected.economyTrait}</p>
              )}
              {(selected.serviceTags?.length ?? 0) > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selected.serviceTags!.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-[#574534]/45 bg-[#0c0b09]/70 px-2 py-0.5 text-[10px] text-[#b3a58c]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Inter-Continent Teleport Panel — strictly for Major Cities */}
              {isMajorCityForInterContinentTeleport(selected) && (() => {
                const routes = getInterContinentRoutesFromCity(selected.id);
                if (routes.length === 0) return null;
                return (
                  <div className="rounded-lg border border-[#4fd1b0]/40 bg-[#0d1f1b]/70 p-3 space-y-2">
                    <div className="font-semibold text-[#7ee3c7]">
                      Mạng lưới Truyền Tống Liên Châu từ {selected.name}
                    </div>
                    <div className="space-y-1.5">
                      {routes.map(({ route, targetCityId, targetContinentId }) => {
                        const targetCity = LOCATION_MAP[targetCityId];
                        const targetCont = WORLD_CONTINENT_MAP[targetContinentId];
                        const eff = getRouteEffectiveStatus(route, player, world);
                        const meetsRealm = player.realmIndex >= (route.minRealm ?? 0);
                        const canHop =
                          isHere &&
                          !inSeclusion &&
                          eff.status === 'open' &&
                          meetsRealm &&
                          player.spiritStones >= route.baseStoneCost;
                        return (
                          <div
                            key={route.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#574534]/45 bg-[#0c0b09]/80 px-2.5 py-2"
                          >
                            <div className="min-w-0">
                              <div className="font-medium text-[#ede4d3]">
                                → {targetCity?.name ?? targetCityId}{' '}
                                <span className="text-[10px] text-[#9d8e76]">({targetCont?.name ?? targetContinentId})</span>
                              </div>
                              <div className="text-[10px] text-[#9d8e76] font-tabular">
                                Phí: {route.baseStoneCost} LT · Yêu cầu: {REALMS[route.minRealm ?? 0]?.name ?? 'LK'} ·{' '}
                                <span
                                  className={
                                    eff.status === 'open'
                                      ? 'text-[#7ee3c7]'
                                      : eff.status === 'damaged'
                                        ? 'text-[#e59a54]'
                                        : 'text-[#df6464]'
                                  }
                                >
                                  {eff.status === 'open'
                                    ? 'Hoạt động'
                                    : eff.status === 'damaged'
                                      ? `Hư hại (tu bổ ${route.repairStoneCost ?? 1000} LT)`
                                      : 'Đang phong tỏa'}
                                </span>
                              </div>
                              {eff.status !== 'open' && eff.reason && (
                                <div className="text-[10px] text-[#e8c474]">{eff.reason}</div>
                              )}
                            </div>
                            <div className="flex shrink-0 gap-1.5">
                              {eff.status === 'damaged' && onRepairTeleportRoute && (
                                <button
                                  type="button"
                                  disabled={player.spiritStones < (route.repairStoneCost ?? 1000)}
                                  onClick={() => onRepairTeleportRoute(route.id)}
                                  className="h-8 rounded border border-[#e59a54]/70 bg-[#2d1e10] px-2.5 text-[11px] font-semibold text-[#f2d99b] hover:bg-[#3f2915] disabled:opacity-40"
                                >
                                  Tu bổ ({route.repairStoneCost ?? 1000} LT)
                                </button>
                              )}
                              {eff.status === 'open' && (
                                <button
                                  type="button"
                                  disabled={!canHop}
                                  onClick={() => onTravel(targetCityId, 'teleport')}
                                  className="h-8 rounded bg-[#2da687] px-2.5 text-[11px] font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] disabled:opacity-40"
                                >
                                  {!isHere ? 'Cần tới đây' : !meetsRealm ? 'Chưa đủ CG' : 'Truyền tống'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Zone Monsters / Enemies */}
          <div className="mt-4 border-t border-[#574534]/40 pt-3">
            <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#ede4d3]">
              <Swords className="h-3.5 w-3.5 text-[#df6464]" />
              <span>Yêu thú / Kẻ địch xuất hiện ({selectedEnemies.length})</span>
            </div>
            {selectedEnemies.length === 0 ? (
              <div className="text-xs text-[#9d8e76]">Khu vực an toàn, không có yêu thú thường trực.</div>
            ) : (
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {selectedEnemies.map((enemy) => {
                  const preview = getEnemyLootPreview(enemy);
                  return (
                    <div
                      key={enemy.id}
                      className="flex items-center gap-2.5 rounded-lg border border-[#574534]/45 bg-[#120f0c]/75 px-2.5 py-1.5"
                    >
                      <CreaturePixelSprite
                        enemyId={enemy.id}
                        name={enemy.name}
                        element={enemy.element}
                        showShadow={false}
                        className="h-10 w-10 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium text-[#ede4d3]">{enemy.name}</div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#9d8e76]">
                          <ElementPixelIcon element={enemy.element} className="h-3 w-3" />
                          <span>{enemy.element}</span>
                          <span>·</span>
                          <span className="truncate">
                            {REALMS[enemy.realmIndex]?.name ?? `Cảnh giới ${enemy.realmIndex}`}
                          </span>
                        </div>
                        {preview.guaranteed.length > 0 && (
                          <div className="mt-0.5 truncate text-[10px] text-[#7ee3c7]/80">
                            Rơi: {preview.guaranteed.join(', ')} · Pháp bảo/Bí tịch
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* World Bosses */}
          {selectedBosses.length > 0 && (
            <div className="mt-4 border-t border-[#574534]/40 pt-3">
              <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#e59a54]">
                <Crown className="h-3.5 w-3.5" />
                <span>Boss / Cường Địch Trấn Thủ</span>
              </div>
              <div className="space-y-2">
                {selectedBosses.map((boss) => {
                  const avail = getBossAvailability(player, world, boss.id);
                  return (
                    <div
                      key={boss.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e59a54]/40 bg-[#1d150c]/70 px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <CreaturePixelSprite
                          enemyId={boss.id}
                          name={boss.name}
                          element={boss.element}
                          showShadow={false}
                          className="h-11 w-11 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#f2d99b]">
                            <span>{boss.name}</span>
                            <ElementPixelIcon element={boss.element} className="h-3 w-3" />
                            <span className="font-normal text-[#9d8e76]">
                              ({REALMS[boss.realmIndex]?.name ?? boss.realmIndex})
                            </span>
                          </div>
                          <div className="text-[11px] text-[#9d8e76]">
                            {avail.ok
                              ? avail.isFirstKill
                                ? 'Chưa hạ gục · Có thưởng Lần đầu!'
                                : 'Đã tái xuất · Có thưởng Tái chiến'
                              : avail.reason}
                          </div>
                        </div>
                      </div>
                      {isHere && onFightBoss && (
                        <button
                          type="button"
                          disabled={inSeclusion || !avail.ok}
                          onClick={() => onFightBoss(boss.id)}
                          className="inline-flex min-h-[40px] shrink-0 flex-col items-center justify-center rounded-lg border border-[#e59a54]/70 bg-[#e59a54]/15 px-3 py-1 text-xs font-semibold text-[#f2d99b] hover:bg-[#e59a54]/25 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Swords className="h-3.5 w-3.5" />
                            <span>Khiêu chiến</span>
                          </span>
                          <span className="text-[10px] font-normal text-[#f2d99b]/75 font-tabular">
                            {formatGameActionDuration(ACTION_GAME_DAYS.boss)}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stage 11: Roaming Bosses currently present at player's location */}
          {localRoamingBosses.length > 0 && (
            <div className="mt-4 rounded-lg border border-[#c04848]/65 bg-[#231416]/90 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#f2a3a3]">
                <Crown className="h-4 w-4 text-[#df6464]" />
                <span>Boss Lưu Động đang có mặt!</span>
              </div>
              <div className="space-y-2">
                {localRoamingBosses.map(({ def, state }) => {
                  const daysLeft = Math.max(0, state.departDay - world.day);
                  return (
                    <div
                      key={def.id}
                      className="flex flex-col gap-2 rounded border border-[#c04848]/45 bg-[#120b0c]/80 p-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[#f4ecdd]">{def.name}</div>
                        <div className="text-[11px] text-[#c8ba9f]">
                          Cảnh giới {REALMS[def.realmIndex]?.name} · Rời đi sau {daysLeft} ngày (Ngày {state.departDay})
                        </div>
                      </div>
                      {onChallengeRoamingBoss && (
                        <button
                          type="button"
                          onClick={() => onChallengeRoamingBoss(def.id)}
                          className="inline-flex min-h-[44px] shrink-0 flex-col items-center justify-center rounded-lg bg-[#c04848] px-3 py-1 text-xs font-semibold text-[#f4ecdd] hover:bg-[#d95b5b]"
                        >
                          <span>Khiêu chiến Boss</span>
                          <span className="text-[10px] font-normal text-[#f4ecdd]/80 font-tabular">
                            {formatGameActionDuration(ACTION_GAME_DAYS.roamingBoss)}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stage 11: Local Inn button & expandable InnPanel */}
          {localInn && (
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => setInnOpen((prev) => !prev)}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-[#d4a853]/55 bg-[#1e1912] px-3.5 py-2 text-xs font-semibold text-[#f2d99b] hover:border-[#e8c474]"
              >
                <span>{innOpen ? `Đóng ${localInn.name}` : `Vào ${localInn.name} (Nghỉ ngơi · Mua nhu yếu · Hỏi tin Boss)`}</span>
                <span className="text-[11px] text-[#4fd1b0]">{localInn.serviceTier === 'full' ? 'Đầy đủ' : 'Nhỏ'}</span>
              </button>
              {innOpen && onRestInn && onBuyInnItem && onInquireInnRumor && (
                <InnPanel
                  player={player}
                  world={world}
                  onRest={onRestInn}
                  onBuyItem={onBuyInnItem}
                  onInquireRumor={onInquireInnRumor}
                  onInspectItem={(itemId, priceLabel) => {
                    setInspectItemId(itemId);
                    setInspectPriceLabel(priceLabel);
                  }}
                  onClose={() => setInnOpen(false)}
                  onNavigateToLocation={(locId) => {
                    setInnOpen(false);
                    setSelectedId(locId);
                  }}
                />
              )}
            </div>
          )}

          {/* Local NPCs */}
          <div className="mt-4 border-t border-[#574534]/40 pt-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#9d8e76]">
                <Users className="h-3.5 w-3.5" />
                Tu sĩ đang có mặt ({localNpcs.length})
              </span>
              {localNpcs.length > 0 && (
                <button type="button" onClick={onSelectNpcTab} className="text-[#4fd1b0] hover:underline">
                  Tới Nhân mạch
                </button>
              )}
            </div>
            {localNpcs.length === 0 ? (
              <div className="text-xs text-[#9d8e76]">Hiện không có tu sĩ nổi tiếng nào ở đây.</div>
            ) : (
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#ede4d3]">
                {localNpcs.map((n) => (
                  <span key={n.id}>
                    {n.name} ({getFullRealmName(n.realmIndex, n.stage).split(' · ')[0]})
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Connected routes */}
          {connectedLocs.length > 0 && (
            <div className="mt-4 border-t border-[#574534]/40 pt-3">
              <div className="mb-1.5 text-xs text-[#9d8e76]">
                Tuyến đường liền kề ({connectedLocs.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {connectedLocs.slice(0, 10).map((cl) => {
                  const clLocked = player.realmIndex < getLocationRequiredRealm(cl);
                  return (
                    <button
                      key={cl.id}
                      type="button"
                      onClick={() => handleSelectLocation(cl.id)}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] ${
                        clLocked
                          ? 'border-[#574534]/40 bg-[#0c0b09]/50 text-[#9d8e76] hover:border-[#752727]'
                          : 'border-[#574534]/60 bg-[#0c0b09]/70 text-[#c8ba9f] hover:border-[#d4a853] hover:text-[#f2d99b]'
                      }`}
                    >
                      {clLocked && <Lock className="h-2.5 w-2.5 text-[#df6464]" />}
                      <span>{cl.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {inSeclusion && (
            <div className="mt-4 rounded-lg border border-[#e59a54]/50 bg-[#2d1e10]/40 px-3 py-2 text-xs text-[#e59a54]">
              Đang bế quan trường kỳ — hãy xuất quan tại Động phủ trước khi di chuyển hoặc hành động.
            </div>
          )}

          {(() => {
            const profile = getLocationRealmProfile(selected);
            const commonRange =
              profile.commonMin === profile.commonMax
                ? REALMS[profile.commonMin]?.shortName
                : `${REALMS[profile.commonMin]?.shortName} – ${REALMS[profile.commonMax]?.shortName}`;
            return (
              <div className="mt-3 rounded-lg border border-[#574534]/40 bg-[#14110e]/80 px-3 py-2 text-[11px] space-y-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#c8ba9f]">
                  <span>{profile.continentName}</span>
                  <span>· Phổ biến: <strong className="text-[#ede4d3]">{commonRange}</strong></span>
                  <span>· Trần châu: <strong className="text-[#f2d99b]">{REALMS[profile.normalMax]?.shortName}</strong></span>
                  {profile.isForbiddenZone && <span className="text-[#df6464] font-semibold">· Cấm địa</span>}
                </div>
                {profile.exceptionEntries.length > 0 && (
                  <div className="text-[#e59a54]">
                    Ngoại lệ vượt cấp: {profile.exceptionEntries.map((ex) => `${ex.name} (${ex.kindLabel})`).join(' · ')}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Active Multi-Hop Journey Strip */}
          {player.activeJourney && (() => {
            const j = player.activeJourney;
            const remainingLegs = j.legs.slice(j.currentLegIndex);
            const remainDays = remainingLegs.reduce((s, l) => s + l.estimatedDays, 0);
            const remainStones = remainingLegs.reduce((s, l) => s + l.stoneCost, 0);
            const routeNames = j.routeNodeIds.map((nid) => LOCATION_MAP[nid]?.name ?? nid).join(' → ');
            return (
              <div
                id="active-journey-banner"
                className="mt-4 rounded-lg border border-[#d4a853]/55 bg-[#1f1912] p-3 text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[#f2d99b] font-semibold">
                    {LOCATION_MAP[j.originId]?.name ?? j.originId} → {LOCATION_MAP[j.destinationId]?.name ?? j.destinationId}
                    <span className="ml-2 font-tabular text-[#4fd1b0]">
                      {getJourneyProgressLabel(j)}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#c8ba9f]">
                    {j.status === 'paused'
                      ? 'Đang tạm dừng'
                      : j.status === 'stopped'
                        ? 'Đã dừng'
                        : 'Đang hành trình'}
                  </span>
                </div>
                <div className="text-[11px] text-[#b3a58c] leading-relaxed">{routeNames}</div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-tabular text-[#7ee3c7]">
                  <span>Còn lại: {remainDays} ngày</span>
                  {remainStones > 0 && <span className="text-[#f2d99b]">· {remainStones} LT</span>}
                  <span>· {remainingLegs.length} chặng</span>
                  <span className="text-[#c8ba9f]">
                    · {ROUTE_MODE_WEIGHTS[j.mode]?.label ?? j.mode}
                  </span>
                </div>
                {remainingLegs.length > 0 && (
                  <div className="text-[11px] text-[#c8ba9f]">
                    Chặng kế:{' '}
                    <span className="text-[#f2d99b]">
                      {LOCATION_MAP[remainingLegs[0].fromId]?.name ?? remainingLegs[0].fromId} →{' '}
                      {LOCATION_MAP[remainingLegs[0].toId]?.name ?? remainingLegs[0].toId}
                    </span>{' '}
                    ({TRAVEL_MODE_CONFIG[remainingLegs[0].method]?.label ?? remainingLegs[0].method}
                    {remainingLegs[0].edgeType === 'teleport' ? ' · Truyền tống' : ''}, {remainingLegs[0].estimatedDays} ngày)
                  </div>
                )}
                {j.stopReason && (
                  <div className="text-[11px] text-[#e59a54]">{j.stopReason}</div>
                )}
              <div className="flex flex-wrap gap-2">
                {player.activeJourney.status === 'in_progress' && onStepJourney && (
                  <button
                    type="button"
                    disabled={inSeclusion}
                    onClick={onStepJourney}
                    className="h-9 rounded-lg bg-[#d4a853] px-3 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:opacity-50"
                  >
                    Đi tiếp chặng
                  </button>
                )}
                {player.activeJourney.status === 'in_progress' && onAutoRunJourney && (
                  <button
                    type="button"
                    disabled={inSeclusion}
                    onClick={onAutoRunJourney}
                    className="h-9 rounded-lg bg-[#2da687] px-3 text-xs font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] disabled:opacity-50"
                  >
                    Tự động đi hết
                  </button>
                )}
                {onPauseJourney && (
                  <button
                    type="button"
                    onClick={onPauseJourney}
                    className="h-9 rounded-lg border border-[#a87f31] px-3 text-xs font-medium text-[#f2d99b] hover:bg-[#d4a853]/15"
                  >
                    {player.activeJourney.status === 'paused' ? 'Tiếp tục' : 'Tạm dừng'}
                  </button>
                )}
                {onCancelJourney && (
                  <button
                    type="button"
                    onClick={onCancelJourney}
                    className="h-9 rounded-lg border border-[#752727] px-3 text-xs font-medium text-[#df6464] hover:bg-[#752727]/20"
                  >
                    Hủy hành trình
                  </button>
                )}
              </div>
              </div>
            );
          })()}

          {/* Actions & Travel Methods */}
          {!isHere ? (
            <div className="mt-5 space-y-3 border-t border-[#574534]/40 pt-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {TRAVEL_METHOD_ORDER.map((methodId) => {
                  const cfg = TRAVEL_MODE_CONFIG[methodId];
                  const active = travelMethod === methodId;
                  const methodCheck = canTravelToLocation(player, world, selected.id, methodId);
                  return (
                    <button
                      key={methodId}
                      type="button"
                      onClick={() => setTravelMethod(methodId)}
                      title={cfg.description}
                      className={`rounded-lg border px-2 py-1.5 text-left text-[11px] transition-colors ${
                        active
                          ? 'border-[#d4a853] bg-[#d4a853]/15 text-[#f2d99b]'
                          : methodCheck.ok
                            ? 'border-[#574534]/50 bg-[#0c0b09] text-[#c8ba9f] hover:text-[#ede4d3]'
                            : 'border-[#574534]/35 bg-[#0c0b09]/60 text-[#7d705e] hover:text-[#b3a58c]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-semibold">
                        <span>{cfg.label}</span>
                        {!methodCheck.ok && <Lock className="h-2.5 w-2.5 shrink-0 text-[#df6464]/80" />}
                      </div>
                      <div className="mt-0.5 text-[10px] opacity-80">{TRAVEL_METHOD_BADGE[methodId]}</div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-lg border border-[#574534]/35 bg-[#0c0b09]/70 px-3 py-2 text-[11px] text-[#b3a58c] space-y-1">
                <div>{TRAVEL_MODE_CONFIG[travelMethod].description}</div>
                {travelMethod === 'expedition' && (() => {
                  const bonus = getExpeditionCompanionBonus(player);
                  return (
                    <div className="text-[#7ee3c7]">
                      Đội hình linh thú: {bonus.activeCount}/3 · Giảm phục kích -{bonus.ambushReductionPct}% · Tăng phát hiện +{bonus.discoveryBonusPct}%
                      {bonus.supplyDiscountPct > 0 ? ` · Giảm tiếp tế -${bonus.supplyDiscountPct}%` : ''}
                    </div>
                  );
                })()}
              </div>

              {travelCheck.ok ? (
                <button
                  type="button"
                  onClick={() => onTravel(selected.id, travelMethod)}
                  disabled={inSeclusion}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#d4a853] px-5 text-sm font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Compass className="h-4 w-4" />
                  <span>
                    {TRAVEL_MODE_CONFIG[travelMethod].label} · {travelCheck.days} ngày
                    {travelCheck.mpCost > 0 ? ` · ${travelCheck.mpCost} MP` : ''}
                    {travelCheck.stoneCost > 0 ? ` · ${travelCheck.stoneCost} LT` : ''}
                  </span>
                </button>
              ) : (
                <div className="rounded-lg border border-[#e59a54]/40 bg-[#2d1e10]/40 px-3 py-2 text-xs text-[#e59a54]">
                  {travelCheck.reason}
                </div>
              )}

              {/* Multi-hop Route Preview & Mode Comparison */}
              {(() => {
                const isAdjacent = (currentLoc.connectedLocationIds ?? []).includes(selected.id);
                if (isAdjacent && travelCheck.ok) return null;
                const modeRoutes = compareTravelModes(player, world, selected.id);
                const chosenRoute = modeRoutes[routeMode];
                const modeMeta = ROUTE_MODE_WEIGHTS[routeMode];
                return (
                  <div className="rounded-lg border border-[#574534]/55 bg-[#120f0c] p-3 text-xs space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#f2d99b]">Lộ trình tự động tìm đường</span>
                      <div className="flex gap-1">
                        {(['balanced', 'fastest', 'cheapest'] as const).map((mId) => (
                          <button
                            key={mId}
                            type="button"
                            onClick={() => setRouteMode(mId)}
                            className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
                              routeMode === mId
                                ? 'border-[#d4a853] bg-[#d4a853]/15 text-[#f2d99b]'
                                : 'border-[#574534]/45 text-[#9d8e76] hover:text-[#ede4d3]'
                            }`}
                          >
                            {ROUTE_MODE_WEIGHTS[mId].label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="text-[11px] text-[#9d8e76]">{modeMeta.description}</div>

                    {chosenRoute.reachable && chosenRoute.legs.length > 0 ? (
                      <>
                        <div className="text-[11px] text-[#c8ba9f] leading-relaxed">
                          <span className="text-[#9d8e76]">Xuất phát:</span>{' '}
                          <strong className="text-[#ede4d3]">{currentLoc.name}</strong>
                          {' → '}
                          <span className="text-[#9d8e76]">Đích:</span>{' '}
                          <strong className="text-[#f2d99b]">{selected.name}</strong>
                        </div>
                        <div className="space-y-1 rounded border border-[#574534]/40 bg-[#0c0b09]/75 p-2">
                          {chosenRoute.legs.map((leg, idx) => (
                            <div
                              key={`${leg.fromId}-${leg.toId}-${idx}`}
                              className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]"
                            >
                              <div className="min-w-0 text-[#ede4d3]">
                                <span className="mr-1.5 text-[#9d8e76] font-tabular">{idx + 1}.</span>
                                <span>{LOCATION_MAP[leg.fromId]?.name ?? leg.fromId}</span>
                                <span className="mx-1 text-[#9d8e76]">→</span>
                                <span>{LOCATION_MAP[leg.toId]?.name ?? leg.toId}</span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 text-[10px] font-tabular text-[#b3a58c]">
                                <span className="text-[#d4a853]">
                                  {TRAVEL_MODE_CONFIG[leg.method]?.label ?? leg.method}
                                </span>
                                <span className="text-[#78b9f0]">
                                  {leg.edgeType === 'teleport' ? 'Truyền tống' : 'Đường bộ'}
                                </span>
                                <span>{leg.estimatedDays} ngày</span>
                                {leg.stoneCost > 0 && <span className="text-[#f2d99b]">{leg.stoneCost} LT</span>}
                                {leg.mpCost > 0 && <span className="text-[#78b9f0]">{leg.mpCost} MP</span>}
                                {leg.requiresDonPhu && <span className="text-[#c084fc]">1 Độn phù</span>}
                              </div>
                              {leg.legNote && (
                                <div className="w-full pl-4 text-[10px] text-[#9d8e76]">{leg.legNote}</div>
                              )}
                            </div>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-tabular text-[#9d8e76]">
                          <span>{chosenRoute.legs.length} chặng</span>
                          <span>· {chosenRoute.totalDays} ngày</span>
                          {chosenRoute.totalStoneCost > 0 && <span className="text-[#f2d99b]">· {chosenRoute.totalStoneCost} LT</span>}
                          {chosenRoute.totalMpCost > 0 && <span className="text-[#78b9f0]">· {chosenRoute.totalMpCost} MP</span>}
                          {chosenRoute.totalDonPhu > 0 && <span className="text-[#c084fc]">· {chosenRoute.totalDonPhu} Độn phù</span>}
                          <span>· Nguy hiểm tối đa {chosenRoute.maxDangerLevel}</span>
                        </div>
                        {chosenRoute.warnings && chosenRoute.warnings.length > 0 && (
                          <div className="space-y-1 rounded border border-[#e59a54]/45 bg-[#2d1e10]/45 px-2.5 py-2 text-[11px] text-[#e59a54]">
                            {chosenRoute.warnings.map((w, i) => (
                              <div key={i}>⚠ {w}</div>
                            ))}
                          </div>
                        )}
                        {onStartJourney && (
                          <button
                            type="button"
                            disabled={inSeclusion}
                            onClick={() => onStartJourney(selected.id, routeMode)}
                            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#2da687] px-4 text-xs font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] disabled:opacity-50"
                          >
                            <Compass className="h-3.5 w-3.5" />
                            <span>Xác nhận hành trình ({chosenRoute.legs.length} chặng)</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="text-[11px] text-[#df6464]">
                        {chosenRoute.reason ?? 'Không tìm thấy lộ trình khả dụng.'}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap">
              <button
                type="button"
                disabled={inSeclusion}
                onClick={onGather}
                className="inline-flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg bg-[#2da687] px-4 py-1.5 text-xs font-semibold text-[#0c0b09] hover:bg-[#4fd1b0] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="inline-flex items-center gap-2">
                  <Leaf className="h-4 w-4" />
                  <span>Thu thập tài nguyên</span>
                </span>
                <span className="text-[10px] font-medium text-[#0c0b09]/75 font-tabular">
                  {formatGameActionDuration(ACTION_GAME_DAYS.gather)}
                </span>
              </button>
              <button
                type="button"
                disabled={inSeclusion}
                onClick={onExplore}
                className="inline-flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg border border-[#a87f31] px-4 py-1.5 text-xs font-medium text-[#f2d99b] hover:bg-[#d4a853]/15 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="inline-flex items-center gap-2">
                  <Compass className="h-4 w-4" />
                  <span>Thám hiểm</span>
                </span>
                <span className="text-[10px] text-[#c8ba9f]/85 font-tabular">
                  {formatGameActionDurationRange(ACTION_GAME_DAYS.exploreEncounter, ACTION_GAME_DAYS.exploreDefault)}
                </span>
              </button>
              <button
                type="button"
                disabled={inSeclusion || selected.enemyIds.length === 0}
                onClick={onFightLocal}
                className="inline-flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg border border-[#752727] px-4 py-1.5 text-xs font-medium text-[#df6464] hover:bg-[#752727]/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="inline-flex items-center gap-2">
                  <Swords className="h-4 w-4" />
                  <span>Săn yêu / Giao chiến</span>
                </span>
                <span className="text-[10px] text-[#df6464]/80 font-tabular">
                  {formatGameActionDuration(ACTION_GAME_DAYS.combat)}
                </span>
              </button>
            </div>
          )}

          {/* Stage 12 Active Exploration, Revealed Secret Nodes & Discovered Realms */}
          {(() => {
            const locProg = player.explorationState?.locationSecrets?.[selected.id];
            const revealedIds = new Set(locProg?.revealedNodeIds ?? []);
            const clearedIds = new Set(locProg?.clearedNodeIds ?? []);
            const locSecretNodes = getLocationSecretNodes(selected.id);
            const discoveredNodes = locSecretNodes.filter((n) => revealedIds.has(n.id));
            const discoveredRealmsHere = SECRET_REALMS.filter(
              (r) => r.locationId === selected.id && isSecretRealmDiscovered(player, world, r.id)
            );
            const regionHints = selected.regionId
              ? player.explorationState?.suspectedRegionHints?.[selected.regionId] ?? []
              : [];

            return (
              <div className="mt-4 border-t border-[#574534]/40 pt-3.5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#f2d99b]">
                    <Sparkles className="h-3.5 w-3.5 text-[#4fd1b0]" />
                    <span>Thám Hiểm Chủ Động & Dấu Vết Bí Ẩn</span>
                  </span>
                  <span className="text-[11px] text-[#9d8e76] font-tabular">
                    Đã dò: {locProg?.inspectCount ?? 0} lượt · Mở khóa: {clearedIds.size}/{locSecretNodes.length}
                  </span>
                </div>

                {isHere && onInspectLocationSecrets && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(
                      [
                        { mode: 'observe', label: 'Quan sát (1d)' },
                        { mode: 'sense', label: 'Quét thần thức (1d)' },
                        { mode: 'deduce', label: 'Phân tích dấu vết (1d)' },
                        { mode: 'wait_phenomenon', label: 'Chờ linh triều (2d)' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.mode}
                        type="button"
                        disabled={inSeclusion}
                        onClick={() => onInspectLocationSecrets(m.mode)}
                        className="min-h-[44px] rounded-lg border border-[#574534]/70 bg-[#12100d] px-2.5 py-1.5 text-[11px] font-medium text-[#ede4d3] transition-colors hover:border-[#4fd1b0] hover:text-[#4fd1b0] disabled:opacity-45"
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}

                {regionHints.length > 0 && (
                  <div className="rounded-lg border border-[#d4a853]/40 bg-[#1f1912]/60 px-3 py-2 text-[11px] text-[#e8c474]">
                    Tin đồn trong vùng: {regionHints.join(' · ')}
                  </div>
                )}

                {discoveredRealmsHere.length > 0 && (
                  <div className="space-y-1.5">
                    {discoveredRealmsHere.map((sr) => {
                      const entry = world.secretRealms?.[sr.id];
                      const open = (entry?.openDaysLeft ?? 0) > 0;
                      return (
                        <div
                          key={sr.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#4fd1b0]/45 bg-[#10201c]/70 px-3 py-2"
                        >
                          <div>
                            <div className="font-semibold text-[#7ee3c7]">{sr.name}</div>
                            <div className="text-[11px] text-[#b3a58c]">
                              {sr.spawnMode === 'fixed'
                                ? 'Đang mở cố định'
                                : open
                                  ? `Đang mở (${entry?.openDaysLeft} ngày)`
                                  : `Đóng (${entry?.cooldownDaysLeft ?? sr.cooldownDays} ngày)`}
                            </div>
                          </div>
                          {onOpenSecretRealmTab && (
                            <button
                              type="button"
                              onClick={onOpenSecretRealmTab}
                              className="min-h-[40px] rounded-lg bg-[#2da687] px-3 text-[11px] font-semibold text-[#0c0b09] hover:bg-[#4fd1b0]"
                            >
                              Tới Bí Cảnh
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {discoveredNodes.length > 0 && (
                  <div className="space-y-2">
                    {discoveredNodes.map((node) => {
                      const cleared = clearedIds.has(node.id);
                      const hasReqItem = node.requiredItemId
                        ? (player.inventory.find((it) => it.itemId === node.requiredItemId)?.qty ?? 0) > 0
                        : false;
                      return (
                        <div
                          key={node.id}
                          className={`rounded-lg border p-3 space-y-1.5 ${
                            cleared
                              ? 'border-[#4fd1b0]/40 bg-[#101815]/60'
                              : 'border-[#d4a853]/50 bg-[#17130d]/85'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#f4ecdd]">{node.title}</span>
                            <span className={cleared ? 'text-[#4fd1b0]' : 'text-[#e8c474]'}>
                              {cleared ? 'Đã khai mở' : 'Đang chờ giải'}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#c8ba9f]">{node.puzzleHint}</div>
                          {!cleared && isHere && onResolveLocationSecretNode && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              <button
                                type="button"
                                disabled={inSeclusion}
                                onClick={() => onResolveLocationSecretNode(node.id, 'deduce')}
                                className="min-h-[38px] rounded border border-[#2da687]/60 px-2.5 text-[11px] text-[#7ee3c7] hover:bg-[#144d3e]/40 disabled:opacity-45"
                              >
                                Suy luận phá giải
                              </button>
                              {node.requiredElement && (
                                <button
                                  type="button"
                                  disabled={inSeclusion}
                                  onClick={() => onResolveLocationSecretNode(node.id, 'element')}
                                  className="min-h-[38px] rounded border border-[#a87f31]/60 px-2.5 text-[11px] text-[#f2d99b] hover:bg-[#29211a] disabled:opacity-45"
                                >
                                  Dùng linh lực hệ {node.requiredElement}
                                </button>
                              )}
                              {node.requiredItemId && (
                                <button
                                  type="button"
                                  disabled={inSeclusion || !hasReqItem}
                                  onClick={() => onResolveLocationSecretNode(node.id, 'item')}
                                  className="min-h-[38px] rounded border border-[#d4a853]/60 px-2.5 text-[11px] text-[#f2d99b] hover:bg-[#29211a] disabled:opacity-40"
                                >
                                  Dùng {ITEM_MAP[node.requiredItemId]?.name ?? node.requiredItemId}
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={inSeclusion}
                                onClick={() => onResolveLocationSecretNode(node.id, 'force')}
                                className="min-h-[38px] rounded border border-[#752727]/70 px-2.5 text-[11px] text-[#e59a54] hover:bg-[#2b1010]/60 disabled:opacity-45"
                              >
                                Cưỡng phá
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {locProg?.revisitHints && locProg.revisitHints.length > 0 && (
                  <div className="space-y-1 rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 px-3 py-2 text-[11px] text-[#b3a58c]">
                    <div className="font-semibold text-[#e8c474]">Dấu vết cần quay lại sau:</div>
                    {locProg.revisitHints.map((h, i) => (
                      <div key={i}>· {h}</div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Shop / Trading Post */}
        <div className="surface-panel rounded-xl p-5 lg:col-span-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#574534]/40 pb-2.5">
            <h3 className="inline-flex flex-wrap items-center gap-2 font-display text-lg font-semibold text-[#f2d99b]">
              <ShoppingBag className="h-4 w-4" />
              <span>Phường thị / Giao dịch</span>
              {selected.urbanTier && (
                <span className="rounded border border-[#d4a853]/50 bg-[#2a2115] px-1.5 py-0.5 font-sans text-[10px] font-semibold text-[#f2d99b]">
                  {selected.urbanTier === 'dai_thanh'
                    ? 'Đại thành thị'
                    : selected.urbanTier === 'trung_thanh'
                      ? 'Trung thành thị'
                      : 'Tiểu thành thị'}
                </span>
              )}
            </h3>
            <span className="text-xs text-[#d4a853] font-tabular">
              LT: {player.spiritStones}
            </span>
          </div>

          {!selected.hasShop ? (
            <div className="py-10 text-center text-sm text-[#9d8e76]">
              Nơi hoang dã này không có cửa tiệm giao dịch. Hãy đến thành trì, phường thị hoặc tông môn.
            </div>
          ) : !isHere ? (
            <div className="py-10 text-center text-sm text-[#9d8e76]">
              Hãy di chuyển tới {selected.name} để giao dịch mua bán.
            </div>
          ) : (
            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {shopItems.map((it) => {
                const discount =
                  player.sectId === 'thanh_van' && world.locationId === 'thanh_van_tong' && it.category === 'cong_phap'
                    ? 0.85
                    : 1;
                const price = Math.round(it.price * discount);
                const realmCheck = canPurchaseItemByRealm(player.realmIndex, it);
                const grade = resolveGradeInfo(it);
                const canAfford = player.spiritStones >= price && realmCheck.ok;
                const reqRealmName = REALMS[realmCheck.requiredRealm]?.name ?? `Cảnh giới ${realmCheck.requiredRealm}`;
                return (
                  <div
                    key={it.id}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 ${
                      realmCheck.ok
                        ? 'border-[#574534]/45 bg-[#0c0b09]/70'
                        : 'border-[#574534]/30 bg-[#0c0b09]/45 opacity-70'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setInspectPriceLabel(`Giá bán: ${price} LT`);
                            setInspectItemId(it.id);
                          }}
                          className="inline-flex min-w-0 items-center gap-1 text-left text-sm font-medium hover:underline"
                          style={{ color: grade.color }}
                        >
                          <span className="truncate">{it.name}</span>
                          <Info className="h-3.5 w-3.5 shrink-0 opacity-75" />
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
                        {it.element && (
                          <span className="text-[10px] text-[#9d8e76]">· {it.element}</span>
                        )}
                        {realmCheck.ok && realmCheck.isPillException && realmCheck.requiredRealm > player.realmIndex && (
                          <span className="rounded border border-[#2da687]/60 bg-[#122e27] px-1.5 py-0.5 text-[10px] font-semibold text-[#7ee3c7]">
                            Đan dược +1 cảnh giới
                          </span>
                        )}
                      </div>
                      {it.category === 'cong_phap' && it.consumable?.teachTechniqueId && (() => {
                        const tDef = TECHNIQUE_MAP[it.consumable.teachTechniqueId];
                        if (!tDef) return null;
                        const aff = getTechniqueCultivationMultiplier(player, tDef);
                        const tier = inferInheritanceTier(tDef);
                        const maxR = inferMaxCultivationRealmIndex(tDef);
                        const learned = player.knownTechniqueIds.includes(tDef.id);
                        return (
                          <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] font-tabular text-[#b3a58c]">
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
                      <p className="truncate text-xs text-[#9d8e76]">{it.description}</p>
                      {!realmCheck.ok && (
                        <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-[#df6464]">
                          <Lock className="h-2.5 w-2.5" />
                          <span>
                            {realmCheck.isPillException
                              ? `Cần tối đa vượt +1 đại cảnh giới (Đan dược ${reqRealmName})`
                              : `Cần đạt tối thiểu ${reqRealmName} (chỉ đan dược được vượt +1 cảnh giới)`}
                          </span>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyItem(it.id)}
                      className="inline-flex h-9 shrink-0 items-center rounded-lg border border-[#a87f31]/60 px-3 text-xs font-semibold text-[#f2d99b] hover:bg-[#d4a853]/15 disabled:cursor-not-allowed disabled:opacity-45 font-tabular whitespace-nowrap"
                    >
                      {!realmCheck.ok ? `Khóa · ${reqRealmName}` : `Mua · ${price} LT`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ItemDetailModal
        open={Boolean(inspectItemId)}
        itemId={inspectItemId ?? undefined}
        player={player}
        world={world}
        customPriceLabel={inspectPriceLabel}
        onClose={() => {
          setInspectItemId(null);
          setInspectPriceLabel(undefined);
        }}
      />
    </div>
  );
};

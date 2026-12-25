import React, { useMemo, useState } from 'react';
import { Crown, Globe2, Lock, MapPin, Navigation, X } from 'lucide-react';
import {
  LOCATION_MAP,
  LOCATIONS,
  REALMS,
  WORLD_CONTINENTS,
  WORLD_CONTINENT_MAP,
  WORLD_REGION_MAP,
} from '../../data/gameData';
import {
  CONTINENT_MAP_REGISTRY,
  type ContinentId,
  WORLD_OVERVIEW_MAP_URL,
  getContinentMapMeta,
  getLocationPinPosition,
} from '../../data/visualRegistry';
import { SECRET_REALMS } from '../../data/phase4Data';
import { isSecretRealmDiscovered } from '../../engine/realmsRuins';
import {
  getLocationRequiredRealm,
  getLocationUnlockReason,
} from '../../engine/worldExpansion';
import type { LocationDef, PlayerState, WorldState } from '../../types/game';

interface Props {
  continentId: string;
  selectedId: string;
  player: PlayerState;
  world: WorldState;
  exploredSet: Set<string>;
  srOpenDays: number;
  srCooldown: number;
  onSelectContinent: (continentId: string) => void;
  onSelectLocation: (locationId: string) => void;
  onRequestMoveToLocation?: (locationId: string) => void;
}

export const ContinentMapStage: React.FC<Props> = ({
  continentId,
  selectedId,
  player,
  world,
  exploredSet,
  srOpenDays,
  srCooldown,
  onSelectContinent,
  onSelectLocation,
  onRequestMoveToLocation,
}) => {
  const [viewMode, setViewMode] = useState<'continent' | 'world'>('continent');
  const [imgFailedMap, setImgFailedMap] = useState<Record<string, boolean>>({});
  const [quickInfoId, setQuickInfoId] = useState<string | null>(null);

  const activeMeta = getContinentMapMeta(continentId);
  const currentImgUrl =
    viewMode === 'world' ? WORLD_OVERVIEW_MAP_URL : activeMeta.mapAssetUrl;
  const imgFailed = Boolean(imgFailedMap[currentImgUrl]);

  const continentPins = useMemo(() => {
    const inContinent = LOCATIONS.filter((l) => l.continentId === activeMeta.id);
    const byRegion = new Map<string, LocationDef[]>();
    for (const loc of inContinent) {
      const key = loc.regionId ?? 'default';
      const arr = byRegion.get(key) ?? [];
      arr.push(loc);
      byRegion.set(key, arr);
    }

    const pins: Array<{ loc: LocationDef; x: number; y: number }> = [];
    for (const group of byRegion.values()) {
      group.forEach((loc, idx) => {
        const pos = getLocationPinPosition(loc, activeMeta.id, idx, group.length);
        pins.push({ loc, x: pos.x, y: pos.y });
      });
    }
    return pins;
  }, [activeMeta.id]);

  const discoveredOpenRealmByLoc = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const sr of SECRET_REALMS) {
      if (!isSecretRealmDiscovered(player, world, sr.id)) continue;
      const entry = world.secretRealms?.[sr.id];
      if (!entry || entry.openDaysLeft <= 0) continue;
      const arr = map.get(sr.locationId) ?? [];
      arr.push(sr.name);
      map.set(sr.locationId, arr);
    }
    return map;
  }, [player, world]);

  const handleMarkImgFailed = (url: string) => {
    setImgFailedMap((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const handleContinentSwitch = (cid: ContinentId) => {
    onSelectContinent(cid);
    setViewMode('continent');
  };

  return (
    <div className="surface-panel overflow-hidden rounded-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#574534]/50 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h2 className="font-display text-lg font-bold text-[#f2d99b]">
              {viewMode === 'world' ? 'Toàn Cảnh 5 Đại Châu' : activeMeta.label}
            </h2>
            {viewMode === 'continent' && (
              <span className="text-xs text-[#9d8e76]">· {activeMeta.subtitle}</span>
            )}
          </div>
          <p className="text-xs text-[#9d8e76]">
            {viewMode === 'world'
              ? `5 Đại Châu · 25 Khu Vực · ${LOCATIONS.length} Địa Điểm · Đã khám phá ${exploredSet.size}/${LOCATIONS.length}`
              : `${continentPins.length} địa điểm tại châu này · Huyền Âm Bí Cảnh: ${
                  srOpenDays > 0 ? `Mở (${srOpenDays}d)` : `Đóng (${srCooldown}d)`
                }`}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#0c0b09]/80 p-1">
          <button
            type="button"
            onClick={() => setViewMode('continent')}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
              viewMode === 'continent'
                ? 'bg-[#29211a] text-[#f2d99b]'
                : 'text-[#9d8e76] hover:text-[#ede4d3]'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>Bản đồ châu</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('world')}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
              viewMode === 'world'
                ? 'bg-[#29211a] text-[#f2d99b]'
                : 'text-[#9d8e76] hover:text-[#ede4d3]'
            }`}
          >
            <Globe2 className="h-3.5 w-3.5" />
            <span>Toàn cảnh 5 châu</span>
          </button>
        </div>
      </div>

      {/* Interactive Map Viewport */}
      <div
        className="relative aspect-[16/9] max-h-[380px] min-h-[240px] w-full overflow-hidden bg-[#0e1014]"
        style={{ background: activeMeta.fallbackGradient }}
      >
        {!imgFailed && (
          <img
            key={currentImgUrl}
            src={currentImgUrl}
            alt={
              viewMode === 'world'
                ? 'Bản đồ toàn cảnh 5 đại châu Nghịch Thiên Tu Tiên'
                : `Bản đồ ${activeMeta.label}`
            }
            referrerPolicy="no-referrer"
            onError={() => handleMarkImgFailed(currentImgUrl)}
            className="h-full w-full object-cover opacity-90 transition-opacity duration-200"
          />
        )}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,12,16,0.28) 0%, rgba(10,12,16,0.12) 55%, rgba(10,12,16,0.52) 100%)',
          }}
        />

        {viewMode === 'world' ? (
          /* 5 Clickable Continent Emblems on World Overview */
          WORLD_CONTINENTS.map((cont) => {
            const meta = getContinentMapMeta(cont.id);
            const isSelectedCont = cont.id === activeMeta.id;
            const locked = player.realmIndex < cont.recommendedRealmMin;
            const playerInCont = LOCATIONS.find((l) => l.id === world.locationId)?.continentId === cont.id;
            return (
              <button
                key={cont.id}
                type="button"
                onClick={() => handleContinentSwitch(meta.id)}
                style={{
                  left: `${meta.overviewAnchor.x}%`,
                  top: `${meta.overviewAnchor.y}%`,
                }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 focus:z-30"
              >
                <div
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left transition-transform duration-150 group-hover:scale-105 ${
                    isSelectedCont
                      ? 'border-[#f2d99b] bg-[#1a1510]/95 shadow-lg'
                      : locked
                        ? 'border-[#574534] bg-[#0c0b09]/85 opacity-80'
                        : 'border-[#a87f31]/75 bg-[#12110e]/90'
                  }`}
                >
                  {locked ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-[#df6464]" />
                  ) : (
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: playerInCont ? '#4fd1b0' : cont.accentColor }}
                    />
                  )}
                  <div className="leading-tight">
                    <div className="whitespace-nowrap text-[11px] font-semibold text-[#f4ecdd] sm:text-xs">
                      {cont.name}
                    </div>
                    <div className="whitespace-nowrap text-[9px] text-[#c8ba9f] sm:text-[10px]">
                      {playerInCont
                        ? 'Đang ở đây'
                        : locked
                          ? `Cần ${REALMS[cont.recommendedRealmMin]?.name ?? `CG ${cont.recommendedRealmMin}`}`
                          : cont.title}
                    </div>
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          /* All Locations of Selected Continent on Dedicated Continent Map */
          continentPins.map(({ loc, x, y }) => {
            const active = loc.id === selectedId;
            const current = loc.id === world.locationId;
            const locked = Boolean(getLocationUnlockReason(player, world, loc.id));
            const hasBoss = Boolean(loc.bossIds && loc.bossIds.length > 0);
            const hasOpenRealm = discoveredOpenRealmByLoc.has(loc.id);
            const showLabel = active || current || loc.isForbiddenZone || hasBoss || hasOpenRealm;

            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => {
                  onSelectLocation(loc.id);
                  setQuickInfoId(loc.id);
                }}
                style={{ left: `${x}%`, top: `${y}%` }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 focus:z-30 ${
                  active || current ? 'z-20' : 'z-10 hover:z-30'
                }`}
                aria-label={loc.name}
                title={loc.name}
              >
                <div
                  className={`flex items-center justify-center rounded-full border-2 transition-transform duration-150 group-hover:scale-125 ${
                    active || current ? 'h-6 w-6 sm:h-7 sm:w-7 scale-110' : 'h-4 w-4 sm:h-5 sm:w-5'
                  } ${
                    current
                      ? 'border-[#4fd1b0] bg-[#144d3e]/95 shadow-md'
                      : active
                        ? 'border-[#f2d99b] bg-[#2a2115]/95 shadow-md'
                        : locked
                          ? 'border-[#752727] bg-[#171111]/85 opacity-75'
                          : loc.isForbiddenZone
                            ? 'border-[#df6464] bg-[#2b1010]/90'
                            : hasBoss
                              ? 'border-[#e59a54] bg-[#261910]/90'
                              : 'border-[#c8ba9f]/70 bg-[#12110e]/85'
                  }`}
                >
                  {locked ? (
                    <Lock className="h-2.5 w-2.5 text-[#f1a0a0]" />
                  ) : hasBoss ? (
                    <Crown className="h-2.5 w-2.5 text-[#f2c078]" />
                  ) : (
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: current
                          ? '#4fd1b0'
                          : loc.accentColor || activeMeta.accentColor,
                      }}
                    />
                  )}
                </div>

                <div
                  className={`pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded px-1.5 py-0.5 text-[9px] font-medium shadow sm:text-[10px] ${
                    showLabel ? 'hidden sm:block' : 'hidden group-hover:block'
                  } ${
                    current
                      ? 'bg-[#144d3e]/95 text-[#7ee3c7]'
                      : active
                        ? 'bg-[#13110e]/95 text-[#f2d99b]'
                        : loc.isForbiddenZone
                          ? 'bg-[#2b1010]/90 text-[#f1a0a0]'
                          : 'bg-[#0c0b09]/90 text-[#ede4d3]'
                  }`}
                >
                  {loc.name}
                </div>
              </button>
            );
          })
        )}

        {/* On-Map Location Quick-Info Card */}
        {viewMode === 'continent' && quickInfoId && (() => {
          const qLoc = LOCATION_MAP[quickInfoId];
          if (!qLoc) return null;
          const qCont = qLoc.continentId ? WORLD_CONTINENT_MAP[qLoc.continentId] : undefined;
          const qReg = qLoc.regionId ? WORLD_REGION_MAP[qLoc.regionId] : undefined;
          const qLockReason = getLocationUnlockReason(player, world, qLoc.id);
          const qReqRealm = getLocationRequiredRealm(qLoc);
          const qHere = qLoc.id === world.locationId;
          return (
            <div className="absolute right-2.5 top-2.5 z-40 w-[min(310px,calc(100%-20px))] rounded-xl border border-[#d4a853]/70 bg-[#12100d]/95 p-3 text-xs shadow-2xl backdrop-blur-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-display text-sm font-bold text-[#f2d99b]">{qLoc.name}</div>
                  <div className="mt-0.5 text-[10px] text-[#9d8e76]">
                    {qCont?.name ?? ''} {qReg ? `· ${qReg.name}` : ''} · {qLoc.type.replace(/_/g, ' ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickInfoId(null)}
                  aria-label="Đóng thẻ địa điểm"
                  className="rounded p-0.5 text-[#9d8e76] hover:bg-[#241e18] hover:text-[#ede4d3]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#c8ba9f]">
                {qLoc.description}
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px] font-tabular">
                <span className={player.realmIndex < qReqRealm ? 'text-[#df6464]' : 'text-[#4fd1b0]'}>
                  Yêu cầu: {REALMS[qReqRealm]?.name ?? `Cảnh giới ${qReqRealm}`}
                </span>
                <span className={qLockReason ? 'text-[#df6464]' : qHere ? 'text-[#4fd1b0]' : 'text-[#7ee3c7]'}>
                  {qHere ? 'Đang ở đây' : qLockReason ? 'Đang khóa' : 'Có thể tiếp cận'}
                </span>
              </div>
              {qLockReason && (
                <div className="mt-1 text-[10px] text-[#df6464]">{qLockReason}</div>
              )}
              {discoveredOpenRealmByLoc.has(qLoc.id) && (
                <div className="mt-1 text-[10px] font-semibold text-[#4fd1b0]">
                  Bí cảnh đang mở: {discoveredOpenRealmByLoc.get(qLoc.id)!.join(', ')}
                </div>
              )}
              <button
                type="button"
                disabled={qHere || Boolean(qLockReason)}
                onClick={() => {
                  setQuickInfoId(null);
                  if (onRequestMoveToLocation) {
                    onRequestMoveToLocation(qLoc.id);
                  } else {
                    onSelectLocation(qLoc.id);
                  }
                }}
                className="mt-2.5 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#d4a853] px-3 text-[11px] font-bold uppercase tracking-wide text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>{qHere ? 'ĐANG Ở ĐỊA ĐIỂM NÀY' : 'DI CHUYỂN ĐẾN ĐÂY'}</span>
              </button>
            </div>
          );
        })()}

        {/* Quiet Map Legend */}
        <div className="pointer-events-none absolute bottom-2 left-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 rounded bg-[#0c0b09]/80 px-2 py-1 text-[10px] text-[#c8ba9f]">
          <span>Châu: {activeMeta.label}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#4fd1b0]">Hiện tại</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#f2c078]">Boss</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#f1a0a0]">Khóa</span>
        </div>
      </div>

      {/* Quick Continent Selector Strip synced with map */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-t border-[#574534]/40 bg-[#12100d] px-3 py-2 sm:px-4">
        {WORLD_CONTINENTS.map((cont) => {
          const active = viewMode === 'continent' && cont.id === activeMeta.id;
          const locked = player.realmIndex < cont.recommendedRealmMin;
          const contMeta = CONTINENT_MAP_REGISTRY[cont.id as ContinentId];
          const realmRange = `${REALMS[cont.recommendedRealmMin]?.shortName ?? cont.recommendedRealmMin}–${REALMS[cont.recommendedRealmMax]?.shortName ?? cont.recommendedRealmMax}`;
          return (
            <button
              key={cont.id}
              type="button"
              onClick={() => handleContinentSwitch(contMeta.id)}
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-left transition-colors ${
                active
                  ? 'border-[#d4a853] bg-[#d4a853]/15 text-[#f2d99b]'
                  : locked
                    ? 'border-[#574534]/35 bg-[#0c0b09]/60 text-[#9d8e76] hover:border-[#752727]'
                    : 'border-[#574534]/50 bg-[#0c0b09] text-[#c8ba9f] hover:border-[#a87f31]'
              }`}
            >
              <div className="flex items-center gap-1 whitespace-nowrap text-xs font-semibold">
                {locked && <Lock className="h-3 w-3 text-[#df6464]" />}
                <span>{cont.name}</span>
              </div>
              <div className={`text-[10px] ${locked ? 'text-[#df6464]' : 'text-[#9d8e76]'}`}>
                {locked
                  ? `Cần ${REALMS[cont.recommendedRealmMin]?.name ?? cont.recommendedRealmMin}`
                  : realmRange}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

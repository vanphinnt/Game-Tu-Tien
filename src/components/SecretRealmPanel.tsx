import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  Crown,
  Flame,
  Info,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  Search,
  ShieldAlert,
  Sparkles,
  Swords,
} from 'lucide-react';
import { ITEM_MAP, LOCATION_MAP, REALMS } from '../data/gameData';
import { GRADE_TIER_META } from '../data/tierSystem';
import {
  ANCIENT_RUINS,
  SECRET_REALMS,
  SECRET_REALM_MAP,
} from '../data/phase4Data';
import {
  STAGE12_CLUE_MAP,
  STAGE12_INHERITANCES,
  STAGE12_REALM_CATEGORY_LABELS,
} from '../data/stage12/explorationData';
import {
  createInitialExplorationState,
  createInitialRuinProgress,
  getStage12EntryAssessment,
  isSecretRealmDiscovered,
} from '../engine/realmsRuins';
import { ACTION_GAME_DAYS, formatGameActionDuration } from '../engine/worldTime';
import type { NpcState, PlayerState, WorldState } from '../types/game';
import { ItemDetailModal } from './ItemDetailModal';

interface Props {
  player: PlayerState;
  world: WorldState;
  npcs: NpcState[];
  onEnterRealm: (realmId: string) => void;
  onExploreFloor: () => void;
  onResolveEncounter: (choiceId: string) => void;
  onAdvanceFloor: () => void;
  onRestRealm?: () => void;
  onRetreatRealm: () => void;
  onExploreRuin: (ruinId: string) => void;
  onAttemptPuzzle: (ruinId: string, useAltItem: boolean) => void;
  onChallengeGuardian: (ruinId: string) => void;
  onClaimInheritance: (ruinId: string) => void;
  onResolveStage12Inheritance?: (inheritanceId: string, decision: 'accept' | 'decline') => void;
}

const ARCHETYPE_LABELS: Record<string, string> = {
  co_tong: 'Cổ Tông',
  dai_nang: 'Đại Năng',
  chien_truong: 'Chiến Trường',
  dan_khi: 'Đan Khí',
  tran_phap: 'Trận Pháp',
  yeu_toc: 'Yêu Tộc',
  tien_gioi: 'Tiên Giới',
};

const SPAWN_MODE_LABELS: Record<string, string> = {
  fixed: 'Cố định',
  timed: 'Chu kỳ',
  event: 'Biến cố thế giới',
};

const INH_PATH_LABELS: Record<string, string> = {
  kiem_tu: 'Kiếm Tu',
  dan_tu: 'Đan Tu',
  tran_phap: 'Trận Pháp',
  luyen_khi: 'Luyện Khí',
  linh_hon: 'Linh Hồn',
  the_tu: 'Thể Tu',
  ngu_hanh: 'Ngũ Hành',
  dac_biet: 'Cổ Tu Đặc Biệt',
};

export const SecretRealmPanel: React.FC<Props> = ({
  player,
  world,
  npcs,
  onEnterRealm,
  onExploreFloor,
  onResolveEncounter,
  onAdvanceFloor,
  onRestRealm,
  onRetreatRealm,
  onExploreRuin,
  onAttemptPuzzle,
  onChallengeGuardian,
  onClaimInheritance,
  onResolveStage12Inheritance,
}) => {
  const [inspectItemId, setInspectItemId] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<'realms' | 'ruins' | 'journal'>('realms');
  const [realmCategoryFilter, setRealmCategoryFilter] = useState<string>('all');

  const run = player.secretRealmRun ?? null;
  const activeRealmDef = run ? SECRET_REALM_MAP[run.realmId] : null;
  const ruinProgress = player.ruinProgress ?? createInitialRuinProgress();
  const exploration = player.explorationState ?? createInitialExplorationState();

  const discoveredRealms = useMemo(
    () =>
      SECRET_REALMS.filter((r) => {
        if (!isSecretRealmDiscovered(player, world, r.id)) return false;
        if (realmCategoryFilter !== 'all' && r.realmCategory !== realmCategoryFilter) return false;
        return true;
      }),
    [player, world, realmCategoryFilter]
  );

  const undiscoveredHiddenCount = useMemo(
    () => SECRET_REALMS.filter((r) => r.hiddenUntilDiscovered && !isSecretRealmDiscovered(player, world, r.id)).length,
    [player, world]
  );

  const collectedClueList = Object.values(exploration.collectedClues);
  const regionRumors = Object.entries(exploration.suspectedRegionHints);
  const allRevisitHints = Object.entries(exploration.locationSecrets).filter(
    ([, prog]) => prog.revisitHints && prog.revisitHints.length > 0
  );

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('realms')}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors ${
              subTab === 'realms'
                ? 'bg-[#d4a853] text-[#0c0b09]'
                : 'border border-[#574534] bg-[#181511] text-[#c8ba9f] hover:text-[#f2d99b]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Bí Cảnh ({discoveredRealms.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('ruins')}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors ${
              subTab === 'ruins'
                ? 'bg-[#d4a853] text-[#0c0b09]'
                : 'border border-[#574534] bg-[#181511] text-[#c8ba9f] hover:text-[#f2d99b]'
            }`}
          >
            <Crown className="h-3.5 w-3.5" />
            <span>Di Tích Cổ ({ANCIENT_RUINS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('journal')}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors ${
              subTab === 'journal'
                ? 'bg-[#d4a853] text-[#0c0b09]'
                : 'border border-[#574534] bg-[#181511] text-[#c8ba9f] hover:text-[#f2d99b]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Nhật Ký & Truyền Thừa ({collectedClueList.length})</span>
          </button>
        </div>

        <div className="text-xs text-[#9d8e76] font-tabular">
          Đang ở: <span className="text-[#4fd1b0]">{LOCATION_MAP[world.locationId]?.name ?? world.locationId}</span>
        </div>
      </div>

      {/* TAB 1: SECRET REALMS */}
      {subTab === 'realms' && (
        <div className="space-y-5">
          {run && (
            <div className="surface-panel rounded-xl border border-[#4fd1b0]/60 p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#574534]/40 pb-3">
                <div>
                  <div className="text-xs text-[#4fd1b0]">
                    Đang thám hiểm bí cảnh · Đợt #{run.sessionNumber}
                    {activeRealmDef?.nonCombatFocus ? ' · Bí cảnh giải đố / tâm cảnh' : ''}
                  </div>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-[#f2d99b]">
                    {activeRealmDef?.name ?? run.realmId} — Tầng {run.floor}/{run.maxFloors}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onRetreatRealm}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#a87f31] px-3 text-xs font-semibold text-[#f2d99b] hover:bg-[#29211a]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{run.finished ? 'Thu dọn chiến báo' : 'Rút lui an toàn (2d)'}</span>
                </button>
              </div>

              {(run.activeHazardWarning || activeRealmDef?.hazard) && (
                <div className="rounded-lg border border-[#e59a54]/50 bg-[#2d1e10]/55 px-3 py-2 text-xs text-[#e8c474]">
                  <span className="font-semibold text-[#e59a54]">Cảnh báo hoàn cảnh: </span>
                  {run.activeHazardWarning ?? activeRealmDef?.hazard?.warningText}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4 font-tabular">
                <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/75 p-2.5">
                  <div className="text-[#9d8e76]">Thể lực</div>
                  <div className="mt-0.5 font-bold text-[#4fd1b0]">{run.stamina}/100</div>
                </div>
                <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/75 p-2.5">
                  <div className="text-[#9d8e76]">Nguy hiểm</div>
                  <div className="mt-0.5 font-bold text-[#e59a54]">{run.dangerLevel}%</div>
                </div>
                <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/75 p-2.5">
                  <div className="text-[#9d8e76]">Thu hoạch tạm</div>
                  <div className="mt-0.5 font-bold text-[#f2d99b]">+{run.lootStones} LT · +{run.lootExp} TV</div>
                </div>
                <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/75 p-2.5">
                  <div className="text-[#9d8e76]">
                    {activeRealmDef?.nonCombatFocus ? 'Tiến độ tâm ấn' : 'Bước thăm dò'}
                  </div>
                  <div className="mt-0.5 font-bold text-[#ede4d3]">
                    {activeRealmDef?.nonCombatFocus
                      ? `${run.nonCombatProgress ?? 0} điểm · ${run.stepsOnFloor} lượt`
                      : `${run.stepsOnFloor} lượt`}
                  </div>
                </div>
              </div>

              {run.lastSummaryNote && (
                <div className="rounded-lg border border-[#574534]/45 bg-[#12100d] px-3 py-2 text-xs text-[#c8ba9f]">
                  {run.lastSummaryNote}
                </div>
              )}

              {run.lootItems.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#c8ba9f]">
                  <span>Vật phẩm đã đoạt:</span>
                  {run.lootItems.map((it, idx) => (
                    <button
                      key={`${it.itemId}-${idx}`}
                      type="button"
                      onClick={() => setInspectItemId(it.itemId)}
                      className="inline-flex min-h-[36px] items-center gap-1 text-[#4fd1b0] hover:underline"
                    >
                      <span>{ITEM_MAP[it.itemId]?.name ?? it.itemId} x{it.qty}</span>
                      <Info className="h-3 w-3 opacity-70" />
                    </button>
                  ))}
                </div>
              )}

              {run.finished ? (
                <div className="rounded-lg border border-[#4fd1b0]/50 bg-[#144d3e]/25 p-3.5 text-xs text-[#ede4d3]">
                  {run.outcome === 'cleared'
                    ? 'Chúc mừng! Ngươi đã thông quan toàn bộ bí cảnh và đoạt hết trọng bảo tầng cuối!'
                    : 'Phiên thám hiểm đã kết thúc. Bấm "Thu dọn chiến báo" để đóng sổ thám hiểm.'}
                </div>
              ) : run.activeEncounter ? (
                <div className="rounded-xl border border-[#d4a853]/50 bg-[#1a1510] p-4 space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-[#d4a853]">Biến cố đang gặp</div>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-[#f4ecdd]">
                      {run.activeEncounter.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#c8ba9f]">
                      {run.activeEncounter.description}
                    </p>
                    {run.activeEncounter.puzzleHint && (
                      <p className="mt-1.5 text-[11px] text-[#7ee3c7]">
                        Gợi ý giải mã: {run.activeEncounter.puzzleHint}
                      </p>
                    )}
                    {run.activeEncounter.hazardWarning && (
                      <p className="mt-1 text-[11px] text-[#e59a54]">
                        Cảnh báo: {run.activeEncounter.hazardWarning}
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {run.activeEncounter.choices.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onResolveEncounter(ch.id)}
                        className="min-h-[48px] rounded-lg border border-[#a87f31]/50 bg-[#0c0b09]/80 p-3 text-left transition-colors hover:border-[#d4a853]"
                      >
                        <div className="text-xs font-semibold text-[#f2d99b]">{ch.label}</div>
                        <div className="mt-0.5 text-[11px] text-[#9d8e76]">{ch.hint}</div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                  <button
                    type="button"
                    disabled={run.stamina < 10}
                    onClick={onExploreFloor}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#d4a853] px-4 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:bg-[#29211a] disabled:text-[#9d8e76]"
                  >
                    <Search className="h-4 w-4" />
                    <span>Thăm dò tầng {run.floor} (-10 thể lực · 1d)</span>
                  </button>
                  {onRestRealm && (
                    <button
                      type="button"
                      disabled={run.stamina >= 95}
                      onClick={onRestRealm}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#574534] bg-[#14120f] px-4 text-xs font-semibold text-[#ede4d3] hover:border-[#d4a853] disabled:opacity-45"
                    >
                      <span>Nghỉ điều tức (+20 thể lực · 1d)</span>
                    </button>
                  )}
                  {run.floor < run.maxFloors && (
                    <button
                      type="button"
                      disabled={run.stepsOnFloor < 2 || run.stamina < 8}
                      onClick={onAdvanceFloor}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#2da687] bg-[#144d3e]/35 px-4 text-xs font-semibold text-[#7ee3c7] hover:bg-[#2da687]/35 disabled:opacity-40"
                    >
                      <Flame className="h-4 w-4" />
                      <span>Tiến xuống tầng {run.floor + 1} (1d)</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Region rumors for hidden realms not yet pinpointed */}
          {undiscoveredHiddenCount > 0 && (
            <div className="surface-panel rounded-xl border border-[#d4a853]/35 p-4 space-y-2 text-xs">
              <div className="font-semibold text-[#f2d99b]">
                Tin Đồn Bí Cảnh Ẩn Chưa Định Vị ({undiscoveredHiddenCount} bí cảnh truyền thuyết)
              </div>
              {regionRumors.length === 0 ? (
                <p className="text-[#9d8e76]">
                  Trên 5 đại châu vẫn còn {undiscoveredHiddenCount} bí cảnh ẩn tàng. Hãy dùng Thám Hiểm Chủ Động tại các địa điểm nghi vấn hoặc đọc Nhật ký manh mối để lần ra vị trí.
                </p>
              ) : (
                <div className="space-y-1 text-[#c8ba9f]">
                  {regionRumors.map(([rid, hints]) => (
                    <div key={rid}>
                      · Vùng {rid}: {hints.join(' | ')}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* List of Discovered Secret Realms */}
          <div className="surface-panel rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-[#f2d99b]">
                Bí Cảnh Đã Biết ({discoveredRealms.length}/{SECRET_REALMS.length})
              </h3>
              <select
                value={realmCategoryFilter}
                onChange={(e) => setRealmCategoryFilter(e.target.value)}
                className="min-h-[40px] rounded-lg border border-[#574534]/60 bg-[#0c0b09] px-2.5 text-xs text-[#ede4d3] focus:border-[#d4a853] focus:outline-none"
              >
                <option value="all">Mọi phân loại bí cảnh</option>
                {Object.entries(STAGE12_REALM_CATEGORY_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {discoveredRealms.map((r) => {
                const entry = world.secretRealms?.[r.id];
                const isOpen = (entry?.openDaysLeft ?? 0) > 0;
                const assess = getStage12EntryAssessment(player, world, r.id);
                const locName = LOCATION_MAP[r.locationId]?.name ?? r.locationId;
                const gradeMeta = GRADE_TIER_META[r.gradeTier ?? 'pham'];
                const competitors = (entry?.npcCompetitorIds ?? [])
                  .map((id) => {
                    const n = npcs.find((npc) => npc.id === id);
                    if (!n) return null;
                    const missing = entry?.npcMissingIds?.includes(id);
                    const injured = entry?.npcInjuredIds?.includes(id);
                    return `${n.name}${missing ? ' (Mất tích)' : injured ? ' (Trọng thương)' : ''}`;
                  })
                  .filter(Boolean);

                return (
                  <div
                    key={r.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 text-xs ${
                      isOpen
                        ? 'border-[#4fd1b0]/55 bg-[#0c0b09]/80'
                        : 'border-[#574534]/45 bg-[#0c0b09]/55'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-display text-base font-bold text-[#f4ecdd]">{r.name}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[#9d8e76]">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span>{locName}</span>
                            <span>·</span>
                            <span>{r.maxFloors} tầng</span>
                            <span>·</span>
                            <span>{REALMS[r.minRealm]?.name}+</span>
                            {r.gradeTier && (
                              <>
                                <span>·</span>
                                <span style={{ color: gradeMeta?.color }}>Phẩm {gradeMeta?.shortLabel}</span>
                              </>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#b3a58c]">
                            {r.realmCategory ? STAGE12_REALM_CATEGORY_LABELS[r.realmCategory] : 'Bí cảnh'} ·{' '}
                            {SPAWN_MODE_LABELS[r.spawnMode ?? 'timed']}
                            {r.nonCombatFocus ? ' · Ưu tiên giải đố / tâm cảnh' : ''}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 font-semibold font-tabular ${
                            isOpen
                              ? (entry?.openDaysLeft ?? 99) <= 5 && r.spawnMode !== 'fixed'
                                ? 'text-[#e59a54]'
                                : 'text-[#4fd1b0]'
                              : 'text-[#9d8e76]'
                          }`}
                        >
                          {r.spawnMode === 'fixed'
                            ? 'Luôn mở'
                            : isOpen
                              ? `Đang mở (${entry?.openDaysLeft}d)`
                              : r.spawnMode === 'event'
                                ? 'Chờ thiên tượng'
                                : `Đóng (${entry?.cooldownDaysLeft ?? r.cooldownDays}d)`}
                        </span>
                      </div>

                      <p className="leading-relaxed text-[#c8ba9f]">{r.description}</p>

                      {r.hazard && (
                        <div className="text-[11px] text-[#e59a54]">
                          Hoàn cảnh nguy hiểm: {r.hazard.warningText}
                        </div>
                      )}

                      {assess.occupyingFactionName && (
                        <div className="text-[11px] text-[#f2d99b]">
                          Thế lực khống chế: {assess.occupyingFactionName}
                          {assess.factionTollStones > 0
                            ? ` (Thu qua ải ${assess.factionTollStones} LT)`
                            : ' (Miễn phí cho đồng minh/đệ tử)'}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#d4a853]">
                        <span>Kỳ bảo hiếm:</span>
                        {r.rareRewards.map((rw) => (
                          <button
                            key={rw.id}
                            type="button"
                            onClick={() => setInspectItemId(rw.itemId)}
                            className="inline-flex items-center gap-0.5 hover:underline"
                          >
                            <span>{ITEM_MAP[rw.itemId]?.name ?? rw.label}</span>
                            <Info className="h-3 w-3 opacity-70" />
                          </button>
                        ))}
                      </div>

                      {competitors.length > 0 && isOpen && (
                        <div className="text-[11px] text-[#e59a54]">
                          Tu sĩ cạnh tranh cùng kỳ: {competitors.join(', ')}
                        </div>
                      )}

                      {assess.blockers.length > 0 && (
                        <div className="text-[11px] text-[#df6464]">
                          Điều kiện: {assess.blockers[0]}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!assess.ok}
                      onClick={() => onEnterRealm(r.id)}
                      className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#d4a853] px-3 font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:bg-[#29211a] disabled:text-[#9d8e76]"
                    >
                      {assess.ok
                        ? `Tiến vào Bí Cảnh (${assess.totalStonesRequired} LT)`
                        : assess.blockers[0] ?? 'Chưa đủ điều kiện'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ANCIENT RUINS & INHERITANCE */}
      {subTab === 'ruins' && (
        <div className="surface-panel rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#574534]/40 pb-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#f2d99b]">Di Tích Thái Cổ & Truyền Thừa</h2>
              <p className="mt-1 text-xs text-[#9d8e76]">
                Di chuyển đúng địa điểm để khảo sát, giải mã cơ quan, đánh bại thủ hộ và tiếp nhận truyền thừa không lặp lại.
              </p>
            </div>
            <div className="text-xs text-[#4fd1b0] font-tabular">
              Manh mối: {ruinProgress.discoveredClues.length} · Truyền thừa: {ruinProgress.claimedInheritanceIds.length}/{ANCIENT_RUINS.length}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {ANCIENT_RUINS.map((ruin) => {
              const here = world.locationId === ruin.locationId;
              const locName = LOCATION_MAP[ruin.locationId]?.name ?? ruin.locationId;
              const hasClue = !ruin.clueRequired || ruinProgress.discoveredClues.includes(ruin.clueRequired);
              const solved = ruinProgress.solvedRuinIds.includes(ruin.id);
              const defeated = ruinProgress.defeatedGuardianRuinIds.includes(ruin.id);
              const claimed = ruinProgress.claimedInheritanceIds.includes(ruin.inheritanceId);
              const altOwned = ruin.puzzle.altItemId
                ? (player.inventory.find((i) => i.itemId === ruin.puzzle.altItemId)?.qty ?? 0) > 0
                : false;
              const altItemName = ruin.puzzle.altItemId ? ITEM_MAP[ruin.puzzle.altItemId]?.name : '';

              return (
                <div
                  key={ruin.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-xs space-y-3 ${
                    claimed
                      ? 'border-[#d4a853]/65 bg-[#1f1914]/70'
                      : here
                        ? 'border-[#4fd1b0]/55 bg-[#0c0b09]/85'
                        : 'border-[#574534]/50 bg-[#0c0b09]/65'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-base font-bold text-[#f4ecdd]">{ruin.name}</span>
                          <span className="text-[11px] text-[#d4a853]">[{ARCHETYPE_LABELS[ruin.archetype] ?? ruin.archetype}]</span>
                        </div>
                        <div className="mt-0.5 text-[#9d8e76]">
                          Vị trí: <span className={here ? 'text-[#4fd1b0]' : 'text-[#c8ba9f]'}>{locName}</span> · Yêu cầu {REALMS[ruin.minRealm]?.name}+
                        </div>
                      </div>
                      {claimed && (
                        <span className="shrink-0 font-semibold text-[#f2d99b]">Đã đoạt truyền thừa</span>
                      )}
                    </div>

                    <p className="leading-relaxed text-[#c8ba9f]">{ruin.description}</p>

                    {!hasClue && (
                      <div className="flex items-center gap-1.5 rounded border border-[#e59a54]/50 bg-[#2d1e10]/40 p-2 text-[11px] text-[#e59a54]">
                        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                        <span>Cần giải mã di tích trước để tìm manh mối ({ruin.clueRequired}).</span>
                      </div>
                    )}

                    <div className="rounded-lg border border-[#574534]/40 bg-[#13110e] p-2.5 text-[11px] space-y-1">
                      <div className="flex justify-between">
                        <span className="text-[#9d8e76]">1. Cơ quan trận cấm:</span>
                        <span className={solved ? 'text-[#4fd1b0]' : 'text-[#e8c474]'}>
                          {solved ? 'Đã phá giải' : 'Chưa giải'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#9d8e76]">2. Thủ hộ di tích:</span>
                        <span className={defeated ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>
                          {defeated ? 'Đã đánh bại' : 'Đang canh giữ'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#9d8e76]">3. Truyền thừa ({ruin.inheritanceTitle}):</span>
                        <span className={claimed ? 'text-[#f2d99b]' : 'text-[#c8ba9f]'}>
                          {claimed ? 'Đã tiếp nhận' : `Yêu cầu Thần thức ${ruin.inheritanceMinSense}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!here || !hasClue || Boolean(player.seclusion?.active)}
                      onClick={() => onExploreRuin(ruin.id)}
                      title={player.seclusion?.active ? 'Đang bế quan trường kỳ, hãy xuất quan trước' : undefined}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#574534] px-3 text-xs text-[#ede4d3] hover:border-[#d4a853] disabled:opacity-40"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>{player.seclusion?.active ? 'Đang bế quan' : 'Khảo sát (1d)'}</span>
                    </button>

                    {!solved && (
                      <button
                        type="button"
                        disabled={!here || !hasClue || Boolean(player.seclusion?.active)}
                        onClick={() => onAttemptPuzzle(ruin.id, false)}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#2da687]/60 px-3 text-xs text-[#7ee3c7] hover:bg-[#144d3e]/40 disabled:opacity-40"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>Giải cơ quan</span>
                      </button>
                    )}

                    {!solved && altOwned && (
                      <button
                        type="button"
                        disabled={!here || !hasClue || Boolean(player.seclusion?.active)}
                        onClick={() => onAttemptPuzzle(ruin.id, true)}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#d4a853]/60 px-3 text-xs text-[#f2d99b] hover:bg-[#29211a] disabled:opacity-40"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Dùng {altItemName}</span>
                      </button>
                    )}

                    {solved && !defeated && (
                      <button
                        type="button"
                        disabled={!here || Boolean(player.seclusion?.active)}
                        onClick={() => onChallengeGuardian(ruin.id)}
                        className="inline-flex min-h-[44px] flex-col items-center justify-center rounded-lg border border-[#df6464]/70 px-3 py-1 text-xs font-semibold text-[#df6464] hover:bg-[#752727]/25 disabled:opacity-40"
                      >
                        <span className="inline-flex items-center gap-1">
                          <Swords className="h-3.5 w-3.5" />
                          <span>Khiêu chiến Thủ Hộ</span>
                        </span>
                        <span className="text-[10px] font-normal text-[#df6464]/80 font-tabular">
                          {formatGameActionDuration(ACTION_GAME_DAYS.guardian)}
                        </span>
                      </button>
                    )}

                    {solved && defeated && !claimed && (
                      <button
                        type="button"
                        disabled={!here || Boolean(player.seclusion?.active)}
                        onClick={() => onClaimInheritance(ruin.id)}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-[#d4a853] px-3 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:opacity-40"
                      >
                        <Crown className="h-3.5 w-3.5" />
                        <span>Nhận Truyền Thừa</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: STAGE 12 JOURNAL, CLUES & 8 ANCIENT INHERITANCES */}
      {subTab === 'journal' && (
        <div className="space-y-5 text-xs">
          {/* Collected clues & revisit hints */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="surface-panel rounded-xl p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#f2d99b]">
                Manh Mối & Dấu Vết Cổ Xưa ({collectedClueList.length})
              </h3>
              {collectedClueList.length === 0 ? (
                <p className="text-[#9d8e76]">
                  Chưa thu thập manh mối nào. Hãy dùng Thám Hiểm Chủ Động trên Bản đồ thế giới hoặc thăm dò bí cảnh.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {collectedClueList.map((rec) => {
                    const cDef = STAGE12_CLUE_MAP[rec.id];
                    return (
                      <div key={rec.id} className="rounded-lg border border-[#574534]/50 bg-[#0c0b09]/70 p-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#f2d99b]">{cDef?.title ?? rec.title}</span>
                          <span className="text-[11px] text-[#4fd1b0] font-tabular">Ngày {rec.discoveredDay}</span>
                        </div>
                        <p className="text-[#c8ba9f] leading-relaxed">{cDef?.detail ?? rec.detail} ({rec.sourceLabel})</p>
                        {cDef?.hintNote && (
                          <div className="text-[11px] text-[#7ee3c7]">Hướng chỉ dẫn: {cDef.hintNote}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="surface-panel rounded-xl p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#f2d99b]">
                Địa Điểm Cần Quay Lại ({allRevisitHints.length})
              </h3>
              {allRevisitHints.length === 0 ? (
                <p className="text-[#9d8e76]">
                  Hiện chưa có địa điểm nào để lại dấu vết cần thực lực cao hơn để quay lại mở khóa.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {allRevisitHints.map(([locId, prog]) => (
                    <div key={locId} className="rounded-lg border border-[#574534]/50 bg-[#0c0b09]/70 p-3 space-y-1">
                      <div className="font-semibold text-[#4fd1b0]">
                        {LOCATION_MAP[locId]?.name ?? locId} · Đã thăm dò {prog.inspectCount} lượt
                      </div>
                      {prog.revisitHints.map((hint, i) => (
                        <div key={i} className="text-[#c8ba9f]">· {hint}</div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 8 Multi-step Ancient Inheritances */}
          <div className="surface-panel rounded-xl p-5 space-y-3">
            <div className="border-b border-[#574534]/40 pb-2.5">
              <h3 className="font-display text-lg font-bold text-[#f2d99b]">
                8 Truyền Thừa Cổ Tu (5 Giai Đoạn · Tiếp Nhận Hoặc Từ Chối)
              </h3>
              <p className="mt-1 text-[#9d8e76]">
                Từ manh mối đến thử thách tâm ý cuối cùng — ngươi có quyền kế thừa y bát cổ tu hoặc từ chối để giữ đạo tâm tự lập.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {STAGE12_INHERITANCES.map((inh) => {
                const prog = exploration.inheritanceChains[inh.id];
                const step = prog?.currentStep ?? 0;
                const status = prog?.outcome ?? 'in_progress';
                const canDecide = Boolean(prog?.trialPassed && status === 'in_progress');
                return (
                  <div
                    key={inh.id}
                    className={`rounded-xl border p-4 space-y-2.5 ${
                      status === 'accepted'
                        ? 'border-[#d4a853]/65 bg-[#1b1610]'
                        : status === 'declined'
                          ? 'border-[#4fd1b0]/55 bg-[#101917]'
                          : 'border-[#574534]/50 bg-[#0c0b09]/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-base font-bold text-[#f4ecdd]">{inh.title}</div>
                        <div className="mt-0.5 text-[11px] text-[#9d8e76]">
                          {INH_PATH_LABELS[inh.path] ?? inh.path} · Cổ tu: {inh.ancientMasterName} · {LOCATION_MAP[inh.locationId]?.name ?? inh.locationId}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-semibold font-tabular ${
                          status === 'accepted'
                            ? 'text-[#f2d99b]'
                            : status === 'declined'
                              ? 'text-[#4fd1b0]'
                              : 'text-[#c8ba9f]'
                        }`}
                      >
                        {status === 'accepted'
                          ? 'Đã kế thừa'
                          : status === 'declined'
                            ? 'Đã khước từ'
                            : `Bước ${step}/5`}
                      </span>
                    </div>

                    <p className="text-[#c8ba9f] leading-relaxed">{inh.meaningPrompt}</p>
                    <div className="text-[11px] text-[#9d8e76]">
                      Yêu cầu tiếp nhận: {REALMS[inh.minRealm]?.name ?? inh.minRealm} · Thần thức {inh.minSpiritSense} · Ngộ tính {inh.minComprehension}
                    </div>

                    {canDecide && onResolveStage12Inheritance && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onResolveStage12Inheritance(inh.id, 'accept')}
                          className="min-h-[44px] flex-1 rounded-lg bg-[#d4a853] px-3 font-semibold text-[#0c0b09] hover:bg-[#e8c474]"
                        >
                          Tiếp nhận truyền thừa
                        </button>
                        <button
                          type="button"
                          onClick={() => onResolveStage12Inheritance(inh.id, 'decline')}
                          className="min-h-[44px] flex-1 rounded-lg border border-[#4fd1b0]/60 px-3 font-semibold text-[#4fd1b0] hover:bg-[#144d3e]/35"
                        >
                          Từ chối giữ đạo tâm
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Major Choices & Exploration Journal */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="surface-panel rounded-xl p-5 space-y-2.5">
              <h3 className="font-display text-base font-bold text-[#f2d99b]">
                Lựa Chọn & Hậu Quả ({exploration.majorChoices.length})
              </h3>
              {exploration.majorChoices.length === 0 ? (
                <p className="text-[#9d8e76]">Chưa có quyết định thám hiểm lớn nào được ghi lại.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {exploration.majorChoices.map((ch) => (
                    <div key={ch.id} className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5">
                      <div className="flex justify-between gap-2 text-[#f2d99b] font-semibold">
                        <span>{ch.title}</span>
                        <span className="font-tabular text-[#9d8e76]">Ngày {ch.day}</span>
                      </div>
                      <div className="text-[#7ee3c7]">{ch.choiceLabel}</div>
                      <div className="text-[#c8ba9f]">{ch.outcomeSummary}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="surface-panel rounded-xl p-5 space-y-2.5">
              <h3 className="font-display text-base font-bold text-[#f2d99b]">
                Nhật Ký Thám Hiểm ({exploration.journalEntries.length})
              </h3>
              {exploration.journalEntries.length === 0 ? (
                <p className="text-[#9d8e76]">Nhật ký thám hiểm đang để trống.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {exploration.journalEntries.map((je) => (
                    <div key={je.id} className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/70 p-2.5">
                      <div className="flex justify-between gap-2 text-[#f4ecdd] font-semibold">
                        <span>{je.title}</span>
                        <span className="font-tabular text-[#4fd1b0]">Ngày {je.day}</span>
                      </div>
                      <div className="text-[#c8ba9f]">{je.summary}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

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

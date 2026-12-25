import React from 'react';
import { Compass, HeartPulse, Leaf, Lock, Sparkles, Swords, Zap } from 'lucide-react';
import {
  BEAST_MAP,
  LOCATION_MAP,
  ORIGIN_MAP,
  PERSONALITY_MAP,
  PHYSIQUE_MAP,
  QUEST_MAP,
  SECT_MAP,
  SPIRIT_ROOT_MAP,
  TALENT_MAP,
  TECHNIQUE_MAP,
  getFullRealmName,
} from '../data/gameData';
import {
  formatDate,
  getBreakthroughButtonState,
  getCultivationRatePerDay,
  getEffectiveStats,
} from '../engine/simulation';
import {
  ACTION_GAME_DAYS,
  formatGameActionDuration,
  formatGameActionDurationRange,
} from '../engine/worldTime';
import { getSecretRealmEntry } from '../engine/realmsRuins';
import type { ActiveTab, LogEntry, PlayerState, QuestState, WorldState } from '../types/game';
import { CultivatorPortrait, LocationVisual } from './ArtworkBadge';
import { CultivatorSprite } from './BattleActors';

interface Props {
  player: PlayerState;
  world: WorldState;
  logs: LogEntry[];
  quests?: QuestState[];
  onCultivateQuick: (days: number) => void;
  onBreakthrough: () => void;
  onGather: () => void;
  onExplore: () => void;
  onFightLocal: () => void;
  onRest: () => void;
  onNavigate: (tab: ActiveTab) => void;
  onClaimQuest?: (questId: string) => void;
  onNavigateQuest?: (questId: string) => void;
}

const INJURY_LABELS = ['Khỏe mạnh', 'Bị thương nhẹ', 'Trọng thương', 'Nguy kịch'];

export const OverviewPanel: React.FC<Props> = ({
  player,
  world,
  logs,
  quests = [],
  onCultivateQuick,
  onBreakthrough,
  onGather,
  onExplore,
  onFightLocal,
  onRest,
  onNavigate,
  onClaimQuest,
  onNavigateQuest,
}) => {
  const loc = LOCATION_MAP[world.locationId];
  const eff = getEffectiveStats(player, world);
  const btState = getBreakthroughButtonState(player, world);
  const rate = getCultivationRatePerDay(player, world);
  const inSeclusion = Boolean(player.seclusion?.active);
  const huyenAmEntry = getSecretRealmEntry(world, 'sr_huyen_am');
  const srOpenDays = huyenAmEntry?.openDaysLeft ?? world.secretRealmOpenDays ?? 0;
  const srCooldown = huyenAmEntry?.cooldownDaysLeft ?? world.secretRealmCooldown ?? 0;
  const activeBeast = player.beasts.find((b) => b.active);
  const beastDef = activeBeast ? BEAST_MAP[activeBeast.beastId] : null;
  const origin = ORIGIN_MAP[player.originId];
  const root = SPIRIT_ROOT_MAP[player.spiritRootId];
  const talent = TALENT_MAP[player.talentId];
  const physique = PHYSIQUE_MAP[player.physiqueId];
  const personality = PERSONALITY_MAP[player.personalityId];
  const tech = TECHNIQUE_MAP[player.activeTechniqueId];
  const sect = player.sectId ? SECT_MAP[player.sectId] : null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Character Profile */}
      <div className="space-y-4 lg:col-span-4 lg:space-y-5">
        <div className="surface-panel overflow-hidden rounded-xl">
          <div className="relative h-48 w-full sm:h-60">
            <CultivatorPortrait gender={player.gender} name={player.name} className="h-full w-full" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[#13110e] via-[#13110e]/75 to-transparent p-3.5 sm:p-4">
              <div className="min-w-0">
                <div className="truncate font-display text-xl font-bold text-[#f4ecdd] sm:text-2xl">
                  {player.name}
                </div>
                <div className="mt-0.5 text-xs font-medium text-[#4fd1b0] sm:text-sm">
                  {getFullRealmName(player.realmIndex, player.stage)}
                </div>
                <div className="mt-0.5 text-[11px] text-[#c8ba9f] font-tabular sm:text-xs">
                  {player.gender} · {player.age}/{player.lifespan} tuổi · DV {player.reputation}
                </div>
              </div>
              <CultivatorSprite
                gender={player.gender}
                element={tech?.element ?? 'Vô'}
                className="h-24 w-24 shrink-0 animate-idle-breath sm:h-28 sm:w-28"
              />
            </div>
          </div>

          <div className="space-y-3.5 p-4">
            {/* Progress bars (Tu Vi bar is shown once above World Time in CharacterStatusBar) */}
            <div className="space-y-2.5 text-xs font-tabular">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1 flex justify-between text-[#c8ba9f]">
                    <span>Sinh mệnh</span>
                    <span>{player.stats.hp}/{eff.maxHp}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded bg-[#0c0b09]">
                    <div
                      className="h-full bg-[#c04848]"
                      style={{ width: `${Math.min(100, (player.stats.hp / Math.max(1, eff.maxHp)) * 100)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[#c8ba9f]">
                    <span>Linh lực</span>
                    <span>{player.stats.mp}/{eff.maxMp}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded bg-[#0c0b09]">
                    <div
                      className="h-full bg-[#d4a853]"
                      style={{ width: `${Math.min(100, (player.stats.mp / Math.max(1, eff.maxMp)) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Key stats table */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#574534]/40 pt-3 text-xs font-tabular">
              {[
                ['Công kích', eff.atk],
                ['Phòng ngự', eff.def],
                ['Tốc độ', eff.spd],
                ['Thần thức', eff.spiritSense],
                ['Ngộ tính', eff.comprehension],
                ['Căn cốt', eff.rootBone],
                ['Khí vận', eff.luck],
                ['Nhân quả', player.karma],
              ].map(([label, val]) => (
                <div key={String(label)} className="flex justify-between">
                  <span className="text-[#9d8e76]">{label}</span>
                  <span className="font-medium text-[#ede4d3]">{val}</span>
                </div>
              ))}
            </div>

            {/* Roots / Origins summary */}
            <div className="space-y-1.5 border-t border-[#574534]/40 pt-3 text-xs text-[#c8ba9f]">
              <div><span className="text-[#9d8e76]">Xuất thân:</span> {origin?.name}</div>
              <div>
                <span className="text-[#9d8e76]">Linh căn:</span> {root?.name} ({root?.grade})
                {root?.specialEffectDesc && (
                  <div className="text-[11px] text-[#7ee3c7]">{root.specialEffectDesc}</div>
                )}
              </div>
              <div>
                <span className="text-[#9d8e76]">Thiên phú:</span> {talent?.name}
                {talent?.specialEffectDesc && (
                  <div className="text-[11px] text-[#7ee3c7]">{talent.specialEffectDesc}</div>
                )}
              </div>
              <div>
                <span className="text-[#9d8e76]">Thể chất:</span> {physique?.name}
                {physique?.specialEffectDesc && (
                  <div className="text-[11px] text-[#7ee3c7]">{physique.specialEffectDesc}</div>
                )}
              </div>
              <div><span className="text-[#9d8e76]">Tính cách:</span> {personality?.name}</div>
              <div><span className="text-[#9d8e76]">Công pháp:</span> {tech?.name}</div>
              <div>
                <span className="text-[#9d8e76]">Tình trạng:</span>{' '}
                <span className={player.injuryLevel > 0 ? 'text-[#df6464]' : 'text-[#4fd1b0]'}>
                  {INJURY_LABELS[player.injuryLevel]}
                </span>
              </div>
              <div>
                <span className="text-[#9d8e76]">Tông môn / Thế lực:</span>{' '}
                {player.factionName ? `${player.factionName} (Bang chủ)` : sect ? `${sect.name} · ${sect.ranks[player.sectRank]}` : 'Tán tu'}
              </div>
              {beastDef && (
                <div>
                  <span className="text-[#9d8e76]">Linh thú hộ vệ:</span>{' '}
                  <span className="text-[#e8c474]">{beastDef.name}</span>
                </div>
              )}
              {player.activeFormation && (
                <div>
                  <span className="text-[#9d8e76]">Trận pháp:</span>{' '}
                  <span className="text-[#4fd1b0]">
                    {player.activeFormation.name} ({player.activeFormation.daysLeft} ngày)
                  </span>
                </div>
              )}
              <div>
                <span className="text-[#9d8e76]">Động phủ:</span>{' '}
                <span className="text-[#f2d99b]">
                  {player.cave && player.cave.status !== 'none'
                    ? `${player.cave.name} (Cấp ${player.cave.grade})`
                    : 'Chưa lập động phủ'}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-3 font-tabular">
                <span>
                  <span className="text-[#9d8e76]">Căn cơ:</span>{' '}
                  <span className={(player.foundationStability ?? 85) < 45 ? 'text-[#df6464]' : 'text-[#4fd1b0]'}>
                    {Math.round(player.foundationStability ?? 85)}%
                  </span>
                </span>
                <span>
                  <span className="text-[#9d8e76]">Đan độc:</span>{' '}
                  <span className={(player.pillToxin ?? 0) >= 55 ? 'text-[#e59a54]' : 'text-[#c8ba9f]'}>
                    {Math.round(player.pillToxin ?? 0)}%
                  </span>
                </span>
                {(player.weakenedDays ?? 0) > 0 && (
                  <span className="text-[#df6464]">Suy yếu {player.weakenedDays}d</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Current Location + Quick Actions + Recent Log */}
      <div className="space-y-5 lg:col-span-8">
        {/* Location Hero Banner */}
        <div className="surface-panel overflow-hidden rounded-xl">
          <div className="relative h-48 w-full sm:h-56">
            <LocationVisual location={loc} className="h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#13110e] via-[#13110e]/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#d4a853] font-tabular">
                <span>Vị trí hiện tại</span>
                <span aria-hidden="true">·</span>
                <span>Linh khí x{loc.qiDensity.toFixed(2)}</span>
                <span aria-hidden="true">·</span>
                <span>Nguy hiểm cấp {loc.dangerLevel}</span>
                <span aria-hidden="true">·</span>
                <span>+{rate} tu vi/ngày</span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#f4ecdd] sm:text-3xl">
                {loc.name}
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#c8ba9f] sm:text-sm">
                {loc.description}
              </p>
            </div>
          </div>

          {inSeclusion && (
            <div className="mx-4 mt-3 rounded-lg border border-[#e59a54]/50 bg-[#2d1e10]/40 px-3 py-2 text-xs text-[#e59a54]">
              Đang bế quan trường kỳ — hãy vào Động phủ → Bế quan để tiến ngày hoặc xuất quan.
            </div>
          )}

          <div className="space-y-3 p-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <button
                type="button"
                disabled={inSeclusion}
                onClick={() => onCultivateQuick(30)}
                className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-lg bg-[#2da687] px-3 py-1.5 text-xs font-semibold text-[#0c0b09] transition-colors hover:bg-[#4fd1b0] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <span>Tu luyện 30d</span>
                </span>
                <span className="text-[10px] font-medium text-[#0c0b09]/75 font-tabular">
                  {formatGameActionDuration(30)}
                </span>
              </button>
              <button
                type="button"
                disabled={inSeclusion}
                onClick={onGather}
                className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-lg border border-[#a87f31]/55 bg-[#1f1914] px-3 py-1.5 text-xs font-medium text-[#f2d99b] transition-colors hover:border-[#d4a853] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Leaf className="h-4 w-4 shrink-0" />
                  <span>Thu thập</span>
                </span>
                <span className="text-[10px] text-[#c8ba9f]/85 font-tabular">
                  {formatGameActionDuration(ACTION_GAME_DAYS.gather)}
                </span>
              </button>
              <button
                type="button"
                disabled={inSeclusion}
                onClick={onExplore}
                className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-lg border border-[#a87f31]/55 bg-[#1f1914] px-3 py-1.5 text-xs font-medium text-[#ede4d3] transition-colors hover:border-[#d4a853] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Compass className="h-4 w-4 shrink-0" />
                  <span>Thám hiểm</span>
                </span>
                <span className="text-[10px] text-[#c8ba9f]/85 font-tabular">
                  {formatGameActionDurationRange(ACTION_GAME_DAYS.exploreEncounter, ACTION_GAME_DAYS.exploreDefault)}
                </span>
              </button>
              <button
                type="button"
                disabled={inSeclusion}
                onClick={onFightLocal}
                className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-lg border border-[#752727] bg-[#1f1914] px-3 py-1.5 text-xs font-medium text-[#df6464] transition-colors hover:bg-[#752727]/25 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Swords className="h-4 w-4 shrink-0" />
                  <span>Săn yêu / Đấu</span>
                </span>
                <span className="text-[10px] text-[#df6464]/80 font-tabular">
                  {formatGameActionDuration(ACTION_GAME_DAYS.combat)}
                </span>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={inSeclusion}
                  onClick={onRest}
                  className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-lg border border-[#574534] bg-[#181511] px-3 py-1.5 text-xs font-medium text-[#c8ba9f] transition-colors hover:border-[#a87f31] hover:text-[#ede4d3] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <HeartPulse className="h-4 w-4 shrink-0" />
                    <span>Tĩnh dưỡng</span>
                  </span>
                  <span className="text-[10px] text-[#9d8e76] font-tabular">
                    {formatGameActionDuration(ACTION_GAME_DAYS.rest)}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={!btState.canOpenOrBreak}
                  onClick={onBreakthrough}
                  className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                    btState.isLit
                      ? 'bg-[#d4a853] text-[#0c0b09] hover:bg-[#e8c474]'
                      : btState.canOpenOrBreak
                        ? 'border border-[#a87f31]/70 bg-[#211a12] text-[#f2d99b] hover:border-[#d4a853]'
                        : 'cursor-not-allowed border border-[#3a4550] bg-[#14191f] text-[#7a8691] opacity-60'
                  }`}
                >
                  {btState.isLit ? (
                    <Zap className="h-4 w-4 shrink-0" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate">{btState.buttonLabel}</span>
                </button>
              </div>
              {!btState.isLit && btState.reason && (
                <div className="text-[11px] leading-snug text-[#c8ba9f]">
                  {btState.reason}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* World Cycle Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onNavigate('bi_canh')}
            className="surface-panel rounded-xl p-4 text-left font-tabular transition-colors hover:border-[#4fd1b0]/50"
          >
            <div className="text-xs text-[#9d8e76]">Bí Cảnh · Di Tích · Đạo Tâm</div>
            <div className="mt-1 text-sm font-semibold text-[#ede4d3]">
              {player.secretRealmRun
                ? `Đang thám hiểm tầng ${player.secretRealmRun.floor}/${player.secretRealmRun.maxFloors}`
                : srOpenDays > 0
                  ? `Bí cảnh mở (${srOpenDays}d)`
                  : `Đóng (${srCooldown}d)`}
              {' · '}
              <span className={player.karma >= 25 ? 'text-[#7ee3c7]' : player.karma <= -25 ? 'text-[#df6464]' : 'text-[#f2d99b]'}>
                NQ {player.karma > 0 ? `+${player.karma}` : player.karma}
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('auction')}
            className="surface-panel rounded-xl p-4 text-left font-tabular transition-colors hover:border-[#d4a853]/60"
          >
            <div className="text-xs text-[#9d8e76]">Đấu giá hội phường thị</div>
            <div className="mt-1 text-sm font-semibold text-[#f2d99b]">
              {world.auction?.status === 'open'
                ? `Đang mở (kỳ ${world.auction.round} · ${Math.max(0, world.auction.endDay - world.day)}d)`
                : world.auction?.status === 'ended'
                  ? `Chờ tất toán (kỳ ${world.auction.round})`
                  : `Khai mạc sau ${world.auctionDaysLeft} ngày`}
            </div>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('sect')}
            className="surface-panel rounded-xl p-4 text-left font-tabular transition-colors hover:border-[#d4a853]/60"
          >
            <div className="text-xs text-[#9d8e76]">
              Linh triều x{(world.qiVolatility ?? 1).toFixed(2)} · Thế cục
            </div>
            <div className="mt-1 text-sm font-semibold text-[#4fd1b0]">
              {world.sectWarActive
                ? 'Đông Vực có chiến sự!'
                : `${player.spiritStones} LT · ${player.wins} thắng`}
            </div>
          </button>
        </div>

        {/* Single Pinned Quest Tracker HUD */}
        {(() => {
          const trackedId = player.questSystemState?.trackedQuestId ?? null;
          const pinned = trackedId
            ? quests.find((q) => q.questId === trackedId && (q.status === 'active' || q.status === 'completed'))
            : undefined;
          const pinnedDef = pinned ? QUEST_MAP[pinned.questId] : undefined;
          const fallbackReady = quests.find((q) => q.status === 'completed');
          const shown = pinned ?? fallbackReady;
          const shownDef = shown ? QUEST_MAP[shown.questId] : undefined;
          const readyCount = quests.filter((q) => q.status === 'completed').length;
          const activeCount = quests.filter((q) => q.status === 'active').length;

          return (
            <div className="surface-panel rounded-xl p-5">
              <div className="mb-3 flex items-center justify-between border-b border-[#2e3b46]/80 pb-2.5">
                <h3 className="font-display text-lg font-semibold text-[#f2d99b]">
                  {pinned && pinnedDef ? 'Nhiệm vụ đang theo dõi' : 'Theo dõi nhiệm vụ'}
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('quests')}
                  className="text-xs text-[#4fd1b0] hover:underline whitespace-nowrap font-tabular"
                >
                  Bảng nhiệm vụ ({activeCount} đang làm{readyCount > 0 ? ` · ${readyCount} chờ nhận` : ''})
                </button>
              </div>
              {shown && shownDef ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="font-medium text-[#f4ecdd]">{shownDef.title}</div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#9aa6b2]">{shownDef.description}</p>
                    <div className="mt-1.5 text-xs font-tabular text-[#c3cdd6]">
                      {shown.status === 'completed'
                        ? 'Đã hoàn thành — sẵn sàng nhận thưởng'
                        : `Tiến độ: ${Math.min(shown.progress, shownDef.targetCount)}/${shownDef.targetCount}`}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {shown.status === 'completed' && onClaimQuest ? (
                      <button
                        type="button"
                        onClick={() => onClaimQuest(shown.questId)}
                        className="inline-flex h-9 items-center justify-center rounded-lg bg-[#d4a853] px-3 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] whitespace-nowrap"
                      >
                        Nhận thưởng
                      </button>
                    ) : shown.status === 'active' && onNavigateQuest ? (
                      <button
                        type="button"
                        onClick={() => onNavigateQuest(shown.questId)}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#2da687]/75 bg-[#122e27] px-3 text-xs font-semibold text-[#7bf0cf] hover:bg-[#173d34] whitespace-nowrap"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        <span>Đi thực hiện</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <p className="py-1 text-xs text-[#9aa6b2]">
                  Chưa ghim nhiệm vụ nào. Hãy mở bảng nhiệm vụ và nhấn biểu tượng ghim để theo dõi một mục tiêu tại đây.
                </p>
              )}
            </div>
          );
        })()}

        {/* Recent Event Log */}
        <div className="surface-panel rounded-xl p-5">
          <div className="mb-3 flex items-center justify-between border-b border-[#2e3b46]/80 pb-2.5">
            <h3 className="font-display text-lg font-semibold text-[#f2d99b]">Nhật ký gần đây</h3>
            <button
              type="button"
              onClick={() => onNavigate('log')}
              className="text-xs text-[#4fd1b0] hover:underline whitespace-nowrap"
            >
              Xem toàn bộ
            </button>
          </div>
          {logs.length === 0 ? (
            <p className="py-2 text-xs text-[#9aa6b2]">Chưa có ghi chép nào.</p>
          ) : (
            <div className="divide-y divide-[#2e3b46]/50">
              {logs.slice(0, 7).map((entry) => (
                <div key={entry.id} className="flex flex-col gap-0.5 py-2.5 text-xs sm:flex-row sm:items-baseline sm:gap-3">
                  <span className="shrink-0 font-mono text-[#9aa6b2] font-tabular">
                    {formatDate(entry.day)}
                  </span>
                  <span className="text-[#c3cdd6]">{entry.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Info,
  Lock,
  PauseCircle,
  PlayCircle,
  ScrollText,
  Search,
  X,
} from 'lucide-react';
import { ITEM_MAP, LOCATION_MAP, QUEST_MAP, REALMS } from '../data/gameData';
import {
  MAIN_STORY_CHAPTERS,
  QUEST_CATEGORIES,
  QUEST_CATEGORY_LABELS,
  QUEST_DIFFICULTY_LABELS,
} from '../data/quests';
import {
  checkQuestEligibility,
  getQuestCategory,
  getQuestCountsByCategory,
} from '../engine/questCore';
import { formatDate } from '../engine/simulation';
import type {
  LogEntry,
  NpcState,
  PlayerState,
  QuestCategoryId,
  QuestDef,
  QuestDifficulty,
  QuestState,
  WorldState,
} from '../types/game';
import { ItemDetailModal } from './ItemDetailModal';

interface QuestProps {
  quests: QuestState[];
  player?: PlayerState;
  world?: WorldState;
  npcs?: NpcState[];
  onClaim: (questId: string) => void;
  onAccept?: (questId: string) => void;
  onNavigateQuest?: (questId: string) => void;
  onTrackQuest?: (questId: string | null) => void;
  onTogglePauseMainStory?: (paused: boolean) => void;
}

type StatusFilter = 'active' | 'completed' | 'available' | 'locked' | 'claimed' | 'failed' | 'missed' | 'all';

const STATUS_LABELS: Record<StatusFilter, string> = {
  active: 'Đang làm',
  completed: 'Chờ nhận',
  available: 'Có thể nhận',
  locked: 'Chưa đủ ĐK',
  claimed: 'Đã xong',
  failed: 'Thất bại',
  missed: 'Bỏ lỡ',
  all: 'Tất cả',
};

const DIFFICULTY_TEXT_COLOR: Record<QuestDifficulty, string> = {
  easy: 'text-[#4fd1b0]',
  normal: 'text-[#c8ba9f]',
  hard: 'text-[#e8c474]',
  boss: 'text-[#e59a54]',
  legendary: 'text-[#df6464]',
};

export const QuestsPanel: React.FC<QuestProps> = ({
  quests,
  player,
  world,
  npcs = [],
  onClaim,
  onAccept,
  onNavigateQuest,
  onTrackQuest,
  onTogglePauseMainStory,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | QuestCategoryId>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | QuestDifficulty>('all');
  const [realmFilter, setRealmFilter] = useState<'all' | 'current' | number>('all');
  const [showIneligible, setShowIneligible] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedChapters, setExpandedChapters] = useState<Record<number, boolean>>({ 1: true });
  const [selectedQuestId, setSelectedQuestId] = useState<string | null>(null);
  const [inspectItemId, setInspectItemId] = useState<string | null>(null);

  const trackedQuestId = player?.questSystemState?.trackedQuestId ?? null;
  const pausedMainStory = Boolean(player?.questSystemState?.pausedMainStory);
  const dailyClaimed = player?.questSystemState?.dailyClaimedCountToday ?? 0;
  const dailyLimit = player?.questSystemState?.dailyLimit ?? 4;

  const questMapById = useMemo(() => {
    const m = new Map<string, QuestState>();
    for (const q of quests) m.set(q.questId, q);
    return m;
  }, [quests]);

  const categoryCounts = useMemo(() => getQuestCountsByCategory(quests), [quests]);

  const getEligibility = (def: QuestDef, mode: 'accept' | 'claim' | 'progress') => {
    if (!player) {
      return {
        ok: mode === 'progress',
        reasons: [],
        reason: undefined,
        realmLocked: false,
      };
    }
    return checkQuestEligibility(player, world, npcs, quests, def.id, mode);
  };

  const formatProgress = (def: QuestDef, qs: QuestState) => {
    if (def.goalType === 'realm') {
      const pct = qs.progress >= def.targetCount ? 100 : Math.min(99, Math.round((qs.progress / Math.max(1, def.targetCount)) * 100));
      return qs.progress >= def.targetCount ? 'Đã đạt cảnh giới' : `Tiến độ ${pct}%`;
    }
    return `${Math.min(qs.progress, def.targetCount)} / ${def.targetCount}`;
  };

  const getRealmTag = (def: QuestDef) => {
    if (def.minRealm === undefined) return 'Mọi cảnh giới';
    const base = REALMS[def.minRealm]?.shortName ?? `Cảnh giới ${def.minRealm}`;
    return def.minRealmStage ? `${base} tầng ${def.minRealmStage}+` : `${base}+`;
  };

  const summary = useMemo(() => {
    let active = 0;
    let completed = 0;
    let claimed = 0;
    let available = 0;
    let locked = 0;
    let failed = 0;
    let missed = 0;
    for (const qs of quests) {
      const def = QUEST_MAP[qs.questId];
      if (!def) continue;
      if (qs.status === 'active') active += 1;
      else if (qs.status === 'completed') completed += 1;
      else if (qs.status === 'claimed') claimed += 1;
      else if (qs.status === 'failed') failed += 1;
      else if (qs.status === 'missed') missed += 1;
      else if (qs.status === 'locked') {
        const elig = player ? checkQuestEligibility(player, world, npcs, quests, def.id, 'accept') : { ok: false };
        if (elig.ok) available += 1;
        else locked += 1;
      }
    }
    return { active, completed, claimed, available, locked, failed, missed };
  }, [quests, player, world, npcs]);

  const enrichedQuests = useMemo(() => {
    const qLower = searchTerm.trim().toLowerCase();
    return quests
      .map((qs) => {
        const def = QUEST_MAP[qs.questId];
        if (!def) return null;
        const category = getQuestCategory(def);
        const acceptElig = player
          ? checkQuestEligibility(player, world, npcs, quests, def.id, 'accept')
          : { ok: false, reasons: [], reason: undefined, realmLocked: false };
        const isAvailable = qs.status === 'locked' && acceptElig.ok;
        const isIneligibleLocked = qs.status === 'locked' && !acceptElig.ok;
        return { qs, def, category, acceptElig, isAvailable, isIneligibleLocked };
      })
      .filter((row): row is NonNullable<typeof row> => {
        if (!row) return false;
        const { qs, def, category, isAvailable, isIneligibleLocked } = row;
        if (categoryFilter !== 'all' && category !== categoryFilter) return false;

        if (statusFilter === 'active') {
          if (qs.status !== 'active' && qs.status !== 'completed') return false;
        } else if (statusFilter === 'available') {
          if (!isAvailable) return false;
        } else if (statusFilter === 'locked') {
          if (!isIneligibleLocked && !(showIneligible && qs.status === 'locked')) return false;
        } else if (statusFilter === 'all') {
          if (isIneligibleLocked && !showIneligible) return false;
        } else if (qs.status !== statusFilter) {
          return false;
        }

        if (difficultyFilter !== 'all' && (def.difficulty ?? 'normal') !== difficultyFilter) return false;

        if (realmFilter === 'current' && player) {
          if ((def.minRealm ?? 0) > player.realmIndex) return false;
          if (def.maxRealm !== undefined && player.realmIndex > def.maxRealm) return false;
        } else if (typeof realmFilter === 'number') {
          if ((def.minRealm ?? 0) !== realmFilter) return false;
        }

        if (qLower) {
          const hay = `${def.title} ${def.description} ${QUEST_CATEGORY_LABELS[category]}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (a.qs.status === 'completed' && b.qs.status !== 'completed') return -1;
        if (b.qs.status === 'completed' && a.qs.status !== 'completed') return 1;
        if (a.qs.questId === trackedQuestId && b.qs.questId !== trackedQuestId) return -1;
        if (b.qs.questId === trackedQuestId && a.qs.questId !== trackedQuestId) return 1;
        return (a.def.minRealm ?? 0) - (b.def.minRealm ?? 0) || (a.def.chainStep ?? 0) - (b.def.chainStep ?? 0);
      });
  }, [quests, player, world, npcs, categoryFilter, statusFilter, difficultyFilter, realmFilter, showIneligible, searchTerm, trackedQuestId]);

  const toggleChapter = (chapterNum: number) => {
    setExpandedChapters((prev) => ({ ...prev, [chapterNum]: !prev[chapterNum] }));
  };

  const renderQuestCard = (def: QuestDef, qs: QuestState, preAcceptElig?: ReturnType<typeof checkQuestEligibility>) => {
    const category = getQuestCategory(def);
    const difficulty: QuestDifficulty = def.difficulty ?? 'normal';
    const isClaimed = qs.status === 'claimed';
    const isDone = qs.status === 'completed';
    const isLocked = qs.status === 'locked';
    const isFailed = qs.status === 'failed';
    const isMissed = qs.status === 'missed';
    const isTracked = trackedQuestId === qs.questId;
    const acceptElig = preAcceptElig ?? getEligibility(def, 'accept');
    const canAccept = isLocked && acceptElig.ok;
    const realmMismatch = Boolean(player && typeof def.minRealm === 'number' && player.realmIndex < def.minRealm);
    const pct = Math.min(100, Math.round((Math.min(qs.progress, def.targetCount) / Math.max(1, def.targetCount)) * 100));

    return (
      <div
        key={qs.questId}
        className={`flex flex-col justify-between rounded-lg border p-4 transition-colors ${
          isDone
            ? 'border-[#4fd1b0] bg-[#144d3e]/25'
            : isTracked
              ? 'border-[#d4a853]/80 bg-[#1a150e]'
              : isClaimed
                ? 'border-[#574534]/30 bg-[#0c0b09]/50 opacity-70'
                : isFailed || isMissed
                  ? 'border-[#752727]/60 bg-[#241313]/40 opacity-85'
                  : isLocked
                    ? 'border-[#574534]/35 bg-[#0c0b09]/60'
                    : 'border-[#574534]/55 bg-[#0c0b09]/80'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[#d4a853]">
              <span className="font-medium">{QUEST_CATEGORY_LABELS[category]}</span>
              <span className="text-[#574534]">·</span>
              <span className={DIFFICULTY_TEXT_COLOR[difficulty]}>{QUEST_DIFFICULTY_LABELS[difficulty]}</span>
              <span className="text-[#574534]">·</span>
              <span className={`font-tabular ${realmMismatch ? 'text-[#df6464]' : 'text-[#c8ba9f]'}`}>
                {getRealmTag(def)}
              </span>
              {def.dailyReset && <span className="text-[#4fd1b0]">· Làm mới ngày</span>}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {onTrackQuest && (qs.status === 'active' || qs.status === 'completed') && (
                <button
                  type="button"
                  title={isTracked ? 'Bỏ ghim theo dõi' : 'Ghim theo dõi'}
                  onClick={() => onTrackQuest(isTracked ? null : qs.questId)}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded border transition-colors ${
                    isTracked
                      ? 'border-[#d4a853] bg-[#d4a853]/20 text-[#f2d99b]'
                      : 'border-[#574534]/50 bg-[#0c0b09] text-[#9d8e76] hover:text-[#f2d99b]'
                  }`}
                >
                  {isTracked ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                </button>
              )}
              <span className="text-[#c8ba9f] font-tabular whitespace-nowrap">
                {isFailed
                  ? 'Thất bại'
                  : isMissed
                    ? 'Bỏ lỡ'
                    : isLocked
                      ? canAccept
                        ? 'Có thể nhận'
                        : 'Đang khóa'
                      : formatProgress(def, qs)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSelectedQuestId(qs.questId)}
            className="mt-1.5 text-left font-display text-base font-bold text-[#f4ecdd] hover:text-[#f2d99b]"
          >
            {def.title}
          </button>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#9d8e76]">{def.description}</p>

          {(qs.status === 'active' || qs.status === 'completed') && (
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded bg-[#1d1813]">
              <div
                className={`h-full transition-all duration-200 ${isDone ? 'bg-[#4fd1b0]' : 'bg-[#d4a853]'}`}
                style={{ width: `${isDone ? 100 : pct}%` }}
              />
            </div>
          )}

          {qs.deadlineDay !== undefined && qs.status === 'active' && (
            <div className="mt-1.5 text-[11px] text-[#e59a54] font-tabular">
              Hạn chót: {formatDate(qs.deadlineDay)}
            </div>
          )}

          {isLocked && !canAccept && acceptElig.reason && (
            <div className="mt-2 flex items-start gap-1.5 rounded border border-[#752727]/45 bg-[#241313]/35 px-2.5 py-1.5 text-[11px] text-[#e69a9a]">
              <Lock className="mt-0.5 h-3 w-3 shrink-0" />
              <span>{acceptElig.reason}</span>
            </div>
          )}

          {qs.quarantinedReason && isLocked && (
            <div className="mt-1.5 rounded border border-[#a87f31]/40 bg-[#211a12]/60 px-2.5 py-1 text-[11px] text-[#f2d99b]">
              {qs.quarantinedReason}
            </div>
          )}

          {qs.outcomeNote && !qs.quarantinedReason && (
            <div className="mt-1.5 rounded border border-[#574534]/45 bg-[#0c0b09]/60 px-2 py-1 text-[11px] text-[#c8ba9f]">
              {qs.outcomeNote}
            </div>
          )}

          <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#4fd1b0] font-tabular">
            {def.rewards.spiritStones ? <span>+{def.rewards.spiritStones.toLocaleString('vi-VN')} LT</span> : null}
            {def.rewards.exp ? <span>+{def.rewards.exp.toLocaleString('vi-VN')} tu vi</span> : null}
            {def.rewards.reputation ? <span>+{def.rewards.reputation} danh vọng</span> : null}
            {def.rewards.sectContrib ? <span>+{def.rewards.sectContrib} cống hiến</span> : null}
            {def.rewards.items?.map((i) => (
              <button
                key={i.itemId}
                type="button"
                onClick={() => setInspectItemId(i.itemId)}
                className="inline-flex items-center gap-1 hover:underline"
              >
                <span>{ITEM_MAP[i.itemId]?.name ?? i.itemId} x{i.qty}</span>
                <Info className="h-3 w-3 opacity-70" />
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setSelectedQuestId(qs.questId)}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-[#574534]/60 bg-[#14110d] px-3 text-xs font-medium text-[#c8ba9f] hover:border-[#a87f31] hover:text-[#f4ecdd] whitespace-nowrap"
          >
            Chi tiết
          </button>

          {isClaimed ? (
            <div className="inline-flex flex-1 items-center justify-center gap-1.5 text-xs text-[#9d8e76]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Đã nhận thưởng</span>
            </div>
          ) : isFailed || isMissed ? (
            <div className="inline-flex flex-1 items-center justify-center text-xs text-[#df6464]">
              {isMissed ? 'Sự kiện đã trôi qua' : 'Nhiệm vụ đã chấm dứt'}
            </div>
          ) : isLocked ? (
            canAccept && onAccept ? (
              <button
                type="button"
                onClick={() => onAccept(qs.questId)}
                className="inline-flex h-10 flex-1 items-center justify-center rounded-lg border border-[#a87f31]/70 bg-[#211a12] text-xs font-semibold text-[#f2d99b] hover:bg-[#d4a853]/20 whitespace-nowrap"
              >
                Tiếp nhận
              </button>
            ) : (
              <div className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#3a3026] bg-[#120f0c] px-2 text-xs text-[#8f8069]">
                <Lock className="h-3 w-3 shrink-0" />
                <span className="truncate">Chưa đủ điều kiện</span>
              </div>
            )
          ) : (
            <>
              {!isDone && onNavigateQuest && (
                <button
                  type="button"
                  onClick={() => onNavigateQuest(qs.questId)}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#2da687]/75 bg-[#122e27] px-2 text-xs font-semibold text-[#7bf0cf] hover:bg-[#173d34] whitespace-nowrap"
                >
                  <Compass className="h-3.5 w-3.5 shrink-0" />
                  <span>Đi thực hiện</span>
                </button>
              )}
              <button
                type="button"
                disabled={!isDone}
                onClick={() => onClaim(qs.questId)}
                className={`inline-flex h-10 items-center justify-center rounded-lg bg-[#d4a853] px-3 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:bg-[#29211a] disabled:text-[#9d8e76] whitespace-nowrap ${
                  !isDone && onNavigateQuest ? '' : 'flex-1'
                }`}
              >
                {isDone ? 'Nhận thưởng' : 'Chưa xong'}
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  const selectedQuestState = selectedQuestId ? questMapById.get(selectedQuestId) : undefined;
  const selectedQuestDef = selectedQuestId ? QUEST_MAP[selectedQuestId] : undefined;
  const selectedElig =
    selectedQuestDef && player
      ? checkQuestEligibility(player, world, npcs, quests, selectedQuestDef.id, 'accept')
      : null;

  return (
    <div className="surface-panel rounded-xl p-4 sm:p-5">
      {/* Header + Summary Metrics */}
      <div className="mb-4 flex flex-col gap-3 border-b border-[#574534]/40 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#f2d99b] sm:text-xl">
            <ScrollText className="h-4 w-4" />
            <span>Nhật Ký & Bảng Nhiệm Vụ</span>
          </h2>
          {onTogglePauseMainStory && (
            <button
              type="button"
              onClick={() => onTogglePauseMainStory(!pausedMainStory)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                pausedMainStory
                  ? 'border-[#4fd1b0]/60 bg-[#122e27] text-[#7bf0cf] hover:bg-[#173d34]'
                  : 'border-[#574534]/70 bg-[#14110d] text-[#c8ba9f] hover:border-[#a87f31] hover:text-[#f2d99b]'
              }`}
            >
              {pausedMainStory ? <PlayCircle className="h-3.5 w-3.5" /> : <PauseCircle className="h-3.5 w-3.5" />}
              <span>{pausedMainStory ? 'Tiếp tục cốt truyện chính' : 'Tạm hoãn cốt truyện (Sandbox)'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs font-tabular sm:grid-cols-4">
          <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 px-3 py-2">
            <div className="text-[#9d8e76]">Đang làm</div>
            <div className="mt-0.5 text-base font-bold text-[#f2d99b]">{summary.active}</div>
          </div>
          <div className="rounded-lg border border-[#2da687]/40 bg-[#122e27]/35 px-3 py-2">
            <div className="text-[#9d8e76]">Chờ nhận thưởng</div>
            <div className="mt-0.5 text-base font-bold text-[#4fd1b0]">{summary.completed}</div>
          </div>
          <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 px-3 py-2">
            <div className="text-[#9d8e76]">Đã hoàn tất</div>
            <div className="mt-0.5 text-base font-bold text-[#ede4d3]">{summary.claimed}</div>
          </div>
          <div className="rounded-lg border border-[#a87f31]/40 bg-[#1b150d]/60 px-3 py-2">
            <div className="text-[#9d8e76]">Nhiệm vụ ngày</div>
            <div className="mt-0.5 text-base font-bold text-[#e8c474]">
              {dailyClaimed}/{dailyLimit}
            </div>
          </div>
        </div>
      </div>

      {/* 11 Independent Category Tabs */}
      <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1.5 text-xs">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`h-9 shrink-0 rounded-lg px-3 font-medium whitespace-nowrap ${
            categoryFilter === 'all'
              ? 'bg-[#d4a853] text-[#0c0b09]'
              : 'bg-[#0c0b09] text-[#9d8e76] hover:text-[#ede4d3]'
          }`}
        >
          Tất cả ({quests.length})
        </button>
        {QUEST_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`h-9 shrink-0 rounded-lg px-3 font-medium whitespace-nowrap ${
              categoryFilter === cat
                ? 'bg-[#d4a853] text-[#0c0b09]'
                : 'bg-[#0c0b09] text-[#9d8e76] hover:text-[#ede4d3]'
            }`}
          >
            {QUEST_CATEGORY_LABELS[cat]} ({categoryCounts[cat] ?? 0})
          </button>
        ))}
      </div>

      {/* Secondary Filter Row (Status, Difficulty, Realm, Search, Show Ineligible) */}
      <div className="mb-4 flex flex-col gap-2.5 rounded-lg border border-[#574534]/35 bg-[#0c0b09]/55 p-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs sm:flex-wrap sm:overflow-visible sm:pb-0">
          {(['active', 'completed', 'available', 'locked', 'claimed', 'failed', 'missed', 'all'] as StatusFilter[]).map(
            (st) => {
              const count =
                st === 'active'
                  ? summary.active + summary.completed
                  : st === 'all'
                    ? quests.length
                    : summary[st];
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`h-8 shrink-0 rounded-md px-2.5 font-medium whitespace-nowrap font-tabular ${
                    statusFilter === st
                      ? 'bg-[#2da687] text-[#0c0b09]'
                      : 'bg-[#17130f] text-[#9d8e76] hover:text-[#ede4d3]'
                  }`}
                >
                  {STATUS_LABELS[st]} ({count})
                </button>
              );
            }
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-12 sm:items-center">
          <div className="relative sm:col-span-5">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#9d8e76]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên hoặc mô tả nhiệm vụ..."
              className="h-9 w-full rounded-lg border border-[#574534]/60 bg-[#0c0b09] pl-8 pr-3 text-xs text-[#ede4d3] placeholder-[#7a6d5a] focus:border-[#d4a853] focus:outline-none"
            />
          </div>

          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as 'all' | QuestDifficulty)}
            className="h-9 rounded-lg border border-[#574534]/60 bg-[#0c0b09] px-2.5 text-xs text-[#ede4d3] focus:border-[#d4a853] focus:outline-none sm:col-span-2"
          >
            <option value="all">Mọi độ khó</option>
            {(Object.keys(QUEST_DIFFICULTY_LABELS) as QuestDifficulty[]).map((d) => (
              <option key={d} value={d}>
                {QUEST_DIFFICULTY_LABELS[d]}
              </option>
            ))}
          </select>

          <select
            value={realmFilter === 'all' || realmFilter === 'current' ? realmFilter : String(realmFilter)}
            onChange={(e) => {
              const v = e.target.value;
              if (v === 'all' || v === 'current') setRealmFilter(v);
              else setRealmFilter(Number(v));
            }}
            className="h-9 rounded-lg border border-[#574534]/60 bg-[#0c0b09] px-2.5 text-xs text-[#ede4d3] focus:border-[#d4a853] focus:outline-none sm:col-span-3"
          >
            <option value="all">Mọi cảnh giới</option>
            {player && <option value="current">Phù hợp cảnh giới hiện tại</option>}
            {REALMS.map((r) => (
              <option key={r.index} value={r.index}>
                {r.name}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-[#c8ba9f] sm:col-span-2 sm:justify-end">
            <input
              type="checkbox"
              checked={showIneligible}
              onChange={(e) => setShowIneligible(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#d4a853]"
            />
            <span className="whitespace-nowrap">Hiện chưa đủ ĐK</span>
          </label>
        </div>
      </div>

      {/* Main Story 10-Chapter View when Main Story tab selected */}
      {categoryFilter === 'main_story' ? (
        <div className="space-y-3">
          {pausedMainStory && (
            <div className="rounded-lg border border-[#a87f31]/50 bg-[#211a12]/60 px-3.5 py-2.5 text-xs text-[#f2d99b]">
              Cốt truyện chính đang tạm hoãn — ngươi có thể tự do khám phá, tu luyện và quay lại bất cứ lúc nào.
            </div>
          )}
          {MAIN_STORY_CHAPTERS.map((chap) => {
            const chapQuests = chap.questIds
              .map((id) => ({ def: QUEST_MAP[id], qs: questMapById.get(id) }))
              .filter((x): x is { def: QuestDef; qs: QuestState } => Boolean(x.def && x.qs));
            const claimedCount = chapQuests.filter((x) => x.qs.status === 'claimed').length;
            const activeCount = chapQuests.filter((x) => x.qs.status === 'active' || x.qs.status === 'completed').length;
            const expanded = Boolean(expandedChapters[chap.chapter]);
            const realmName = REALMS[chap.recommendedRealm]?.name ?? `Cảnh giới ${chap.recommendedRealm}`;
            const chapterUnlocked = !player || player.realmIndex >= chap.recommendedRealm;

            return (
              <div
                key={chap.chapter}
                className={`overflow-hidden rounded-lg border ${
                  activeCount > 0
                    ? 'border-[#d4a853]/65 bg-[#16120d]'
                    : chapterUnlocked
                      ? 'border-[#574534]/50 bg-[#0e0c09]'
                      : 'border-[#574534]/30 bg-[#0c0b09]/65 opacity-80'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleChapter(chap.chapter)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#1a150f]/60"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-tabular">
                      <span className="font-semibold text-[#d4a853]">Chương {chap.chapter}</span>
                      <span className="text-[#574534]">·</span>
                      <span className={chapterUnlocked ? 'text-[#4fd1b0]' : 'text-[#df6464]'}>{realmName}</span>
                      <span className="text-[#574534]">·</span>
                      <span className="text-[#9d8e76]">{chap.subtitle}</span>
                    </div>
                    <div className="mt-0.5 truncate font-display text-base font-bold text-[#f4ecdd]">
                      {chap.title}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[#9d8e76]">{chap.summary}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-xs font-tabular">
                    <span className="text-[#c8ba9f]">
                      {claimedCount}/{chapQuests.length}
                    </span>
                    {expanded ? (
                      <ChevronDown className="h-4 w-4 text-[#d4a853]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-[#9d8e76]" />
                    )}
                  </div>
                </button>
                {expanded && (
                  <div className="grid grid-cols-1 gap-3 border-t border-[#574534]/35 p-3.5 md:grid-cols-2">
                    {chapQuests.map(({ def, qs }) => renderQuestCard(def, qs))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {enrichedQuests.length === 0 ? (
            <div className="col-span-full py-10 text-center text-sm text-[#9d8e76]">
              Không có nhiệm vụ nào khớp bộ lọc hiện tại.
            </div>
          ) : (
            enrichedQuests.map(({ def, qs, acceptElig }) => renderQuestCard(def, qs, acceptElig))
          )}
        </div>
      )}

      {/* Quest Detail Modal */}
      {selectedQuestDef && selectedQuestState && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setSelectedQuestId(null)}
        >
          <div
            className="surface-panel max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#a87f31]/60 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#574534]/40 pb-3">
              <div>
                <div className="text-xs text-[#d4a853]">
                  {QUEST_CATEGORY_LABELS[getQuestCategory(selectedQuestDef)]} ·{' '}
                  {QUEST_DIFFICULTY_LABELS[selectedQuestDef.difficulty ?? 'normal']} · {getRealmTag(selectedQuestDef)}
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-[#f4ecdd]">{selectedQuestDef.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedQuestId(null)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#574534]/60 text-[#9d8e76] hover:text-[#f4ecdd]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#c8ba9f]">
              <p>{selectedQuestDef.description}</p>

              <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 p-3 font-tabular">
                <div className="mb-1 text-[#d4a853]">Mục tiêu</div>
                <div className="flex items-center justify-between">
                  <span>Tiến độ hiện tại</span>
                  <span className="font-semibold text-[#f4ecdd]">
                    {selectedQuestState.status === 'locked'
                      ? 'Chưa kích hoạt'
                      : formatProgress(selectedQuestDef, selectedQuestState)}
                  </span>
                </div>
                {selectedQuestDef.requiredLocationId && (
                  <div className="mt-1 text-[#9d8e76]">
                    Địa điểm liên quan: {LOCATION_MAP[selectedQuestDef.requiredLocationId]?.name ?? selectedQuestDef.requiredLocationId}
                  </div>
                )}
                {selectedQuestDef.prevQuestId && (
                  <div className="mt-1 text-[#9d8e76]">
                    Điều kiện tiên quyết: {QUEST_MAP[selectedQuestDef.prevQuestId]?.title ?? selectedQuestDef.prevQuestId}
                  </div>
                )}
                {selectedQuestDef.investmentCostNote && (
                  <div className="mt-1 text-[#e59a54]">Chi phí dự kiến: {selectedQuestDef.investmentCostNote}</div>
                )}
                {selectedQuestDef.choicesHint && (
                  <div className="mt-1 text-[#7bf0cf]">Gợi ý lựa chọn: {selectedQuestDef.choicesHint}</div>
                )}
              </div>

              {selectedQuestState.status === 'locked' && selectedElig && !selectedElig.ok && (
                <div className="rounded-lg border border-[#752727]/60 bg-[#241313]/40 p-3 text-[#f0a3a3]">
                  <div className="mb-1 font-semibold">Chưa thể tiếp nhận vì:</div>
                  <ul className="list-disc space-y-0.5 pl-4">
                    {selectedElig.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-lg border border-[#2da687]/35 bg-[#122e27]/20 p-3">
                <div className="mb-1.5 text-[#4fd1b0]">Phần thưởng</div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 font-tabular text-[#ede4d3]">
                  {selectedQuestDef.rewards.spiritStones ? (
                    <span>+{selectedQuestDef.rewards.spiritStones.toLocaleString('vi-VN')} linh thạch</span>
                  ) : null}
                  {selectedQuestDef.rewards.exp ? (
                    <span>+{selectedQuestDef.rewards.exp.toLocaleString('vi-VN')} tu vi</span>
                  ) : null}
                  {selectedQuestDef.rewards.reputation ? (
                    <span>+{selectedQuestDef.rewards.reputation} danh vọng</span>
                  ) : null}
                  {selectedQuestDef.rewards.sectContrib ? (
                    <span>+{selectedQuestDef.rewards.sectContrib} cống hiến</span>
                  ) : null}
                  {selectedQuestDef.rewards.items?.map((it) => (
                    <button
                      key={it.itemId}
                      type="button"
                      onClick={() => setInspectItemId(it.itemId)}
                      className="text-[#4fd1b0] hover:underline"
                    >
                      {ITEM_MAP[it.itemId]?.name ?? it.itemId} x{it.qty}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {onTrackQuest && (selectedQuestState.status === 'active' || selectedQuestState.status === 'completed') && (
                <button
                  type="button"
                  onClick={() => onTrackQuest(trackedQuestId === selectedQuestState.questId ? null : selectedQuestState.questId)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#d4a853]/70 bg-[#211a12] px-3 text-xs font-medium text-[#f2d99b]"
                >
                  {trackedQuestId === selectedQuestState.questId ? 'Bỏ ghim' : 'Ghim theo dõi'}
                </button>
              )}
              {selectedQuestState.status === 'locked' && selectedElig?.ok && onAccept && (
                <button
                  type="button"
                  onClick={() => {
                    onAccept(selectedQuestState.questId);
                    setSelectedQuestId(null);
                  }}
                  className="inline-flex h-10 items-center rounded-lg bg-[#d4a853] px-4 text-xs font-semibold text-[#0c0b09]"
                >
                  Tiếp nhận nhiệm vụ
                </button>
              )}
              {selectedQuestState.status === 'active' && onNavigateQuest && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigateQuest(selectedQuestState.questId);
                    setSelectedQuestId(null);
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#2da687] px-4 text-xs font-semibold text-[#0c0b09]"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Đi thực hiện</span>
                </button>
              )}
              {selectedQuestState.status === 'completed' && (
                <button
                  type="button"
                  onClick={() => {
                    onClaim(selectedQuestState.questId);
                    setSelectedQuestId(null);
                  }}
                  className="inline-flex h-10 items-center rounded-lg bg-[#d4a853] px-4 text-xs font-semibold text-[#0c0b09]"
                >
                  Nhận thưởng
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ItemDetailModal
        open={Boolean(inspectItemId)}
        itemId={inspectItemId ?? undefined}
        onClose={() => setInspectItemId(null)}
      />
    </div>
  );
};

interface LogProps {
  logs: LogEntry[];
}

export const EventLogPanel: React.FC<LogProps> = ({ logs }) => {
  const [cat, setCat] = useState<'all' | LogEntry['category']>('all');
  const filtered = cat === 'all' ? logs : logs.filter((l) => l.category === cat);

  const cats: Array<[string, string]> = [
    ['all', 'Tất cả'],
    ['tu_luyen', 'Tu luyện'],
    ['chien_dau', 'Chiến đấu'],
    ['the_gioi', 'Thế giới'],
    ['nhan_mach', 'Nhân mạch'],
    ['che_tao', 'Chế tạo'],
    ['tong_mon', 'Tông môn'],
    ['nhan_qua', 'Nhân quả'],
    ['linh_thu', 'Linh thú'],
    ['dau_gia', 'Đấu giá'],
    ['chien_tranh', 'Chiến tranh'],
    ['dong_phu', 'Động phủ'],
    ['bi_canh', 'Bí cảnh'],
    ['thien_kiep', 'Thiên kiếp'],
    ['tam_ma', 'Tâm ma'],
    ['su_kien', 'Kỳ ngộ'],
  ];

  return (
    <div className="surface-panel rounded-xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#574534]/40 pb-3">
        <h2 className="font-display text-xl font-bold text-[#f2d99b]">Nhật Ký Tu Tiên</h2>
        <div className="flex flex-wrap gap-1.5">
          {cats.map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setCat(k as 'all' | LogEntry['category'])}
              className={`h-8 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap ${
                cat === k ? 'bg-[#d4a853] text-[#0c0b09]' : 'bg-[#0c0b09] text-[#9d8e76] hover:text-[#ede4d3]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-[540px] divide-y divide-[#574534]/25 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#9d8e76]">Chưa có ghi chép nào trong mục này.</div>
        ) : (
          filtered.map((entry) => (
            <div key={entry.id} className="flex flex-col gap-1 py-2.5 text-xs sm:flex-row sm:items-baseline sm:gap-4">
              <span className="shrink-0 font-mono text-[#9d8e76] font-tabular">
                {formatDate(entry.day)}
              </span>
              <span className="text-[#c8ba9f]">{entry.text}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

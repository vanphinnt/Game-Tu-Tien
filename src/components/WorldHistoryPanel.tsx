import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Filter,
  History,
  MapPin,
  Search,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { WORLD_CONTINENTS } from '../data/gameData';
import { formatDate, formatFullNumericDate } from '../engine/simulation';
import {
  IMPORTANCE_LABEL,
  WORLD_EVENT_KIND_LABEL,
  WORLD_HISTORY_CATEGORIES,
  classifyWorldHistoryCategory,
  filterWorldHistoryEvents,
  getWorldEventImportance,
  resolveEventContinentId,
  resolveHistoryEntityTargets,
  type WorldHistoryCategory,
} from '../engine/worldHistory';
import type { NpcState, WorldEventImportance, WorldEventRecord, WorldState } from '../types/game';

interface Props {
  world: WorldState;
  npcs: NpcState[];
  onNavigateToNpc?: (npcId: string) => void;
  onNavigateToFaction?: (factionId: string) => void;
  onNavigateToMap?: (locationId?: string) => void;
}

const PAGE_SIZE = 20;

export const WorldHistoryPanel: React.FC<Props> = ({
  world,
  npcs,
  onNavigateToNpc,
  onNavigateToFaction,
  onNavigateToMap,
}) => {
  const [category, setCategory] = useState<WorldHistoryCategory>('all');
  const [search, setSearch] = useState('');
  const [continentId, setContinentId] = useState('');
  const [npcId, setNpcId] = useState('');
  const [factionId, setFactionId] = useState('');
  const [clanId, setClanId] = useState('');
  const [knownOnly, setKnownOnly] = useState(false);
  const [importance, setImportance] = useState<WorldEventImportance | 'all'>('all');
  const [dayFromText, setDayFromText] = useState('');
  const [dayToText, setDayToText] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const allEvents = world.worldEvents ?? [];

  const npcOptions = useMemo(() => {
    const referenced = new Set<string>();
    for (const ev of allEvents) {
      for (const id of ev.affectedNpcIds ?? []) referenced.add(id);
    }
    return npcs
      .filter((n) => referenced.has(n.id) || !n.alive)
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [allEvents, npcs]);

  const factionOptions = useMemo(() => {
    const facMap = world.factions ?? {};
    return Object.values(facMap).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [world.factions]);

  const clanOptions = useMemo(() => {
    const clanMap = world.clans ?? {};
    return Object.values(clanMap).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [world.clans]);

  const parsedDayFrom = useMemo(() => {
    const n = Number(dayFromText.trim());
    return dayFromText.trim() !== '' && Number.isFinite(n) && n >= 1 ? Math.floor(n) : undefined;
  }, [dayFromText]);

  const parsedDayTo = useMemo(() => {
    const n = Number(dayToText.trim());
    return dayToText.trim() !== '' && Number.isFinite(n) && n >= 1 ? Math.floor(n) : undefined;
  }, [dayToText]);

  const filteredEvents = useMemo(
    () =>
      filterWorldHistoryEvents(allEvents, {
        category,
        search,
        continentId,
        npcId,
        factionId,
        clanId,
        importance,
        dayFrom: parsedDayFrom,
        dayTo: parsedDayTo,
        knownOnly,
      }),
    [allEvents, category, search, continentId, npcId, factionId, clanId, importance, parsedDayFrom, parsedDayTo, knownOnly]
  );

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [category, search, continentId, npcId, factionId, clanId, knownOnly, importance, dayFromText, dayToText]);

  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredEvents.slice(start, start + PAGE_SIZE);
  }, [filteredEvents, safePage]);

  const selectedEvent: WorldEventRecord | null = useMemo(() => {
    if (selectedId) {
      const found = filteredEvents.find((e) => e.id === selectedId);
      if (found) return found;
    }
    return pageItems[0] ?? filteredEvents[0] ?? null;
  }, [selectedId, filteredEvents, pageItems]);

  const targets = useMemo(
    () => (selectedEvent ? resolveHistoryEntityTargets(selectedEvent, world, npcs) : null),
    [selectedEvent, world, npcs]
  );

  const summaryStats = useMemo(() => {
    let active = 0;
    let critical = 0;
    for (const ev of allEvents) {
      if (ev.status === 'active') active += 1;
      if (getWorldEventImportance(ev) === 'critical') critical += 1;
    }
    return { total: allEvents.length, active, critical };
  }, [allEvents]);

  const hasActiveFilters = Boolean(
    category !== 'all' ||
      search.trim() !== '' ||
      continentId !== '' ||
      npcId !== '' ||
      factionId !== '' ||
      clanId !== '' ||
      knownOnly ||
      importance !== 'all' ||
      dayFromText.trim() !== '' ||
      dayToText.trim() !== ''
  );

  const clearFilters = () => {
    setCategory('all');
    setSearch('');
    setContinentId('');
    setNpcId('');
    setFactionId('');
    setClanId('');
    setKnownOnly(false);
    setImportance('all');
    setDayFromText('');
    setDayToText('');
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Header & Summary Counter Strip */}
      <div className="surface-panel rounded-xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 border-b border-[#574534]/40 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#f2d99b] sm:text-xl">
              <History className="h-5 w-5 text-[#d4a853]" />
              <span>Biên Niên Sử Thế Giới</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#9d8e76]">
              Ghi chép tự động các biến cố đại châu, chiến tranh tông môn, đột phá tu sĩ và cột mốc tu đạo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-tabular">
            <span className="text-[#c8ba9f]">
              Tổng ghi nhận: <strong className="text-[#f4ecdd]">{summaryStats.total}</strong>
            </span>
            <span className="text-[#574534]" aria-hidden="true">·</span>
            <span className="text-[#c8ba9f]">
              Đang diễn ra: <strong className="text-[#5ce2bf]">{summaryStats.active}</strong>
            </span>
            <span className="text-[#574534]" aria-hidden="true">·</span>
            <span className="text-[#c8ba9f]">
              Trọng đại: <strong className="text-[#f2d99b]">{summaryStats.critical}</strong>
            </span>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {WORLD_HISTORY_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`h-8 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#d4a853] font-semibold text-[#0c0b09]'
                    : 'bg-[#0c0b09] text-[#9d8e76] hover:text-[#ede4d3]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Search + Filter Toggle Bar */}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9d8e76]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên sự kiện, tu sĩ, thế lực hoặc địa danh..."
              className="h-9 w-full rounded-lg border border-[#3a4a57] bg-[#0c0f12] pl-8 pr-8 text-xs text-[#ede4d3] placeholder-[#726552] focus:border-[#d4a853] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9d8e76] hover:text-[#ede4d3]"
                aria-label="Xóa từ khóa"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                showAdvanced
                  ? 'border-[#d4a853]/70 bg-[#252017] text-[#f2d99b]'
                  : 'border-[#3a4a57] bg-[#141a20] text-[#c3cdd6] hover:border-[#a87f31]'
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Bộ lọc chi tiết</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#574534]/70 bg-[#1a1410] px-2.5 text-xs font-medium text-[#e0b861] hover:bg-[#292017] whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" />
                <span>Xóa bộ lọc</span>
              </button>
            )}
          </div>
        </div>

        {/* Advanced Filters */}
        {showAdvanced && (
          <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[#574534]/35 pt-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-[11px] text-[#9d8e76]">Đại châu</label>
              <select
                value={continentId}
                onChange={(e) => setContinentId(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#3a4a57] bg-[#0c0f12] px-2.5 text-xs text-[#ede4d3] focus:border-[#d4a853] focus:outline-none"
              >
                <option value="">Tất cả đại châu</option>
                {WORLD_CONTINENTS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-[#9d8e76]">Nhân vật (NPC)</label>
              <select
                value={npcId}
                onChange={(e) => setNpcId(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#3a4a57] bg-[#0c0f12] px-2.5 text-xs text-[#ede4d3] focus:border-[#d4a853] focus:outline-none"
              >
                <option value="">Tất cả tu sĩ</option>
                {npcOptions.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name} {!n.alive ? '(Đã vẫn lạc)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-[#9d8e76]">Thế lực / Tông môn</label>
              <select
                value={factionId}
                onChange={(e) => setFactionId(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#3a4a57] bg-[#0c0f12] px-2.5 text-xs text-[#ede4d3] focus:border-[#d4a853] focus:outline-none"
              >
                <option value="">Tất cả thế lực</option>
                {factionOptions.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} {f.destroyed ? '(Đã diệt vong)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {clanOptions.length > 0 && (
              <div>
                <label className="mb-1 block text-[11px] text-[#9d8e76]">Gia tộc</label>
                <select
                  value={clanId}
                  onChange={(e) => setClanId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[#3a4a57] bg-[#0c0f12] px-2.5 text-xs text-[#ede4d3] focus:border-[#d4a853] focus:outline-none"
                >
                  <option value="">Tất cả gia tộc</option>
                  {clanOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.status === 'extinct' ? '(Đã tuyệt tự)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setKnownOnly((prev) => !prev)}
                className={`h-9 w-full rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                  knownOnly
                    ? 'border-[#4fd1b0]/70 bg-[#122621] text-[#5ce2bf]'
                    : 'border-[#3a4a57] bg-[#0c0f12] text-[#9d8e76] hover:text-[#ede4d3]'
                }`}
              >
                {knownOnly ? 'Chỉ chuyện đã biết' : 'Gồm cả truyền văn xa'}
              </button>
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-[#9d8e76]">Mức độ biến cố</label>
              <select
                value={importance}
                onChange={(e) => setImportance(e.target.value as WorldEventImportance | 'all')}
                className="h-9 w-full rounded-lg border border-[#3a4a57] bg-[#0c0f12] px-2.5 text-xs text-[#ede4d3] focus:border-[#d4a853] focus:outline-none"
              >
                <option value="all">Tất cả mức độ</option>
                <option value="critical">Trọng đại</option>
                <option value="major">Nổi bật</option>
                <option value="normal">Thông thường</option>
                <option value="low">Nhỏ</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="mb-1 block text-[11px] text-[#9d8e76]">Từ ngày</label>
                <input
                  type="number"
                  min={1}
                  value={dayFromText}
                  onChange={(e) => setDayFromText(e.target.value)}
                  placeholder="1"
                  className="h-9 w-full rounded-lg border border-[#3a4a57] bg-[#0c0f12] px-2 text-xs text-[#ede4d3] placeholder-[#726552] focus:border-[#d4a853] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#9d8e76]">Đến ngày</label>
                <input
                  type="number"
                  min={1}
                  value={dayToText}
                  onChange={(e) => setDayToText(e.target.value)}
                  placeholder={`${world.day}`}
                  className="h-9 w-full rounded-lg border border-[#3a4a57] bg-[#0c0f12] px-2 text-xs text-[#ede4d3] placeholder-[#726552] focus:border-[#d4a853] focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Content: Timeline List + Detail View */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Timeline List */}
        <div className="surface-panel rounded-xl p-3.5 sm:p-4 lg:col-span-7">
          <div className="mb-2.5 flex items-center justify-between text-xs text-[#9d8e76]">
            <span>
              Hiển thị <strong className="text-[#ede4d3]">{filteredEvents.length}</strong> sự kiện (mới nhất trước)
            </span>
            {totalPages > 1 && (
              <span className="font-tabular">
                Trang {safePage}/{totalPages}
              </span>
            )}
          </div>

          {filteredEvents.length === 0 ? (
            <div className="rounded-lg border border-[#323d47]/70 bg-[#0d1115] px-4 py-12 text-center">
              <p className="text-sm text-[#c8ba9f]">
                {allEvents.length === 0
                  ? 'Thế giới chưa ghi nhận sự kiện lớn nào.'
                  : 'Không có sự kiện phù hợp bộ lọc hiện tại.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-3 inline-flex h-9 items-center rounded-lg border border-[#a87f31]/60 bg-[#1e1912] px-3 text-xs font-medium text-[#f2d99b] hover:bg-[#2a2216]"
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {pageItems.map((ev) => {
                const isSelected = selectedEvent?.id === ev.id;
                const imp = getWorldEventImportance(ev);
                const catId = classifyWorldHistoryCategory(ev);
                const catLabel = WORLD_HISTORY_CATEGORIES.find((c) => c.id === catId)?.label ?? '';
                const contId = resolveEventContinentId(ev);
                const contName = contId
                  ? WORLD_CONTINENTS.find((c) => c.id === contId)?.name
                  : undefined;

                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setSelectedId(ev.id)}
                    className={`w-full rounded-lg border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-[#d4a853]/80 bg-[#1d1912]'
                        : 'border-[#2e3942]/80 bg-[#0f1419] hover:border-[#5e4d34] hover:bg-[#141a20]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] font-tabular">
                      <div className="flex flex-wrap items-center gap-1.5 text-[#9aa6b2]">
                        <span
                          className="font-mono font-semibold text-[#f2d99b]"
                          title={formatDate(ev.startDay)}
                        >
                          {formatFullNumericDate(ev.startDay)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{catLabel}</span>
                        {contName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{contName}</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {ev.status === 'active' && (
                          <span className="font-semibold text-[#5ce2bf]">Đang diễn ra</span>
                        )}
                        {imp === 'critical' && (
                          <span className="font-semibold text-[#e67373]">Trọng đại</span>
                        )}
                        {imp === 'major' && (
                          <span className="font-semibold text-[#e0b861]">Nổi bật</span>
                        )}
                      </div>
                    </div>

                    <div className="mt-1 text-sm font-semibold text-[#f4ecdd]">{ev.title}</div>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#b8aa91]">
                      {ev.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-3 flex items-center justify-between border-t border-[#574534]/35 pt-3 text-xs">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-[#3a4a57] bg-[#141a20] px-2.5 text-[#ede4d3] hover:border-[#a87f31] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Trước</span>
              </button>
              <span className="font-tabular text-[#9d8e76]">
                Trang {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-[#3a4a57] bg-[#141a20] px-2.5 text-[#ede4d3] hover:border-[#a87f31] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Sau</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Selected Event Detail Inspector */}
        <div className="surface-panel rounded-xl p-4 sm:p-5 lg:col-span-5">
          {!selectedEvent ? (
            <div className="py-12 text-center text-xs text-[#9d8e76]">
              Chọn một sự kiện bên danh sách để xem diễn biến và đối tượng liên quan.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="border-b border-[#574534]/40 pb-3">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#9aa6b2] font-tabular">
                  <span className="font-semibold text-[#d4a853]">
                    {WORLD_EVENT_KIND_LABEL[selectedEvent.kind]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{IMPORTANCE_LABEL[getWorldEventImportance(selectedEvent)]}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      selectedEvent.status === 'active'
                        ? 'font-semibold text-[#5ce2bf]'
                        : 'text-[#9d8e76]'
                    }
                  >
                    {selectedEvent.status === 'active'
                      ? 'Đang diễn ra'
                      : selectedEvent.status === 'resolved'
                        ? 'Đã kết thúc'
                        : 'Đã lắng xuống'}
                  </span>
                </div>

                <h3 className="mt-1.5 font-display text-lg font-bold text-[#f2d99b]">
                  {selectedEvent.title}
                </h3>

                <div className="mt-1 text-xs text-[#c8ba9f] font-tabular">
                  Thời điểm:{' '}
                  <span className="font-mono text-[#ede4d3]">
                    {formatFullNumericDate(selectedEvent.startDay)}
                  </span>{' '}
                  <span className="text-[#9d8e76]">({formatDate(selectedEvent.startDay)})</span>
                  {selectedEvent.endDay !== undefined && selectedEvent.endDay !== selectedEvent.startDay && (
                    <>
                      {' → '}
                      <span className="font-mono text-[#ede4d3]">
                        {formatFullNumericDate(selectedEvent.endDay)}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-2 text-xs leading-relaxed text-[#ede4d3]">
                <p>{selectedEvent.summary}</p>
                {selectedEvent.cause && (
                  <div className="rounded-lg border border-[#3a4a57]/50 bg-[#0d1115] px-3 py-2 text-[#c8ba9f]">
                    <span className="font-semibold text-[#e8c474]">Nguyên nhân: </span>
                    {selectedEvent.cause}
                  </div>
                )}
                {selectedEvent.outcome && (
                  <div className="rounded-lg border border-[#3a4a57]/70 bg-[#0d1115] p-3 text-[#c8ba9f]">
                    <span className="font-semibold text-[#f2d99b]">Kết cục: </span>
                    {selectedEvent.outcome}
                  </div>
                )}
                {(selectedEvent.stateDeltaSummary || selectedEvent.impactScore !== undefined || (selectedEvent.affectedClanIds?.length ?? 0) > 0) && (
                  <div className="flex flex-wrap gap-2 rounded-lg border border-[#574534]/40 bg-[#141210] px-3 py-2 text-[11px] text-[#c8ba9f]">
                    {selectedEvent.stateDeltaSummary && (
                      <span>Biến động: <strong className="text-[#4fd1b0]">{selectedEvent.stateDeltaSummary}</strong></span>
                    )}
                    {selectedEvent.impactScore !== undefined && (
                      <span className="font-tabular">Ảnh hưởng: <strong className="text-[#f2d99b]">{selectedEvent.impactScore}/100</strong></span>
                    )}
                    {selectedEvent.affectedClanIds && selectedEvent.affectedClanIds.length > 0 && (
                      <span>
                        Gia tộc: <strong className="text-[#ede4d3]">
                          {selectedEvent.affectedClanIds.map((id) => world.clans?.[id]?.name ?? id).join(', ')}
                        </strong>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Affected Entities & Deep-Links */}
              {targets && (targets.location || targets.npcs.length > 0 || targets.factions.length > 0) && (
                <div className="space-y-2.5 border-t border-[#574534]/40 pt-3">
                  <div className="text-xs font-semibold text-[#f2d99b]">
                    Liên kết thực thể & địa danh
                  </div>

                  {targets.location && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2c3842] bg-[#10151a] px-3 py-2 text-xs">
                      <div className="flex items-center gap-2 text-[#c8ba9f]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#4fd1b0]" />
                        <span>
                          <strong className="text-[#ede4d3]">{targets.location.name}</strong>
                          {targets.location.continentName ? ` · ${targets.location.continentName}` : ''}
                        </span>
                      </div>
                      {onNavigateToMap && targets.location.canNavigate && (
                        <button
                          type="button"
                          onClick={() => onNavigateToMap(targets.location?.id)}
                          className="inline-flex h-7 items-center gap-1 rounded border border-[#2da687]/60 bg-[#122a24] px-2 text-[11px] font-medium text-[#7bf0cf] hover:bg-[#173930]"
                        >
                          <Compass className="h-3 w-3" />
                          <span>Mở Bản đồ</span>
                        </button>
                      )}
                    </div>
                  )}

                  {targets.npcs.map((target) => (
                    <div
                      key={target.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2c3842] bg-[#10151a] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 shrink-0 text-[#d4a853]" />
                        <span className={target.alive ? 'font-medium text-[#ede4d3]' : 'text-[#8e8575]'}>
                          {target.name}
                          {target.disabledReason ? ` (${target.disabledReason})` : ''}
                        </span>
                      </div>
                      {target.canNavigate && onNavigateToNpc ? (
                        <button
                          type="button"
                          onClick={() => onNavigateToNpc(target.id)}
                          className="inline-flex h-7 items-center gap-1 rounded border border-[#a87f31]/60 bg-[#1e1912] px-2 text-[11px] font-medium text-[#f2d99b] hover:bg-[#2a2216]"
                        >
                          <span>Xem Nhân mạch</span>
                        </button>
                      ) : (
                        <span
                          className="text-[11px] text-[#8e8575]"
                          title={target.disabledReason ?? 'Không khả dụng'}
                        >
                          {target.disabledReason ?? 'Không khả dụng'}
                        </span>
                      )}
                    </div>
                  ))}

                  {targets.factions.map((target) => (
                    <div
                      key={target.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2c3842] bg-[#10151a] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Shield className="h-3.5 w-3.5 shrink-0 text-[#d4a853]" />
                        <span className={!target.destroyed ? 'font-medium text-[#ede4d3]' : 'text-[#8e8575]'}>
                          {target.name}
                          {target.disabledReason ? ` (${target.disabledReason})` : ''}
                        </span>
                      </div>
                      {target.canNavigate && onNavigateToFaction ? (
                        <button
                          type="button"
                          onClick={() => onNavigateToFaction(target.id)}
                          className="inline-flex h-7 items-center gap-1 rounded border border-[#a87f31]/60 bg-[#1e1912] px-2 text-[11px] font-medium text-[#f2d99b] hover:bg-[#2a2216]"
                        >
                          <span>Xem Thế lực</span>
                        </button>
                      ) : (
                        <span
                          className="text-[11px] text-[#8e8575]"
                          title={target.disabledReason ?? 'Không khả dụng'}
                        >
                          {target.disabledReason ?? 'Không khả dụng'}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

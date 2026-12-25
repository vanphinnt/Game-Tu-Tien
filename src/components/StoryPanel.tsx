import React, { useMemo, useState } from 'react';
import { BookOpen, Compass, Crown, Eye, Flag, Lock, ScrollText, Shield, Sparkles } from 'lucide-react';
import {
  FACTION_LORE_LIST,
  FATE_BOON_MAP,
  NARRATIVE_ORIGIN_MAP,
  STORY_ERAS,
  STORY_LAYERS,
  THIEN_DIEN_LORE,
} from '../data/storyBible';
import { NARRATIVE_ENDING_MAP } from '../data/storyContent';
import { MAIN_STORY_CHAPTERS, MAIN_STORY_QUESTS } from '../data/quests/mainStoryCampaign';
import { REALMS, WORLD_CONTINENTS } from '../data/gameData';
import { evaluateEndings } from '../engine/narrativeEngine';
import { formatDate } from '../engine/simulation';
import type { EndingId, NpcState, PlayerState, QuestState, WorldState } from '../types/game';

interface Props {
  player: PlayerState;
  world: WorldState;
  npcs: NpcState[];
  quests: QuestState[];
  onTriggerEnding: (endingId: EndingId) => void;
}

type StoryTabId = 'chuong_truyen' | 'ho_so' | 'bi_mat' | 'thien_dien' | 'the_luc' | 'ket_cuc';

const STANCE_LABELS: Record<string, { text: string; color: string }> = {
  undecided: { text: 'Chưa định lập trường', color: '#c8ba9f' },
  nghich_thien: { text: 'Nghịch Thiên Phá Trận', color: '#df6464' },
  thu_thien: { text: 'Thủ Thiên Hộ Đạo', color: '#4fd1b0' },
  cai_tao: { text: 'Cải Tạo Tân Thiên', color: '#f2d99b' },
};

const TRUTH_BADGE: Record<string, { label: string; cls: string }> = {
  rumor: { label: 'Lời đồn', cls: 'border-[#574534] bg-[#1a1612] text-[#c8ba9f]' },
  suspected: { label: 'Suy đoán', cls: 'border-[#a87f31]/70 bg-[#2d2213] text-[#f2d99b]' },
  verified: { label: 'Xác thực', cls: 'border-[#2da687]/70 bg-[#144d3e]/40 text-[#7ee3c7]' },
};

export const StoryPanel: React.FC<Props> = ({
  player,
  world,
  npcs,
  quests,
  onTriggerEnding,
}) => {
  const [tab, setTab] = useState<StoryTabId>('ho_so');
  const nar = player.narrative;
  const origin = nar ? NARRATIVE_ORIGIN_MAP[nar.narrativeOriginId] : undefined;
  const fate = nar ? FATE_BOON_MAP[nar.fateId] : undefined;
  const stanceInfo = STANCE_LABELS[nar?.stance ?? 'undecided'] ?? STANCE_LABELS.undecided;

  const endingEvals = useMemo(
    () => evaluateEndings(player, world, npcs, quests),
    [player, world, npcs, quests]
  );

  const tabs: Array<{ id: StoryTabId; label: string; icon: React.ReactNode }> = [
    { id: 'chuong_truyen', label: `15 Chương Chính`, icon: <BookOpen className="h-3.5 w-3.5" /> },
    { id: 'ho_so', label: 'Xuất thân & Cơ duyên', icon: <ScrollText className="h-3.5 w-3.5" /> },
    { id: 'bi_mat', label: '7 Tầng Bí Mật', icon: <Eye className="h-3.5 w-3.5" /> },
    { id: 'thien_dien', label: 'Thiên Diễn & Kỷ Nguyên', icon: <Compass className="h-3.5 w-3.5" /> },
    { id: 'the_luc', label: '6 Thế Lực', icon: <Shield className="h-3.5 w-3.5" /> },
    { id: 'ket_cuc', label: '8 Kết Cục', icon: <Crown className="h-3.5 w-3.5" /> },
  ];

  const discoveredLayers = new Set(nar?.discoveredLayers ?? []);
  const clues = nar?.discoveredClues ?? [];
  const journal = nar?.storyJournal ?? [];
  const arrayIntegrity = nar?.arrayIntegrity ?? 72;

  return (
    <div className="space-y-4">
      <div className="surface-panel rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#574534]/40 pb-4">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-[#f2d99b]">
              <BookOpen className="h-5 w-5" />
              <span>Hồ Sơ Cốt Truyện</span>
            </h2>
            <p className="mt-1 text-xs text-[#9d8e76]">
              Khám phá bí ẩn Thiên Diễn Đại Trận theo thứ tự tự do, đối chiếu lời đồn và tự quyết định kết cục tu hành.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-tabular">
            <div className="rounded-lg border border-[#574534]/60 bg-[#0c0b09]/70 px-3 py-1.5">
              <div className="text-[11px] text-[#9d8e76]">Lập trường</div>
              <div className="font-semibold" style={{ color: stanceInfo.color }}>
                {stanceInfo.text}
              </div>
            </div>
            <div className="rounded-lg border border-[#574534]/60 bg-[#0c0b09]/70 px-3 py-1.5">
              <div className="text-[11px] text-[#9d8e76]">Bí mật đã mở</div>
              <div className="font-semibold text-[#f2d99b]">{discoveredLayers.size} / {STORY_LAYERS.length} tầng</div>
            </div>
            <div className="rounded-lg border border-[#574534]/60 bg-[#0c0b09]/70 px-3 py-1.5">
              <div className="text-[11px] text-[#9d8e76]">Toàn vẹn Đại Trận</div>
              <div className={`font-semibold ${arrayIntegrity <= 30 ? 'text-[#df6464]' : 'text-[#4fd1b0]'}`}>
                {arrayIntegrity}%
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'border-[#d4a853] bg-[#d4a853] text-[#0c0b09]'
                  : 'border-[#574534]/60 bg-[#0c0b09]/70 text-[#c8ba9f] hover:border-[#a87f31] hover:text-[#ede4d3]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'chuong_truyen' && (
        <div className="space-y-3">
          {MAIN_STORY_CHAPTERS.map((ch) => {
            const chQuests = ch.questIds
              .map((qid) => MAIN_STORY_QUESTS.find((q) => q.id === qid))
              .filter(Boolean);
            const completedCount = chQuests.filter((q) => {
              const st = quests.find((qs) => qs.questId === q!.id);
              return st?.status === 'claimed' || st?.status === 'completed';
            }).length;
            const unlocked = player.realmIndex >= ch.recommendedRealm;
            const contName = WORLD_CONTINENTS.find((c) => c.id === ch.continentFocus)?.name;
            return (
              <div
                key={ch.chapter}
                className={`surface-panel rounded-xl p-4 text-xs ${unlocked ? '' : 'opacity-75'}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-base font-bold text-[#f2d99b]">{ch.title}</div>
                    <div className="mt-0.5 text-[11px] text-[#9d8e76]">
                      {ch.subtitle}
                      {contName ? ` · Trọng tâm: ${contName}` : ''}
                      {` · Khuyến nghị: ${REALMS[ch.recommendedRealm]?.name ?? `Cấp ${ch.recommendedRealm}`}`}
                    </div>
                  </div>
                  <span className="shrink-0 rounded border border-[#574534]/60 bg-[#0c0b09] px-2.5 py-1 text-[11px] font-tabular text-[#7ee3c7]">
                    {completedCount} / {chQuests.length} nhiệm vụ
                  </span>
                </div>
                <p className="mt-2 leading-relaxed text-[#c8ba9f]">{ch.summary}</p>
                {ch.unlockRequirements && (
                  <div className="mt-1.5 text-[11px] text-[#e8c474]">
                    Điều kiện mở: {ch.unlockRequirements}
                  </div>
                )}
                {chQuests.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {chQuests.map((q) => {
                      const st = quests.find((qs) => qs.questId === q!.id);
                      const done = st?.status === 'claimed' || st?.status === 'completed';
                      return (
                        <span
                          key={q!.id}
                          className={`rounded border px-2 py-0.5 text-[11px] ${
                            done
                              ? 'border-[#2da687]/60 bg-[#144d3e]/35 text-[#7ee3c7]'
                              : 'border-[#574534]/45 bg-[#0c0b09]/70 text-[#c8ba9f]'
                          }`}
                        >
                          {done ? '✓ ' : ''}{q!.title}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          {Object.keys(player.storyChoices ?? {}).length > 0 && (
            <div className="surface-panel rounded-xl p-4 text-xs">
              <h3 className="mb-2 font-display text-base font-bold text-[#f2d99b]">Lựa Chọn Nhân Quả Đã Ghi</h3>
              <div className="space-y-1.5">
                {Object.entries(player.storyChoices ?? {}).map(([choiceKey, choiceLabel]) => (
                  <div key={choiceKey} className="flex flex-wrap justify-between gap-2 border-b border-[#574534]/25 pb-1.5">
                    <span className="text-[#ede4d3]">{choiceLabel}</span>
                    <span className="text-[11px] text-[#9d8e76]">{choiceKey}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'ho_so' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="surface-panel rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#574534]/40 pb-3">
              <h3 className="font-display text-lg font-bold text-[#f2d99b]">
                {origin?.name ?? 'Xuất thân chưa rõ'}
              </h3>
              <span className="inline-flex items-center gap-1 rounded border border-[#a87f31]/50 bg-[#1f1914] px-2 py-0.5 text-[11px] text-[#f2d99b]">
                <Lock className="h-3 w-3" />
                <span>Đã khóa</span>
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#c8ba9f]">
              {origin?.summary ?? nar?.originSummary ?? 'Khởi nguyên hành trình của đạo hữu.'}
            </p>
            {origin && (
              <div className="mt-4 space-y-2 text-xs">
                <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/65 p-3">
                  <div className="text-[#9d8e76]">Hoàn cảnh khởi đầu</div>
                  <div className="mt-0.5 text-[#ede4d3]">{origin.startingCircumstance}</div>
                </div>
                <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/65 p-3">
                  <div className="text-[#9d8e76]">Bí mật ẩn giấu</div>
                  <div className="mt-0.5 text-[#4fd1b0]">{origin.discoverableSecret}</div>
                </div>
              </div>
            )}
          </div>

          <div className="surface-panel rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#574534]/40 pb-3">
              <h3 className="font-display text-lg font-bold text-[#4fd1b0]">
                {fate?.name ?? 'Không nhận cơ duyên'}
              </h3>
              <span className="rounded border border-[#2da687]/50 bg-[#144d3e]/30 px-2 py-0.5 text-[11px] text-[#7ee3c7]">
                {fate?.subtitle ?? 'Tự thân cầu đạo'}
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#c8ba9f]">{fate?.originLore}</p>
            {fate && (
              <div className="mt-4 space-y-2 text-xs">
                <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/65 p-3">
                  <div className="text-[#9d8e76]">Sức mạnh / Ý nghĩa</div>
                  <div className="mt-0.5 text-[#f2d99b]">{fate.actualAbility}</div>
                </div>
                <div className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/65 p-3">
                  <div className="text-[#9d8e76]">Cái giá / Ràng buộc</div>
                  <div className="mt-0.5 text-[#df6464]">{fate.costOrRisk}</div>
                </div>
              </div>
            )}
          </div>

          <div className="surface-panel rounded-xl p-4 sm:p-5 lg:col-span-2">
            <h3 className="mb-3 font-display text-base font-bold text-[#f2d99b]">
              Biên Niên Hành Trình Cốt Truyện
            </h3>
            {journal.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#9d8e76]">
                Chưa có dấu mốc cốt truyện nào. Hãy trò chuyện với tu sĩ giang hồ hoặc khám phá di tích.
              </div>
            ) : (
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1 text-xs">
                {journal.map((entry, idx) => (
                  <div
                    key={`${entry.day}-${idx}`}
                    className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/65 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#ede4d3]">{entry.title}</span>
                      <span className="font-mono text-[#9d8e76] font-tabular">{formatDate(entry.day)}</span>
                    </div>
                    <p className="mt-1 text-[#c8ba9f]">{entry.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'bi_mat' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {STORY_LAYERS.map((layer) => {
              const unlocked = discoveredLayers.has(layer.id);
              const layerClues = clues.filter((c) => c.layerId === layer.id);
              return (
                <div
                  key={layer.id}
                  className={`surface-panel rounded-xl border p-4 ${
                    unlocked ? 'border-[#d4a853]/60' : 'border-[#574534]/40 opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#d4a853]">Tầng {layer.order} · {layer.name}</span>
                    <span className={unlocked ? 'text-[#4fd1b0]' : 'text-[#9d8e76]'}>
                      {unlocked ? 'Đã hé mở' : 'Chưa rõ'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#c8ba9f]">
                    {unlocked ? layer.description : 'Chưa thu thập đủ manh mối xác thực hoặc suy đoán để nhìn thấu tầng này.'}
                  </p>
                  {layerClues.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-[#574534]/35 pt-3">
                      {layerClues.map((c) => {
                        const badge = TRUTH_BADGE[c.truthLevel] ?? TRUTH_BADGE.rumor;
                        return (
                          <div key={c.id} className="rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 p-2.5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-[#ede4d3]">{c.title}</span>
                              <span className={`rounded border px-1.5 py-0.5 text-[10px] ${badge.cls}`}>
                                {badge.label}
                              </span>
                            </div>
                            <p className="mt-1 text-[#9d8e76]">{c.summary}</p>
                            <div className="mt-1 text-[11px] text-[#a87f31]">Nguồn: {c.source} · {formatDate(c.discoveredDay)}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'thien_dien' && (
        <div className="space-y-4">
          <div className="surface-panel rounded-xl p-4 sm:p-5">
            <h3 className="font-display text-lg font-bold text-[#f2d99b]">{THIEN_DIEN_LORE.title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#c8ba9f]">{THIEN_DIEN_LORE.summary}</p>
            {discoveredLayers.has('thien_dien') || discoveredLayers.has('nghich_thien') ? (
              <div className="mt-3 grid grid-cols-1 gap-3 text-xs md:grid-cols-3">
                {THIEN_DIEN_LORE.factionsPhilosophy.map((fp) => {
                  const styleCls =
                    fp.stance === 'nghich_thien'
                      ? 'border-[#df6464]/45 bg-[#2a1414]/30 text-[#df6464]'
                      : fp.stance === 'thu_thien'
                        ? 'border-[#4fd1b0]/45 bg-[#144d3e]/25 text-[#4fd1b0]'
                        : 'border-[#d4a853]/45 bg-[#2d2213]/35 text-[#f2d99b]';
                  return (
                    <div key={fp.stance} className={`rounded-lg border p-3 ${styleCls.split(' ').slice(0, 2).join(' ')}`}>
                      <div className={`font-semibold ${styleCls.split(' ')[2]}`}>{fp.name}</div>
                      <p className="mt-1 text-[#c8ba9f]">{fp.argument}</p>
                      <p className="mt-1.5 text-[11px] text-[#9d8e76]">Hạn chế: {fp.flaw}</p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-3 rounded-lg border border-[#574534]/50 bg-[#0c0b09]/70 p-3 text-xs text-[#9d8e76]">
                Chân tướng sâu xa về ba lập trường Nghịch Thiên / Thủ Thiên / Cải Tạo vẫn đang ẩn dưới màn sương lịch sử.
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {STORY_ERAS.map((era) => (
              <div key={era.id} className="surface-panel rounded-xl p-4">
                <div className="text-xs text-[#d4a853]">{era.timeframe}</div>
                <h4 className="mt-0.5 font-display text-base font-bold text-[#f4ecdd]">{era.name}</h4>
                <p className="mt-1.5 text-xs leading-relaxed text-[#9d8e76]">{era.context}</p>
                <div className="mt-2 border-t border-[#574534]/35 pt-2 text-[11px] text-[#4fd1b0]">
                  Dư âm: {era.legacy}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'the_luc' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {FACTION_LORE_LIST.map((fac) => {
            const liveFac = world.factions?.[fac.id];
            const isDestroyed = Boolean(liveFac?.destroyed);
            return (
              <div
                key={fac.id}
                className={`surface-panel rounded-xl border p-4 ${
                  isDestroyed ? 'border-[#752727]/60 opacity-75' : 'border-[#574534]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#f2d99b]">{fac.name}</h3>
                    <div className="text-xs text-[#9d8e76]">{fac.alignment} · {fac.goal}</div>
                  </div>
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] ${
                      isDestroyed
                        ? 'border-[#752727] bg-[#752727]/20 text-[#df6464]'
                        : 'border-[#2da687]/60 bg-[#144d3e]/30 text-[#7ee3c7]'
                    }`}
                  >
                    {isDestroyed ? 'Đã diệt vong' : liveFac ? `Cấp ${liveFac.level}` : 'Tồn tại'}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#c8ba9f]">{fac.internalConflict}</p>
                <div className="mt-2 text-xs text-[#a87f31]">
                  Nội bộ: <span className="text-[#ede4d3]">{fac.internalSecret}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'ket_cuc' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {endingEvals.map((row) => {
            const def = NARRATIVE_ENDING_MAP[row.endingId];
            const achieved = (nar?.unlockedEndings ?? []).some((u) => u.endingId === row.endingId);
            return (
              <div
                key={row.endingId}
                className={`surface-panel flex flex-col justify-between rounded-xl border p-4 ${
                  row.eligible
                    ? 'border-[#d4a853] bg-[#d4a853]/8'
                    : row.excluded
                      ? 'border-[#752727]/50 opacity-75'
                      : 'border-[#574534]/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-[#d4a853]">
                      <Flag className="h-3 w-3" />
                      <span>{row.subtitle}</span>
                    </span>
                    <span
                      className={
                        achieved
                          ? 'text-[#f2d99b]'
                          : row.eligible
                            ? 'text-[#4fd1b0]'
                            : row.excluded
                              ? 'text-[#df6464]'
                              : 'text-[#9d8e76]'
                      }
                    >
                      {achieved ? 'Đã mở khóa' : row.eligible ? 'Có thể khép lại' : row.excluded ? 'Bị loại trừ' : 'Chưa đủ'}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-lg font-bold text-[#f4ecdd]">{row.title}</h3>
                  <p className="mt-1 text-xs text-[#9d8e76]">{def?.summary ?? row.subtitle}</p>
                  <ul className="mt-2.5 space-y-1 text-xs text-[#c8ba9f]">
                    {row.reasons.map((r, i) => (
                      <li key={i}>• {r}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4">
                  <button
                    type="button"
                    disabled={!row.eligible}
                    onClick={() => onTriggerEnding(row.endingId)}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#d4a853] text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:bg-[#29211a] disabled:text-[#9d8e76]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{row.eligible ? 'Khép lại đại đạo theo kết cục này' : 'Chưa đủ điều kiện'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

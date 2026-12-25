import React, { useState } from 'react';
import { BookOpen, Gift, GitBranch, Heart, HeartOff, Info, Lock, MessageCircle, ScrollText, ShieldAlert, Swords, Users, X } from 'lucide-react';
import {
  ITEM_MAP,
  LOCATION_MAP,
  REALMS,
  TECHNIQUE_MAP,
  getFullRealmName,
} from '../data/gameData';
import { canPurchaseItemByRealm } from '../data/tierSystem';
import { ROMANCE_ARC_MAP } from '../data/storyContent';
import {
  checkDialogueCondition,
  getEligibleDialoguesForNpc,
  getNpcRelationshipDimensions,
} from '../engine/narrativeEngine';
import { formatDate, getRelationLabel } from '../engine/simulation';
import type { DialogueTreeDef, NpcState, PlayerState, QuestState, WorldState } from '../types/game';
import { ItemDetailModal } from './ItemDetailModal';
import { GenealogyTreeView } from './world/GenealogyTreeView';

interface Props {
  player: PlayerState;
  world: WorldState;
  npcs: NpcState[];
  quests?: QuestState[];
  focusNpcId?: string | null;
  onInteract: (npcId: string, action: 'talk' | 'gift' | 'dao_discussion') => void;
  onFightNpc: (npcId: string, isSpar: boolean) => void;
  onBuyFromNpc: (npcId: string, itemId: string, qty: number) => void;
  onDialogueChoice?: (dialogueId: string, nodeId: string, choiceId: string, activeNpcId?: string) => { ok: boolean; nextNodeId?: string };
  onConfessRomance?: (npcId: string) => void;
  onBreakRomance?: (npcId: string) => void;
  onBetrayNpc?: (npcId: string, reason: string) => void;
}

export const NpcPanel: React.FC<Props> = ({
  player,
  world,
  npcs,
  quests = [],
  focusNpcId = null,
  onInteract,
  onFightNpc,
  onBuyFromNpc,
  onDialogueChoice,
  onConfessRomance,
  onBreakRomance,
  onBetrayNpc,
}) => {
  const [filter, setFilter] = useState<'local' | 'alive' | 'dead'>('alive');
  const [selectedId, setSelectedId] = useState<string | null>(focusNpcId ?? npcs[0]?.id ?? null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(Boolean(focusNpcId));
  const [inspectSale, setInspectSale] = useState<{ itemId: string; price: number } | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<{ dlg: DialogueTreeDef; nodeId: string } | null>(null);
  const [genealogyOpen, setGenealogyOpen] = useState(false);

  React.useEffect(() => {
    if (!focusNpcId) return;
    const found = npcs.find((n) => n.id === focusNpcId);
    if (!found) return;
    setFilter(found.alive ? 'alive' : 'dead');
    setSelectedId(found.id);
    setMobileDetailOpen(true);
  }, [focusNpcId, npcs]);

  const visible = npcs.filter((n) => {
    if (filter === 'local') return n.alive && n.locationId === world.locationId;
    if (filter === 'dead') return !n.alive;
    return n.alive;
  });

  const selected = npcs.find((n) => n.id === selectedId) ?? visible[0] ?? null;
  const isHere = Boolean(selected && selected.alive && selected.locationId === world.locationId);
  const inSeclusion = Boolean(player.seclusion?.active);
  const selectedDims = selected ? getNpcRelationshipDimensions(player, selected.id, selected) : null;
  const selectedArc = selected ? ROMANCE_ARC_MAP[selected.id] : undefined;
  const eligibleDialogues =
    selected && selected.alive
      ? getEligibleDialoguesForNpc(selected.id, player, world, npcs, quests)
      : [];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
      {/* Left: NPC Roster */}
      <div className={`surface-panel rounded-xl p-3.5 sm:p-4 lg:col-span-5 ${mobileDetailOpen ? 'hidden lg:block' : 'block'}`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#f2d99b]">
            <Users className="h-4 w-4" />
            <span>Tu Sĩ Giang Hồ</span>
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGenealogyOpen(true)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#d4a853]/50 bg-[#251f16] px-2.5 text-xs font-medium text-[#f2d99b] hover:bg-[#332a1d] whitespace-nowrap"
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>Gia phả</span>
            </button>
            <div className="flex items-center gap-1 rounded-lg bg-[#0c0b09] p-1">
            {[
              ['local', 'Tại đây'],
              ['alive', 'Còn sống'],
              ['dead', 'Đã mất'],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k as 'local' | 'alive' | 'dead')}
                className={`h-8 rounded px-2.5 text-xs font-medium whitespace-nowrap ${
                  filter === k ? 'bg-[#29211a] text-[#f2d99b]' : 'text-[#9d8e76] hover:text-[#ede4d3]'
                }`}
              >
                {lbl}
              </button>
            ))}
            </div>
          </div>
        </div>

        <div className="max-h-[60vh] space-y-2 overflow-y-auto pr-1 lg:max-h-[540px]">
          {visible.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#9d8e76]">
              Không có tu sĩ nào phù hợp bộ lọc.
            </div>
          ) : (
            visible.map((n) => {
              const active = selected?.id === n.id;
              const loc = LOCATION_MAP[n.locationId];
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(n.id);
                    setMobileDetailOpen(true);
                  }}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    active
                      ? 'border-[#d4a853] bg-[#d4a853]/12'
                      : 'border-[#574534]/50 bg-[#0c0b09]/70 hover:border-[#a87f31]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#ede4d3]">{n.name}</span>
                    <span
                      className={`text-xs ${
                        !n.alive
                          ? 'text-[#9d8e76]'
                          : n.relation >= 35
                            ? 'text-[#4fd1b0]'
                            : n.relation <= -20
                              ? 'text-[#df6464]'
                              : 'text-[#c8ba9f]'
                      }`}
                    >
                      {n.alive ? getRelationLabel(n.relation) : 'Tọa hóa'}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#d4a853]">
                    {getFullRealmName(n.realmIndex, n.stage)}
                  </div>
                  <div className="mt-0.5 text-xs text-[#9d8e76]">
                    {loc?.name ?? 'Không rõ'} · {n.faction}
                  </div>
                  {n.lastAction && n.alive && (
                    <div className="mt-1 truncate text-xs text-[#c8ba9f]/80">
                      Gần đây: {n.lastAction}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Selected NPC Details */}
      <div className={`surface-panel rounded-xl p-4 sm:p-5 lg:col-span-7 ${mobileDetailOpen ? 'block' : 'hidden lg:block'}`}>
        <button
          type="button"
          onClick={() => setMobileDetailOpen(false)}
          className="mb-3 inline-flex h-9 items-center rounded-lg border border-[#574534] px-3 text-xs text-[#c8ba9f] lg:hidden"
        >
          ← Danh sách tu sĩ
        </button>
        {!selected ? (
          <div className="py-16 text-center text-sm text-[#9d8e76]">
            Chọn một tu sĩ bên trái để xem hồ sơ và tương tác.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#574534]/40 pb-4">
              <div>
                <div className="text-xs text-[#d4a853]">
                  {selected.title} · {selected.faction}
                </div>
                <h3 className="mt-1 font-display text-2xl font-bold text-[#f4ecdd]">
                  {selected.name}
                </h3>
                <div className="mt-1 text-xs text-[#c8ba9f] font-tabular">
                  {selected.gender} · {selected.age}/{selected.lifespan} tuổi ·{' '}
                  {LOCATION_MAP[selected.locationId]?.name ?? 'Vô định'}
                </div>
              </div>
              <div className="text-right text-xs font-tabular">
                <div className="text-[#9d8e76]">Quan hệ</div>
                <div
                  className={`mt-0.5 text-base font-bold ${
                    selected.relation >= 35
                      ? 'text-[#4fd1b0]'
                      : selected.relation <= -20
                        ? 'text-[#df6464]'
                        : 'text-[#ede4d3]'
                  }`}
                >
                  {getRelationLabel(selected.relation)} ({selected.relation})
                </div>
              </div>
            </div>

            {!selected.alive ? (
              <div className="rounded-lg border border-[#752727] bg-[#752727]/20 p-4 text-sm text-[#df6464]">
                Tu sĩ này đã vẫn lạc. Nguyên nhân: {selected.deathReason ?? 'Không rõ'}.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-[#9d8e76]">Cảnh giới:</span>{' '}
                    <span className="text-[#f2d99b]">
                      {getFullRealmName(selected.realmIndex, selected.stage)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#9d8e76]">Công pháp:</span>{' '}
                    <span className="text-[#ede4d3]">
                      {TECHNIQUE_MAP[selected.techniqueId]?.name ?? 'Bí truyền'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#9d8e76]">Tính cách:</span>{' '}
                    <span className="text-[#ede4d3]">{selected.personality}</span>
                  </div>
                  <div>
                    <span className="text-[#9d8e76]">Linh thạch:</span>{' '}
                    <span className="text-[#d4a853] font-tabular">{selected.spiritStones} LT</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-[#9d8e76]">Mục tiêu:</span>{' '}
                    <span className="text-[#4fd1b0]">{selected.goals?.[0] ?? selected.goal}</span>
                  </div>
                </div>

                {/* Stage 11.5 Deep NPC & Lineage summary */}
                {(selected.simTier || selected.clanId || (selected.injuryLevel ?? 0) > 0 || (selected.actionHistory?.length ?? 0) > 0) && (
                  <div className="rounded-lg border border-[#574534]/50 bg-[#12100e] p-3 text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#f2d99b]">Hồ Sơ Huyết Mạch &amp; Vận Hành</span>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        {selected.simTier && (
                          <span className="rounded bg-[#29211a] px-1.5 py-0.5 text-[#e8c474]">
                            Bậc mô phỏng {selected.simTier}
                          </span>
                        )}
                        {selected.lifeStage && (
                          <span className="rounded bg-[#1e2429] px-1.5 py-0.5 text-[#b5c7d6]">
                            {selected.lifeStage === 'youth' ? 'Thiếu niên' : selected.lifeStage === 'prime' ? 'Tráng niên' : selected.lifeStage === 'elder' ? 'Trưởng lão' : selected.lifeStage === 'venerable' ? 'Lão tổ' : 'Đã mất'}
                          </span>
                        )}
                        {(selected.injuryLevel ?? 0) > 0 && (
                          <span className="rounded bg-[#752727]/40 px-1.5 py-0.5 text-[#df6464]">
                            Thương tích cấp {selected.injuryLevel}
                          </span>
                        )}
                      </div>
                    </div>
                    {selected.clanId && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#c8ba9f]">
                        <span>
                          Gia tộc: <strong className="text-[#f4ecdd]">{world.clans?.[selected.clanId]?.name ?? selected.clanId}</strong>
                          {selected.branchName ? ` · ${selected.branchName}` : ''}
                          {selected.generation ? ` · Đời ${selected.generation}` : ''}
                          {selected.lineageType === 'adopted' ? ' · Nghĩa tử' : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => setGenealogyOpen(true)}
                          className="inline-flex items-center gap-1 text-[#d4a853] hover:underline"
                        >
                          <GitBranch className="h-3 w-3" /> Xem gia phả
                        </button>
                      </div>
                    )}
                    {selected.actionHistory && selected.actionHistory.length > 0 && (
                      <div className="border-t border-[#574534]/30 pt-2 space-y-1">
                        <div className="text-[10px] text-[#9d8e76]">Hành trạng gần đây</div>
                        {selected.actionHistory.slice(0, 4).map((ev, idx) => (
                          <div key={`${ev.day}-${idx}`} className="flex gap-2 text-[11px] text-[#c8ba9f]">
                            <span className="shrink-0 text-[#9d8e76] font-tabular">N{ev.day}</span>
                            <span className="min-w-0 break-words">{ev.summary}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {!isHere && (
                  <div className="rounded-lg border border-[#a87f31]/50 bg-[#29211a]/80 px-3 py-2 text-xs text-[#e8c474]">
                    {selected.name} đang ở{' '}
                    <span className="font-semibold text-[#f2d99b]">
                      {LOCATION_MAP[selected.locationId]?.name ?? 'nơi khác'}
                    </span>
                    . Hãy di chuyển tới cùng địa điểm để tương tác, giao dịch hoặc khiêu chiến.
                  </div>
                )}

                {inSeclusion && (
                  <div className="rounded-lg border border-[#e59a54]/50 bg-[#2d1e10]/40 px-3 py-2 text-xs text-[#e59a54]">
                    Đang bế quan trường kỳ — hãy xuất quan tại Động phủ trước khi giao thiệp hoặc tỷ thí.
                  </div>
                )}

                {/* Interaction buttons */}
                <div className="flex flex-wrap gap-2 border-t border-[#574534]/40 pt-4">
                  <button
                    type="button"
                    disabled={!isHere || inSeclusion}
                    onClick={() => onInteract(selected.id, 'talk')}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#a87f31]/60 bg-[#1f1914] px-3.5 text-xs font-medium text-[#ede4d3] hover:border-[#d4a853] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Trò chuyện</span>
                  </button>
                  <button
                    type="button"
                    disabled={!isHere || inSeclusion}
                    onClick={() => onInteract(selected.id, 'gift')}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#a87f31]/60 bg-[#1f1914] px-3.5 text-xs font-medium text-[#f2d99b] hover:border-[#d4a853] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Gift className="h-3.5 w-3.5" />
                    <span>Tặng lễ (35 LT)</span>
                  </button>
                  <button
                    type="button"
                    disabled={!isHere || inSeclusion}
                    onClick={() => onInteract(selected.id, 'dao_discussion')}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#2da687]/60 bg-[#144d3e]/35 px-3.5 text-xs font-medium text-[#7ee3c7] hover:bg-[#2da687]/35 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Luận đạo</span>
                  </button>
                  <button
                    type="button"
                    disabled={!isHere || inSeclusion}
                    onClick={() => onFightNpc(selected.id, true)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#574534] px-3.5 text-xs font-medium text-[#c8ba9f] hover:border-[#d4a853] hover:text-[#ede4d3] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>Tỷ thí</span>
                  </button>
                  <button
                    type="button"
                    disabled={!isHere || inSeclusion}
                    onClick={() => onFightNpc(selected.id, false)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#752727] px-3.5 text-xs font-medium text-[#df6464] hover:bg-[#752727]/25 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>Sinh tử chiến</span>
                  </button>
                </div>

                {/* Stage 7 Multi-dimensional Relationship */}
                {selectedDims && (
                  <div className="border-t border-[#574534]/40 pt-4">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#f2d99b]">Quan hệ đa chiều</span>
                      {selectedDims.romanceStatus === 'bonded' && (
                        <span className="inline-flex items-center gap-1 rounded border border-[#d4a853]/60 bg-[#d4a853]/15 px-2 py-0.5 text-[11px] text-[#f2d99b]">
                          <Heart className="h-3 w-3 fill-current" />
                          <span>Đạo lữ</span>
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-3">
                      {[
                        ['Hảo cảm', selectedDims.affection, '#4fd1b0'],
                        ['Tin tưởng', selectedDims.trust, '#7ee3c7'],
                        ['Tôn trọng', selectedDims.respect, '#f2d99b'],
                        ['Thù hận', selectedDims.grudge, '#df6464'],
                        ['Ân tình', selectedDims.favor, '#d4a853'],
                        ['Lợi ích', selectedDims.interest, '#c8ba9f'],
                      ].map(([lbl, val, col]) => (
                        <div key={lbl as string} className="rounded border border-[#574534]/40 bg-[#0c0b09]/70 px-2.5 py-1.5 font-tabular">
                          <div className="flex items-center justify-between text-[#9d8e76]">
                            <span>{lbl}</span>
                            <span style={{ color: col as string }}>{val}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Story Dialogue triggers & Optional Romance */}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {onDialogueChoice &&
                        eligibleDialogues.map((dlg) => (
                          <button
                            key={dlg.id}
                            type="button"
                            disabled={!isHere || inSeclusion}
                            onClick={() => setActiveDialogue({ dlg, nodeId: dlg.entryNodeId })}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d4a853]/70 bg-[#29211a] px-3 text-xs font-medium text-[#f2d99b] hover:bg-[#d4a853]/20 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ScrollText className="h-3.5 w-3.5" />
                            <span>{dlg.title}</span>
                          </button>
                        ))}

                      {onConfessRomance && selectedArc && selectedDims.romanceStatus !== 'bonded' && (
                        <button
                          type="button"
                          disabled={!isHere || inSeclusion}
                          onClick={() => onConfessRomance(selected.id)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d4a853]/60 bg-[#3a261c]/40 px-3 text-xs font-medium text-[#f2d99b] hover:bg-[#d4a853]/20 disabled:opacity-40"
                        >
                          <Heart className="h-3.5 w-3.5" />
                          <span>Tỏ tình kết đạo lữ</span>
                        </button>
                      )}

                      {onBreakRomance && selectedDims.romanceStatus === 'bonded' && (
                        <button
                          type="button"
                          onClick={() => onBreakRomance(selected.id)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#752727]/70 bg-[#261414]/45 px-3 text-xs font-medium text-[#df6464] hover:bg-[#752727]/30"
                        >
                          <HeartOff className="h-3.5 w-3.5" />
                          <span>Giải trừ đạo lữ</span>
                        </button>
                      )}

                      {onBetrayNpc && selectedDims.trust >= 10 && !selectedDims.severed && (
                        <button
                          type="button"
                          onClick={() => onBetrayNpc(selected.id, 'Đặt lợi ích lên trên tín nghĩa')}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#752727]/50 px-3 text-xs text-[#df6464]/90 hover:bg-[#752727]/20"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          <span>Bội ước</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* NPC Trade */}
                {selected.forSale.length > 0 && (
                  <div className="border-t border-[#574534]/40 pt-4">
                    <div className="mb-2 text-xs font-semibold text-[#f2d99b]">
                      Vật phẩm trao đổi ({player.spiritStones} LT hiện có)
                    </div>
                    <div className="space-y-2">
                      {selected.forSale.map((fs) => {
                        const def = ITEM_MAP[fs.itemId];
                        if (!def) return null;
                        const outOfStock = fs.qty <= 0;
                        const realmCheck = canPurchaseItemByRealm(player.realmIndex, def);
                        const reqRealmName = REALMS[realmCheck.requiredRealm]?.name ?? `Cảnh giới ${realmCheck.requiredRealm}`;
                        return (
                          <div
                            key={fs.itemId}
                            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                              realmCheck.ok
                                ? 'border-[#574534]/40 bg-[#0c0b09]/70'
                                : 'border-[#574534]/25 bg-[#0c0b09]/40 opacity-65'
                            }`}
                          >
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setInspectSale({ itemId: fs.itemId, price: fs.price })}
                                className="inline-flex items-center gap-1 text-left font-medium text-[#ede4d3] hover:text-[#f2d99b] hover:underline"
                              >
                                <span>{def.name}</span>
                                <Info className="h-3 w-3 shrink-0 opacity-75" />
                              </button>
                              <span className="ml-2 text-[#9d8e76]">{def.rarity}</span>
                              <span className="ml-2 font-tabular text-[#4fd1b0]">Còn {Math.max(0, fs.qty)}</span>
                              {!realmCheck.ok && (
                                <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-[#df6464]">
                                  <Lock className="h-2.5 w-2.5" />
                                  <span>
                                    {def.sellOnly || def.isFoundationTreasure
                                      ? 'Kỳ vật độc quyền không giao dịch'
                                      : `Cần đạt tối thiểu ${reqRealmName}`}
                                  </span>
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={!isHere || outOfStock || !realmCheck.ok || player.spiritStones < fs.price}
                              onClick={() => onBuyFromNpc(selected.id, fs.itemId, 1)}
                              className="h-8 shrink-0 rounded border border-[#a87f31]/60 px-2.5 text-[#f2d99b] hover:bg-[#d4a853]/15 disabled:cursor-not-allowed disabled:opacity-40 font-tabular"
                            >
                              {outOfStock ? 'Hết hàng' : !realmCheck.ok ? `Khóa · ${reqRealmName}` : `Mua ${fs.price} LT`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Memories */}
                <div className="border-t border-[#574534]/40 pt-4">
                  <div className="mb-2 text-xs font-semibold text-[#c8ba9f]">Ký ức sự kiện</div>
                  <div className="space-y-1.5 text-xs">
                    {selected.memories.map((m, idx) => (
                      <div key={`${m.day}-${idx}`} className="flex gap-2.5 text-[#9d8e76]">
                        <span className="shrink-0 font-mono font-tabular">{formatDate(m.day)}</span>
                        <span className="text-[#c8ba9f]">{m.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <ItemDetailModal
        open={Boolean(inspectSale)}
        itemId={inspectSale?.itemId}
        player={player}
        world={world}
        customPriceLabel={inspectSale ? `Giá NPC bán: ${inspectSale.price} LT` : undefined}
        onClose={() => setInspectSale(null)}
      />

      {activeDialogue && onDialogueChoice && (() => {
        const node = activeDialogue.dlg.nodes[activeDialogue.nodeId];
        if (!node) return null;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
            <div className="surface-panel max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#d4a853]/60 p-5">
              <div className="flex items-start justify-between gap-2 border-b border-[#574534]/40 pb-3">
                <div>
                  <div className="text-[11px] text-[#d4a853]">{activeDialogue.dlg.title}</div>
                  <h3 className="mt-0.5 font-display text-lg font-bold text-[#f2d99b]">{node.speakerName}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDialogue(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#574534] text-[#9d8e76] hover:text-[#ede4d3]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#ede4d3]">{node.text}</p>
              <div className="mt-5 space-y-2">
                {node.choices.map((ch) => {
                  const speakerId = selected?.id ?? activeDialogue.dlg.npcId;
                  const check = checkDialogueCondition(ch.condition, player, world, npcs, speakerId);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      disabled={!check.ok}
                      onClick={() => {
                        const res = onDialogueChoice(activeDialogue.dlg.id, node.id, ch.id, speakerId);
                        if (res.ok && res.nextNodeId) {
                          setActiveDialogue({ dlg: activeDialogue.dlg, nodeId: res.nextNodeId });
                        } else if (res.ok) {
                          setActiveDialogue(null);
                        }
                      }}
                      className="w-full rounded-lg border border-[#a87f31]/60 bg-[#0c0b09]/80 px-3.5 py-2.5 text-left text-xs transition-colors hover:border-[#d4a853] hover:bg-[#d4a853]/10 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#f2d99b]">{ch.label}</span>
                        {ch.tone && (
                          <span className="rounded border border-[#574534] px-1.5 py-0.5 text-[10px] text-[#4fd1b0]">
                            {ch.tone}
                          </span>
                        )}
                      </div>
                      {!check.ok && check.reason && (
                        <div className="mt-1 text-[11px] text-[#df6464]">{check.reason}</div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {genealogyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#574534] bg-[#161310] p-3.5 sm:p-5">
            <GenealogyTreeView
              world={world}
              npcs={npcs}
              initialClanId={selected?.clanId ?? null}
              onSelectNpc={(npcId) => {
                setSelectedId(npcId);
                setMobileDetailOpen(true);
                setGenealogyOpen(false);
              }}
              onClose={() => setGenealogyOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

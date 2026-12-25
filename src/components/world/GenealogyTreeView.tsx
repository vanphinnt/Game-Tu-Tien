import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Crown, GitBranch, Search, Shield, Users, X } from 'lucide-react';
import { LOCATION_MAP, SECT_MAP } from '../../data/gameData';
import { buildGenealogyTree, type GenealogyTreeNode } from '../../engine/deepLivingWorld';
import type { ClanState, NpcState, WorldState } from '../../types/game';

interface Props {
  world: WorldState;
  npcs: NpcState[];
  initialClanId?: string | null;
  onSelectNpc?: (npcId: string) => void;
  onClose?: () => void;
}

const CLAN_STATUS_META: Record<ClanState['status'], { label: string; color: string }> = {
  thriving: { label: 'Hưng thịnh', color: 'text-[#4fd1b0] border-[#4fd1b0]/40 bg-[#4fd1b0]/10' },
  stable: { label: 'Ổn định', color: 'text-[#e8c474] border-[#d4a853]/40 bg-[#d4a853]/10' },
  weakening: { label: 'Suy yếu', color: 'text-[#e59a54] border-[#e59a54]/40 bg-[#e59a54]/10' },
  splitting: { label: 'Đang chia nhánh', color: 'text-[#d9a05b] border-[#d9a05b]/40 bg-[#d9a05b]/10' },
  migrating: { label: 'Đang di cư', color: 'text-[#8db9e6] border-[#8db9e6]/40 bg-[#8db9e6]/10' },
  merging: { label: 'Đang sáp nhập', color: 'text-[#a3b7cc] border-[#a3b7cc]/40 bg-[#a3b7cc]/10' },
  extinct: { label: 'Đã tuyệt tự', color: 'text-[#df6464] border-[#752727] bg-[#752727]/20' },
  restored: { label: 'Phục hưng', color: 'text-[#5ce2bf] border-[#4fd1b0]/60 bg-[#4fd1b0]/15' },
};

const LINEAGE_LABEL: Record<GenealogyTreeNode['lineageType'], string> = {
  founder: 'Tổ sư',
  blood: 'Huyết thống',
  adopted: 'Nghĩa tử',
  marriage: 'Thông gia',
  branch: 'Chi phụ',
};

export const GenealogyTreeView: React.FC<Props> = ({
  world,
  npcs,
  initialClanId = null,
  onSelectNpc,
  onClose,
}) => {
  const clans = useMemo(
    () =>
      Object.values(world.clans ?? {}).sort((a, b) => {
        if (a.status === 'extinct' && b.status !== 'extinct') return 1;
        if (b.status === 'extinct' && a.status !== 'extinct') return -1;
        return b.memberIds.length - a.memberIds.length;
      }),
    [world.clans]
  );

  const [selectedClanId, setSelectedClanId] = useState<string>(
    initialClanId && world.clans?.[initialClanId] ? initialClanId : clans[0]?.id ?? ''
  );
  const [search, setSearch] = useState('');
  const [showDead, setShowDead] = useState(true);
  const [branchFilter, setBranchFilter] = useState('all');
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  const selectedClan = selectedClanId ? world.clans?.[selectedClanId] ?? clans[0] ?? null : clans[0] ?? null;

  const treeData = useMemo(
    () => (selectedClan ? buildGenealogyTree(selectedClan, npcs) : null),
    [selectedClan, npcs]
  );

  const toggleCollapse = (npcId: string) => {
    setCollapsedIds((prev) => ({ ...prev, [npcId]: !prev[npcId] }));
  };

  if (clans.length === 0 || !selectedClan || !treeData) {
    return (
      <div className="rounded-xl border border-[#574534]/60 bg-[#141210] p-6 text-center">
        <GitBranch className="mx-auto mb-2 h-6 w-6 text-[#9d8e76]" />
        <div className="text-sm font-medium text-[#ede4d3]">Chưa có gia phả nào được ghi nhận</div>
        <div className="mt-1 text-xs text-[#9d8e76]">
          Hãy để thời gian vận hành hoặc tiến vào thế giới để các gia tộc tu tiên bắt đầu lưu truyền phả hệ.
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-lg border border-[#574534] px-4 text-xs text-[#ede4d3]"
          >
            Đóng
          </button>
        )}
      </div>
    );
  }

  const q = search.trim().toLowerCase();
  const statusMeta = CLAN_STATUS_META[selectedClan.status];

  const matchesFilter = (node: GenealogyTreeNode): boolean => {
    if (!showDead && !node.alive) return false;
    if (branchFilter !== 'all' && node.branchName !== branchFilter) return false;
    if (q && !node.name.toLowerCase().includes(q) && !node.title.toLowerCase().includes(q)) return false;
    return true;
  };

  const hasVisibleDescendant = (node: GenealogyTreeNode): boolean => {
    if (matchesFilter(node)) return true;
    return node.children.some((c) => hasVisibleDescendant(c));
  };

  const renderNode = (node: GenealogyTreeNode, depth: number): React.ReactNode => {
    if (!hasVisibleDescendant(node)) return null;
    const isCollapsed = Boolean(collapsedIds[node.npcId]);
    const hasKids = node.children.length > 0;
    const selfVisible = matchesFilter(node);

    return (
      <div key={node.npcId} className={depth > 0 ? 'ml-3 border-l border-[#574534]/50 pl-3 sm:ml-5 sm:pl-4' : ''}>
        {selfVisible && (
          <div
            className={`mb-2 rounded-lg border p-2.5 transition-colors ${
              !node.alive
                ? 'border-[#574534]/40 bg-[#12100e]/80 opacity-80'
                : node.isHead
                  ? 'border-[#d4a853]/60 bg-[#251f16]'
                  : node.isHeir
                    ? 'border-[#4fd1b0]/50 bg-[#14201c]'
                    : 'border-[#574534]/50 bg-[#191612]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                {hasKids ? (
                  <button
                    type="button"
                    onClick={() => toggleCollapse(node.npcId)}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#574534]/60 bg-[#0f0d0b] text-[#d4a853]"
                    aria-label={isCollapsed ? 'Mở nhánh' : 'Thu gọn nhánh'}
                  >
                    {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                ) : (
                  <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#574534]" />
                )}
                <button
                  type="button"
                  onClick={() => onSelectNpc?.(node.npcId)}
                  className="min-w-0 text-left hover:underline"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`truncate text-sm font-semibold ${node.alive ? 'text-[#f4ecdd]' : 'text-[#9d8e76] line-through'}`}>
                      {node.name}
                    </span>
                    <span className="rounded bg-[#29211a] px-1.5 py-0.5 text-[10px] text-[#e8c474]">
                      Đời {node.generation}
                    </span>
                    {node.isHead && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-[#d4a853]/20 px-1.5 py-0.5 text-[10px] text-[#f2d99b]">
                        <Crown className="h-2.5 w-2.5" /> Tộc trưởng
                      </span>
                    )}
                    {node.isHeir && (
                      <span className="rounded bg-[#4fd1b0]/20 px-1.5 py-0.5 text-[10px] text-[#5ce2bf]">
                        Kế vị
                      </span>
                    )}
                    <span className={`rounded px-1.5 py-0.5 text-[10px] ${node.lineageType === 'adopted' ? 'bg-[#3d304d]/50 text-[#c9b2e8]' : 'bg-[#20262b] text-[#9eb4c7]'}`}>
                      {LINEAGE_LABEL[node.lineageType]}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#9d8e76] font-tabular">
                    {node.realmName} · {node.branchName} · Tư chất {node.aptitude}
                    {!node.alive ? ' · Đã vẫn lạc' : ''}
                    {hasKids ? ` · ${node.descendantCount} hậu duệ` : ''}
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}
        {hasKids && !isCollapsed && (
          <div>{node.children.map((child) => renderNode(child, depth + 1))}</div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-[#574534]/40 pb-3">
        <div>
          <h3 className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#f2d99b]">
            <GitBranch className="h-5 w-5 text-[#d4a853]" />
            <span>Gia Phả &amp; Truyền Thừa Gia Tộc</span>
          </h3>
          <p className="mt-0.5 text-xs text-[#9d8e76]">
            Cây thế hệ huyết thống, nghĩa tử, người kế vị và lịch sử hưng suy thực tế.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[#574534] bg-[#141210] text-[#c8ba9f] hover:text-[#f4ecdd]"
            aria-label="Đóng gia phả"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Clan selector */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {clans.map((c) => {
          const active = c.id === selectedClan.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSelectedClanId(c.id);
                setBranchFilter('all');
                setCollapsedIds({});
              }}
              className={`min-h-[44px] shrink-0 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'border-[#d4a853] bg-[#29211a] text-[#f2d99b]'
                  : 'border-[#574534]/50 bg-[#12100e] text-[#9d8e76] hover:text-[#ede4d3]'
              }`}
            >
              {c.name} ({c.memberIds.length})
            </button>
          );
        })}
      </div>

      {/* Clan summary card */}
      <div className="rounded-xl border border-[#574534]/50 bg-[#141210] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-base font-bold text-[#f4ecdd]">{selectedClan.name}</span>
            <span className={`rounded border px-2 py-0.5 text-[11px] font-medium ${statusMeta.color}`}>
              {statusMeta.label}
            </span>
          </div>
          <div className="text-xs text-[#9d8e76]">
            Tổ địa: <span className="text-[#ede4d3]">{LOCATION_MAP[selectedClan.hqLocationId]?.name ?? selectedClan.hqLocationId}</span>
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs font-tabular sm:grid-cols-4">
          <div className="rounded bg-[#0f0d0b] px-2.5 py-1.5">
            <div className="text-[10px] text-[#9d8e76]">Nhân đinh</div>
            <div className="font-semibold text-[#ede4d3]">
              {selectedClan.memberIds.length} sống / {selectedClan.deceasedMemberIds.length} đã mất
            </div>
          </div>
          <div className="rounded bg-[#0f0d0b] px-2.5 py-1.5">
            <div className="text-[10px] text-[#9d8e76]">Tộc khố</div>
            <div className="font-semibold text-[#d4a853]">{selectedClan.treasury} LT</div>
          </div>
          <div className="rounded bg-[#0f0d0b] px-2.5 py-1.5">
            <div className="text-[10px] text-[#9d8e76]">Đoàn kết</div>
            <div className="font-semibold text-[#4fd1b0]">{selectedClan.unity}%</div>
          </div>
          <div className="rounded bg-[#0f0d0b] px-2.5 py-1.5">
            <div className="text-[10px] text-[#9d8e76]">Số đời</div>
            <div className="font-semibold text-[#ede4d3]">{Math.max(selectedClan.maxGeneration, treeData.maxDepth)} đời</div>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#c8ba9f]">
          {selectedClan.bloodlineTrait && (
            <span>Huyết mạch: <strong className="text-[#f2d99b]">{selectedClan.bloodlineTrait}</strong></span>
          )}
          {selectedClan.affiliatedSectId && (
            <span className="inline-flex items-center gap-1">
              <Shield className="h-3 w-3 text-[#4fd1b0]" />
              Liên hệ tông môn: <strong className="text-[#ede4d3]">{SECT_MAP[selectedClan.affiliatedSectId]?.name ?? selectedClan.affiliatedSectId}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9d8e76]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm tộc nhân trong gia phả..."
            className="min-h-[44px] w-full rounded-lg border border-[#574534]/60 bg-[#0f0d0b] pl-9 pr-3 text-xs text-[#ede4d3] placeholder-[#726552] focus:border-[#d4a853] focus:outline-none"
          />
        </div>
        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="min-h-[44px] rounded-lg border border-[#574534]/60 bg-[#0f0d0b] px-3 text-xs text-[#ede4d3]"
        >
          <option value="all">Tất cả nhánh</option>
          {selectedClan.branchNames.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setShowDead((prev) => !prev)}
          className={`min-h-[44px] rounded-lg border px-3 text-xs font-medium whitespace-nowrap ${
            showDead ? 'border-[#d4a853]/60 bg-[#29211a] text-[#f2d99b]' : 'border-[#574534]/60 bg-[#0f0d0b] text-[#9d8e76]'
          }`}
        >
          {showDead ? 'Hiện cả người đã mất' : 'Chỉ hiện người còn sống'}
        </button>
      </div>

      {/* Tree container */}
      <div className="max-h-[55vh] overflow-y-auto rounded-xl border border-[#574534]/50 bg-[#0f0d0b] p-3">
        {treeData.roots.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#9d8e76]">
            <Users className="mx-auto mb-1.5 h-5 w-5 opacity-70" />
            Không có thành viên nào khớp bộ lọc trong gia tộc này.
          </div>
        ) : (
          treeData.roots.map((root) => renderNode(root, 0))
        )}
      </div>

      {/* Recent clan history */}
      {selectedClan.history.length > 0 && (
        <div className="rounded-xl border border-[#574534]/40 bg-[#141210] p-3">
          <div className="mb-1.5 text-xs font-semibold text-[#f2d99b]">Biên niên gia tộc gần đây</div>
          <div className="space-y-1 text-[11px] text-[#c8ba9f]">
            {selectedClan.history.slice(0, 6).map((h, i) => (
              <div key={`${h.day}-${i}`} className="flex gap-2">
                <span className="shrink-0 text-[#9d8e76] font-tabular">Ngày {h.day}</span>
                <span className="min-w-0 break-words">{h.summary}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

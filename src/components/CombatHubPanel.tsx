import React from 'react';
import { BookOpen, Crown, Flame, Shield, Sparkles, Swords } from 'lucide-react';
import {
  BEAST_MAP,
  ENEMY_MAP,
  LOCATION_MAP,
  REALMS,
  TECHNIQUE_MAP,
  getFullRealmName,
} from '../data/gameData';
import type { CombatSubTab } from '../config/navigation';
import { getSkillMpCost } from '../engine/deepCrafting';
import { getBeastLifecycleStatus } from '../engine/companionCombat';
import { getCombatDerivedStatsAction, formatDate } from '../engine/simulation';
import { getBossAvailability } from '../engine/worldExpansion';
import { ACTION_GAME_DAYS, formatGameActionDuration } from '../engine/worldTime';
import type { CombatState, LogEntry, PlayerState, WorldState } from '../types/game';
import { ContentPanel } from './ui/ContentPanel';
import { EmptyState } from './ui/States';

interface CombatHubPanelProps {
  subTab: CombatSubTab;
  player: PlayerState;
  world: WorldState;
  logs: LogEntry[];
  combat: CombatState | null;
  onResumeCombat: () => void;
  onFightLocal: () => void;
  onFightBoss: (bossId: string) => void;
  onToggleBeast: (uid: string) => void;
  onOpenBeastManager: () => void;
  onOpenCultivation: () => void;
}

const LIFECYCLE_LABELS: Record<string, string> = {
  nghi: 'Nghỉ ngơi',
  dong_hanh: 'Đồng hành',
  tham_chien: 'Tham chiến',
  hoi_phuc: 'Hồi phục',
  trong_thuong: 'Trọng thương',
  phong_an: 'Phong ấn',
};

const COMBAT_LOG_CATEGORIES = new Set<LogEntry['category']>([
  'chien_dau',
  'thien_kiep',
  'tam_ma',
  'chien_tranh',
]);

export const CombatHubPanel: React.FC<CombatHubPanelProps> = ({
  subTab,
  player,
  world,
  logs,
  combat,
  onResumeCombat,
  onFightLocal,
  onFightBoss,
  onToggleBeast,
  onOpenBeastManager,
  onOpenCultivation,
}) => {
  const loc = LOCATION_MAP[world.locationId];
  const inSeclusion = Boolean(player.seclusion?.active);
  const derived = getCombatDerivedStatsAction(player, world, combat?.playerStatuses ?? []);

  const localBosses = (loc?.bossIds ?? [])
    .map((bid) => ENEMY_MAP[bid])
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  const mainTech = TECHNIQUE_MAP[player.activeTechniqueId];
  const secondaryTechs = (player.secondaryTechniqueIds ?? [])
    .map((id) => TECHNIQUE_MAP[id])
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  const secretArt = player.activeSecretArtId ? TECHNIQUE_MAP[player.activeSecretArtId] : undefined;

  const combatLogs = logs.filter((l) => COMBAT_LOG_CATEGORIES.has(l.category));

  if (subTab === 'ky_nang') {
    const equippedTechniques = [mainTech, ...secondaryTechs, secretArt].filter(
      (t): t is NonNullable<typeof t> => Boolean(t)
    );

    return (
      <div className="space-y-4">
        <ContentPanel>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#2e3b46]/80 pb-2.5">
            <h2 className="font-display text-lg font-bold text-[#f2d99b]">Chỉ số chiến đấu hiện tại</h2>
            <button
              type="button"
              onClick={onOpenCultivation}
              className="text-xs font-medium text-[#4fd1b0] hover:underline whitespace-nowrap"
            >
              Chỉnh công pháp tại Nhân vật
            </button>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-4 font-tabular">
            {[
              ['Vật công', derived.physAtk],
              ['Pháp công', derived.magAtk],
              ['Vật thủ', derived.physDef],
              ['Pháp thủ', derived.magDef],
              ['Tốc độ', derived.spd],
              ['Chính xác', `${derived.accPct}%`],
              ['Né tránh', `${derived.evaPct}%`],
              ['Bạo kích', `${derived.critPct}%`],
              ['ST bạo kích', `${derived.critDmgPct}%`],
              ['Kháng bạo', `${derived.critResPct}%`],
              ['Xuyên giáp', `${derived.armorPenPct}%`],
              ['Xuyên kháng phép', `${derived.magPenPct}%`],
              ['Kháng hiệu ứng', `${derived.statusResPct}%`],
              ['Kháng nguyên tố', `${derived.elementResPct}%`],
              ['Hút sinh lực', `${derived.lifestealPct}%`],
              ['Kháng thiên kiếp', `${derived.tribulationResistPct}%`],
            ].map(([label, val]) => (
              <div key={String(label)} className="flex items-center justify-between py-0.5">
                <span className="text-[#9aa6b2]">{label}</span>
                <span className="font-semibold text-[#ede4d3]">{val}</span>
              </div>
            ))}
          </div>
        </ContentPanel>

        <ContentPanel>
          <h2 className="mb-3 font-display text-lg font-bold text-[#f2d99b]">
            Kỹ năng từ công pháp đang vận hành ({equippedTechniques.length})
          </h2>
          {equippedTechniques.length === 0 ? (
            <EmptyState
              title="Chưa có công pháp đang kích hoạt"
              description="Vào mục Nhân vật → Tu luyện để chọn công pháp chủ tu."
            />
          ) : (
            <div className="space-y-4">
              {equippedTechniques.map((tech) => {
                const roleLabel =
                  tech.id === player.activeTechniqueId
                    ? 'Chủ tu'
                    : tech.id === player.activeSecretArtId
                      ? 'Bí thuật'
                      : 'Phụ tu';
                return (
                  <div
                    key={tech.id}
                    className="rounded-lg border border-[#2e3b46]/80 bg-[#0e1317]/75 p-4"
                  >
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-display text-base font-semibold text-[#f4ecdd]">
                          {tech.name}
                        </span>
                        <span className="ml-2 text-xs text-[#9aa6b2]">
                          {roleLabel} · Hệ {tech.element}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      {tech.skills.map((skill) => {
                        const baseMpCost = getSkillMpCost(player, skill);
                        const reqRealm = skill.minRealm ?? tech.minRealm ?? 0;
                        const realmDelta = reqRealm - player.realmIndex;
                        const isOverdrive = realmDelta === 1;
                        const blocked = realmDelta >= 2;
                        const displayMp = baseMpCost > 0 && isOverdrive ? Math.ceil(baseMpCost * 3) : baseMpCost;
                        return (
                          <div
                            key={skill.id}
                            className={`rounded-lg border p-3 text-xs ${
                              blocked
                                ? 'border-[#2e3b46]/50 bg-[#0c0f12]/50 opacity-70'
                                : isOverdrive
                                  ? 'border-[#e59a54]/60 bg-[#1f1712]/80'
                                  : 'border-[#3a4a57]/70 bg-[#151c22]/80'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#f2d99b]">{skill.name}</span>
                              <span className="font-mono text-[11px] text-[#4fd1b0] font-tabular">
                                {displayMp} MP{isOverdrive ? ' (Quá tải ×3)' : ''}{skill.cooldown ? ` · CD ${skill.cooldown}` : ''}
                              </span>
                            </div>
                            <p className="mt-1 leading-relaxed text-[#c3cdd6]">{skill.description}</p>
                            {blocked && (
                              <p className="mt-1 text-[11px] text-[#df6464]">
                                Khóa (≥+2 cảnh giới): cần {REALMS[reqRealm]?.name}
                              </p>
                            )}
                            {isOverdrive && (
                              <p className="mt-1 text-[11px] text-[#e59a54]">
                                Có thể cưỡng ép thi triển vượt +1 cảnh giới (tốn ×3 linh lực)
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ContentPanel>
      </div>
    );
  }

  if (subTab === 'linh_thu_chien') {
    return (
      <ContentPanel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#2e3b46]/80 pb-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#f2d99b]">
              Linh thú tham chiến ({player.beasts.length})
            </h2>
            <p className="mt-0.5 text-xs text-[#9aa6b2]">
              Xem trạng thái sẵn sàng giao chiến hoặc bật/tắt xuất chiến nhanh.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenBeastManager}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#a87f31]/50 bg-[#1b242c] px-3 text-xs font-medium text-[#f2d99b] hover:border-[#d4a853] whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Chăm sóc &amp; Tiến hóa</span>
          </button>
        </div>

        {player.beasts.length === 0 ? (
          <EmptyState
            title="Chưa có linh thú đồng hành"
            description="Sở hữu trứng linh thú từ Đấu giá hoặc Bí cảnh, sau đó ấp nở trong Túi đồ."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {player.beasts.map((beast) => {
              const def = BEAST_MAP[beast.beastId];
              if (!def) return null;
              const status = getBeastLifecycleStatus(beast);
              const deployedInBattle = combat?.companions?.some(
                (c) => c.uid === beast.uid && !c.recalled && !c.defeated
              );
              return (
                <div
                  key={beast.uid}
                  className={`flex flex-col justify-between gap-3 rounded-lg border p-4 text-xs ${
                    beast.active
                      ? 'border-[#4fd1b0]/55 bg-[#122624]/50'
                      : 'border-[#2e3b46]/80 bg-[#0e1317]/75'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-[#f4ecdd]">
                        {beast.nickname || def.name}
                      </span>
                      <span className="text-[#4fd1b0] font-tabular">Lv.{beast.level}</span>
                    </div>
                    <div className="text-[#9aa6b2]">
                      Hệ {def.element} · {LIFECYCLE_LABELS[status] ?? status}
                      {deployedInBattle ? ' · Đang trên sân đấu' : ''}
                    </div>
                    <div className="flex flex-wrap gap-x-3 pt-1 text-[#c3cdd6] font-tabular">
                      <span>Trung thành {beast.loyalty}/100</span>
                      <span>
                        Thương tích {(beast.injury ?? 0) === 0 ? 'Khỏe mạnh' : `${beast.injury}/3`}
                      </span>
                      <span>Đã chiến {beast.battlesFought ?? 0} trận</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleBeast(beast.uid)}
                      className={`inline-flex h-9 flex-1 items-center justify-center rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                        beast.active
                          ? 'bg-[#2da687] text-[#0c0f12] hover:bg-[#4fd1b0]'
                          : 'border border-[#3a4a57] bg-[#151c22] text-[#c3cdd6] hover:border-[#4fd1b0]'
                      }`}
                    >
                      {beast.active ? 'Đang chọn xuất chiến' : 'Chọn xuất chiến'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ContentPanel>
    );
  }

  if (subTab === 'nhat_ky_chien') {
    return (
      <ContentPanel>
        <div className="mb-3 flex items-center gap-2 border-b border-[#2e3b46]/80 pb-2.5">
          <BookOpen className="h-4 w-4 text-[#d4a853]" />
          <h2 className="font-display text-lg font-bold text-[#f2d99b]">
            Nhật ký chiến đấu ({combatLogs.length})
          </h2>
        </div>
        {combatLogs.length === 0 ? (
          <EmptyState
            title="Chưa có ghi chép giao chiến"
            description="Lịch sử đánh yêu thú, tỷ thí, độ kiếp và tâm ma sẽ xuất hiện tại đây."
          />
        ) : (
          <div className="max-h-[520px] divide-y divide-[#2e3b46]/60 overflow-y-auto">
            {combatLogs.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-1 py-2.5 text-xs sm:flex-row sm:items-baseline sm:gap-4"
              >
                <span className="shrink-0 font-mono text-[#9aa6b2] font-tabular">
                  {formatDate(entry.day)}
                </span>
                <span className="text-[#c3cdd6]">{entry.text}</span>
              </div>
            ))}
          </div>
        )}
      </ContentPanel>
    );
  }

  // Default: 'san_dau'
  return (
    <div className="space-y-4">
      {combat ? (
        <ContentPanel className="border-[#c04848]/65 bg-[#201417]/90">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#df6464] font-tabular">
                <Swords className="h-4 w-4" />
                <span>
                  {combat.isTribulation ? 'Thiên Kiếp' : combat.isSpar ? 'Tỷ Thí' : 'Trận Chiến'} đang diễn ra
                </span>
                <span aria-hidden="true">·</span>
                <span>Lượt {combat.turn}</span>
              </div>
              <h2 className="font-display text-xl font-bold text-[#f4ecdd]">
                Đối thủ: {combat.enemyName}
              </h2>
              <p className="text-xs text-[#c3cdd6] font-tabular">
                HP địch: {combat.enemyHp}/{combat.enemyMaxHp} · HP nhân vật: {player.stats.hp}/{player.stats.maxHp}
                {' · '}
                {combat.finished
                  ? 'Trận đấu đã kết thúc, chờ nhận kết quả.'
                  : combat.isPlayerTurn
                    ? 'Đang đến lượt bạn.'
                    : 'Đang chờ lượt đối thủ / linh thú.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onResumeCombat}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#c04848] px-5 text-sm font-semibold text-[#f4ecdd] transition-colors hover:bg-[#df6464] whitespace-nowrap"
            >
              <Swords className="h-4 w-4" />
              <span>Quay lại trận đấu</span>
            </button>
          </div>
        </ContentPanel>
      ) : (
        <ContentPanel>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#f2d99b]">
                Sẵn sàng giao chiến tại {loc?.name ?? 'khu vực hiện tại'}
              </h2>
              <p className="mt-1 text-xs text-[#9aa6b2] font-tabular">
                Cấp nguy hiểm {loc?.dangerLevel ?? 1} · {getFullRealmName(player.realmIndex, player.stage)} · Thành tích {player.wins} thắng / {player.kills} hạ gục
              </p>
              {inSeclusion && (
                <p className="mt-1.5 text-xs text-[#e59a54]">
                  Đang bế quan trường kỳ — hãy xuất quan tại Thế giới → Động phủ trước khi đi săn yêu thú.
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={inSeclusion}
              onClick={onFightLocal}
              className="inline-flex min-h-[48px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg bg-[#c04848] px-5 py-1.5 text-sm font-semibold text-[#f4ecdd] transition-colors hover:bg-[#df6464] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-2">
                <Swords className="h-4 w-4" />
                <span>Săn yêu thú khu vực</span>
              </span>
              <span className="text-[10px] font-medium text-[#f4ecdd]/80 font-tabular">
                {formatGameActionDuration(ACTION_GAME_DAYS.combat)}
              </span>
            </button>
          </div>
        </ContentPanel>
      )}

      {/* Combat readiness summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <ContentPanel padded={false} className="p-3.5 font-tabular">
          <div className="text-xs text-[#9aa6b2]">Thắng / Hạ gục</div>
          <div className="mt-1 text-lg font-semibold text-[#f4ecdd]">
            {player.wins} / {player.kills}
          </div>
        </ContentPanel>
        <ContentPanel padded={false} className="p-3.5 font-tabular">
          <div className="text-xs text-[#9aa6b2]">Vật / Pháp công</div>
          <div className="mt-1 text-lg font-semibold text-[#f2d99b]">
            {derived.physAtk} / {derived.magAtk}
          </div>
        </ContentPanel>
        <ContentPanel padded={false} className="p-3.5 font-tabular">
          <div className="text-xs text-[#9aa6b2]">Vật / Pháp thủ</div>
          <div className="mt-1 text-lg font-semibold text-[#4fd1b0]">
            {derived.physDef} / {derived.magDef}
          </div>
        </ContentPanel>
        <ContentPanel padded={false} className="p-3.5 font-tabular">
          <div className="text-xs text-[#9aa6b2]">Kháng thiên kiếp</div>
          <div className="mt-1 text-lg font-semibold text-[#7ee3c7]">
            {derived.tribulationResistPct}%
          </div>
        </ContentPanel>
      </div>

      {/* Active Formations & Buffs affecting combat */}
      {(player.activeFormation || (player.deployedFormations?.length ?? 0) > 0 || (player.weakenedDays ?? 0) > 0) && (
        <ContentPanel>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#f2d99b]">
            <Shield className="h-4 w-4" />
            <span>Trạng thái ảnh hưởng chiến đấu</span>
          </div>
          <div className="space-y-1.5 text-xs text-[#c3cdd6] font-tabular">
            {(player.weakenedDays ?? 0) > 0 && (
              <div className="text-[#df6464]">
                Suy yếu sau phản phệ: còn {player.weakenedDays} ngày (giảm 18% chiến lực).
              </div>
            )}
            {player.activeFormation && (
              <div>
                Trận bàn kích hoạt: <span className="text-[#4fd1b0]">{player.activeFormation.name}</span> ({player.activeFormation.daysLeft} ngày)
              </div>
            )}
            {(player.deployedFormations ?? []).map((fm) => (
              <div key={fm.uid}>
                Đại trận {fm.name}: {fm.combatAtkPct > 0 ? `ATK +${fm.combatAtkPct}% ` : ''}
                {fm.combatDefPct > 0 ? `DEF +${fm.combatDefPct}% ` : ''}
                ({fm.daysLeft} ngày)
              </div>
            ))}
          </div>
        </ContentPanel>
      )}

      {/* Local World Bosses */}
      <ContentPanel>
        <div className="mb-3 flex items-center gap-2 border-b border-[#2e3b46]/80 pb-2.5">
          <Crown className="h-4 w-4 text-[#d4a853]" />
          <h3 className="font-display text-lg font-bold text-[#f2d99b]">
            Thủ lĩnh &amp; Boss tại {loc?.name ?? 'khu vực hiện tại'}
          </h3>
        </div>
        {localBosses.length === 0 ? (
          <EmptyState
            title="Không có Boss tại địa điểm này"
            description="Di chuyển tới các sơn mạch, cấm địa hoặc chiến trường cổ trên Bản đồ để truy tìm thủ lĩnh."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {localBosses.map((boss) => {
              const avail = getBossAvailability(player, world, boss.id);
              const defeatedBefore = (player.defeatedBossIds ?? []).includes(boss.id);
              return (
                <div
                  key={boss.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-[#3a4a57]/75 bg-[#0e1317]/80 p-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-[#f4ecdd]">
                        {boss.name}
                      </span>
                      <span className="text-[#e59a54] font-tabular">
                        {REALMS[boss.realmIndex]?.name}
                      </span>
                    </div>
                    <div className="text-[#9aa6b2]">
                      {boss.title} · Hệ {boss.element}
                      {defeatedBefore ? ' · Đã thủ sát' : ' · Chưa hạ gục'}
                    </div>
                    <p className="leading-relaxed text-[#c3cdd6]">{boss.description}</p>
                    {!avail.ok && avail.reason && (
                      <p className="text-[#e59a54]">{avail.reason}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={inSeclusion || Boolean(combat) || !avail.ok}
                    onClick={() => onFightBoss(boss.id)}
                    className="inline-flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg bg-[#d4a853] px-4 py-1 text-xs font-semibold text-[#0c0f12] transition-colors hover:bg-[#e8c474] disabled:cursor-not-allowed disabled:bg-[#202b34] disabled:text-[#7f8c98] whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Flame className="h-3.5 w-3.5" />
                      <span>{defeatedBefore ? 'Tái chiến Boss' : 'Khiêu chiến Boss'}</span>
                    </span>
                    <span className="text-[10px] font-medium opacity-75 font-tabular">
                      {formatGameActionDuration(ACTION_GAME_DAYS.boss)}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </ContentPanel>
    </div>
  );
};

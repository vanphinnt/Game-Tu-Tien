import React from 'react';
import { Clock, Eye, Flame, Scale, ShieldCheck, Sparkles } from 'lucide-react';
import { LOCATION_MAP } from '../data/gameData';
import {
  createInitialFactions,
  getCombatSpiritSenseEdge,
  getExploreSpiritSenseBonus,
  getKarmaAlignment,
  getSpiritSenseTier,
} from '../engine/livingWorld';
import { formatDate, getEffectiveStats } from '../engine/simulation';
import type { PlayerState, WorldState } from '../types/game';

interface KarmaSensePanelProps {
  player: PlayerState;
  world: WorldState;
}

export const KarmaSensePanel: React.FC<KarmaSensePanelProps> = ({ player, world }) => {
  const eff = getEffectiveStats(player, world);
  const senseTier = getSpiritSenseTier(eff.spiritSense);
  const loc = LOCATION_MAP[world.locationId];
  const exploreEdge = getExploreSpiritSenseBonus(player, loc?.dangerLevel ?? 1);
  const combatEdge = getCombatSpiritSenseEdge(eff.spiritSense, Math.max(0, player.realmIndex));
  const alignment = getKarmaAlignment(player.karma);
  const factions = Object.values(world.factions ?? createInitialFactions()).filter((f) => !f.isPlayerFaction);
  const karmaPct = Math.max(0, Math.min(100, ((player.karma + 200) / 400) * 100));
  const history = player.karmaHistory ?? [];

  const karmaColor =
    player.karma >= 25 ? 'text-[#7ee3c7]' : player.karma <= -25 ? 'text-[#df6464]' : 'text-[#f2d99b]';

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* SpiritSense */}
        <section className="surface-panel rounded-xl p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#4fd1b0]/35 bg-[#144d3e]/40 text-[#7ee3c7]">
                <Eye className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#f2d99b]">
                  Thần Thức · {senseTier.label}
                </h2>
                <p className="text-xs text-[#9d8e76]">Thức hải tầng {senseTier.tier}/5</p>
              </div>
            </div>
            <div className="text-right font-tabular">
              <div className="font-display text-2xl font-bold text-[#4fd1b0]">
                {eff.spiritSense}
              </div>
              <div className="text-[11px] text-[#9d8e76]">~{senseTier.radiusLi} dặm</div>
            </div>
          </div>

          <p className="mb-4 rounded-lg border border-[#574534]/40 bg-[#0c0b09]/70 p-3 text-xs leading-relaxed text-[#c8ba9f]">
            {senseTier.dialogueThresholdLabel}.
          </p>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/75 p-3">
              <div className="text-[#9d8e76]">Dò tìm tài nguyên ẩn</div>
              <div className="mt-1 text-base font-semibold text-[#7ee3c7] font-tabular">
                +{exploreEdge.hiddenResourcePct}%
              </div>
              <div className="mt-0.5 text-[11px] text-[#9d8e76]">
                {exploreEdge.beastAssistName ? `Cùng ${exploreEdge.beastAssistName}` : 'Chưa có thú thám hiểm'}
              </div>
            </div>
            <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/75 p-3">
              <div className="text-[#9d8e76]">Cảm ứng nguy hiểm</div>
              <div className="mt-1 text-base font-semibold text-[#f2d99b] font-tabular">
                {exploreEdge.dangerWarning ? 'Cảnh báo sớm' : `${senseTier.dangerSensePct}%`}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-[#9d8e76]">
                {loc?.name ?? 'Khu vực hiện tại'}
              </div>
            </div>
            <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/75 p-3">
              <div className="text-[#9d8e76]">Bạo kích / Né đòn</div>
              <div className="mt-1 text-base font-semibold text-[#4fd1b0] font-tabular">
                +{combatEdge.critBonusPct}% / +{combatEdge.dodgeBonusPct}%
              </div>
              <div className="mt-0.5 text-[11px] text-[#9d8e76]">Đồng cảnh giới</div>
            </div>
            <div className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/75 p-3">
              <div className="text-[#9d8e76]">Nhìn thấu sơ hở</div>
              <div className="mt-1 text-base font-semibold text-[#f2d99b]">
                {combatEdge.weaknessRevealed ? 'Thông thấu (+8%)' : 'Chưa đủ'}
              </div>
              <div className="mt-0.5 text-[11px] text-[#9d8e76]">Có giới hạn cân bằng</div>
            </div>
          </div>
        </section>

        {/* Karma */}
        <section className="surface-panel rounded-xl p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#a87f31]/45 bg-[#29211a] text-[#f2d99b]">
                <Scale className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#f2d99b]">Nhân Quả Đạo Tâm</h2>
                <p className={`text-xs font-medium ${karmaColor}`}>{alignment.label}</p>
              </div>
            </div>
            <div className="text-right font-tabular">
              <div className={`font-display text-2xl font-bold ${karmaColor}`}>
                {player.karma > 0 ? `+${player.karma}` : player.karma}
              </div>
              <div className="text-[11px] text-[#9d8e76]">{alignment.factionAlignment}</div>
            </div>
          </div>

          <div className="mb-4">
            <div className="mb-1.5 flex justify-between text-[11px] text-[#9d8e76]">
              <span>Ma đạo (-200)</span>
              <span>Trung lập</span>
              <span>Chính đạo (+200)</span>
            </div>
            <div className="relative h-2.5 overflow-hidden rounded-full border border-[#574534]/70 bg-gradient-to-r from-[#752727] via-[#3d3126] to-[#1e7861]">
              <div
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0c0b09] bg-[#f2d99b] shadow"
                style={{ left: `${karmaPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-1.5 rounded-lg border border-[#574534]/45 bg-[#0c0b09]/75 p-3 text-xs">
            <div className="inline-flex items-center gap-1.5 font-semibold text-[#f2d99b]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Ảnh hưởng Thiên Kiếp &amp; Đột Phá</span>
            </div>
            <p className="leading-relaxed text-[#c8ba9f]">{alignment.tribulationNote}</p>
            <div className="pt-1 text-[11px] text-[#9d8e76] font-tabular">
              Hệ số đại cảnh giới:{' '}
              <span className={alignment.tribulationMod >= 0 ? 'text-[#7ee3c7]' : 'text-[#df6464]'}>
                {alignment.tribulationMod >= 0 ? `+${alignment.tribulationMod}%` : `${alignment.tribulationMod}%`}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Standing with living factions */}
      <section className="surface-panel rounded-xl p-5">
        <h3 className="mb-3 inline-flex items-center gap-2 font-display text-base font-bold text-[#f2d99b]">
          <ShieldCheck className="h-4 w-4" />
          <span>Nhân duyên cùng các thế lực</span>
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {factions.map((fac) => {
            const rel = (player.factionRelations ?? {})[fac.id] ?? 0;
            const tone =
              rel >= 35 ? 'text-[#7ee3c7]' : rel <= -25 ? 'text-[#df6464]' : 'text-[#f2d99b]';
            return (
              <div
                key={fac.id}
                className="rounded-lg border border-[#574534]/45 bg-[#0c0b09]/75 p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-[#ede4d3]">{fac.name}</span>
                  <span className="shrink-0 text-[11px] text-[#9d8e76]">{fac.alignment}</span>
                </div>
                <div className={`mt-1.5 font-semibold font-tabular ${tone}`}>
                  Quan hệ: {rel > 0 ? `+${rel}` : rel}
                </div>
                <div className="mt-0.5 text-[11px] text-[#9d8e76]">Chưởng môn: {fac.leaderName}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Karma history */}
      <section className="surface-panel rounded-xl p-5">
        <h3 className="mb-3 inline-flex items-center gap-2 font-display text-base font-bold text-[#f2d99b]">
          <Clock className="h-4 w-4" />
          <span>Lịch sử nhân quả</span>
        </h3>
        {history.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#9d8e76]">
            Chưa ghi nhận nghiệp duyên thiện ác nào đáng kể.
          </div>
        ) : (
          <div className="max-h-72 divide-y divide-[#574534]/25 overflow-y-auto pr-1">
            {history.map((entry, idx) => (
              <div
                key={`${entry.day}_${idx}`}
                className="flex items-start justify-between gap-3 py-2.5 text-xs"
              >
                <div>
                  <div className="text-[#ede4d3]">{entry.reason}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#9d8e76]">
                    {formatDate(entry.day)}
                  </div>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 font-semibold font-tabular ${
                    entry.delta >= 0 ? 'text-[#7ee3c7]' : 'text-[#df6464]'
                  }`}
                >
                  {entry.delta < 0 && <Flame className="h-3 w-3" />}
                  {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

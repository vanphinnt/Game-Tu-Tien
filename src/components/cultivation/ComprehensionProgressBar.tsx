import React from 'react';
import {
  COMPREHENSION_LEVEL_META,
  COMPREHENSION_LEVEL_ORDER,
  COMPREHENSION_MAX_XP,
  MAX_DAILY_COMPREHENSION_XP_PER_TECH,
  getTechniqueComprehensionStatus,
} from '../../engine/techniqueComprehension';
import { inferTechniqueKind } from '../../engine/techniqueAffinity';
import type { PlayerState, TechniqueDef } from '../../types/game';

interface ComprehensionProgressBarProps {
  player: PlayerState;
  tech: TechniqueDef;
  currentDay?: number;
  compact?: boolean;
  showStages?: boolean;
}

export const ComprehensionProgressBar: React.FC<ComprehensionProgressBarProps> = ({
  player,
  tech,
  currentDay,
  compact = false,
  showStages = true,
}) => {
  const status = getTechniqueComprehensionStatus(player, tech);
  const kind = inferTechniqueKind(tech);
  const { entry } = status;
  const activeIdx = COMPREHENSION_LEVEL_ORDER.indexOf(status.level);
  const overallPct = Math.max(0, Math.min(100, Math.round((entry.xp / COMPREHENSION_MAX_XP) * 100)));
  const dailyUsed =
    typeof currentDay === 'number' && entry.dailyGainDay === currentDay ? entry.dailyGainAmount ?? 0 : 0;

  const activeBonusText =
    kind === 'cultivation'
      ? status.cultivationBonusPct > 0
        ? `+${status.cultivationBonusPct}% hấp thu linh khí`
        : 'Chưa có gia thành tu luyện'
      : status.combatEffectivenessPct > 0
        ? `+${status.combatEffectivenessPct}% uy lực chiêu thức`
        : 'Chưa có gia thành chiến đấu';

  return (
    <div className="space-y-1.5 font-tabular">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-x-1.5 text-[#ede4d3]">
          <span className="text-[#9aa6b2]">Lĩnh ngộ:</span>
          <span className="font-semibold" style={{ color: status.color }}>
            {status.label}
          </span>
          <span className="text-[#786b58]">·</span>
          <span className="text-[#c8ba9f]">
            {Math.floor(entry.xp)}/{COMPREHENSION_MAX_XP} XP ({overallPct}%)
          </span>
        </div>
        <span className={status.isVienMan ? 'font-semibold text-[#fbbf24]' : 'text-[#7ee3c7]'}>
          {activeBonusText}
        </span>
      </div>

      {/* 4-tier segment progress bar */}
      <div className="grid grid-cols-4 gap-1" role="progressbar" aria-valuenow={overallPct} aria-valuemin={0} aria-valuemax={100}>
        {COMPREHENSION_LEVEL_ORDER.map((lv, idx) => {
          const meta = COMPREHENSION_LEVEL_META[lv];
          const nextMeta =
            idx + 1 < COMPREHENSION_LEVEL_ORDER.length
              ? COMPREHENSION_LEVEL_META[COMPREHENSION_LEVEL_ORDER[idx + 1]]
              : null;
          let fillPct = 0;
          if (idx < activeIdx || status.isVienMan) {
            fillPct = 100;
          } else if (idx === activeIdx && nextMeta) {
            const span = Math.max(1, nextMeta.minXp - meta.minXp);
            fillPct = Math.max(8, Math.min(100, Math.round(((entry.xp - meta.minXp) / span) * 100)));
          }
          return (
            <div key={lv} className="space-y-1">
              <div className="h-2 w-full overflow-hidden rounded-sm bg-[#0c0f12] border border-[#2e3b46]/70">
                <div
                  className="h-full transition-all duration-200"
                  style={{
                    width: `${fillPct}%`,
                    backgroundColor: idx <= activeIdx ? status.color : 'transparent',
                  }}
                />
              </div>
              {showStages && !compact && (
                <div
                  className={`truncate text-[10px] ${
                    idx === activeIdx
                      ? 'font-semibold text-[#f4ecdd]'
                      : idx < activeIdx
                        ? 'text-[#7ee3c7]'
                        : 'text-[#6d7985]'
                  }`}
                >
                  {meta.shortLabel}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[10px] text-[#9aa6b2]">
          <span>
            {status.isVienMan
              ? 'Đã đạt Viên Mãn · Mở điều kiện dung hợp (nếu có nhánh)'
              : `Cần ${status.xpNeededForNext} XP nữa để lên ${status.nextLevelLabel}`}
          </span>
          {typeof currentDay === 'number' && (
            <span>
              Hôm nay: {Math.round(dailyUsed)}/{MAX_DAILY_COMPREHENSION_XP_PER_TECH} XP
            </span>
          )}
        </div>
      )}
    </div>
  );
};

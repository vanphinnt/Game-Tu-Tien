import React from 'react';
import { Flame, ShieldAlert } from 'lucide-react';
import type { HeartDemonState, PlayerState } from '../types/game';

interface Props {
  demon: HeartDemonState;
  player: PlayerState;
  onResolve: (choiceId: string) => void;
}

export const HeartDemonModal: React.FC<Props> = ({ demon, player, onResolve }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center sm:p-4">
      <div className="surface-panel animate-modal-in max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-[#df6464]/60 p-5 sm:p-6">
        <div className="flex items-start gap-3 border-b border-[#574534]/50 pb-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#752727]/40 text-[#df6464]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#df6464]">
              Tâm Ma Kiếp · Cấp độ nguy hiểm {demon.severity}/3
            </div>
            <h2 className="mt-0.5 font-display text-xl font-bold text-[#f4ecdd]">{demon.title}</h2>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[#c8ba9f]">{demon.description}</p>

        <div className="grid grid-cols-3 gap-2 rounded-lg border border-[#574534]/40 bg-[#0c0b09]/75 p-2.5 text-center text-xs font-tabular">
          <div>
            <div className="text-[#9d8e76]">Đạo tâm</div>
            <div className="font-semibold text-[#4fd1b0]">{Math.round(player.mindset ?? 75)}/100</div>
          </div>
          <div>
            <div className="text-[#9d8e76]">Căn cơ</div>
            <div className="font-semibold text-[#f2d99b]">{Math.round(player.foundationStability ?? 85)}/100</div>
          </div>
          <div>
            <div className="text-[#9d8e76]">Đan độc</div>
            <div className="font-semibold text-[#e59a54]">{Math.round(player.pillToxin ?? 0)}/100</div>
          </div>
        </div>

        <div className="space-y-2.5">
          {demon.choices.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => onResolve(ch.id)}
              className="w-full rounded-xl border border-[#a87f31]/55 bg-[#1a1510] p-3.5 text-left transition-colors hover:border-[#d4a853] hover:bg-[#29211a]"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#f4ecdd]">
                <Flame className="h-3.5 w-3.5 text-[#d4a853]" />
                <span>{ch.label}</span>
              </div>
              <div className="mt-1 text-xs text-[#9d8e76]">{ch.hint}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

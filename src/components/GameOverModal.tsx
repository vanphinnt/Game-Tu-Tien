import React from 'react';
import { RotateCcw, Sparkles, Skull } from 'lucide-react';
import { getFullRealmName } from '../data/gameData';
import type { GameSaveData, PlayerState } from '../types/game';

interface Props {
  player: PlayerState;
  endingType: 'death' | 'lifespan' | 'ascension' | null;
  endingSummary?: GameSaveData['endingSummary'];
  reason: string;
  day: number;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const GameOverModal: React.FC<Props> = ({
  player,
  endingType,
  endingSummary,
  reason,
  day,
  onRestart,
  onReturnTitle,
}) => {
  const isWin = endingType === 'ascension' || Boolean(endingSummary);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="surface-panel animate-modal-in max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-xl p-5 text-center sm:p-6">
        <div
          className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border ${
            isWin
              ? 'border-[#d4a853] bg-[#d4a853]/15 text-[#f2d99b]'
              : 'border-[#c04848] bg-[#752727]/25 text-[#df6464]'
          }`}
        >
          {isWin ? <Sparkles className="h-8 w-8" /> : <Skull className="h-8 w-8" />}
        </div>

        <h2
          className={`font-display text-3xl font-bold ${
            isWin ? 'text-gold-gradient' : 'text-[#df6464]'
          }`}
        >
          {endingSummary
            ? endingSummary.title
            : isWin
              ? 'Phi Thăng Tiên Giới'
              : endingType === 'lifespan'
                ? 'Thọ Tận Tọa Hóa'
                : 'Đạo Tiêu Vẫn Lạc'}
        </h2>
        {endingSummary?.subtitle && (
          <div className="mt-1 text-xs font-medium text-[#d4a853]">{endingSummary.subtitle}</div>
        )}
        <p className="mt-3 text-sm leading-relaxed text-[#c8ba9f]">
          {endingSummary?.epilogue ?? reason}
        </p>

        {endingSummary && (
          <div className="mt-4 space-y-3 rounded-lg border border-[#574534]/50 bg-[#0c0b09]/70 p-4 text-left text-xs">
            <div>
              <div className="font-semibold text-[#f2d99b]">Hệ quả thế giới</div>
              <p className="mt-1 leading-relaxed text-[#c8ba9f]">{endingSummary.worldOutcome}</p>
            </div>
            {endingSummary.factionFateSummary.length > 0 && (
              <div className="border-t border-[#574534]/35 pt-2.5">
                <div className="font-semibold text-[#d4a853]">Vận mệnh thế lực</div>
                <ul className="mt-1 space-y-1 text-[#c8ba9f]">
                  {endingSummary.factionFateSummary.map((line, i) => (
                    <li key={i}>• {line}</li>
                  ))}
                </ul>
              </div>
            )}
            {endingSummary.npcFateSummary.length > 0 && (
              <div className="border-t border-[#574534]/35 pt-2.5">
                <div className="font-semibold text-[#4fd1b0]">Số phận cố nhân</div>
                <ul className="mt-1 space-y-1 text-[#c8ba9f]">
                  {endingSummary.npcFateSummary.map((line, i) => (
                    <li key={i}>• {line}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-lg border border-[#574534]/50 bg-[#0c0b09]/70 p-4 text-xs font-tabular">
          <div>
            <div className="text-[#9d8e76]">Đạo hiệu</div>
            <div className="mt-1 font-semibold text-[#ede4d3]">{player.name}</div>
          </div>
          <div>
            <div className="text-[#9d8e76]">Cảnh giới tối cao</div>
            <div className="mt-1 font-semibold text-[#f2d99b]">
              {getFullRealmName(player.realmIndex, player.stage)}
            </div>
          </div>
          <div>
            <div className="text-[#9d8e76]">Tuổi / Thời gian</div>
            <div className="mt-1 font-semibold text-[#ede4d3]">
              {player.age} tuổi · Ngày {day}
            </div>
          </div>
          <div>
            <div className="text-[#9d8e76]">Chiến thắng / Đột phá</div>
            <div className="mt-1 font-semibold text-[#4fd1b0]">
              {player.wins} trận · {player.breakthroughSuccesses} lần
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#d4a853] px-6 text-sm font-semibold text-[#0c0b09] hover:bg-[#e8c474]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Trọng sinh tu lại</span>
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="inline-flex h-11 items-center justify-center rounded-lg border border-[#574534] px-5 text-sm text-[#c8ba9f] hover:border-[#a87f31] hover:text-[#ede4d3]"
          >
            Về màn hình chính
          </button>
        </div>
      </div>
    </div>
  );
};

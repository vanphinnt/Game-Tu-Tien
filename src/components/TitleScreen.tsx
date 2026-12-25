import React, { useEffect } from 'react';
import { FolderOpen, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { ASSETS } from '../data/gameData';
import type { SaveSlotMeta } from '../engine/storage';

interface Props {
  hasAutoSave: boolean;
  latestMeta: SaveSlotMeta | null;
  muted: boolean;
  onToggleMute: () => void;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenLoad: () => void;
}

export const TitleScreen: React.FC<Props> = ({
  hasAutoSave,
  latestMeta,
  muted,
  onToggleMute,
  onNewGame,
  onContinue,
  onOpenLoad,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (hasAutoSave) onContinue();
        else onNewGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasAutoSave, onContinue, onNewGame]);

  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#0c0b09]">
      {/* Live atmospheric backdrop */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          src={ASSETS.titleKeyArt}
          alt="Cảnh giới tiên hiệp Nghịch Thiên Tu Tiên"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center animate-soft-drift"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c0b09]/92 via-[#0c0b09]/58 to-[#0c0b09]/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0b09]/90 via-transparent to-[#0c0b09]/40" />
      </div>

      {/* Minimal top-right audio control */}
      <div className="relative z-10 flex items-center justify-end px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3 sm:p-7">
        <button
          type="button"
          onClick={onToggleMute}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#a87f31]/35 bg-[#13110e]/75 px-3.5 text-xs font-medium text-[#ede4d3] transition-colors hover:border-[#d4a853] hover:text-[#f2d99b] whitespace-nowrap shrink-0"
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          <span>{muted ? 'Đã tắt âm' : 'Âm thanh'}</span>
        </button>
      </div>

      {/* Main Title Lockup over calm left negative space */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-8 sm:px-12">
        <div className="max-w-xl">
          <div className="mb-4 flex items-center gap-3 text-xs tracking-wide text-[#d4a853]">
            <span>Tiên Hiệp Nhập Vai</span>
            <span aria-hidden="true">·</span>
            <span>Thế Giới Mở</span>
            <span aria-hidden="true">·</span>
            <span>Chiến Đấu Theo Lượt</span>
          </div>

          {/* Bespoke SVG decorative crest + title lockup */}
          <div className="mb-5">
            <svg viewBox="0 0 180 18" className="mb-3 h-4 w-44" aria-hidden="true">
              <line x1="0" y1="9" x2="66" y2="9" stroke="#a87f31" strokeWidth="1" />
              <polygon points="78,9 90,2 102,9 90,16" fill="none" stroke="#d4a853" strokeWidth="1.2" />
              <circle cx="90" cy="9" r="2.2" fill="#4fd1b0" />
              <line x1="114" y1="9" x2="180" y2="9" stroke="#a87f31" strokeWidth="1" />
            </svg>
            <h1
              className="font-display text-gold-gradient font-bold leading-[1.08] tracking-tight"
              style={{ fontSize: 'clamp(2.6rem, 6vw, 4.6rem)', textWrap: 'balance' }}
            >
              Nghịch Thiên Tu Tiên
            </h1>
          </div>

          <p className="mb-9 max-w-md text-sm leading-relaxed text-[#c8ba9f] sm:text-base">
            Từ phàm nhân tay trắng bước lên con đường cầu trường sinh. Lĩnh ngộ chín đại cảnh giới,
            ứng phó thiên kiếp, luyện đan lập phái và đối mặt với một tu chân giới tự vận hành theo năm tháng.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            {hasAutoSave ? (
              <button
                type="button"
                onClick={onContinue}
                className="inline-flex h-12 items-center justify-center gap-2.5 rounded-lg bg-[#d4a853] px-7 text-sm font-semibold text-[#0c0b09] transition-colors hover:bg-[#e8c474] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Tiếp tục hành trình</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onNewGame}
                className="inline-flex h-12 items-center justify-center gap-2.5 rounded-lg bg-[#d4a853] px-7 text-sm font-semibold text-[#0c0b09] transition-colors hover:bg-[#e8c474] whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Bắt đầu tu tiên</span>
              </button>
            )}

            {hasAutoSave && (
              <button
                type="button"
                onClick={onNewGame}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-[#a87f31]/50 bg-[#181511]/80 px-5 text-sm font-medium text-[#ede4d3] transition-colors hover:border-[#d4a853] hover:text-[#f2d99b] whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4" />
                <span>Khởi tạo nhân vật mới</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenLoad}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-[#574534] bg-[#13110e]/75 px-5 text-sm font-medium text-[#c8ba9f] transition-colors hover:border-[#a87f31] hover:text-[#ede4d3] whitespace-nowrap shrink-0"
            >
              <FolderOpen className="h-4 w-4" />
              <span>Tải bản lưu</span>
            </button>
          </div>

          {latestMeta && (
            <div className="mt-4 text-xs text-[#9d8e76] font-tabular">
              Lưu gần nhất: {latestMeta.playerName} · Ngày {latestMeta.day}
            </div>
          )}
        </div>
      </main>

      {/* Single flat control-hint line */}
      <footer className="relative z-10 flex items-center justify-between px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-xs text-[#9d8e76] sm:px-12 sm:py-5">
        <span>Enter Bắt đầu · Tự động lưu bằng IndexedDB · Tiếng Việt 100%</span>
        <span className="hidden sm:inline">9 Đại Cảnh Giới · 9 Địa Điểm · NPC Tự Vận Hành</span>
      </footer>
    </div>
  );
};

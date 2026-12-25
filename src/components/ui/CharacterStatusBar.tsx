import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, FastForward, Home, Pause, Play, Save, Swords, Volume2, VolumeX } from 'lucide-react';
import { getFullRealmName } from '../../data/gameData';
import type { CultivationProgressSummary } from '../../engine/cultivationSystem';
import { WORLD_TIME_SPEED_OPTIONS } from '../../engine/worldTime';
import type { WorldTimeSpeed } from '../../types/game';

interface CharacterStatusBarProps {
  playerName: string;
  realmIndex: number;
  stage: number;
  cultivationProgress: CultivationProgressSummary;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  spiritStones: number;
  dateLabel: string;
  dateTooltip?: string;
  worldClockText: string;
  worldTimeRunning: boolean;
  worldTimeSpeed: WorldTimeSpeed;
  worldTimeBlockedMessage?: string | null;
  onToggleWorldTime: () => void;
  onChangeWorldTimeSpeed: (speed: WorldTimeSpeed) => void;
  onAdvanceOneDay?: () => void;
  locationName: string;
  muted: boolean;
  hasMinimizedCombat?: boolean;
  onResumeCombat?: () => void;
  onOpenSave: () => void;
  onToggleMute: () => void;
  onGoHome: () => void;
}

export const CharacterStatusBar: React.FC<CharacterStatusBarProps> = ({
  playerName,
  realmIndex,
  stage,
  cultivationProgress,
  hp,
  maxHp,
  mp,
  maxMp,
  spiritStones,
  dateLabel,
  dateTooltip,
  worldClockText,
  worldTimeRunning,
  worldTimeSpeed,
  worldTimeBlockedMessage = null,
  onToggleWorldTime,
  onChangeWorldTimeSpeed,
  onAdvanceOneDay,
  locationName,
  muted,
  hasMinimizedCombat = false,
  onResumeCombat,
  onOpenSave,
  onToggleMute,
  onGoHome,
}) => {
  const [speedOpen, setSpeedOpen] = useState(false);
  const speedMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!speedOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (speedMenuRef.current && !speedMenuRef.current.contains(e.target as Node)) {
        setSpeedOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSpeedOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [speedOpen]);

  const shortRealm = getFullRealmName(realmIndex, stage).split(' · ')[0];
  const hpPct = Math.max(0, Math.min(100, Math.round((hp / Math.max(1, maxHp)) * 100)));
  const mpPct = Math.max(0, Math.min(100, Math.round((mp / Math.max(1, maxMp)) * 100)));
  const isBlockedForStart = Boolean(worldTimeBlockedMessage) && !worldTimeRunning;

  return (
    <header className="sticky top-0 z-30 border-b border-[#2e3b46]/90 bg-[#12181d]/95 px-3 pt-[max(0.4rem,env(safe-area-inset-top))] pb-1.5 backdrop-blur-sm sm:px-5 lg:px-6">
      {/* Row 1: Brand, Identity, Vitals, Utility Controls */}
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-1.5 sm:gap-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <span className="font-display text-[13px] font-bold text-gold-gradient whitespace-nowrap shrink-0 sm:text-lg">
            Nghịch Thiên Tu Tiên
          </span>

          <div className="hidden min-w-0 items-center gap-2 text-xs text-[#9aa6b2] md:flex font-tabular">
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[140px] font-medium text-[#f4ecdd]">{playerName}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#4fd1b0] whitespace-nowrap">{shortRealm}</span>
            <span aria-hidden="true" className="hidden lg:inline">·</span>
            <span className="hidden truncate max-w-[150px] lg:inline">{locationName}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2.5 font-tabular">
          <div className="hidden items-center gap-3 text-xs lg:flex">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-[#9aa6b2]">HP</span>
              <div className="h-1.5 w-14 overflow-hidden rounded bg-[#0c0f12]">
                <div className="h-full bg-[#c04848]" style={{ width: `${hpPct}%` }} />
              </div>
              <span className="text-[11px] text-[#e5e9ee]">{hp}/{maxHp}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-[#9aa6b2]">MP</span>
              <div className="h-1.5 w-12 overflow-hidden rounded bg-[#0c0f12]">
                <div className="h-full bg-[#2da687]" style={{ width: `${mpPct}%` }} />
              </div>
              <span className="text-[11px] text-[#c3cdd6]">{mp}/{maxMp}</span>
            </div>
          </div>

          <span className="text-[11px] font-medium text-[#f2d99b] sm:text-xs whitespace-nowrap">
            {spiritStones.toLocaleString('vi-VN')} LT
          </span>

          {hasMinimizedCombat && onResumeCombat && (
            <button
              type="button"
              onClick={onResumeCombat}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#c04848]/75 bg-[#36171a] px-2 text-xs font-semibold text-[#f4ecdd] transition-colors hover:bg-[#4a1e22] whitespace-nowrap sm:h-9 sm:px-2.5"
              title="Quay lại trận chiến đang diễn ra"
            >
              <Swords className="h-3.5 w-3.5 text-[#df6464]" />
              <span className="hidden sm:inline">Vào trận</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSave}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#a87f31]/45 bg-[#1b242c] px-2 text-xs font-medium text-[#f2d99b] transition-colors hover:border-[#d4a853] whitespace-nowrap sm:h-9 sm:px-2.5"
            title="Lưu & Tải"
            aria-label="Lưu và tải game"
          >
            <Save className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Lưu / Tải</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3a4a57] bg-[#161e24] text-[#c3cdd6] transition-colors hover:border-[#a87f31] hover:text-[#f4ecdd] sm:h-9 sm:w-9"
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3a4a57] bg-[#161e24] text-[#c3cdd6] transition-colors hover:border-[#a87f31] hover:text-[#f4ecdd] sm:h-9 sm:w-9"
            aria-label="Về màn hình chính"
            title="Về màn hình chính"
          >
            <Home className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Compact mobile identity context line */}
      <div className="mx-auto mt-0.5 flex max-w-[1400px] items-center justify-between gap-2 text-[11px] leading-tight text-[#9aa6b2] md:hidden font-tabular">
        <span className="truncate">
          <span className="font-medium text-[#ede4d3]">{playerName}</span>
          {' · '}
          <span className="text-[#4fd1b0]">{shortRealm}</span>
          {' · '}
          <span>{locationName}</span>
        </span>
        <span className="shrink-0">
          HP {hp}/{maxHp}
        </span>
      </div>

      {/* Row 2: Compact Tu Vi EXP Strip (strictly above World Time bar) */}
      <div
        className="mx-auto mt-1 max-w-[1400px] border-t border-[#24303a]/80 pt-1 font-tabular"
        aria-label="Thanh Tu Vi"
      >
        <div className="flex items-center justify-between gap-2 text-[10px] leading-tight sm:text-[11px]">
          <span className="truncate font-medium text-[#ede4d3]">
            {cultivationProgress.fullRealmName}
          </span>
          <span
            className={`shrink-0 whitespace-nowrap font-semibold ${
              cultivationProgress.isPeakReady || cultivationProgress.isAscensionMax
                ? 'text-[#f2d99b]'
                : 'text-[#4fd1b0]'
            }`}
          >
            {cultivationProgress.isAscensionMax
              ? 'Đăng Tiên Viên Mãn (Tối đa)'
              : cultivationProgress.isPeakReady
                ? 'Đỉnh Phong · Chuẩn bị đột phá'
                : `${cultivationProgress.exp.toLocaleString('vi-VN')} / ${cultivationProgress.expRequired.toLocaleString('vi-VN')} EXP (${cultivationProgress.pct}%)`}
          </span>
        </div>
        {!cultivationProgress.isPeakReady && !cultivationProgress.isAscensionMax && (
          <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-[#0c0f12]">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${cultivationProgress.pct}%`,
                background: 'linear-gradient(90deg, #1e7861 0%, #4fd1b0 100%)',
              }}
            />
          </div>
        )}
      </div>

      {/* Row 3: World Time Control Strip (single row including HH:MM:SS on portrait mobile) */}
      <div className="mx-auto mt-1 flex max-w-[1400px] items-center justify-between gap-1.5 border-t border-[#24303a]/90 pt-1 font-tabular">
        <div className="flex min-w-0 items-center gap-1.5 text-[11px] sm:gap-2 sm:text-xs">
          <span
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap"
            title={worldTimeRunning ? 'Thời gian đang chạy' : 'Thời gian đang dừng'}
            aria-label={worldTimeRunning ? 'Đang chạy' : 'Tạm dừng'}
          >
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                worldTimeRunning
                  ? 'bg-[#4fd1b0] shadow-[0_0_6px_rgba(79,209,176,0.75)]'
                  : 'bg-[#6d7985]'
              }`}
              aria-hidden="true"
            />
            <span
              className={`hidden text-xs font-semibold sm:inline ${
                worldTimeRunning ? 'text-[#5ce2bf]' : 'text-[#9aa6b2]'
              }`}
            >
              {worldTimeRunning ? 'Đang chạy' : 'Tạm dừng'}
            </span>
          </span>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="hidden text-[#566470] sm:inline" aria-hidden="true">·</span>

            <span
              className="whitespace-nowrap font-mono text-[11px] font-medium text-[#ede4d3] sm:text-xs"
              title={dateTooltip ?? dateLabel}
              aria-label={dateTooltip ? `${dateLabel} (${dateTooltip})` : dateLabel}
            >
              {dateLabel}
            </span>

            <span className="hidden text-[#566470] sm:inline" aria-hidden="true">·</span>

            <span
              className="shrink-0 whitespace-nowrap font-mono text-[11px] font-semibold text-[#f2d99b] sm:text-xs"
              aria-label="Giờ trong ngày thế giới"
            >
              {worldClockText}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {/* Speed selector popover */}
          <div className="relative" ref={speedMenuRef}>
            <button
              type="button"
              onClick={() => setSpeedOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={speedOpen}
              aria-label={`Tốc độ thời gian ${worldTimeSpeed}x`}
              title="Chọn tốc độ trôi thời gian"
              className="inline-flex h-7 items-center gap-0.5 rounded-md border border-[#3a4a57] bg-[#161e24] px-1.5 text-[10px] font-semibold text-[#f2d99b] transition-colors hover:border-[#d4a853] whitespace-nowrap sm:h-8 sm:px-2.5 sm:text-xs"
            >
              <span>{worldTimeSpeed}×</span>
              <ChevronDown className="h-3 w-3 text-[#9aa6b2]" />
            </button>

            {speedOpen && (
              <div
                role="listbox"
                aria-label="Tốc độ dòng thời gian"
                className="absolute right-0 top-full z-50 mt-1.5 w-[min(19rem,calc(100vw-1.5rem))] rounded-lg border border-[#3b4a57] bg-[#131a20] p-1.5 shadow-2xl"
              >
                <div className="flex items-center justify-between px-2 py-1 text-[11px] font-medium text-[#9aa6b2]">
                  <span>Tốc độ thời gian thế giới</span>
                  <span className="text-[10px] text-[#7ee3c7]">Tối đa 72×</span>
                </div>
                <div className="max-h-[60dvh] space-y-0.5 overflow-y-auto pr-0.5">
                  {WORLD_TIME_SPEED_OPTIONS.map((opt) => {
                    const active = opt.speed === worldTimeSpeed;
                    return (
                      <button
                        key={opt.speed}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          setSpeedOpen(false);
                          onChangeWorldTimeSpeed(opt.speed);
                        }}
                        className={`flex min-h-[36px] w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                          active
                            ? 'border border-[#a87f31]/70 bg-[#252017] text-[#f4d993]'
                            : 'border border-transparent text-[#d7e0e8] hover:bg-[#1b242c]'
                        }`}
                      >
                        <span className="font-semibold">{opt.label}</span>
                        <span className="text-[11px] text-[#9aa6b2]">{opt.realPerGameDay} / ngày</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleWorldTime}
            disabled={isBlockedForStart}
            title={
              worldTimeBlockedMessage
                ? worldTimeBlockedMessage
                : worldTimeRunning
                  ? 'Tạm dừng thời gian thế giới'
                  : 'Bắt đầu thời gian thế giới'
            }
            aria-label={worldTimeRunning ? 'Tạm dừng thời gian' : 'Bắt đầu thời gian'}
            className={`inline-flex h-7 w-7 items-center justify-center gap-1 rounded-md border text-[10px] font-semibold transition-colors whitespace-nowrap sm:h-8 sm:w-auto sm:px-2.5 sm:text-xs ${
              isBlockedForStart
                ? 'cursor-not-allowed border-[#313d47] bg-[#161c22] text-[#6d7985]'
                : worldTimeRunning
                  ? 'border-[#b38637]/70 bg-[#261f14] text-[#f2d99b] hover:border-[#e0b861]'
                  : 'border-[#2da687]/75 bg-[#122e27] text-[#7bf0cf] hover:bg-[#173d34]'
            }`}
          >
            {worldTimeRunning ? (
              <>
                <Pause className="h-3 w-3 shrink-0" />
                <span className="hidden sm:inline">Dừng</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 shrink-0" />
                <span className="hidden sm:inline">Chạy</span>
              </>
            )}
          </button>

          {onAdvanceOneDay && (
            <button
              type="button"
              onClick={onAdvanceOneDay}
              disabled={isBlockedForStart}
              title={worldTimeBlockedMessage ?? 'Tua nhanh đúng 1 ngày trong game (giữ nguyên tốc độ và trạng thái chạy)'}
              aria-label="Sang ngày mới"
              className={`inline-flex h-7 items-center gap-0.5 rounded-md border px-1.5 text-[10px] font-semibold transition-colors whitespace-nowrap sm:h-8 sm:gap-1 sm:px-2.5 sm:text-xs ${
                isBlockedForStart
                  ? 'cursor-not-allowed border-[#313d47] bg-[#161c22] text-[#6d7985]'
                  : 'border-[#5a6c7d] bg-[#182129] text-[#d7e0e8] hover:border-[#d4a853] hover:text-[#f2d99b]'
              }`}
            >
              <FastForward className="h-3 w-3 shrink-0" />
              <span className="hidden sm:inline">Sang ngày mới</span>
              <span className="sm:hidden">+1d</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

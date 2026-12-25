import React, { useEffect, useMemo } from 'react';
import { Clock, History, X } from 'lucide-react';
import { formatDate, formatFullNumericDate } from '../engine/simulation';
import {
  IMPORTANCE_LABEL,
  WORLD_HISTORY_CATEGORIES,
  getOfflineActivitySummary,
  type WorldHistoryCategory,
} from '../engine/worldHistory';
import type { WorldState } from '../types/game';

interface Props {
  open: boolean;
  world: WorldState;
  fromDay: number;
  toDay: number;
  daysAdvanced: number;
  onClose: () => void;
  onOpenHistory: () => void;
}

export const WorldActivitySummary: React.FC<Props> = ({
  open,
  world,
  fromDay,
  toDay,
  daysAdvanced,
  onClose,
  onOpenHistory,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const summary = useMemo(
    () => getOfflineActivitySummary(world, fromDay, toDay, daysAdvanced, 8),
    [world, fromDay, toDay, daysAdvanced]
  );

  if (!open) return null;

  const categorySummaryLine = (
    Object.entries(summary.categoryCounts) as Array<[Exclude<WorldHistoryCategory, 'all'>, number]>
  )
    .filter(([, count]) => count > 0)
    .map(([catId, count]) => {
      const label = WORLD_HISTORY_CATEGORIES.find((c) => c.id === catId)?.label ?? catId;
      return `${label}: ${count}`;
    })
    .join(' · ');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="world-activity-summary-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[#a87f31]/65 bg-[#12171d] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#3a4a57]/70 px-5 py-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5ce2bf] font-tabular">
              <Clock className="h-3.5 w-3.5" />
              <span>+{summary.elapsedDays.toLocaleString('vi-VN')} ngày thế giới đã trôi qua</span>
            </div>
            <h2
              id="world-activity-summary-title"
              className="mt-1 font-display text-lg font-bold text-[#f2d99b]"
            >
              Tổng Kết Diễn Biến Ngoại Tuyến
            </h2>
            <p className="mt-0.5 text-xs text-[#9aa6b2] font-tabular">
              Từ <span className="font-mono text-[#ede4d3]">{formatFullNumericDate(summary.fromDay)}</span>
              {' → '}
              <span className="font-mono text-[#ede4d3]">{formatFullNumericDate(summary.toDay)}</span>{' '}
              <span className="text-[#72808d]">({formatDate(summary.toDay)})</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tổng kết"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3a4a57] bg-[#161e24] text-[#c3cdd6] hover:border-[#a87f31] hover:text-[#f4ecdd]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-5 py-4">
          {summary.isQuiet ? (
            <div className="rounded-xl border border-[#2c3842] bg-[#0e1318] px-4 py-8 text-center">
              <p className="text-sm text-[#c8ba9f]">
                Trong {summary.elapsedDays.toLocaleString('vi-VN')} ngày vừa qua, ngũ châu tương đối bình yên, chưa ghi nhận biến cố lớn nào.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-xs text-[#9aa6b2]">
                Ghi nhận <strong className="text-[#f4ecdd]">{summary.totalEvents}</strong> biến cố
                {categorySummaryLine ? ` (${categorySummaryLine})` : ''}.
              </div>

              <div className="space-y-2">
                {summary.highlights.map(({ event, category, importance }) => {
                  const catLabel =
                    WORLD_HISTORY_CATEGORIES.find((c) => c.id === category)?.label ?? '';
                  return (
                    <div
                      key={event.id}
                      className="rounded-lg border border-[#2c3842] bg-[#0f1419] p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-tabular">
                        <span className="text-[#9aa6b2]">
                          <span className="font-mono font-semibold text-[#f2d99b]">
                            {formatFullNumericDate(event.startDay)}
                          </span>
                          {' · '}
                          <span>{catLabel}</span>
                        </span>
                        <span
                          className={
                            importance === 'critical'
                              ? 'font-semibold text-[#e67373]'
                              : importance === 'major'
                                ? 'font-semibold text-[#e0b861]'
                                : 'text-[#9aa6b2]'
                          }
                        >
                          {IMPORTANCE_LABEL[importance]}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-semibold text-[#f4ecdd] sm:text-sm">
                        {event.title}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#b8aa91]">{event.summary}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-[#3a4a57]/70 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenHistory();
            }}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#a87f31]/65 bg-[#1b1710] px-4 text-xs font-medium text-[#f2d99b] hover:bg-[#272116] sm:h-9"
          >
            <History className="h-3.5 w-3.5" />
            <span>Xem Lịch sử thế giới</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[#d4a853] px-4 text-xs font-semibold text-[#0c0b09] hover:bg-[#e8c474] sm:h-9"
          >
            Tiếp tục tu hành
          </button>
        </div>
      </div>
    </div>
  );
};

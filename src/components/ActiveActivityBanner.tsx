import React from 'react';
import { Clock, XCircle } from 'lucide-react';
import type { ActiveActivityState } from '../types/game';
import { getActivityRemainingDays } from '../engine/cultivationRebalance';

interface Props {
  activity: ActiveActivityState | null | undefined;
  currentDay: number;
  onCancel: () => void;
}

export const ActiveActivityBanner: React.FC<Props> = ({ activity, currentDay, onCancel }) => {
  if (!activity || activity.status !== 'in_progress') return null;
  const remaining = getActivityRemainingDays(activity, currentDay);
  const elapsed = Math.max(0, Math.min(activity.durationDays, currentDay - activity.startDay));
  const pct = Math.round((elapsed / Math.max(1, activity.durationDays)) * 100);

  return (
    <div className="mb-3 rounded-xl border border-[#2da687]/45 bg-[#10221e] px-3.5 py-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 shrink-0 text-[#5ce2bf]" />
          <div>
            <span className="font-semibold text-[#ede4d3]">{activity.label}</span>
            <span className="ml-2 text-[#9aa6b2]">
              Ngày {activity.startDay} → {activity.endDay} · Còn <strong className="text-[#5ce2bf]">{remaining}</strong> ngày
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 rounded-md border border-[#574534] bg-[#1a1612] px-2.5 py-1 text-[11px] font-medium text-[#e09393] hover:border-[#df6464]"
        >
          <XCircle className="h-3.5 w-3.5" />
          <span>Hủy hoạt động</span>
        </button>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0a1412]">
        <div
          className="h-full rounded-full bg-[#2da687] transition-all"
          style={{ width: `${Math.max(4, pct)}%` }}
        />
      </div>
    </div>
  );
};

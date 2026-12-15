import type { ScheduleEntry } from '../types';

interface ScheduleStripProps {
  schedules: ScheduleEntry[];
  onOpenDrawer: () => void;
}

export function ScheduleStrip({ schedules, onOpenDrawer }: ScheduleStripProps) {
  const pending = schedules.filter((s) => !s.done);
  if (pending.length === 0) return null;

  const first = pending[0];
  const extra = pending.length > 1 ? ` 외 ${pending.length - 1}건` : '';

  return (
    <div className="schedule-strip">
      <span className="schedule-strip-text">
        📅 <strong>{first.whenLabel}</strong> · {first.title}
        {extra}
      </span>
      <button
        type="button"
        id="btn-strip-open-drawer"
        className="schedule-strip-link"
        onClick={onOpenDrawer}
      >
        일정 보기 →
      </button>
    </div>
  );
}

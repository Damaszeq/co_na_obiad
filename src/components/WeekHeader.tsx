import { formatWeekRange } from '../lib/dateUtils';

type WeekHeaderProps = {
  weekStart: Date;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onGoToday: () => void;
};

export function WeekHeader({
  weekStart,
  onPrevWeek,
  onNextWeek,
  onGoToday,
}: WeekHeaderProps) {
  return (
    <header className="week-header">
      <div className="week-header__top">
        <h1 className="week-header__title">Co na obiad</h1>
        <button
          type="button"
          className="btn-today"
          onClick={onGoToday}
        >
          Dziś
        </button>
      </div>

      <div className="week-nav">
        <button
          type="button"
          className="btn-nav"
          onClick={onPrevWeek}
          aria-label="Poprzedni tydzień"
        >
          ←
        </button>
        <span className="week-nav__range">{formatWeekRange(weekStart)}</span>
        <button
          type="button"
          className="btn-nav"
          onClick={onNextWeek}
          aria-label="Następny tydzień"
        >
          →
        </button>
      </div>
    </header>
  );
}
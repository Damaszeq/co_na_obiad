import { formatDayLabel } from '../lib/dateUtils';
import type { Meal } from '../types/meal';

type DayCardProps = {
  date: string;
  meal: Meal | undefined;
  onSelectMeal: (meal: Meal) => void;
  onAddMeal: (date: string) => void;
};

export function DayCard({ date, meal, onSelectMeal, onAddMeal }: DayCardProps) {
  const { badge, label, isToday } = formatDayLabel(date);

  return (
    <article className={`day-card ${isToday ? 'day-card--today' : ''}`}>
      <div className="day-card__top">
        <div className="day-card__date-group">
          <span className="day-card__date">{label}</span>
          {badge && (
            <span className={`day-badge ${isToday ? 'day-badge--today' : ''}`}>
              {badge}
            </span>
          )}
        </div>

        {meal && (
          <span className="day-card__time">{meal.approx_time}</span>
        )}
      </div>

      {meal ? (
        <button
          type="button"
          className="day-card__meal-btn"
          onClick={() => onSelectMeal(meal)}
        >
          <h2 className="day-card__title">{meal.title}</h2>
          {meal.details && (
            <p className="day-card__details">{meal.details}</p>
          )}
        </button>
      ) : (
        <button
          type="button"
          className="day-card__add-btn"
          onClick={() => onAddMeal(date)}
        >
          + Dodaj obiad
        </button>
      )}
    </article>
  );
}
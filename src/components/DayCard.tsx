import { formatDayLabel } from '../lib/dateUtils';
import type { Meal, MealOptOut } from '../types/meal';

type DayCardProps = {
  date: string;
  meal: Meal | undefined;
  photoUrl?: string | null;
  optOuts?: MealOptOut[];
  isOptedOutByMe?: boolean;
  isOptOutBusy?: boolean;
  onToggleOptOut: (date: string) => void;
  onSelectMeal: (meal: Meal) => void;
  onAddMeal: (date: string) => void;
};

function parseMealDetails(details: string): { sides: string[]; note: string } {
  const sides: string[] = [];
  const noteLines: string[] = [];

  for (const rawLine of details.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;

    if (/^dodatki\s*:/i.test(line)) {
      const rawSides = line.replace(/^dodatki\s*:/i, '').trim();
      const parsed = rawSides
        .split(/[\/,]/)
        .map((s) => s.trim())
        .filter(Boolean);
      sides.push(...parsed);
    } else if (/^uwagi\s*:/i.test(line)) {
      noteLines.push(line.replace(/^uwagi\s*:/i, '').trim());
    } else {
      noteLines.push(line);
    }
  }

  return { sides, note: noteLines.join('\n') };
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function DayCard({
  date,
  meal,
  photoUrl,
  optOuts = [],
  isOptedOutByMe = false,
  isOptOutBusy = false,
  onToggleOptOut,
  onSelectMeal,
  onAddMeal,
}: DayCardProps) {
  const { badge, label, isToday } = formatDayLabel(date);
  const isPast = date < getTodayIso();
  const parsed = meal?.details ? parseMealDetails(meal.details) : null;
  const showThumb = Boolean(meal && photoUrl);

  return (
    <article
      id={isToday ? 'today-card' : undefined}
      className={`day-card ${isToday ? 'day-card--today' : ''} ${
        isPast ? 'day-card--past' : ''
      }`}
    >
      <div className="day-card__top">
        <div className="day-card__date-group">
          <span className="day-card__date">{label}</span>
          {badge && (
            <span className={`day-badge ${isToday ? 'day-badge--today' : ''}`}>
              {badge}
            </span>
          )}
        </div>

        {meal && <span className="day-card__time">{meal.approx_time}</span>}
      </div>

      {meal ? (
        <div className="day-card__meal-row">
          <button
            type="button"
            className="day-card__meal-btn"
            onClick={() => onSelectMeal(meal)}
          >
            <div className="day-card__body">
              {showThumb && photoUrl && (
                <img
                  src={photoUrl}
                  alt={meal.title}
                  className="day-card__thumb"
                  loading="lazy"
                />
              )}

              <div className="day-card__content">
                <h2 className="day-card__title">{meal.title}</h2>

                {parsed && parsed.sides.length > 0 && (
                  <div className="day-card__sides">
                    {parsed.sides.map((side) => (
                      <span key={side} className="side-pill">
                        {side}
                      </span>
                    ))}
                  </div>
                )}

                {parsed?.note && (
                  <p className="day-card__details">{parsed.note}</p>
                )}

                {optOuts.length > 0 && (
                  <div className="day-card__optouts">
                    {optOuts.map((item) => (
                      <span key={item.id} className="optout-pill">
                        Nie je: {item.member_name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </button>

          {!isPast && (
            <button
              type="button"
              className={`optout-btn ${isOptedOutByMe ? 'optout-btn--active' : ''}`}
              disabled={isOptOutBusy}
              onClick={() => onToggleOptOut(date)}
              aria-pressed={isOptedOutByMe}
              aria-label={isOptedOutByMe ? 'Cofnij „Nie jem”' : 'Zaznacz „Nie jem”'}
              title={isOptedOutByMe ? 'Kliknij, aby cofnąć' : 'Nie jem dzisiaj'}
            >
              <span className="optout-btn__icon" aria-hidden="true">!</span>
              <span className="optout-btn__label">Nie jem</span>
            </button>
          )}
        </div>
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
import { useState } from 'react';
import { formatDayLabel } from '../lib/dateUtils';
import type { Meal } from '../types/meal';

type MealDetailsSheetProps = {
  meal: Meal;
  onClose: () => void;
  onEdit: (meal: Meal) => void;
  onDelete: (mealId: string) => void;
};

function formatUpdatedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);

  const formatted = new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);

  if (diffMin < 1) return `przed chwilą (${formatted})`;
  if (diffMin < 60) return `${diffMin} min temu (${formatted})`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} godz. temu (${formatted})`;

  return formatted;
}

export function MealDetailsSheet({
  meal,
  onClose,
  onEdit,
  onDelete,
}: MealDetailsSheetProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { label, badge } = formatDayLabel(meal.date);
  const updatedText = formatUpdatedAt(meal.updated_at);

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Szczegóły obiadu: ${meal.title}`}
      onClick={onClose}
    >
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet__handle" aria-hidden="true" />

        <div className="sheet__header">
          <div className="day-card__date-group">
            <span className="day-card__date">{label}</span>
            {badge && <span className="day-badge">{badge}</span>}
          </div>
          <button
            type="button"
            className="sheet__close"
            onClick={onClose}
            aria-label="Zamknij"
          >
            ✕
          </button>
        </div>

        <h2 className="sheet__title">{meal.title}</h2>
        <p className="sheet__time">Orientacyjna godzina: {meal.approx_time}</p>

        {meal.details && (
          <div className="sheet__details">
            <p>{meal.details}</p>
          </div>
        )}

        {(meal.updated_by || updatedText) && (
          <p className="sheet__meta">
            Ostatnia zmiana
            {meal.updated_by ? ` (${meal.updated_by})` : ''}
            {updatedText ? `: ${updatedText}` : ''}
          </p>
        )}

        <div className="sheet__actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => onEdit(meal)}
          >
            Edytuj
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              className="btn-danger-outline"
              onClick={() => setConfirmDelete(true)}
            >
              Usuń
            </button>
          ) : (
            <button
              type="button"
              className="btn-danger"
              onClick={() => onDelete(meal.id)}
            >
              Potwierdź usunięcie
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
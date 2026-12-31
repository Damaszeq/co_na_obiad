import { useEffect, useState } from 'react';
import { formatDayLabel } from '../lib/dateUtils';
import type { Meal } from '../types/meal';

type MealDetailsSheetProps = {
  meal: Meal;
  photoUrl?: string | null;
  photoSourceLabel?: 'własne' | 'z presetu' | null;
  onClose: () => void;
  onEdit: (meal: Meal) => void;
  onDelete: (meal: Meal) => void;
};

export function MealDetailsSheet({
  meal,
  photoUrl,
  photoSourceLabel,
  onClose,
  onEdit,
  onDelete,
}: MealDetailsSheetProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { label, badge } = formatDayLabel(meal.date);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div className="sheet sheet--form" onClick={(e) => e.stopPropagation()}>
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

        {photoUrl && (
          <div className="sheet__photo-wrap">
            <img
              src={photoUrl}
              alt={meal.title}
              className="sheet__photo"
            />
            {photoSourceLabel && (
              <span className="sheet__photo-badge">
                Zdjęcie {photoSourceLabel}
              </span>
            )}
          </div>
        )}

        <h2 className="sheet__title">{meal.title}</h2>
        <p className="sheet__time">Orientacyjna godzina: {meal.approx_time}</p>

        {meal.details && <div className="sheet__details">{meal.details}</div>}

        <p className="sheet__meta">
          {meal.updated_by ? `Ostatnia zmiana: ${meal.updated_by}` : 'Brak autora'}
          {meal.updated_at
            ? ` · ${new Date(meal.updated_at).toLocaleString('pl-PL', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
              })}`
            : ''}
        </p>

        {confirmDelete ? (
          <div className="sheet__actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setConfirmDelete(false)}
            >
              Zostaw
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={() => onDelete(meal)}
            >
              Potwierdź usunięcie
            </button>
          </div>
        ) : (
          <div className="sheet__actions">
            <button
              type="button"
              className="btn-danger-outline"
              onClick={() => setConfirmDelete(true)}
            >
              Usuń
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => onEdit(meal)}
            >
              Edytuj
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
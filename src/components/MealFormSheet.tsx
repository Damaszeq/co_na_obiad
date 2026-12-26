import { useEffect, useMemo, useState } from 'react';
import { formatDayLabel } from '../lib/dateUtils';
import { buildMealDetails, FALLBACK_SIDES } from '../lib/mealDetails';
import type { Meal, MealDraft, MealPreset } from '../types/meal';

type MealFormSheetProps = {
  date: string;
  presets: MealPreset[];
  initialMeal?: Meal | null;
  defaultAuthor?: string;
  onClose: () => void;
  onSave: (draft: MealDraft, existingId?: string) => void;
};

const QUICK_TIMES = ['ok. 14:30', 'ok. 15:00', '15:30–16:00', 'ok. 17:00'];
const LAST_AUTHOR_KEY = 'co-na-obiad:last-author';

function parseInitialDetails(details: string): {
  sides: string[];
  note: string;
} {
  const sides: string[] = [];
  const noteLines: string[] = [];

  for (const rawLine of details.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('Dodatki:')) {
      const parsed = line
        .replace('Dodatki:', '')
        .split('/')
        .map((s) => s.trim())
        .filter(Boolean);
      sides.push(...parsed);
    } else if (line.startsWith('Uwagi:')) {
      noteLines.push(line.replace('Uwagi:', '').trim());
    } else {
      noteLines.push(line);
    }
  }

  return { sides, note: noteLines.join('\n') };
}

function parseSidesInput(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function MealFormSheet({
  date,
  presets,
  initialMeal,
  defaultAuthor = '',
  onClose,
  onSave,
}: MealFormSheetProps) {
  const parsed = useMemo(
    () => (initialMeal ? parseInitialDetails(initialMeal.details) : { sides: [], note: '' }),
    [initialMeal]
  );

  const [query, setQuery] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(() => {
    if (!initialMeal) return presets[0]?.id ?? '';
    return presets.find((p) => p.title === initialMeal.title)?.id ?? '__custom__';
  });
  const [customTitle, setCustomTitle] = useState(() => {
    if (!initialMeal) return '';
    const matchesPreset = presets.some((p) => p.title === initialMeal.title);
    return matchesPreset ? '' : initialMeal.title;
  });
  const [approxTime, setApproxTime] = useState(initialMeal?.approx_time ?? 'ok. 15:00');
  const [selectedSides, setSelectedSides] = useState<string[]>(parsed.sides);
  const [customSide, setCustomSide] = useState('');
  const [note, setNote] = useState(parsed.note);
  const [updatedBy, setUpdatedBy] = useState(() => {
    if (defaultAuthor) return defaultAuthor;
    if (initialMeal?.updated_by) return initialMeal.updated_by;
    try {
      return localStorage.getItem(LAST_AUTHOR_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const filteredPresets = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return presets;
    return presets.filter((p) => p.title.toLowerCase().includes(q));
  }, [presets, query]);

  const activePreset = presets.find((p) => p.id === selectedPresetId);
  const isCustomDish = selectedPresetId === '__custom__';
  const availableSides = isCustomDish
    ? [...FALLBACK_SIDES]
    : activePreset?.optional_sides ?? [];

  const { label, badge } = formatDayLabel(date);

  const handleSelectPreset = (preset: MealPreset) => {
    setSelectedPresetId(preset.id);
    setCustomTitle('');
    setSelectedSides([]);
    setCustomSide('');
    setError(null);
  };

  const toggleSide = (side: string) => {
    setSelectedSides((prev) =>
      prev.includes(side) ? prev.filter((s) => s !== side) : [...prev, side]
    );
    setError(null);
  };

  const addCustomSides = (raw: string) => {
    const parts = parseSidesInput(raw);
    if (parts.length === 0) return;

    setSelectedSides((prev) => Array.from(new Set([...prev, ...parts])));
    setCustomSide('');
    setError(null);
  };

  const removeSide = (side: string) => {
    setSelectedSides((prev) => prev.filter((s) => s !== side));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const finalTitle = (isCustomDish ? customTitle : activePreset?.title ?? '').trim();
    if (!finalTitle) {
      setError('Wybierz danie z listy albo wpisz własną nazwę.');
      return;
    }

    const pendingSides = parseSidesInput(customSide);
    const mergedSides = Array.from(new Set([...selectedSides, ...pendingSides]));

    const built = buildMealDetails({
      availableSides,
      selectedSides: mergedSides,
      note,
    });

    if (!built.ok) {
      setError(built.error);
      return;
    }

    const author = updatedBy.trim();
    if (author) {
      try {
        localStorage.setItem(LAST_AUTHOR_KEY, author);
      } catch {
        // Ignore storage errors
      }
    }

    onSave(
      {
        date,
        approx_time: approxTime.trim() || 'ok. 15:00',
        title: finalTitle,
        details: built.details,
        updated_by: author,
      },
      initialMeal?.id
    );
  };

  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <form
        className="sheet sheet--form"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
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

        <h2 className="sheet__title">
          {initialMeal ? 'Edytuj obiad' : 'Zaplanuj obiad'}
        </h2>

        <label className="field">
          <span className="field__label">Szukaj dania</span>
          <input
            type="search"
            className="input"
            placeholder="np. gulasz, kotlety, pomidorowa..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>

        <div className="preset-list" role="listbox" aria-label="Lista dań">
          {filteredPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`chip ${selectedPresetId === preset.id ? 'chip--active' : ''}`}
              onClick={() => handleSelectPreset(preset)}
            >
              {preset.title}
            </button>
          ))}
          <button
            type="button"
            className={`chip ${isCustomDish ? 'chip--active' : ''}`}
            onClick={() => {
              setSelectedPresetId('__custom__');
              setSelectedSides([]);
              setCustomSide('');
              setError(null);
            }}
          >
            + Inne danie
          </button>
        </div>

        {isCustomDish && (
          <label className="field">
            <span className="field__label">Własna nazwa dania</span>
            <input
              type="text"
              className="input"
              placeholder="np. Leczo"
              value={customTitle}
              onChange={(e) => {
                setCustomTitle(e.target.value);
                setError(null);
              }}
            />
          </label>
        )}

        <div className="field">
          <span className="field__label">Orientacyjna godzina</span>
          <div className="preset-list">
            {QUICK_TIMES.map((time) => (
              <button
                key={time}
                type="button"
                className={`chip ${approxTime === time ? 'chip--active' : ''}`}
                onClick={() => setApproxTime(time)}
              >
                {time}
              </button>
            ))}
          </div>
          <input
            type="text"
            className="input"
            value={approxTime}
            onChange={(e) => setApproxTime(e.target.value)}
          />
        </div>

        {availableSides.length > 0 && (
          <div className="field">
            <span className="field__label">Dodatki do wyboru (wymagane)</span>
            <div className="preset-list">
              {availableSides.map((side) => {
                const active = selectedSides.includes(side);
                return (
                  <button
                    key={side}
                    type="button"
                    className={`chip ${active ? 'chip--active' : ''}`}
                    onClick={() => toggleSide(side)}
                  >
                    {side}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="field">
          <span className="field__label">Inny dodatek (opcjonalnie)</span>
          <div className="inline-input-row">
            <input
              type="text"
              className="input"
              placeholder="np. kopytka, mizeria"
              value={customSide}
              onChange={(e) => {
                setCustomSide(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomSides(customSide);
                }
              }}
            />
            <button
              type="button"
              className="btn-secondary inline-input-row__btn"
              onClick={() => addCustomSides(customSide)}
            >
              Dodaj
            </button>
          </div>
        </div>

        {selectedSides.length > 0 && (
          <div className="field">
            <span className="field__label">
              Wybrane dodatki ({selectedSides.length}) — kliknij × aby usunąć
            </span>
            <div className="preset-list">
              {selectedSides.map((side) => (
                <button
                  key={side}
                  type="button"
                  className="chip chip--active"
                  onClick={() => removeSide(side)}
                  aria-label={`Usuń dodatek ${side}`}
                >
                  {side} ×
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="field">
          <span className="field__label">Uwagi (opcjonalnie)</span>
          <textarea
            className="input textarea"
            rows={2}
            placeholder="np. łagodny sos, bez ostrej papryki"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field__label">Kto wpisuje (opcjonalnie)</span>
          <input
            type="text"
            className="input"
            placeholder="np. Tomasz, Paulina"
            value={updatedBy}
            onChange={(e) => setUpdatedBy(e.target.value)}
          />
        </label>

        {error && <p className="form-error">{error}</p>}

        <div className="sheet__actions">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Anuluj
          </button>
          <button type="submit" className="btn-primary">
            Zapisz
          </button>
        </div>
      </form>
    </div>
  );
}
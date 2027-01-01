import { useEffect, useMemo, useRef, useState } from 'react';
import { formatDayLabel } from '../lib/dateUtils';
import { buildMealDetails, FALLBACK_SIDES } from '../lib/mealDetails';
import {
  deleteMealPhotos,
  getMealPhotoUrl,
  uploadMealPhoto,
} from '../lib/mealPhotosApi';
import { setMealPresetPhoto } from '../lib/mealsApi';
import type { Meal, MealDraft, MealPreset } from '../types/meal';

type MealFormSheetProps = {
  date: string;
  presets: MealPreset[];
  initialMeal?: Meal | null;
  defaultAuthor?: string;
  onClose: () => void;
  onSave: (draft: MealDraft, existingId?: string) => void;
  onPresetUpdated?: (preset: MealPreset) => void;
};

const QUICK_TIMES = ['ok. 13:00', 'ok. 14:00', 'ok. 14:30','ok. 15:00', 'ok 16:00', 'ok. 17:00'];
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
  onPresetUpdated,
}: MealFormSheetProps) {
  const parsed = useMemo(
    () => (initialMeal ? parseInitialDetails(initialMeal.details) : { sides: [], note: '' }),
    [initialMeal]
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  // Stan zdjęć
  const originalMealPhotoPath = initialMeal?.photo_path ?? null;
  const [mealPhotoPath, setMealPhotoPath] = useState<string | null>(
    originalMealPhotoPath
  );
  const [usePresetPhoto, setUsePresetPhoto] = useState<boolean>(
    initialMeal?.use_preset_photo ?? true
  );
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(null);
  const [uploadedPathsThisSession, setUploadedPathsThisSession] = useState<string[]>(
    []
  );
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    };
  }, [pendingPreviewUrl]);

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

  const presetPhotoUrl = usePresetPhoto
    ? getMealPhotoUrl(activePreset?.photo_path)
    : null;
  const customPhotoUrl = getMealPhotoUrl(mealPhotoPath);
  const activePreviewUrl = pendingPreviewUrl ?? customPhotoUrl ?? presetPhotoUrl;
  const activePhotoSource = pendingPreviewUrl
    ? isCustomDish
      ? 'własne'
      : 'z presetu (po zapisie)'
    : customPhotoUrl
      ? 'własne'
      : presetPhotoUrl
        ? 'z presetu'
        : null;

  const { label, badge } = formatDayLabel(date);

  const handleSelectPreset = (preset: MealPreset) => {
    setSelectedPresetId(preset.id);
    setCustomTitle('');
    setSelectedSides([]);
    setCustomSide('');
    if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    setPendingFile(null);
    setPendingPreviewUrl(null);
    setMealPhotoPath(null);
    setUsePresetPhoto(true);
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    setPendingFile(file);
    setPendingPreviewUrl(URL.createObjectURL(file));
    setUsePresetPhoto(!isCustomDish);
    setError(null);
  };

  const handleRevertToPreset = () => {
    if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    setPendingFile(null);
    setPendingPreviewUrl(null);
    setMealPhotoPath(null);
    setUsePresetPhoto(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setError(null);
  };

  const handleRemovePhoto = () => {
    if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    setPendingFile(null);
    setPendingPreviewUrl(null);
    setMealPhotoPath(null);
    setUsePresetPhoto(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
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

    const saveAsPresetDefault = Boolean(activePreset && !isCustomDish);
    let finalPhotoPath = mealPhotoPath;
    let finalUsePresetPhoto = usePresetPhoto;

    if (pendingFile) {
      setIsUploadingPhoto(true);
      setError(null);
      try {
        if (saveAsPresetDefault && activePreset) {
          const uploadedPresetPath = await uploadMealPhoto(
            'presets',
            activePreset.id,
            pendingFile
          );
          setUploadedPathsThisSession((prev) => [...prev, uploadedPresetPath]);

          const updatedPreset = await setMealPresetPhoto(
            activePreset.id,
            uploadedPresetPath,
            activePreset.photo_path
          );
          onPresetUpdated?.(updatedPreset);

          finalPhotoPath = null;
          finalUsePresetPhoto = true;
        } else {
          const uploadedPath = await uploadMealPhoto('meals', date, pendingFile);
          finalPhotoPath = uploadedPath;
          finalUsePresetPhoto = false;
          setUploadedPathsThisSession((prev) => [...prev, uploadedPath]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Nie udało się wysłać zdjęcia.');
        setIsUploadingPhoto(false);
        return;
      } finally {
        setIsUploadingPhoto(false);
      }
    }

    const author = updatedBy.trim();
    if (author) {
      try {
        localStorage.setItem(LAST_AUTHOR_KEY, author);
      } catch {
        // Ignore storage errors
      }
    }

    const presetPhotoPaths = new Set(
      presets.map((p) => p.photo_path?.trim()).filter(Boolean)
    );
    const stalePaths = [
      originalMealPhotoPath,
      ...uploadedPathsThisSession,
    ].filter(
      (p): p is string =>
        typeof p === 'string' && p !== finalPhotoPath && !presetPhotoPaths.has(p)
    );

    if (stalePaths.length > 0) {
      void deleteMealPhotos(stalePaths).catch(() => {});
    }

    onSave(
      {
        date,
        approx_time: approxTime.trim() || 'ok. 15:00',
        title: finalTitle,
        details: built.details,
        updated_by: author,
        photo_path: finalPhotoPath,
        use_preset_photo: finalPhotoPath ? false : finalUsePresetPhoto,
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

        <div className="field">
          <span className="field__label">
            {isCustomDish ? 'Zdjęcie obiadu' : 'Zdjęcie dania (zapisuje się w presecie)'}
          </span>
          {activePreviewUrl && (
            <div className="form-photo-preview">
              <img
                src={activePreviewUrl}
                alt="Podgląd zdjęcia obiadu"
                className="form-photo-preview__img"
              />
              <div className="form-photo-preview__meta">
                {activePhotoSource && (
                  <span className="sheet__photo-badge">Zdjęcie {activePhotoSource}</span>
                )}
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFileChange}
          />

          <div className="photo-actions">
            <button
              type="button"
              className="btn-secondary"
              disabled={isUploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
            >
              {isUploadingPhoto
                ? 'Wysyłanie...'
                : activePreviewUrl
                  ? 'Podmień zdjęcie'
                  : 'Dodaj zdjęcie'}
            </button>

            {activePreset?.photo_path && !usePresetPhoto && (
              <button
                type="button"
                className="btn-secondary"
                disabled={isUploadingPhoto}
                onClick={handleRevertToPreset}
              >
                Wróć do presetu
              </button>
            )}

            {activePreviewUrl && (
              <button
                type="button"
                className="btn-danger-outline"
                disabled={isUploadingPhoto}
                onClick={handleRemovePhoto}
              >
                Usuń zdjęcie
              </button>
            )}
          </div>
        </div>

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
          <button
            type="submit"
            className="btn-primary"
            disabled={isUploadingPhoto}
          >
            Zapisz
          </button>
        </div>
      </form>
    </div>
  );
}
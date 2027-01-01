import { useCallback, useEffect, useMemo, useState } from 'react';
import { DayCard } from './components/DayCard';
import { MealDetailsSheet } from './components/MealDetailsSheet';
import { MealFormSheet } from './components/MealFormSheet';
import { MemberPickerSheet } from './components/MemberPickerSheet';
import { StatsView } from './components/StatsView';
import { WeekHeader, type AppTab } from './components/WeekHeader';
import { useMealsResync } from './hooks/useMealResync';
import { useMealsRealtime } from './hooks/useMealsRealtime';
import { useMemberName } from './hooks/useMemberName';
import { addDays, getWeekDates, getWeekStart } from './lib/dateUtils';
import {
  fetchOptOutsForRange,
  toggleMealOptOut,
} from './lib/mealOptOutsApi';
import { getMealPhotoUrl } from './lib/mealPhotosApi';
import {
  createMeal,
  deleteMeal,
  fetchMealPresets,
  fetchMealsForRange,
  updateMeal,
} from './lib/mealsApi';
import { supabase } from './lib/supabase';
import type { Meal, MealDraft, MealOptOut, MealPreset } from './types/meal';

type FormState = {
  date: string;
  initialMeal?: Meal | null;
};

function resolveMealPhoto(
  meal: Meal,
  presetByTitle: Map<string, MealPreset>
): { url: string | null; source: 'własne' | 'z presetu' | null } {
  const ownPath = meal.photo_path?.trim();
  if (ownPath) {
    return { url: getMealPhotoUrl(ownPath), source: 'własne' };
  }

  const usePreset = meal.use_preset_photo ?? true;
  if (usePreset) {
    const presetPath = presetByTitle.get(meal.title)?.photo_path?.trim();
    if (presetPath) {
      return { url: getMealPhotoUrl(presetPath), source: 'z presetu' };
    }
  }

  return { url: null, source: null };
}

function App() {
  const { member, setMember } = useMemberName();
  const [activeTab, setActiveTab] = useState<AppTab>('week');
  const [isMemberSheetOpen, setIsMemberSheetOpen] = useState(false);

  const [weekStart, setWeekStart] = useState<Date>(() => getWeekStart(new Date()));
  const [presets, setPresets] = useState<MealPreset[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [formState, setFormState] = useState<FormState | null>(null);

  const [isLoadingPresets, setIsLoadingPresets] = useState(true);
  const [isLoadingMeals, setIsLoadingMeals] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [optOuts, setOptOuts] = useState<MealOptOut[]>([]);
  const [pendingOptOutDate, setPendingOptOutDate] = useState<string | null>(null);
  const [togglingOptOutDate, setTogglingOptOutDate] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const weekDates = useMemo(() => getWeekDates(weekStart), [weekStart]);
  const fromIso = weekDates[0];
  const toIso = weekDates[weekDates.length - 1];

  const optOutsByDate = useMemo(() => {
    const map = new Map<string, MealOptOut[]>();
    for (const item of optOuts) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    }
    return map;
  }, [optOuts]);

  const mealsByDate = useMemo(() => {
    const map = new Map<string, Meal>();
    for (const meal of meals) {
      map.set(meal.date, meal);
    }
    return map;
  }, [meals]);

  const presetByTitle = useMemo(() => {
    const map = new Map<string, MealPreset>();
    for (const preset of presets) {
      map.set(preset.title, preset);
    }
    return map;
  }, [presets]);

  const presetPhotoPaths = useMemo(
    () =>
      presets
        .map((p) => p.photo_path?.trim())
        .filter((p): p is string => Boolean(p)),
    [presets]
  );

  const loadMeals = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = options?.silent ?? false;
      if (silent) {
        setIsSyncing(true);
      } else {
        setIsLoadingMeals(true);
      }
      setError(null);
      try {
        const data = await fetchMealsForRange(fromIso, toIso);
        setMeals(data);
        setLastSyncedAt(new Date());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Nie udało się pobrać obiadów.');
      } finally {
        if (silent) {
          setIsSyncing(false);
        } else {
          setIsLoadingMeals(false);
        }
      }
    },
    [fromIso, toIso]
  );

  const loadOptOuts = useCallback(async () => {
    try {
      const data = await fetchOptOutsForRange(fromIso, toIso);
      setOptOuts(data);
    } catch {
      // Cichy fallback, żeby nie blokować widoku obiadów
    }
  }, [fromIso, toIso]);

  const refreshPresets = useCallback(async () => {
    try {
      const data = await fetchMealPresets();
      setPresets(data);
    } catch {
      // Cichy refresh presetów w tle
    }
  }, []);

  const handlePresetUpdated = useCallback((updatedPreset: MealPreset) => {
    setPresets((prev) =>
      prev.map((p) => (p.id === updatedPreset.id ? updatedPreset : p))
    );
  }, []);

  useEffect(() => {
    const updateOnlineStatus = () => setIsOffline(!navigator.onLine);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoadingPresets(true);

    fetchMealPresets()
      .then((data) => {
        if (!active) return;
        setPresets(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Nie udało się pobrać listy dań.');
      })
      .finally(() => {
        if (active) setIsLoadingPresets(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    void loadMeals();
  }, [loadMeals]);

  useEffect(() => {
    void loadOptOuts();
  }, [loadOptOuts]);

  useEffect(() => {
    const channel = supabase
      .channel(`meal-opt-outs-${fromIso}-${toIso}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'meal_opt_outs' },
        () => {
          void loadOptOuts();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fromIso, toIso, loadOptOuts]);

  useEffect(() => {
    if (activeTab !== 'week' || isLoadingMeals) return;

    const todayEl = document.getElementById('today-card');
    if (!todayEl) return;

    const timer = window.setTimeout(() => {
      todayEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);

    return () => window.clearTimeout(timer);
  }, [activeTab, isLoadingMeals, weekStart]);

  useMealsResync({
    onResync: () => {
      void loadMeals({ silent: true });
      void loadOptOuts();
      void refreshPresets();
    },
  });

  const handleRealtimeInsert = useCallback((nextMeal: Meal) => {
    setMeals((prev) => {
      const filtered = prev.filter((m) => m.id !== nextMeal.id && m.date !== nextMeal.date);
      return [...filtered, nextMeal];
    });
    setLastSyncedAt(new Date());
  }, []);

  const handleRealtimeUpdate = useCallback((nextMeal: Meal) => {
    setMeals((prev) => {
      const exists = prev.some((m) => m.id === nextMeal.id);
      if (!exists) return [...prev, nextMeal];
      return prev.map((m) => (m.id === nextMeal.id ? nextMeal : m));
    });
    setSelectedMeal((prev) => (prev?.id === nextMeal.id ? nextMeal : prev));
    setLastSyncedAt(new Date());
  }, []);

  const handleRealtimeDelete = useCallback((deletedId: string) => {
    setMeals((prev) => prev.filter((m) => m.id !== deletedId));
    setSelectedMeal((prev) => (prev?.id === deletedId ? null : prev));
    setLastSyncedAt(new Date());
  }, []);

  useMealsRealtime({
    fromIso,
    toIso,
    onMealInsert: handleRealtimeInsert,
    onMealUpdate: handleRealtimeUpdate,
    onMealDelete: handleRealtimeDelete,
    onPresetsChange: refreshPresets,
  });

  const performToggleOptOut = useCallback(
    async (date: string, activeMember: string) => {
      if (togglingOptOutDate) return;
      const currentlyOptedOut = (optOutsByDate.get(date) ?? []).some(
        (item) => item.member_name === activeMember
      );

      setTogglingOptOutDate(date);
      setError(null);

      try {
        await toggleMealOptOut(date, activeMember, currentlyOptedOut);
        await loadOptOuts();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Nie udało się zapisać statusu „Nie jem”.'
        );
      } finally {
        setTogglingOptOutDate(null);
      }
    },
    [loadOptOuts, optOutsByDate, togglingOptOutDate]
  );

  const handleToggleOptOut = useCallback(
    (date: string) => {
      if (!member) {
        setPendingOptOutDate(date);
        setIsMemberSheetOpen(true);
        return;
      }

      void performToggleOptOut(date, member);
    },
    [member, performToggleOptOut]
  );

  const handleSaveMeal = async (draft: MealDraft, existingId?: string) => {
    if (isSaving) return;
    setIsSaving(true);
    setError(null);

    try {
      if (existingId) {
        const updated = await updateMeal(existingId, draft);
        setMeals((prev) => prev.map((m) => (m.id === existingId ? updated : m)));
        setSelectedMeal((prev) => (prev?.id === existingId ? updated : prev));
      } else {
        const created = await createMeal(draft);
        setMeals((prev) => {
          const withoutSameDate = prev.filter((m) => m.date !== created.date);
          return [...withoutSameDate, created];
        });
      }
      setLastSyncedAt(new Date());
      setFormState(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nie udało się zapisać obiadu.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteMeal = async (meal: Meal) => {
    if (isSaving) return;
    setIsSaving(true);
    setError(null);

    try {
      await deleteMeal(meal.id, {
        photoPath: meal.photo_path,
        presetPhotoPaths,
      });
      setMeals((prev) => prev.filter((m) => m.id !== meal.id));
      setSelectedMeal((prev) => (prev?.id === meal.id ? null : prev));
      setLastSyncedAt(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nie udało się usunąć obiadu.');
    } finally {
      setIsSaving(false);
    }
  };

  const selectedMealPhoto = selectedMeal
    ? resolveMealPhoto(selectedMeal, presetByTitle)
    : null;

  return (
    <main>
      <WeekHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        weekStart={weekStart}
        member={member}
        onPrevWeek={() => setWeekStart((prev) => addDays(prev, -7))}
        onNextWeek={() => setWeekStart((prev) => addDays(prev, 7))}
        onGoToday={() => setWeekStart(getWeekStart(new Date()))}
        onOpenMemberPicker={() => setIsMemberSheetOpen(true)}
      />

      {activeTab === 'week' ? (
        <>
          <div className="sync-bar" aria-live="polite">
            <span
              className={`sync-dot ${
                isOffline ? 'sync-dot--offline' : isSyncing ? 'sync-dot--syncing' : 'sync-dot--ok'
              }`}
            />
            <span>
              {isOffline
                ? 'Brak połączenia — pokazuję ostatni stan'
                : isSyncing
                  ? 'Synchronizacja...'
                  : lastSyncedAt
                    ? `Zaktualizowano ${lastSyncedAt.toLocaleTimeString('pl-PL', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}`
                    : 'Gotowe'}
            </span>
          </div>

          {error && (
            <div className="error-banner" role="alert">
              <span>{error}</span>
              <button
                type="button"
                className="error-banner__btn"
                onClick={() => {
                  setError(null);
                  void loadMeals();
                }}
              >
                Ponów
              </button>
            </div>
          )}

          {isLoadingMeals ? (
            <p className="status-text">Ładowanie obiadów...</p>
          ) : (
            <section className="week-list" aria-label="Plan obiadów na tydzień">
              {weekDates.map((date) => {
                const meal = mealsByDate.get(date);
                const photoUrl = meal ? resolveMealPhoto(meal, presetByTitle).url : null;
                const dayOptOuts = optOutsByDate.get(date) ?? [];
                const isOptedOutByMe = member
                  ? dayOptOuts.some((item) => item.member_name === member)
                  : false;

                return (
                  <DayCard
                    key={date}
                    date={date}
                    meal={meal}
                    photoUrl={photoUrl}
                    optOuts={dayOptOuts}
                    isOptedOutByMe={isOptedOutByMe}
                    isOptOutBusy={togglingOptOutDate === date}
                    onToggleOptOut={handleToggleOptOut}
                    onSelectMeal={(selected) => setSelectedMeal(selected)}
                    onAddMeal={(targetDate) =>
                      setFormState({ date: targetDate, initialMeal: null })
                    }
                  />
                );
              })}
            </section>
          )}

          {isLoadingPresets && !isLoadingMeals && (
            <p className="status-text status-text--subtle">Ładowanie listy dań...</p>
          )}
        </>
      ) : (
        <StatsView />
      )}

      {selectedMeal && (
        <MealDetailsSheet
          meal={selectedMeal}
          photoUrl={selectedMealPhoto?.url}
          photoSourceLabel={selectedMealPhoto?.source}
          onClose={() => !isSaving && setSelectedMeal(null)}
          onEdit={(meal) => {
            setSelectedMeal(null);
            setFormState({ date: meal.date, initialMeal: meal });
          }}
          onDelete={handleDeleteMeal}
        />
      )}

      {formState && (
        <MealFormSheet
          date={formState.date}
          presets={presets}
          initialMeal={formState.initialMeal}
          defaultAuthor={member ?? ''}
          onClose={() => !isSaving && setFormState(null)}
          onSave={handleSaveMeal}
          onPresetUpdated={handlePresetUpdated}
        />
      )}

      {isMemberSheetOpen && (
        <MemberPickerSheet
          selectedMember={member}
          onSelect={(selected) => {
            setMember(selected);
            if (pendingOptOutDate && selected) {
              const targetDate = pendingOptOutDate;
              setPendingOptOutDate(null);
              void performToggleOptOut(targetDate, selected);
            }
          }}
          onClose={() => {
            setPendingOptOutDate(null);
            setIsMemberSheetOpen(false);
          }}
        />
      )}
    </main>
  );
}

export default App;
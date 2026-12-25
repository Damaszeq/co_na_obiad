import { useMemo, useState } from 'react';
import { DayCard } from './components/DayCard';
import { MealDetailsSheet } from './components/MealDetailsSheet';
import { MealFormSheet } from './components/MealFormSheet';
import { WeekHeader } from './components/WeekHeader';
import { addDays, getWeekDates, getWeekStart } from './lib/dateUtils';
import { MOCK_MEALS, MOCK_PRESETS } from './lib/mockData';
import type { Meal, MealDraft } from './types/meal';

type FormState = {
  date: string;
  initialMeal?: Meal | null;
};

function App() {
  const [weekStart, setWeekStart] = useState<Date>(() => getWeekStart(new Date()));
  const [meals, setMeals] = useState<Meal[]>(MOCK_MEALS);
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [formState, setFormState] = useState<FormState | null>(null);

  const weekDates = useMemo(() => getWeekDates(weekStart), [weekStart]);

  const mealsByDate = useMemo(() => {
    const map = new Map<string, Meal>();
    for (const meal of meals) {
      map.set(meal.date, meal);
    }
    return map;
  }, [meals]);

  const handleSaveMeal = (draft: MealDraft, existingId?: string) => {
    const nowIso = new Date().toISOString();

    if (existingId) {
      setMeals((prev) =>
        prev.map((m) => (m.id === existingId ? { ...m, ...draft, updated_at: nowIso } : m))
      );
    } else {
      const created: Meal = {
        id: `m-${crypto.randomUUID()}`,
        ...draft,
        updated_at: nowIso,
      };
      setMeals((prev) => [...prev, created]);
    }

    setFormState(null);
  };

  const handleDeleteMeal = (mealId: string) => {
    setMeals((prev) => prev.filter((m) => m.id !== mealId));
    setSelectedMeal(null);
  };

  return (
    <main>
      <WeekHeader
        weekStart={weekStart}
        onPrevWeek={() => setWeekStart((prev) => addDays(prev, -7))}
        onNextWeek={() => setWeekStart((prev) => addDays(prev, 7))}
        onGoToday={() => setWeekStart(getWeekStart(new Date()))}
      />

      <section className="week-list" aria-label="Plan obiadów na tydzień">
        {weekDates.map((date) => (
          <DayCard
            key={date}
            date={date}
            meal={mealsByDate.get(date)}
            onSelectMeal={(meal) => setSelectedMeal(meal)}
            onAddMeal={(targetDate) => setFormState({ date: targetDate, initialMeal: null })}
          />
        ))}
      </section>

      {selectedMeal && (
        <MealDetailsSheet
          meal={selectedMeal}
          onClose={() => setSelectedMeal(null)}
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
          presets={MOCK_PRESETS}
          initialMeal={formState.initialMeal}
          onClose={() => setFormState(null)}
          onSave={handleSaveMeal}
        />
      )}
    </main>
  );
}

export default App;
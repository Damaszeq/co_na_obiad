import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Meal, MealPreset } from '../types/meal';

type UseMealsRealtimeParams = {
  fromIso: string;
  toIso: string;
  onMealInsert: (meal: Meal) => void;
  onMealUpdate: (meal: Meal) => void;
  onMealDelete: (mealId: string) => void;
  onPresetsChange?: () => void;
};

function isInRange(date: string, fromIso: string, toIso: string): boolean {
  return date >= fromIso && date <= toIso;
}

export function useMealsRealtime({
  fromIso,
  toIso,
  onMealInsert,
  onMealUpdate,
  onMealDelete,
  onPresetsChange,
}: UseMealsRealtimeParams) {
  useEffect(() => {
    const channel = supabase
      .channel(`meals-week-${fromIso}-${toIso}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'meals' },
        (payload) => {
          const nextMeal = payload.new as Meal;
          if (nextMeal?.id && isInRange(nextMeal.date, fromIso, toIso)) {
            onMealInsert(nextMeal);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'meals' },
        (payload) => {
          const nextMeal = payload.new as Meal;
          if (!nextMeal?.id) return;
          if (isInRange(nextMeal.date, fromIso, toIso)) {
            onMealUpdate(nextMeal);
          } else {
            // Jeśli ktoś przeniósł obiad poza aktualny tydzień, usuwamy go z widoku
            onMealDelete(nextMeal.id);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'meals' },
        (payload) => {
          const deletedId = (payload.old as { id?: string } | undefined)?.id;
          if (deletedId) {
            onMealDelete(deletedId);
          }
        }
      );

    if (onPresetsChange) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'meal_presets' },
        () => {
          onPresetsChange();
        }
      );
    }

    channel.subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fromIso, toIso, onMealInsert, onMealUpdate, onMealDelete, onPresetsChange]);
}
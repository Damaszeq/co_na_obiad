import { supabase } from './supabase';
import type { Meal, MealDraft, MealPreset } from '../types/meal';

export async function fetchMealPresets(): Promise<MealPreset[]> {
  const { data, error } = await supabase
    .from('meal_presets')
    .select('id, title, optional_sides')
    .order('title', { ascending: true });

  if (error) {
    throw new Error(`Nie udało się pobrać listy dań: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    optional_sides: Array.isArray(row.optional_sides) ? row.optional_sides : [],
  }));
}

export async function fetchMealsForRange(
  fromIso: string,
  toIso: string
): Promise<Meal[]> {
  const { data, error } = await supabase
    .from('meals')
    .select('id, date, approx_time, title, details, updated_by, updated_at')
    .gte('date', fromIso)
    .lte('date', toIso)
    .order('date', { ascending: true });

  if (error) {
    throw new Error(`Nie udało się pobrać obiadów: ${error.message}`);
  }

  return data ?? [];
}

export async function createMeal(draft: MealDraft): Promise<Meal> {
  const { data, error } = await supabase
    .from('meals')
    .insert({
      date: draft.date,
      approx_time: draft.approx_time.trim() || 'ok. 15:00',
      title: draft.title.trim(),
      details: draft.details,
      updated_by: (draft.updated_by ?? '').trim(),
    })
    .select('id, date, approx_time, title, details, updated_by, updated_at')
    .single();

  if (error) {
    throw new Error(`Nie udało się zapisać obiadu: ${error.message}`);
  }

  return data;
}

export async function updateMeal(id: string, draft: MealDraft): Promise<Meal> {
  const { data, error } = await supabase
    .from('meals')
    .update({
      date: draft.date,
      approx_time: draft.approx_time.trim() || 'ok. 15:00',
      title: draft.title.trim(),
      details: draft.details,
      updated_by: (draft.updated_by ?? '').trim(),
    })
    .eq('id', id)
    .select('id, date, approx_time, title, details, updated_by, updated_at')
    .single();

  if (error) {
    throw new Error(`Nie udało się zaktualizować obiadu: ${error.message}`);
  }

  return data;
}

export async function deleteMeal(id: string): Promise<void> {
  const { error } = await supabase.from('meals').delete().eq('id', id);

  if (error) {
    throw new Error(`Nie udało się usunąć obiadu: ${error.message}`);
  }
}
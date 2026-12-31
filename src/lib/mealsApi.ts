import { deleteMealPhotos } from './mealPhotosApi';
import { supabase } from './supabase';
import type { Meal, MealDraft, MealPreset } from '../types/meal';

const MEAL_SELECT =
  'id, date, approx_time, title, details, updated_by, updated_at, photo_path, use_preset_photo';

const PRESET_SELECT =
  'id, title, optional_sides, photo_path, created_at';

export async function fetchMealPresets(): Promise<MealPreset[]> {
  const { data, error } = await supabase
    .from('meal_presets')
    .select(PRESET_SELECT)
    .order('title', { ascending: true });

  if (error) {
    throw new Error(`Nie udało się pobrać listy dań: ${error.message}`);
  }

  return (data ?? []) as MealPreset[];
}

export async function fetchMealsForRange(
  fromIso: string,
  toIso: string
): Promise<Meal[]> {
  const { data, error } = await supabase
    .from('meals')
    .select(MEAL_SELECT)
    .gte('date', fromIso)
    .lte('date', toIso)
    .order('date', { ascending: true });

  if (error) {
    throw new Error(`Nie udało się pobrać obiadów: ${error.message}`);
  }

  return (data ?? []) as Meal[];
}

export async function createMeal(draft: MealDraft): Promise<Meal> {
  const payload = {
    date: draft.date,
    approx_time: draft.approx_time,
    title: draft.title,
    details: draft.details,
    updated_by: draft.updated_by,
    photo_path: draft.photo_path ?? null,
    use_preset_photo: draft.use_preset_photo ?? true,
  };

  const { data, error } = await supabase
    .from('meals')
    .upsert(payload, { onConflict: 'date' })
    .select(MEAL_SELECT)
    .single();

  if (error) {
    throw new Error(`Nie udało się zapisać obiadu: ${error.message}`);
  }

  return data as Meal;
}

export async function updateMeal(id: string, draft: MealDraft): Promise<Meal> {
  const payload = {
    date: draft.date,
    approx_time: draft.approx_time,
    title: draft.title,
    details: draft.details,
    updated_by: draft.updated_by,
    photo_path: draft.photo_path ?? null,
    use_preset_photo: draft.use_preset_photo ?? true,
  };

  const { data, error } = await supabase
    .from('meals')
    .update(payload)
    .eq('id', id)
    .select(MEAL_SELECT)
    .single();

  if (error) {
    throw new Error(`Nie udało się zaktualizować obiadu: ${error.message}`);
  }

  return data as Meal;
}

export async function deleteMeal(
  id: string,
  options?: { photoPath?: string | null; presetPhotoPaths?: string[] }
): Promise<void> {
  const { error } = await supabase.from('meals').delete().eq('id', id);

  if (error) {
    throw new Error(`Nie udało się usunąć obiadu: ${error.message}`);
  }

  const photoPath = options?.photoPath?.trim();
  const sharedPaths = new Set(
    (options?.presetPhotoPaths ?? []).map((p) => p?.trim()).filter(Boolean)
  );

  if (photoPath && !sharedPaths.has(photoPath)) {
    try {
      await deleteMealPhotos([photoPath]);
    } catch {
      // Nie blokuj usunięcia rekordu, jeśli sprzątanie Storage się nie powiedzie
    }
  }
}

export async function setMealPresetPhoto(
  presetId: string,
  newPhotoPath: string | null,
  previousPhotoPath?: string | null
): Promise<MealPreset> {
  const { data, error } = await supabase
    .from('meal_presets')
    .update({ photo_path: newPhotoPath })
    .eq('id', presetId)
    .select(PRESET_SELECT)
    .single();

  if (error) {
    throw new Error(`Nie udało się zapisać zdjęcia presetu: ${error.message}`);
  }

  const prev = previousPhotoPath?.trim();
  if (prev && prev !== newPhotoPath) {
    try {
      await deleteMealPhotos([prev]);
    } catch {
      // Nie blokuj zapisu presetu, jeśli sprzątanie Storage się nie powiedzie
    }
  }

  return data as MealPreset;
}
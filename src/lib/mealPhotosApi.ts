import { scaleImageToSquare } from './imageScale';
import { supabase } from './supabase'; // dopasuj ścieżkę, jeśli klient leży w innym pliku

export const MEAL_PHOTOS_BUCKET = 'meal-photos';

export type MealPhotoScope = 'presets' | 'meals';

function sanitizeSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function buildMealPhotoPath(scope: MealPhotoScope, key: string): string {
  const safeKey = sanitizeSegment(key || 'item');
  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return `${scope}/${safeKey}/${uniqueId}.jpg`;
}

export function getMealPhotoUrl(path: string | null | undefined): string | null {
  const normalized = path?.trim();
  if (!normalized) return null;

  const { data } = supabase.storage
    .from(MEAL_PHOTOS_BUCKET)
    .getPublicUrl(normalized);

  return data.publicUrl || null;
}

export async function uploadMealPhoto(
  scope: MealPhotoScope,
  key: string,
  file: File
): Promise<string> {
  const scaledBlob = await scaleImageToSquare(file);
  const path = buildMealPhotoPath(scope, key);

  const { error } = await supabase.storage
    .from(MEAL_PHOTOS_BUCKET)
    .upload(path, scaledBlob, {
      contentType: 'image/jpeg',
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(`Nie udało się przesłać zdjęcia: ${error.message}`);
  }

  return path;
}

export async function deleteMealPhotos(
  paths: Array<string | null | undefined>
): Promise<void> {
  const uniquePaths = Array.from(
    new Set(
      paths
        .map((p) => p?.trim())
        .filter((p): p is string => Boolean(p))
    )
  );

  if (uniquePaths.length === 0) return;

  const { error } = await supabase.storage
    .from(MEAL_PHOTOS_BUCKET)
    .remove(uniquePaths);

  if (error) {
    throw new Error(`Nie udało się usunąć starego zdjęcia: ${error.message}`);
  }
}
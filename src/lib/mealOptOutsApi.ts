import { supabase } from './supabase';
import type { MealOptOut } from '../types/meal';

const OPT_OUT_SELECT = 'id, date, member_name, created_at';

export async function fetchOptOutsForRange(
  fromIso: string,
  toIso: string
): Promise<MealOptOut[]> {
  const { data, error } = await supabase
    .from('meal_opt_outs')
    .select(OPT_OUT_SELECT)
    .gte('date', fromIso)
    .lte('date', toIso)
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Nie udało się pobrać statusów „Nie jem”: ${error.message}`);
  }

  return (data ?? []) as MealOptOut[];
}

export async function toggleMealOptOut(
  date: string,
  memberName: string,
  currentlyOptedOut: boolean
): Promise<'added' | 'removed'> {
  const cleanMember = memberName.trim();
  if (!cleanMember) {
    throw new Error('Najpierw wybierz osobę.');
  }

  if (currentlyOptedOut) {
    const { error } = await supabase
      .from('meal_opt_outs')
      .delete()
      .eq('date', date)
      .eq('member_name', cleanMember);

    if (error) {
      throw new Error(`Nie udało się cofnąć statusu „Nie jem”: ${error.message}`);
    }
    return 'removed';
  }

  const { error } = await supabase
    .from('meal_opt_outs')
    .upsert(
      { date, member_name: cleanMember },
      { onConflict: 'date,member_name' }
    );

  if (error) {
    throw new Error(`Nie udało się zapisać statusu „Nie jem”: ${error.message}`);
  }
  return 'added';
}
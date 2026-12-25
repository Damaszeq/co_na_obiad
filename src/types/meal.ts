export type Meal = {
  id: string;
  date: string; // 'YYYY-MM-DD'
  approx_time: string; // np. 'ok. 15:00'
  title: string;
  details: string;
  updated_by?: string;
  updated_at: string; // ISO timestamp
};

export type MealPreset = {
  id: string;
  title: string;
  optional_sides: string[];
};

export type MealDraft = {
  date: string;
  approx_time: string;
  title: string;
  details: string;
  updated_by?: string;
};
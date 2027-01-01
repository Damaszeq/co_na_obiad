export type MealPreset = {
  id: string;
  title: string;
  optional_sides: string[];
  photo_path?: string | null;
  created_at?: string;
};

export type Meal = {
  id: string;
  date: string;
  approx_time: string;
  title: string;
  details: string;
  updated_by: string;
  updated_at?: string;
  photo_path?: string | null;
  use_preset_photo?: boolean;
};

export type MealDraft = {
  date: string;
  approx_time: string;
  title: string;
  details: string;
  updated_by: string;
  photo_path?: string | null;
  use_preset_photo?: boolean;
};

export type MealOptOut = {
  id: string;
  date: string;
  member_name: string;
  created_at: string;
};


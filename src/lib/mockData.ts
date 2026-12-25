import type { Meal, MealPreset } from '../types/meal';

function formatIsoDateOffset(daysOffset: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().slice(0, 10);
}

export const MOCK_PRESETS: MealPreset[] = [
  { id: 'p-1', title: 'Spaghetti', optional_sides: ['mięso'] },
  { id: 'p-2', title: 'Zapiekanka makaron', optional_sides: [] },
  { id: 'p-3', title: 'Gulasz', optional_sides: ['kasza', 'ziemniaki', 'pyry'] },
  { id: 'p-4', title: 'Wątróbka', optional_sides: ['pyry', 'cebula'] },
  { id: 'p-5', title: 'Pyry smażone', optional_sides: ['jajka'] },
  { id: 'p-6', title: 'Naleśniki', optional_sides: [] },
  { id: 'p-7', title: 'Kopytka', optional_sides: ['mięso kurczak', 'cebula'] },
  { id: 'p-8', title: 'Frytki', optional_sides: [] },
  { id: 'p-9', title: 'Pizza', optional_sides: [] },
  { id: 'p-10', title: 'Burgery', optional_sides: [] },
  { id: 'p-11', title: 'Rosół', optional_sides: ['makaron'] },
  { id: 'p-12', title: 'Pomidorowa', optional_sides: ['makaron', 'ryż'] },
  { id: 'p-13', title: 'Kapuśniak', optional_sides: [] },
  { id: 'p-14', title: 'Grochówka', optional_sides: [] },
  { id: 'p-15', title: 'Ryż po chińsku', optional_sides: [] },
  { id: 'p-16', title: 'Zrazy', optional_sides: ['ziemniaki'] },
  {
    id: 'p-17',
    title: 'Kotlety drobiowe',
    optional_sides: ['ziemniaki', 'surówka', 'brukselka', 'kalafior', 'fasola'],
  },
  {
    id: 'p-18',
    title: 'Kotlety mielone',
    optional_sides: ['ziemniaki', 'surówka', 'brukselka', 'kalafior', 'fasola'],
  },
  { id: 'p-19', title: 'Ryż curry', optional_sides: [] },
  { id: 'p-20', title: 'Gołąbki', optional_sides: ['ziemniaki', 'ryż'] },
  { id: 'p-21', title: 'Tortilla/wrap', optional_sides: [] },
  { id: 'p-22', title: 'Pyry+kiełbasa', optional_sides: ['cebula'] },
  { id: 'p-23', title: 'Grill', optional_sides: ['kiełbasa', 'szaszłyki', 'sałatki'] },
  { id: 'p-24', title: 'Łopatka wieprzowa', optional_sides: ['ziemniaki', 'surówka'] },
  { id: 'p-25', title: 'Potrawka', optional_sides: ['ryż', 'ziemniaki'] },
  {
    id: 'p-26',
    title: 'Schab',
    optional_sides: ['ziemniaki', 'surówka', 'brukselka', 'kalafior', 'fasola'],
  },
  {
    id: 'p-27',
    title: 'Kurak cały',
    optional_sides: ['ziemniaki', 'surówka', 'brukselka', 'kalafior', 'fasola'],
  },
  {
    id: 'p-28',
    title: 'Nogi z kurczaka',
    optional_sides: ['ziemniaki', 'surówka', 'brukselka', 'kalafior', 'fasola'],
  },
  {
    id: 'p-29',
    title: 'Paluszki rybne',
    optional_sides: ['ziemniaki', 'surówka', 'brukselka', 'kalafior', 'fasola'],
  },
  { id: 'p-30', title: 'Ogórkowa', optional_sides: [] },
  { id: 'p-31', title: 'Pyry z gzikiem', optional_sides: [] },
];

export const MOCK_MEALS: Meal[] = [
  {
    id: 'm-1',
    date: formatIsoDateOffset(0),
    approx_time: 'ok. 15:00',
    title: 'Pomidorowa',
    details: 'Dodatki: ryż',
    updated_by: 'Mama',
    updated_at: new Date().toISOString(),
  },
  {
    id: 'm-2',
    date: formatIsoDateOffset(1),
    approx_time: '15:30–16:00',
    title: 'Kotlety drobiowe',
    details: 'Dodatki: ziemniaki / surówka',
    updated_by: 'Tomasz',
    updated_at: new Date().toISOString(),
  },
  {
    id: 'm-3',
    date: formatIsoDateOffset(2),
    approx_time: 'ok. 17:00',
    title: 'Gulasz',
    details: 'Dodatki: kasza / ziemniaki / pyry',
    updated_by: 'Tata',
    updated_at: new Date().toISOString(),
  },
];
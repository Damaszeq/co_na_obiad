import type { Meal, MealPreset } from './types/meal';

export type StatsPeriod = 'month' | 'year' | 'all';

export type RankedItem = {
  label: string;
  count: number;
  percent: number;
};

export type MealStats = {
  totalPlanned: number;
  totalDaysInRange: number | null;
  coveragePercent: number | null;
  longestStreak: number;
  customDishesCount: number;
  customDishesPercent: number;
  topDishes: RankedItem[];
  topSides: RankedItem[];
  topAuthors: RankedItem[];
  topTimes: RankedItem[];
};

const MONTH_NAMES = [
  'Styczeń',
  'Luty',
  'Marzec',
  'Kwiecień',
  'Maj',
  'Czerwiec',
  'Lipiec',
  'Sierpień',
  'Wrzesień',
  'Październik',
  'Listopad',
  'Grudzień',
];

export function formatMonthLabel(year: number, monthIndex: number): string {
  return `${MONTH_NAMES[monthIndex]} ${year}`;
}

export function getPeriodRange(
  period: StatsPeriod,
  year: number,
  monthIndex: number
): { fromIso: string; toIso: string; totalDays: number | null; label: string } {
  if (period === 'all') {
    return {
      fromIso: '2020-01-01',
      toIso: '2099-12-31',
      totalDays: null,
      label: 'Cały okres',
    };
  }

  if (period === 'year') {
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return {
      fromIso: `${year}-01-01`,
      toIso: `${year}-12-31`,
      totalDays: isLeap ? 366 : 365,
      label: `Rok ${year}`,
    };
  }

  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(lastDay).padStart(2, '0');

  return {
    fromIso: `${year}-${mm}-01`,
    toIso: `${year}-${mm}-${dd}`,
    totalDays: lastDay,
    label: formatMonthLabel(year, monthIndex),
  };
}

function parseSidesFromDetails(details: string): string[] {
  const sides: string[] = [];
  for (const rawLine of details.split('\n')) {
    const line = rawLine.trim();
    if (!line || !/^dodatki\s*:/i.test(line)) continue;

    const rawSides = line.replace(/^dodatki\s*:/i, '').trim();
    const parsed = rawSides
      .split(/[\/,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    sides.push(...parsed);
  }
  return sides;
}

function toRankedList(
  map: Map<string, number>,
  total: number,
  limit = 8
): RankedItem[] {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pl'))
    .slice(0, limit)
    .map(([label, count]) => ({
      label,
      count,
      percent: total > 0 ? Math.round((count / total) * 100) : 0,
    }));
}

function computeLongestStreak(dates: string[]): number {
  if (dates.length === 0) return 0;

  const uniqueSorted = Array.from(new Set(dates)).sort();
  let best = 1;
  let current = 1;

  for (let i = 1; i < uniqueSorted.length; i++) {
    const prev = new Date(`${uniqueSorted[i - 1]}T00:00:00Z`).getTime();
    const curr = new Date(`${uniqueSorted[i]}T00:00:00Z`).getTime();
    const diffDays = Math.round((curr - prev) / 86_400_000);

    if (diffDays === 1) {
      current += 1;
      if (current > best) best = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }

  return best;
}

export function computeMealStats(
  meals: Meal[],
  presets: MealPreset[],
  totalDaysInRange: number | null
): MealStats {
  const totalPlanned = meals.length;
  const presetTitles = new Set(presets.map((p) => p.title.trim().toLowerCase()));

  const dishCounts = new Map<string, number>();
  const sideCounts = new Map<string, number>();
  const authorCounts = new Map<string, number>();
  const timeCounts = new Map<string, number>();

  let customDishesCount = 0;

  for (const meal of meals) {
    const title = meal.title.trim();
    if (title) {
      dishCounts.set(title, (dishCounts.get(title) ?? 0) + 1);
      if (!presetTitles.has(title.toLowerCase())) {
        customDishesCount += 1;
      }
    }

    if (meal.details) {
      for (const side of parseSidesFromDetails(meal.details)) {
        sideCounts.set(side, (sideCounts.get(side) ?? 0) + 1);
      }
    }

    const author = meal.updated_by?.trim();
    if (author) {
      authorCounts.set(author, (authorCounts.get(author) ?? 0) + 1);
    }

    const approxTime = meal.approx_time?.trim();
    if (approxTime) {
      timeCounts.set(approxTime, (timeCounts.get(approxTime) ?? 0) + 1);
    }
  }

  const totalSidesMentions = Array.from(sideCounts.values()).reduce(
    (sum, v) => sum + v,
    0
  );
  const totalAuthors = Array.from(authorCounts.values()).reduce(
    (sum, v) => sum + v,
    0
  );

  return {
    totalPlanned,
    totalDaysInRange,
    coveragePercent:
      totalDaysInRange && totalDaysInRange > 0
        ? Math.min(100, Math.round((totalPlanned / totalDaysInRange) * 100))
        : null,
    longestStreak: computeLongestStreak(meals.map((m) => m.date)),
    customDishesCount,
    customDishesPercent:
      totalPlanned > 0 ? Math.round((customDishesCount / totalPlanned) * 100) : 0,
    topDishes: toRankedList(dishCounts, totalPlanned, 10),
    topSides: toRankedList(sideCounts, totalSidesMentions, 8),
    topAuthors: toRankedList(authorCounts, totalAuthors, 6),
    topTimes: toRankedList(timeCounts, totalPlanned, 6),
  };
}
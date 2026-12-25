export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayIso(): string {
  return toIsoDate(new Date());
}

/** Zwraca poniedziałek dla tygodnia, w którym wypada podana data */
export function getWeekStart(date: Date = new Date()): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 = nd, 1 = pn, ..., 6 = sb
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

/** Przesuwa datę o podaną liczbę dni (np. -7, +7) */
export function addDays(date: Date, days: number): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

/** Zwraca 7 kolejnych dat (poniedziałek–niedziela) w formacie YYYY-MM-DD */
export function getWeekDates(weekStart: Date): string[] {
  return Array.from({ length: 7 }, (_, i) => toIsoDate(addDays(weekStart, i)));
}

/** Formatuje nagłówek zakresu tygodnia, np. "21–27 gru" lub "28 gru – 3 sty" */
export function formatWeekRange(weekStart: Date): string {
  const weekEnd = addDays(weekStart, 6);
  const sameMonth = weekStart.getMonth() === weekEnd.getMonth();

  const monthFmt = new Intl.DateTimeFormat('pl-PL', { month: 'short' });
  const startDay = weekStart.getDate();
  const endDay = weekEnd.getDate();

  if (sameMonth) {
    return `${startDay}–${endDay} ${monthFmt.format(weekEnd)}`;
  }

  return `${startDay} ${monthFmt.format(weekStart)} – ${endDay} ${monthFmt.format(weekEnd)}`;
}

/** Formatuje etykietę pojedynczego dnia, np. "Dziś", "Jutro" lub "Pon, 28.12" */
export function formatDayLabel(isoDate: string): {
  badge: string | null;
  label: string;
  isToday: boolean;
} {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);

  const todayIso = getTodayIso();
  const tomorrowIso = toIsoDate(addDays(new Date(), 1));

  const dayNames = ['Nd', 'Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob'];
  const dayName = dayNames[date.getDay()];
  const dd = String(d).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const label = `${dayName}, ${dd}.${mm}`;

  if (isoDate === todayIso) {
    return { badge: 'Dziś', label, isToday: true };
  }
  if (isoDate === tomorrowIso) {
    return { badge: 'Jutro', label, isToday: false };
  }
  return { badge: null, label, isToday: false };
}
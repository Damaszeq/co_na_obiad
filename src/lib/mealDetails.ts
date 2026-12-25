export const FALLBACK_SIDES = [
  'ziemniaki',
  'ryż',
  'makaron',
  'kasza',
  'pyzy',
  'surówka',
  'bez dodatku',
] as const;

export function buildMealDetails(params: {
  availableSides: string[];
  selectedSides: string[];
  customSide: string;
  note: string;
}): { ok: true; details: string } | { ok: false; error: string } {
  const extraSides = params.customSide
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const allSides = Array.from(new Set([...params.selectedSides, ...extraSides]));

  // Wymuszony wybór dodatków tylko wtedy, gdy danie ma zdefiniowane opcje
  // (lub gdy korzystamy z listy zapasowej dla własnego dania).
  if (params.availableSides.length > 0 && allSides.length === 0) {
    return {
      ok: false,
      error: 'Zaznacz przynajmniej jeden dodatek albo wpisz własny.',
    };
  }

  const lines: string[] = [];
  if (allSides.length > 0) {
    lines.push(`Dodatki: ${allSides.join(' / ')}`);
  }

  const note = params.note.trim();
  if (note) {
    lines.push(`Uwagi: ${note}`);
  }

  return { ok: true, details: lines.join('\n') };
}
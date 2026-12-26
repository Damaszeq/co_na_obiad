export const FAMILY_MEMBERS = [
  'Jarosław',
  'Tomasz',
  'Paulina',
  'Agata',
  'Szymon',
] as const;

export type FamilyMember = (typeof FAMILY_MEMBERS)[number];

export function getMemberInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}
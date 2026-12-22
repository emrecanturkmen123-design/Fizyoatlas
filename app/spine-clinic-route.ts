/** Pages of Klinik > Omurga. A link holds the page and what is open in it: `#omurga-klinik?karsilastir=seviye.L4`. */
export const SPINE_PAGES = [
  { id: 'seviye', label: 'Bel omurları' },
  { id: 'disk', label: 'Disk hernisi' },
  { id: 'egrilik', label: 'Eğrilikler' },
  { id: 'duyu', label: 'Duyu haritası' },
  { id: 'sinir', label: 'Sinir kartları' },
] as const;
export type SpinePage = (typeof SPINE_PAGES)[number]['id'];

export function parseSpineVariant(variant?: string): { page: SpinePage; rest: string[] } {
  const [first, ...rest] = (variant ?? '').split('.');
  return { page: SPINE_PAGES.find(p => p.id === first)?.id ?? 'seviye', rest };
}
export const spineVariant = (page: SpinePage, ...rest: string[]) => [page, ...rest].join('.');
/** The chosen value when the link names a known one, else the first. */
export const chosen = <T extends string>(value: string | undefined, options: readonly T[]): T => options.find(o => o === value) ?? options[0];

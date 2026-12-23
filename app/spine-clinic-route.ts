/** Pages of Klinik > Omurga. A link holds the page and what is open in it: `#omurga-klinik?karsilastir=disk.L4-L5`. */
export const SPINE_PAGES = [
  { id: 'disk', label: 'Disk hernisi' },
  { id: 'egrilik', label: 'Eğrilikler' },
  { id: 'duyu', label: 'Duyu haritası' },
  { id: 'sinir', label: 'Sinir kartları' },
] as const;
export type SpinePage = (typeof SPINE_PAGES)[number]['id'];

/** The level cards used to be here; their links open the card in Atlas: `seviye.L4` is `#omurga?secim=L4`. */
export const movedLevel = (variant?: string) => { const [page, level] = (variant ?? '').split('.'); return page === 'seviye' ? { level } : undefined; };

export function parseSpineVariant(variant?: string): { page: SpinePage; rest: string[] } {
  const [first, ...rest] = (variant ?? '').split('.');
  return { page: SPINE_PAGES.find(p => p.id === first)?.id ?? 'disk', rest };
}
export const spineVariant = (page: SpinePage, ...rest: string[]) => [page, ...rest].join('.');
/** The chosen value when the link names a known one, else the first. */
export const chosen = <T extends string>(value: string | undefined, options: readonly T[]): T => options.find(o => o === value) ?? options[0];

import type { WorkspaceRoute } from './workspace-route';

/** Pages of Öğren > Omurga. A link holds the page and what is open in it: `#omurga-konusu?karsilastir=disk.L4-L5`. */
export const SPINE_PAGES = [
  { id: 'disk', label: 'Disk hernisi' },
  { id: 'egrilik', label: 'Eğrilikler' },
] as const;
export type SpinePage = (typeof SPINE_PAGES)[number]['id'];

export function parseSpineVariant(variant?: string): { page: SpinePage; rest: string[] } {
  const [first, ...rest] = (variant ?? '').split('.');
  return { page: SPINE_PAGES.find(p => p.id === first)?.id ?? 'disk', rest };
}
export const spineVariant = (page: SpinePage, ...rest: string[]) => [page, ...rest].join('.');
/** The chosen value when the link names a known one, else the first. */
export const chosen = <T extends string>(value: string | undefined, options: readonly T[]): T => options.find(o => o === value) ?? options[0];

/**
 * The sensory map of Klinik > Nöroloji > Dermatom in a link: `sinir.sural.arka`, `ikisi.s1-sural`, `kok.arka`.
 * The root itself is the `kok` of the page, as on the myotome page.
 */
export type MapMode = 'kok' | 'sinir' | 'ikisi';
export type MapFrame = 'on' | 'arka' | 'hepsi';
export type MapState = { mode: MapMode; area?: string; /** Without it the map shows what fits the screen. */ frame?: MapFrame };
const FRAMES: readonly string[] = ['on', 'arka', 'hepsi'];
export function parseMapState(variant?: string): MapState {
  const [first, ...rest] = (variant ?? '').split('.'), mode = chosen(first, ['kok', 'sinir', 'ikisi'] as const);
  return { mode, area: mode === 'kok' ? undefined : rest.find(p => p && !FRAMES.includes(p)), frame: mode === 'ikisi' ? undefined : rest.find(p => FRAMES.includes(p)) as MapFrame | undefined };
}
export const mapVariant = ({ mode, area, frame }: MapState) => mode === 'kok' && !frame ? undefined : [mode, area, frame].filter(Boolean).join('.');
/** S4 and S5 are two areas of the map, but one level of the examination. */
export const levelOfArea = (area: string) => /^S[45]$/.test(area) ? 'S4–5' : area;

/** Klinik > Omurga is gone; every old link of `#omurga-klinik` opens the same thing at its new place. */
export function movedSpinePage(variant?: string): WorkspaceRoute {
  const [page, ...rest] = (variant ?? '').split('.');
  if (page === 'seviye') return { lesson: 'spine', ...(rest[0] ? { concept: rest[0] } : {}) };
  if (page === 'sinir') return { lesson: 'nerve-cards', ...(rest[0] ? { compare: rest[0] } : {}) };
  if (page === 'duyu') {
    const [view, area, face] = rest, root = view !== 'sinir' && view !== 'ikisi', named = area && area !== 'hepsi' ? area : undefined;
    const compare = mapVariant({ mode: root ? 'kok' : view, area: root ? undefined : named, frame: face === 'on' || face === 'arka' ? face : undefined });
    return { lesson: 'clinical', clinicalMode: 'dermatomes', ...(root && named ? { clinicalLevel: levelOfArea(named) } : {}), ...(compare ? { compare } : {}) };
  }
  return { lesson: 'spine-topic', ...(variant ? { compare: variant } : {}) };
}

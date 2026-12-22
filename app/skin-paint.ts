import type { ComparisonItem } from './comparison-render';
import type { RenderMesh } from './finding-render';
import { SPINE_COLORS as C } from './spine-stage';

/** Areas that are only seen from above or below the foot; the rest of the body is left out there. */
export const FOOT_AREAS: readonly string[] = ['calcaneal', 'medial-plantar', 'lateral-plantar', 'deep-fibular'];
export const footFrame = { center: [0, .05, .03] as [number, number, number], span: .38, radius: .19, half: .15 };
const ABOVE = '-';
const mix = (color: string, share: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(color.slice(i, i + 2), 16) * share + parseInt(C.skin.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('');

/** Colours of the 3D skin: all areas alike, or one area in full colour over the pale others. */
export function paintSkin(areas: ReadonlyMap<string, RenderMesh>, color: (area: string) => string | undefined, own: readonly string[] = []): ComparisonItem[] {
  return [...areas].flatMap(([area, mesh]) => { const c = color(area); return area === ABOVE ? [] : [{ mesh, color: !c ? C.skin : !own.length || own.includes(area) ? c : mix(c, .22) }]; });
}

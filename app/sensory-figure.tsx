import { useId, type CSSProperties } from 'react';
import { areaPath, BACK_NERVES, BACK_ROOTS, FRONT_NERVES, FRONT_ROOTS, labelPoints, solePaths, SOLE_NERVES, SOLE_ROOTS, type NerveArea, type Point, type SensoryArea } from './sensory-figure-areas';
import { FIGURE_BODY } from './sensory-figure-body';

export type Face = 'on' | 'arka';
export type SensoryMode = 'kok' | 'sinir';
export const areasOf = (mode: SensoryMode, face: Face): readonly (SensoryArea | NerveArea)[] =>
  mode === 'kok' ? face === 'on' ? FRONT_ROOTS : [...BACK_ROOTS, ...SOLE_ROOTS] : face === 'on' ? FRONT_NERVES : [...BACK_NERVES, ...SOLE_NERVES];
/** The face an area is seen on; the front when it is on both. */
export const faceOf = (mode: SensoryMode, ids: readonly string[]): Face => ids.some(id => areasOf(mode, 'on').some(a => a.id === id)) ? 'on' : 'arka';

const dark = (hex: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255); return .3 * r + .59 * g + .11 * b < .62; };
// White letters below 4.5:1 on their area; Koyu draws these in black with a white outline (vitrin.css).
export const weakWhite = (hex: string) => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }) as [number, number, number]; return 1.05 / (.2126 * r + .7152 * g + .0722 * b + .05) < 4.5; };
const pale = (hex: string, share = .2) => '#' + [1, 3, 5].map((i, k) => Math.round(parseInt(hex.slice(i, i + 2), 16) * share + [246, 238, 234][k] * (1 - share)).toString(16).padStart(2, '0')).join('');
const flip = (p: Point): Point => [210 - p[0], p[1]];
const FRONT_SIZE: Record<string, number> = { C8: 3.7, C7: 4.5, C6: 4.5, T2: 4.5, S2: 4.5, S3: 4.5 }, BACK_SIZE: Record<string, number> = { C8: 4, C6: 4.5, T2: 4.5, L1: 4.4, L2: 4.2, L3: 4.2, L4: 4, L5: 4, S3: 3.2 };

export type FigureLook = { color: (id: string) => string; name: (id: string) => string; number?: (id: string) => number };

/** The big sensory map: the body of the atlas with smooth coloured areas. A tap on an area gives its id. */
export function SensoryFigure({ mode, face, on = [], half, at, look, box, names = 'beside', legs, label, onPick }: {
  mode: SensoryMode; face: Face; /** The chosen areas. Without `half` they keep their colour and the others turn pale. */ on?: readonly string[]; /** With it every area keeps its colour, and the chosen ones have a thick dark border on this half of the drawing (1 is the right one). */ half?: 1 | -1;
  /** Place inside a larger drawing. */ at?: readonly [number, number]; look: FigureLook;
  /** Part of the drawing that is shown. */ box: readonly [number, number, number, number]; /** Nerves have their name beside the body, or a number on the area where there is no room for names. */ names?: 'beside' | 'number' | 'none'; /** Only the legs are in view: no soles and no names on the arms. */ legs?: boolean; label: string; onPick?: (id: string) => void;
}) {
  const id = useId(), body = FIGURE_BODY[face], roots = mode === 'kok', back = face === 'arka';
  const areas = roots ? back ? BACK_ROOTS : FRONT_ROOTS : back ? BACK_NERVES : FRONT_NERVES, soles = back && !legs ? roots ? SOLE_ROOTS : SOLE_NERVES : [];
  // The names of the nerves need the room beside the left leg, so there is one sole then.
  const sides: readonly (1 | -1)[] = roots ? [1, -1] : [1];
  const fill = (a: string) => half || !on.length || on.includes(a) ? look.color(a) : pale(look.color(a)), ink = (a: string) => dark(fill(a)) ? '#fff' : '#2a1216', weak = (a: string) => ink(a) === '#fff' && weakWhite(fill(a)) || undefined;
  const shape = (a: SensoryArea | NerveArea, i: number) => (a.middle ? [1] as const : [1, -1] as const).map(s => <path key={i + ':' + s} d={areaPath(a as SensoryArea, a.middle ? 1 : s)} fill={fill(a.id)} stroke="#fff" strokeWidth={!back || !/^S[345]$/.test(a.id) ? .8 : a.id === 'S3' ? .6 : .35} data-area={a.id}/>);
  const rootLabels = (list: readonly SensoryArea[], extra = '') => list.filter(a => !legs || /^[LS]/.test(a.id)).flatMap((a, i) => labelPoints(a).map(([x, y], k) => {
    const size = (back ? BACK_SIZE : FRONT_SIZE)[a.id] ?? 5, beside = a.point, side = x > 105 ? 1 : -1, ends = !beside || a.text ? [] : x === 105 ? [beside, flip(beside)] : [side === 1 ? beside : flip(beside)];
    return <g key={extra + i + '.' + k} data-area={a.id}>{ends.map((p, j) => { const from = x === 105 ? Math.sign(p[0] - 105) * 3 : -side * 3.4; return <g key={j}><path d={`M${x + from} ${y + (x === 105 ? 0 : .4)}L${p[0]} ${p[1]}`} stroke="#5a3036" strokeWidth=".5"/><circle cx={p[0]} cy={p[1]} r=".8" fill="#5a3036"/></g>; })}
      <text x={x} y={y + size * .35} fontSize={size} fill={beside ? '#2a1216' : ink(a.id)} data-weak={beside ? undefined : weak(a.id)}>{a.text ?? a.id}</text></g>;
  }));
  const nerveLabels = (list: readonly NerveArea[], extra = '') => list.flatMap((a, i) => {
    if (names === 'none') return [];
    if (names === 'number') return (a.spot[0] === 105 || extra ? [a.spot] : [a.spot, flip(a.spot)]).map((p, k) => <g key={extra + i + '.' + k} data-area={a.id}><circle cx={p[0]} cy={p[1]} r="2.9" fill="#fff" stroke="#5a3036" strokeWidth=".3"/><text x={p[0]} y={p[1] + 1.35} fontSize="3.9" fill="#2a1216">{look.number?.(a.id)}</text></g>);
    if (!a.at) return a.text === 'V2' ? [a.spot, flip(a.spot)].map((p, k) => <text key={extra + i + '.' + k} x={p[0]} y={p[1] + 1.7} fontSize="4.8" fill={ink(a.id)} data-weak={weak(a.id)} data-area={a.id}>{a.text}</text>)
      : [<text key={extra + i} fontSize="4.6" fill={ink(a.id)} data-weak={weak(a.id)} data-area={a.id}>{(a.text ?? look.name(a.id)).split('\n').map((t, k, all) => <tspan key={k} x={a.spot[0]} y={a.spot[1] + 1.6 + (k - (all.length - 1) / 2) * 5.4}>{t}</tspan>)}</text>];
    const [x, y, side = 1] = a.at, at = (p: Point): Point => side === 1 ? p : flip(p), t = at([x, y]), p = at(a.spot);
    return [<g key={extra + i} data-area={a.id}><path d={`M${t[0] - side} ${t[1]}L${p[0]} ${p[1]}`} stroke="#5a3036" strokeWidth=".45"/><circle cx={p[0]} cy={p[1]} r=".9" fill="#5a3036"/>
      <text x={t[0]} y={t[1] + 2.2} textAnchor={side === 1 ? 'start' : 'end'} fontSize="6.4" fontWeight={on.includes(a.id) ? 700 : 500} fill="#2a1216">{look.name(a.id)}</text></g>];
  });
  // The visible part of the chosen areas in white; a filter draws the border around it. The small oval below the coccyx lies on the midline and is never halved.
  const marked = (list: readonly (SensoryArea | NerveArea)[]) => !!half && list.some(a => on.includes(a.id)), whole = back && on.some(a => /^S[345]$/.test(a));
  const cut = (list: readonly (SensoryArea | NerveArea)[], s?: 1 | -1) => list.flatMap((a, i) => (s ? [s] : a.middle ? [1] as const : [1, -1] as const).map(k => <path key={i + ':' + k} d={areaPath(a as SensoryArea, a.middle && !s ? 1 : k)} fill={on.includes(a.id) ? '#fff' : '#000'}/>));
  const border = (mask: string) => <g className="sensory-chosen" filter={`url(#${id}r)`} pointerEvents="none"><rect width="210" height="352" mask={`url(#${id}${mask})`}/></g>;
  const once = (list: readonly NerveArea[], seen = new Set<string>()) => list.filter(a => names !== 'beside' || !a.at || !seen.has(a.id) && !!seen.add(a.id));
  return <svg className={at ? undefined : 'sensory-figure'} {...at && { x: at[0], y: at[1], width: box[2], height: box[3], 'data-face': face }} viewBox={box.join(' ')} role="img" aria-label={label} style={{ '--w': box[2], '--h': box[3] } as CSSProperties}
    onClick={onPick && (e => { const area = (e.target as Element).closest('[data-area]')?.getAttribute('data-area'); if (area) onPick(area); })}>
    <defs><clipPath id={id + 'b'}><path d={body.outline}/></clipPath>{half && on.length > 0 && <><clipPath id={id + 'h'}><rect x={half === 1 ? 105 : 0} width="105" height="352"/></clipPath>
        <mask id={id + 'm'} maskUnits="userSpaceOnUse" x="0" y="0" width="210" height="352"><g clipPath={`url(#${id}b)`}><g clipPath={whole ? undefined : `url(#${id}h)`}>{cut(areas)}</g></g></mask>
        <filter id={id + 'r'} filterUnits="userSpaceOnUse" x="0" y="0" width="210" height="352"><feMorphology in="SourceAlpha" operator="dilate" radius=".7" result="out"/><feMorphology in="SourceAlpha" operator="erode" radius=".6" result="in"/>
          <feFlood floodColor="#2a1216"/><feComposite in2="out" operator="in"/><feComposite in2="in" operator="out"/></filter></>}
      <filter id={id + 'e'} x="-10%" y="-5%" width="120%" height="110%"><feGaussianBlur stdDeviation="1.7"/></filter><filter id={id + 's'}><feGaussianBlur stdDeviation="1.1"/></filter>
      {soles.length > 0 && sides.map(s => <g key={s}><clipPath id={id + 'f' + s}><path d={solePaths(s).outline}/></clipPath>{marked(soles) && <mask id={id + 'n' + s} maskUnits="userSpaceOnUse" x="0" y="0" width="210" height="352"><g clipPath={`url(#${id}f${s})`}>{cut(soles, s)}</g></mask>}</g>)}</defs>
    <g clipPath={`url(#${id}b)`}>{areas.map(shape)}</g>
    <g clipPath={`url(#${id}b)`} style={{ mixBlendMode: 'multiply' }} pointerEvents="none">
      <path d={body.outline} fill="none" stroke="#54303a" strokeWidth="4.2" opacity=".24" filter={`url(#${id}e)`}/>
      <g filter={`url(#${id}s)`} opacity=".7">{body.soft.map((d, i) => d && <path key={i} d={d} fill={['#a75f43', '#8d4a33', '#6f3524'][i]} opacity={[.2, .24, .3][i]}/>)}</g>
      <path d={body.fine} fill="#8f5a47" opacity=".6"/>
    </g>
    <path d={body.outline} fill="none" stroke="#8f5a47" strokeWidth=".9" strokeLinejoin="round" pointerEvents="none"/>
    {soles.length > 0 && sides.map(s => { const { outline, toes } = solePaths(s); return <g key={s}>
      <g clipPath={`url(#${id}f${s})`}>{soles.map((a, i) => <path key={i} d={areaPath(a as SensoryArea, s)} fill={fill(a.id)} stroke="#fff" strokeWidth=".8" data-area={a.id}/>)}
        <path d={outline} fill="none" stroke="#54303a" strokeWidth="4.2" opacity=".24" filter={`url(#${id}e)`} pointerEvents="none"/><path d={toes} fill="none" stroke="#8f5a47" strokeWidth=".7" strokeLinecap="round" pointerEvents="none"/></g>
      <path d={outline} fill="none" stroke="#8f5a47" strokeWidth=".9" strokeLinejoin="round" pointerEvents="none"/></g>; })}
    {marked(areas) && border('m')}
    {marked(soles) && sides.filter(s => sides.length === 1 || s === half).map(s => <g key={s}>{border('n' + s)}</g>)}
    {soles.length > 0 && <text x="155.4" y="343.6" fontSize="4.6" fontWeight="500" fill="#5a3036">Ayak tabanı</text>}
    <g className="sensory-labels">{roots ? <>{rootLabels(areas as readonly SensoryArea[])}{rootLabels(soles as readonly SensoryArea[], 's')}</> : <>{nerveLabels(once(areas as readonly NerveArea[]))}{nerveLabels(once(soles as readonly NerveArea[]), 's')}</>}</g>
  </svg>;
}

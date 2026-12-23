import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { sensoryLevels, levels, type ClinicalSide } from './clinical-model';
import { ClinicalLink } from './clinical-navigation';
import { Segments } from './comparison-stage';
import { areasOf, faceOf, SensoryFigure, type Face, type SensoryMode } from './sensory-figure';
import { FROM_BEHIND, SENSORY_LOOK, SKIN_NERVES } from './sensory-map-data';
import { LOOKALIKES } from './spine-clinic-data';
import { levelOfArea, type MapFrame, type MapMode, type MapState } from './spine-clinic-route';

export type MapView = 'front' | 'back';
type Props = {
  className?: string;
  /** A phone has room for one view of the body (the names of the nerves need that room on a desktop), and for numbers instead of the names of the nerves. */
  phone?: boolean;
  level: string;
  side: ClinicalSide;
  state: MapState;
  onState: (state: MapState) => void;
  onPick: (level: string, side: ClinicalSide, view: MapView) => void;
};

const FRAMES: readonly (readonly [MapFrame, string])[] = [['hepsi', 'Ön ve arka'], ['on', 'Ön'], ['arka', 'Arka']];
export const MAP_MODES: readonly (readonly [MapMode, string])[] = [['sinir', 'Periferik sinir'], ['ikisi', 'Kökle yan yana']];
const zoomLevels = [1, 1.25, 1.5, 2, 2.5, 3, 4];
type Size = { width: number; height: number };
type Camera = { step: number; x: number; y: number };
const initialCamera: Camera = { step: 0, x: 0, y: 0 };
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function viewport(size: Size, step: number, aspect: number) {
  const ratio = aspect || size.width / size.height, zoom = zoomLevels[step];
  const width = Math.max(size.width, size.height * ratio) / zoom, height = Math.max(size.height, size.width / ratio) / zoom;
  return { width, height, x: (size.width - width) / 2, y: (size.height - height) / 2 };
}
function constrain(size: Size, camera: Camera): Camera {
  if (camera.step === 0) return initialCamera;
  // Allow panning to the edge, while keeping the camera center over the drawing.
  return { ...camera, x: clamp(camera.x, -size.width / 2, size.width / 2), y: clamp(camera.y, -size.height / 2, size.height / 2) };
}
type ZoomAnchor = { x: number; y: number };
const center: ZoomAnchor = { x: .5, y: .5 };
function zoomAt(size: Size, camera: Camera, aspect: number, delta: number, target: ZoomAnchor): Camera {
  const current = constrain(size, camera), step = clamp(current.step + delta, 0, zoomLevels.length - 1);
  if (step === current.step) return current;
  const previous = viewport(size, current.step, aspect), next = viewport(size, step, aspect);
  return constrain(size, { step, x: current.x + (target.x - .5) * (previous.width - next.width), y: current.y + (target.y - .5) * (previous.height - next.height) });
}
const zoomAnchor = (bounds: DOMRect, clientX: number, clientY: number): ZoomAnchor => ({
  x: clamp((clientX - bounds.left) / bounds.width, 0, 1), y: clamp((clientY - bounds.top) / bounds.height, 0, 1),
});
type Drag = { pointer: number; x: number; y: number; scale: number; camera: Camera; moved: boolean };

/** The areas of a level: S4 and S5 are examined together. */
const areasOfLevel = (level: string) => level === 'S4–5' ? ['S4', 'S5'] : [level];
/** The half of the drawing on which a side of the body lies; from in front the left side is on the right. */
const halfOf = (side: ClinicalSide, face: Face) => (side === 'left') === (face === 'on') ? 1 as const : -1 as const;

/** The sensory map: roots (Kök düzeyi), skin nerves or two areas (Sinirler) that are easily mixed up side by side. */
export default function DermatomeMap({ className, phone, level, side, state, onState, onPick }: Props) {
  const { mode } = state, map: SensoryMode = mode === 'sinir' ? 'sinir' : 'kok';
  const nerve = mode === 'sinir' && state.area && SKIN_NERVES[state.area] ? state.area : undefined;
  const pair = mode === 'ikisi' ? LOOKALIKES.find(l => l.id === state.area) ?? LOOKALIKES[0] : undefined;
  const on = map === 'sinir' ? nerve ? [nerve] : [] : areasOfLevel(level);
  const frame: MapFrame = state.frame ?? (!phone && map === 'kok' ? 'hepsi' : !on.length ? 'on' : FROM_BEHIND.includes(on[0]) ? 'arka' : faceOf(map, on));
  const faces: Face[] = pair ? [FROM_BEHIND.includes(pair.root) ? 'arka' : 'on'] : frame === 'hepsi' ? ['on', 'arka'] : [frame];
  const box = pair ? [64, 148, 82, 200] as const : map === 'kok' || phone ? [34, 4, 142, 346] as const : [-50, 4, 312, 346] as const;
  const count = pair ? 2 : faces.length, wide = box[2] * count, high = box[3];
  const [camera, setCamera] = useState(initialCamera), [aspect, setAspect] = useState(0);
  const dragStart = useRef<Drag | null>(null), lastTarget = useRef<ZoomAnchor>(center), art = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = art.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setAspect(width / height);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const zoom = zoomLevels[camera.step], shownCamera = constrain({ width: wide, height: high }, camera), window = viewport({ width: wide, height: high }, camera.step, aspect);
  // An area chosen from the list may lie on the other side of the body than the one shown.
  const chosenAreas = on.join(' '), before = useRef(chosenAreas);
  useEffect(() => {
    if (before.current === chosenAreas) return;
    before.current = chosenAreas;
    if ((state.frame === 'on' || state.frame === 'arka') && on.length && !on.some(id => areasOf(map, state.frame as Face).some(a => a.id === id))) onState({ ...state, frame: undefined });
  });
  const resetZoom = () => { lastTarget.current = center; setCamera(initialCamera); };
  // Another part of the drawing starts whole.
  useEffect(() => { lastTarget.current = center; setCamera(initialCamera); }, [mode, frame, pair?.id]);
  useEffect(() => {
    const element = art.current;
    if (!element) return;
    let previous = -Infinity, previousDirection = 0;
    const wheel = (event: WheelEvent) => {
      if (!event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const direction = event.deltaY < 0 ? 1 : -1;
      if (direction === previousDirection && event.timeStamp - previous < 100) return;
      previous = event.timeStamp;
      previousDirection = direction;
      const target = zoomAnchor(element.getBoundingClientRect(), event.clientX, event.clientY);
      lastTarget.current = target;
      setCamera(current => zoomAt({ width: wide, height: high }, current, aspect, direction, target));
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, [wide, high, aspect]);
  const changeZoom = (delta: number) => { const target = lastTarget.current; setCamera(current => zoomAt({ width: wide, height: high }, current, aspect, delta, target)); };

  const startDrag = (event: PointerEvent<SVGSVGElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    dragStart.current = null;
    lastTarget.current = zoomAnchor(event.currentTarget.getBoundingClientRect(), event.clientX, event.clientY);
    const matrix = event.currentTarget.getScreenCTM();
    if (zoom === 1 || !matrix?.a) return;
    dragStart.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, scale: Math.abs(matrix.a), camera: shownCamera, moved: false };
  };
  const moveDrag = (event: PointerEvent<SVGSVGElement>) => {
    const start = dragStart.current;
    if (!start || start.pointer !== event.pointerId || !event.buttons) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (!start.moved) {
      if (Math.hypot(dx, dy) < 5) return;
      start.moved = true;
      lastTarget.current = center;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setCamera(constrain({ width: wide, height: high }, { ...start.camera, x: start.camera.x - dx / start.scale, y: start.camera.y - dy / start.scale }));
  };
  const pan = (event: KeyboardEvent) => {
    const move = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[event.key];
    if (zoom === 1 || !move) return;
    event.preventDefault();
    setCamera(constrain({ width: wide, height: high }, { ...shownCamera, x: shownCamera.x + move[0] * 15, y: shownCamera.y + move[1] * 15 }));
  };
  const pick = (event: MouseEvent<SVGSVGElement>) => {
    if (pair || dragStart.current?.moved) return;
    const target = (event.target as Element).closest<SVGGraphicsElement>('[data-area]'), area = target?.getAttribute('data-area'), matrix = target?.getScreenCTM();
    const face = target?.closest('[data-face]')?.getAttribute('data-face') as Face | undefined;
    if (!target || !area || !face) return;
    // An area belongs to the half that was tapped; a tap on the midline keeps the side.
    const x = matrix ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()).x - 105 : 0;
    const next = Math.abs(x) < 1.5 ? side : (x > 0) === (face === 'on') ? 'left' : 'right';
    // The tapped view stays; it may have been chosen by the area before.
    if (map === 'sinir' || phone && !state.frame) onState({ mode, area: map === 'sinir' ? area : undefined, frame });
    onPick(map === 'sinir' ? level : levelOfArea(area), next, face === 'on' ? 'front' : 'back');
  };

  const sideName = side === 'left' ? 'Sol' : 'Sağ', title = pair ? pair.title : map === 'sinir' ? nerve && SKIN_NERVES[nerve].name : level;
  const figures: { key: string; mode: SensoryMode; face: Face; on: readonly string[]; note?: string }[] = pair
    ? [{ key: 'kok', mode: 'kok', face: faces[0], on: [pair.root], note: `${pair.root} dermatomu` }, { key: 'sinir', mode: 'sinir', face: faces[0], on: pair.areas, note: pair.nerve }]
    : faces.map(face => ({ key: map + face, mode: map, face, on: on.filter(id => areasOf(map, face).some(a => a.id === id)) }));
  return (
    <figure className={`dermatome-map ${className ?? ''}`} aria-label="Etkileşimli duyu haritası" data-frame={frame} data-mode={mode}>
      <div className="dermatome-map-header">
        <h2>{pair ? 'Kök mü, periferik sinir mi?' : map === 'kok' ? 'Dermatom haritası' : 'Periferik sinir haritası'}</h2>
        {mode !== 'kok' && <Segments label="Harita" value={mode} options={MAP_MODES} onChange={next => { if (next !== mode) onState({ mode: next, frame: next === 'ikisi' ? undefined : state.frame }); }}/>}
        {!pair && <div className="dermatome-map-views" role="group" aria-label="Harita açısı">
          {FRAMES.map(([id, name]) => <Button key={id} variant={frame === id ? 'default' : 'outline'} aria-pressed={frame === id} onClick={() => onState({ ...state, frame: id })}>{name}</Button>)}
        </div>}
        <div className="dermatome-map-zoom" role="group" aria-label="Harita yakınlaştırma">
          <Button type="button" variant="outline" size="icon-sm" onClick={() => changeZoom(-1)} disabled={!camera.step}
            aria-label="Uzaklaştır" title="Uzaklaştır"><Minus size={17} /></Button>
          <Button type="button" variant="ghost" size="sm" onClick={resetZoom} disabled={!camera.step}
            aria-label={`Yakınlaştırma: %${Math.round(zoom * 100)}. Yakınlaştırmayı sıfırla`} title="Yakınlaştırmayı sıfırla">{Math.round(zoom * 100)}%</Button>
          <Button type="button" variant="outline" size="icon-sm" onClick={() => changeZoom(1)} disabled={camera.step === zoomLevels.length - 1}
            aria-label="Yakınlaştır" title="Yakınlaştır"><Plus size={17} /></Button>
        </div>
      </div>
      <div className="dermatome-map-canvas">
        <div ref={art} className="dermatome-map-art" data-zoomed={zoom > 1} role="region" tabIndex={zoom > 1 ? 0 : undefined} onKeyDown={pan}
          aria-label="Duyu haritası. Bir noktaya dokunup + veya − kullan ya da fare tekerleğini çevir.">
          <svg viewBox={`${window.x + shownCamera.x} ${window.y + shownCamera.y} ${window.width} ${window.height}`} aria-hidden="true" data-pick={!pair || undefined}
            onPointerDown={startDrag} onPointerMove={moveDrag} onPointerCancel={() => { dragStart.current = null; }} onClick={pick}>
            {figures.map((f, i) => <SensoryFigure key={f.key} mode={f.mode} face={f.face} on={!pair && on.length && !f.on.length ? ['yok'] : f.on} half={pair || !on.length ? undefined : halfOf(side, f.face)} at={[i * box[2], 0]} look={SENSORY_LOOK[f.mode]}
              names={pair ? 'none' : phone ? 'number' : 'beside'} legs={!!pair} box={box} label={f.note ?? ''}/>)}
          </svg>
        </div>
      </div>
      {pair ? <div className="dermatome-map-pair">{figures.map(f => <p key={f.key}><strong>{f.mode === 'kok' ? 'Kök haritası' : 'Periferik sinir haritası'}</strong> {f.note}</p>)}</div>
        : <div className="dermatome-mobile-root">
          {map === 'kok' ? <>
            <p><strong>{level} · {sideName}</strong> {sensoryLevels.find(item => item.id === level)?.sensory}</p>
            {levels.some(item => item.id === level) && <ClinicalLink route={{ lesson: 'clinical', clinicalMode: 'myotomes', clinicalLevel: level, side }}>Kasları gör</ClinicalLink>}
          </> : nerve ? <>
            <p><strong>{SKIN_NERVES[nerve].name} · {sideName}</strong> {SKIN_NERVES[nerve].area}</p>
            {SKIN_NERVES[nerve].card && <ClinicalLink route={{ lesson: 'nerve-cards', compare: SKIN_NERVES[nerve].card }}>Sinir kartı</ClinicalLink>}
          </> : <p>Numaraların adı aşağıdaki listede. Bir alana dokun; adı burada yazar.</p>}
        </div>}
      <div className="dermatome-map-status">
        <div className="dermatome-map-selection" aria-live="polite"><strong>{title ? pair ? title : `${title} · ${sideName}` : 'Haritada bir alana dokun.'}</strong></div>
      </div>
      <figcaption>
        <span className="dermatome-map-zoom-hint">Bir noktaya dokun, ardından + veya − kullan. Fare tekerleği imlecin olduğu yeri yakınlaştırır.</span>
        Sınırlar yaklaşıktır; komşu alanlar örtüşür, kişiden kişiye değişir.
      </figcaption>
    </figure>
  );
}

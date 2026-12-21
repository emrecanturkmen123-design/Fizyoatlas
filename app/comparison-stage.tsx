import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { MinusIcon, PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Atlas } from './anatomy';
import type { ComparisonFrame } from './comparison-options';
import { comparisonView, paintComparison, pixelsPerMetre, type ComparisonCamera, type ComparisonItem } from './comparison-render';
import type { RenderMesh, View3 } from './finding-render';
import { decodeModelResponse } from './model-download';

const cache = new Map<string, Promise<ArrayBuffer>>(), cacheBytes = new Map<string, number>();
function loadChunk(atlas: Atlas, index: number) {
  const c = atlas.chunks[index], url = c.gzip && typeof DecompressionStream !== 'undefined' ? c.gzip : c.url;
  if (!cache.has(url)) {
    const task = fetch(url).then(r => {
      if (!r.ok) throw Error('Model yüzeyleri yüklenemedi.');
      return decodeModelResponse(r, c.bytes, url.endsWith('.gz'));
    }).catch(e => { cache.delete(url); cacheBytes.delete(url); throw e; });
    cache.set(url, task);
    cacheBytes.set(url, c.bytes);
    while (cache.size > 1 && [...cacheBytes.values()].reduce((a, b) => a + b, 0) > 24 * 1024 * 1024) {
      const old = cache.keys().next().value!;
      cache.delete(old);
      cacheBytes.delete(old);
    }
  }
  return cache.get(url)!;
}

/** Source surfaces of the given parts; the last complete set stays while the next one loads. */
export function useComparisonMeshes(atlas: Atlas, ids: readonly string[]) {
  const key = [...new Set(ids)].sort().join(' ');
  const [meshes, setMeshes] = useState<ReadonlyMap<string, RenderMesh>>(new Map());
  const [error, setError] = useState(''), [loading, setLoading] = useState(true), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    const wanted = new Set(key.split(' ')), parts = atlas.parts.filter(p => wanted.has(p.id));
    setLoading(true);
    setError('');
    Promise.all([...new Set(parts.map(p => p.chunk))].map(async i => [i, await loadChunk(atlas, i)] as const)).then(chunks => {
      if (!active) return;
      const buffers = new Map(chunks);
      setMeshes(new Map(parts.map(part => {
        const buffer = buffers.get(part.chunk)!;
        return [part.id, {
          part,
          positions: new Float32Array(buffer, part.positions, part.vertexCount * 3),
          normals: new Int16Array(buffer, part.normals, part.vertexCount * 3),
          indices: new Uint32Array(buffer, part.indices, part.indexCount),
        }];
      })));
      setLoading(false);
    }).catch(e => { if (active) { setError(e.message); setLoading(false); } });
    return () => { active = false; };
  }, [atlas, key, attempt]);
  return { meshes, error, loading, retry: () => setAttempt(n => n + 1) };
}

export function ComparisonStatus({ loading, error, retry }: { loading: boolean; error: string; retry: () => void }) {
  if (error) return <p className="cmp-status" role="alert">{error} <Button onClick={retry}>Yeniden dene</Button></p>;
  return loading ? <p className="cmp-status" role="status">Kaynak yüzeyler hazırlanıyor…</p> : null;
}

const turnBy = (yaw: number) => ((Math.round(yaw) + 180) % 360 + 360) % 360 - 180;
const tiltTo = (pitch: number) => Math.max(-80, Math.min(80, Math.round(pitch)));
const NOTHING: ComparisonItem[] = [];

export function ComparisonCanvas({ label, context, first, second = NOTHING, mix = 0, frame, camera, onCamera, onView }: {
  label: string; context: ComparisonItem[]; first: ComparisonItem[]; second?: ComparisonItem[]; mix?: number;
  frame: ComparisonFrame; camera: ComparisonCamera; onCamera: (camera: ComparisonCamera) => void;
  /** Called with what is on screen, so labels can follow the model. */
  onView?: (view: View3, width: number, height: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null), drag = useRef<{ x: number; y: number; camera: ComparisonCamera } | undefined>(undefined);
  const painted = useRef(false), seen = useRef(onView);
  seen.current = onView;
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const measure = () => setSize(old => old.width === canvas.clientWidth && old.height === canvas.clientHeight ? old
      : { width: canvas.clientWidth, height: canvas.clientHeight });
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(canvas);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext('2d'), { width, height } = size;
    if (!canvas || !ctx || width < 8 || height < 8) return;
    const view = comparisonView(frame.center, camera, pixelsPerMetre(frame, camera.pitch, width, height));
    const paint = (fine: boolean) => {
      // A busy phone can reach the sharp picture first; the late quick one must not cover it.
      if (fine) cancelAnimationFrame(quick);
      const scale = fine ? 2 : .75;
      const pixels = paintComparison({ width, height, scale, view, context, first, second, mix, fine });
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.putImageData(new ImageData(pixels, canvas.width, canvas.height), 0, 0);
      painted.current = true;
    };
    // A quick picture follows the hand; the sharp one with shadows comes when it rests.
    const quick = painted.current ? requestAnimationFrame(() => paint(false)) : 0;
    const sharp = setTimeout(() => paint(true), painted.current ? 140 : 0);
    seen.current?.(view, width, height);
    return () => { cancelAnimationFrame(quick); clearTimeout(sharp); };
  }, [size, context, first, second, mix, frame, camera]);

  const start = (e: PointerEvent<HTMLCanvasElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, camera };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const from = drag.current;
    if (from) onCamera({ ...from.camera, yaw: turnBy(from.camera.yaw - (e.clientX - from.x) * 0.5), pitch: tiltTo(from.camera.pitch + (e.clientY - from.y) * 0.35) });
  };
  const stop = () => { drag.current = undefined; };
  return <canvas ref={ref} role="img" aria-label={label} onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}/>;
}

/** One camera for every picture on the screen. `home` is the side from which the subject is seen best. */
export function ComparisonCameraBar({ camera, home, onCamera, side = 'right', children }: {
  camera: ComparisonCamera; home: number; onCamera: (camera: ComparisonCamera) => void; side?: 'right' | 'left'; children?: React.ReactNode;
}) {
  const zoom = (value: number) => onCamera({ ...camera, zoom: Math.round(Math.max(.5, Math.min(3, value)) * 100) / 100 });
  const sliders = [
    { label: 'Dönüş', aria: 'Ortak kamera dönüşü', min: -180, max: 180, step: 1, value: camera.yaw, text: `${camera.yaw}°`, spoken: `${camera.yaw} derece`, change: (yaw: number) => onCamera({ ...camera, yaw }) },
    { label: 'Eğim', aria: 'Ortak kamera eğimi', min: -80, max: 80, step: 1, value: camera.pitch, text: `${camera.pitch}°`, spoken: `${camera.pitch} derece`, change: (pitch: number) => onCamera({ ...camera, pitch }) },
    { label: 'Yakınlık', aria: 'Ortak kamera yakınlığı', min: .5, max: 3, step: .05, value: camera.zoom, text: `${camera.zoom.toFixed(2)}×`, spoken: `${camera.zoom.toFixed(2)} kat`, change: zoom },
  ];
  const views = useMemo(() => [['Ön', 0], ['Arka', 180], ['Yan', side === 'right' ? 90 : -90]] as const, [side]);
  return <div className="cmp-camera" role="group" aria-label="Ortak kamera ayarları">
    <div className="cmp-camera-row">
      {views.map(([label, yaw]) => <Button key={label} variant="ghost" aria-pressed={camera.pitch === 0 && (camera.yaw === yaw || yaw === 180 && camera.yaw === -180)} onClick={() => onCamera({ ...camera, yaw, pitch: 0 })}>{label}</Button>)}
      <Button variant="ghost" size="icon" aria-label="Uzaklaştır" onClick={() => zoom(camera.zoom / 1.25)}><MinusIcon aria-hidden="true"/></Button>
      <Button variant="ghost" size="icon" aria-label="Yakınlaştır" onClick={() => zoom(camera.zoom * 1.25)}><PlusIcon aria-hidden="true"/></Button>
      <Button variant="ghost" onClick={() => onCamera({ yaw: home, pitch: 0, zoom: 1 })}>Sıfırla</Button>
      {children}
    </div>
    <details className="cmp-fine"><summary>İnce ayar</summary><div>{sliders.map(s => <label key={s.aria}><span>{s.label}<output>{s.text}</output></span>
      <input type="range" aria-label={s.aria} aria-valuetext={s.spoken} min={s.min} max={s.max} step={s.step} value={s.value} onChange={e => s.change(Number(e.target.value))}/>
    </label>)}</div></details>
  </div>;
}

export function Segments<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }) {
  return <div className="cmp-segments" role="group" aria-label={label}>{options.map(([id, name]) =>
    <Button key={id} variant="ghost" aria-pressed={id === value} onClick={() => onChange(id)}>{name}</Button>)}</div>;
}

import { useState, type ReactNode } from 'react';
import type { Atlas } from './anatomy';
import type { ComparisonFrame } from './comparison-options';
import { projectPoint, type ComparisonCamera, type ComparisonItem } from './comparison-render';
import { ComparisonCameraBar, ComparisonCanvas, ComparisonStatus } from './comparison-stage';
import type { View3 } from './finding-render';

export const SPINE_COLORS = { main: '#c8372d', other: '#e7a58f', area: '#2f8f5b', nearby: '#b9d3b4', skin: '#ecd8ca', bone: '#e9e2d0', nerve: '#eebe3c' };

export type SpineLabel = { text: string; at: readonly number[]; strong?: boolean };
export type SpineFigure = { id: string; title: string; note?: string; label: string; context: ComparisonItem[]; first: ComparisonItem[]; frame: ComparisonFrame; labels?: readonly SpineLabel[] };

function Figure({ figure, camera, onCamera, ready }: { figure: SpineFigure; camera: ComparisonCamera; onCamera: (camera: ComparisonCamera) => void; ready: boolean }) {
  const [seen, setSeen] = useState<{ view: View3; width: number; height: number }>();
  return <figure>
    <ComparisonCanvas label={figure.label} context={figure.context} first={figure.first} frame={figure.frame} camera={camera} onCamera={onCamera} onView={(view, width, height) => setSeen({ view, width, height })}/>
    {ready && seen && figure.labels && <div className="spine-labels" aria-hidden="true">{figure.labels.map((l, i) => {
      const [x, y] = projectPoint(l.at, seen.view, seen.width, seen.height);
      return x > 0 && x < seen.width && y > 0 && y < seen.height && <span key={i} data-strong={l.strong || undefined} style={{ left: `clamp(${(l.text.length * .28 + .7).toFixed(1)}em, ${x}px, calc(100% - ${(l.text.length * .28 + .7).toFixed(1)}em))`, top: y }}>{l.text}</span>;
    })}</div>}
    <figcaption>{figure.title}{figure.note && <small>{figure.note}</small>}</figcaption>
  </figure>;
}

/** The models of a spine page, side by side under one camera, with the colour key below. */
export function SpineStage({ figures, camera, onCamera, home, keys, status, top, tilt = 0 }: {
  figures: SpineFigure[]; camera: ComparisonCamera; onCamera: (camera: ComparisonCamera) => void; home: number; tilt?: number;
  keys: readonly (readonly [color: string, label: string])[]; status: { loading: boolean; error: string; retry: () => void }; top?: ReactNode;
}) {
  const ready = !status.loading && !status.error;
  return <div className="cmp-stage">
    {top}
    <div className="cmp-views">{figures.map(f => <Figure key={f.id} figure={f} camera={camera} onCamera={onCamera} ready={ready}/>)}<ComparisonStatus {...status}/></div>
    <ComparisonCameraBar camera={camera} home={home} onCamera={next => onCamera(next.yaw === home && next.pitch === 0 && next.zoom === 1 ? { ...next, pitch: tilt } : next)}>
      <span className="cmp-key spine-key">{keys.map(([color, label]) => <span key={label}><i style={{ background: color }}/>{label}</span>)}</span>
    </ComparisonCameraBar>
  </div>;
}

export function Facts({ rows }: { rows: readonly (readonly [string, ReactNode] | false | undefined)[] }) {
  return <dl className="spine-facts">{rows.map(row => row && <div key={row[0]}><dt>{row[0]}</dt><dd>{row[1]}</dd></div>)}</dl>;
}

export function Sources({ list }: { list: readonly (readonly [name: string, url: string])[] }) {
  return <details className="spine-sources"><summary>Kaynaklar</summary><ul>{list.map(([name, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{name}</a></li>)}</ul></details>;
}

const LEG = /^(right (hip bone|femur|tibia|fibula|patella|talus|calcaneus|cuboid bone|.*metatarsal bone|.*cuneiform bone)|navicular bone of right foot|.*phalanx of right .*toe|sacrum|coccyx|(first|second|third|fourth|fifth) lumbar vertebra|intervertebral disk of (first|second|third|fourth|fifth) lumbar vertebra)$/i;
/** Lumbar spine, pelvis and right leg. */
export const legBones = (atlas: Atlas) => atlas.parts.filter(p => p.system === 'skeletal' && LEG.test(p.name));
export const skinPart = (atlas: Atlas) => atlas.parts.find(p => p.system === 'integumentary' && p.name === 'Skin')!;
/** The same height and scale for the skin (both legs) and for the bones and muscles of the right leg. */
export const legFrame = (x: number): ComparisonFrame => ({ center: [x, .535, -.005], span: 1.15, radius: .2, half: .555 });

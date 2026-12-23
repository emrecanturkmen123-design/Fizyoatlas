import { ArrowDownIcon, ArrowLeftIcon, CheckIcon } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Atlas, Part } from './anatomy';
import { footDropSource, upperLimbSource } from './clinical-learning-questions';
import ClinicalNavigation, { ClinicalLink } from './clinical-navigation';
import { boundsFrame, type ComparisonFrame } from './comparison-options';
import { contextColor, projectPoint, type ComparisonCamera, type ComparisonItem } from './comparison-render';
import { ComparisonCameraBar, ComparisonCanvas, ComparisonStatus, Segments, useComparisonMeshes } from './comparison-stage';
import { elementsFor } from './education-data';
import type { RenderMesh, View3 } from './finding-render';
import { NERVES, nerveParts } from './innervation';
import { SensoryDiagram } from './neuro-practice';
import type { WorkspaceRoute } from './workspace-route';

type PairId = 'l5-fibular' | 'c8-t1';
export const neuroPair = (value?: string): PairId => value === 'c8-t1' ? 'c8-t1' : 'l5-fibular';

type Finding = {
  label: string; root: string; nerve: string; target: string;
  /** Whether the finding is expected with the root and with the nerve. */
  affected: readonly [boolean, boolean];
  muscle?: string; card?: WorkspaceRoute; area?: 'foot' | 'forearm' | 'hand';
};
const muscleFinding = (muscle: string): Pick<Finding, 'muscle' | 'card'> => ({ muscle, card: { lesson: 'study', muscle, side: 'right' } });

const PAIRS: Record<PairId, { label: string; names: readonly [string, string]; level: string; nerve: string; nerveName: string; caseId: string; source: string; home: number; findings: readonly Finding[] }> = {
  'l5-fibular': {
    label: 'L5 ve fibular sinir', names: ['L5 kökü', 'Ortak fibular sinir'], level: 'L5', nerve: 'common-fibular', nerveName: 'Fibular sinir ve dalları', caseId: 'foot-drop', source: footDropSource, home: 35,
    findings: [
      { label: 'İnversiyon', root: 'Tibialis posterior zayıf olabilir.', nerve: 'Tibialis posterior genellikle korunur.', target: 'M. tibialis posterior', affected: [true, false], ...muscleFinding('tibialis posterior') },
      { label: 'Kalça abdüksiyonu', root: 'Gluteus medius zayıflayabilir.', nerve: 'Gluteus medius genellikle korunur.', target: 'M. gluteus medius', affected: [true, false], ...muscleFinding('gluteus medius') },
      { label: 'Dorsifleksiyon ve başparmak ekstansiyonu', root: 'Zayıflayabilir.', nerve: 'Zayıflayabilir.', target: 'M. extensor hallucis longus', affected: [true, true], ...muscleFinding('extensor hallucis longus') },
      { label: 'Eversiyon', root: 'Zayıflayabilir.', nerve: 'Yüzeyel fibular liflerin etkilenmesiyle zayıflayabilir.', target: 'M. fibularis longus', affected: [true, true], ...muscleFinding('fibularis longus') },
      { label: 'Ayak sırtı duyusu', root: 'Duyu değişikliği görülebilir.', nerve: 'Duyu değişikliği görülebilir. Dağılım tutulan dala göre değişebilir.', target: 'L5 anahtar duyu noktası', affected: [true, true], area: 'foot' },
    ],
  },
  'c8-t1': {
    label: 'C8–T1 ve ulnar sinir', names: ['C8–T1 kökleri', 'Dirsekte ulnar sinir'], level: 'C8', nerve: 'ulnar', nerveName: 'N. ulnaris', caseId: 'ulnar-hand', source: upperLimbSource, home: -150,
    findings: [
      { label: 'Medial önkol duyusu', root: 'Etkilenebilir.', nerve: 'Genellikle korunur.', target: 'Medial önkol', affected: [true, false], area: 'forearm' },
      { label: 'Başparmak palmar abdüksiyonu', root: 'Median sinirle uyarılan bu kas zayıflayabilir.', nerve: 'İzole ulnar nöropatide genellikle korunur.', target: 'M. abductor pollicis brevis', affected: [true, false], ...muscleFinding('abductor pollicis brevis') },
      { label: 'Küçük ve yüzük parmağı duyusu', root: 'Duyu değişikliği görülebilir.', nerve: 'Küçük parmak ve yüzük parmağının ulnar yarısı etkilenebilir.', target: 'C8 anahtar duyu noktası', affected: [true, true], area: 'hand' },
      { label: 'İnterosseöz kasların kuvveti', root: 'Zayıflayabilir.', nerve: 'Zayıflayabilir.', target: 'İnterosseöz kaslar', affected: [true, true], card: { lesson: 'study', nerve: 'ulnar', side: 'right' } },
    ],
  },
};
const AFFECTED = '#d9432b', SPARED = '#148a6a';
const status = (f: Finding, who: 0 | 1) => !f.affected[who] ? 'Genellikle korunur' : f.area ? 'Duyu değişebilir' : 'Zayıflayabilir';

const LEG_BONES = /^(right (hip bone|femur|tibia|fibula|patella|talus|calcaneus|cuboid bone|.*metatarsal bone|.*cuneiform bone)|.*right foot.*|right .*toe|.*right .*toe|sacrum|(fourth|fifth) lumbar vertebra)$/i;
const ARM_BONES = /^(right (humerus|radius|ulna|scaphoid.*|lunate.*|triquetral.*|pisiform.*|trapez.*|capitate.*|hamate.*)|.*right .*(metacarpal|finger|thumb).*|.*right hand)$/i;
const SENSORY_BONE = { foot: /^right third metatarsal bone$/i, hand: /^proximal phalanx of right little finger$/i, forearm: /^right ulna$/i };

/** Right side of the atlas: the limb's bones, the nerve and the parts each finding points at. */
export function neurologyParts(atlas: Atlas, id: PairId) {
  const pair = PAIRS[id], leg = id === 'l5-fibular', named = (pattern: RegExp, system: string) => atlas.parts.filter(p => p.system === system && pattern.test(p.name)).map(p => p.id);
  const right = (key: string) => elementsFor(atlas, [key]).filter(part => /\bright\b/i.test(atlas.parts.find(p => p.id === part)!.name));
  return {
    bones: named(leg ? LEG_BONES : ARM_BONES, 'skeletal'),
    nerve: leg ? named(/^right (common|deep|superficial) fibular nerve$/i, 'nervous') : nerveParts(atlas, NERVES.find(n => n.id === pair.nerve)!, 'right').map(p => p.id),
    targets: pair.findings.map(f => f.area ? named(SENSORY_BONE[f.area], 'skeletal') : f.muscle ? right(f.muscle) : named(/interosseous of right hand/i, 'muscular')),
  };
}

function sensoryPoint(area: NonNullable<Finding['area']>, bone: RenderMesh): number[] {
  const { center } = boundsFrame([bone.part.bounds]);
  if (area === 'hand') return [center[0], center[1], center[2] - .012];
  if (area === 'forearm') return [center[0] + .022, center[1] - .02, center[2]];
  const p = bone.positions;
  let front = 0;
  for (let i = 3; i < p.length; i += 3) if (p[i + 2] > p[front + 2]) front = i;
  return [p[front], p[front + 1] + .014, p[front + 2] - .006];
}

function ball(center: readonly number[], radius: number): RenderMesh {
  const positions: number[] = [], normals: number[] = [], indices: number[] = [];
  for (let a = 0; a <= 10; a++) for (let b = 0; b <= 16; b++) {
    const t = a / 10 * Math.PI, u = b / 16 * Math.PI * 2, n = [Math.sin(t) * Math.cos(u), Math.cos(t), Math.sin(t) * Math.sin(u)];
    positions.push(...n.map((v, i) => center[i] + v * radius));
    normals.push(...n.map(v => v * 32767));
    if (a < 10 && b < 16) { const k = a * 17 + b; indices.push(k, k + 1, k + 17, k + 1, k + 18, k + 17); }
  }
  const part: Part = { id: 'sensory-point', name: 'Duyu noktası', conceptId: '', system: 'sensory', chunk: 0, positions: 0, normals: 0, indices: 0, vertexCount: positions.length / 3, indexCount: indices.length, bounds: [center.map(v => v - radius), center.map(v => v + radius)] };
  return { part, positions: new Float32Array(positions), normals: new Int16Array(normals), indices: new Uint32Array(indices) };
}

export default function NeurologyComparison(props: { atlas: Atlas; pair: string; clinical?: boolean; onPair: (pair: PairId) => void; onClose: () => void }) {
  return <PairComparison key={props.pair} {...props}/>;
}

function PairComparison({ atlas, pair: id, clinical, onPair, onClose }: Parameters<typeof NeurologyComparison>[0]) {
  const pairId = neuroPair(id), pair = PAIRS[pairId], { findings, names } = pair;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const [who, setWho] = useState<0 | 1>(0), [index, setIndex] = useState<number>();
  const [camera, setCamera] = useState<ComparisonCamera>({ yaw: pair.home, pitch: 0, zoom: 1 });
  const parts = useMemo(() => neurologyParts(atlas, pairId), [atlas, pairId]);
  const { meshes, error, loading, retry } = useComparisonMeshes(atlas, [...parts.bones, ...parts.nerve, ...parts.targets.flat()]);

  const model = useMemo(() => {
    const find = (ids: readonly string[]) => ids.flatMap(part => meshes.get(part) ?? []);
    const targets = findings.map((f, i) => {
      const own = find(parts.targets[i]);
      return f.area && own[0] ? [ball(sensoryPoint(f.area, own[0]), pairId === 'c8-t1' ? .009 : .013)] : own;
    });
    // The upper arm leads out of the picture: the findings are in the forearm and hand.
    const whole = find(parts.bones).filter(m => !/humerus/i.test(m.part.name));
    return {
      bones: find(parts.bones).map((mesh): ComparisonItem => ({ mesh, color: contextColor('skeletal') })),
      nerve: find(parts.nerve).map((mesh): ComparisonItem => ({ mesh, color: contextColor('nervous') })),
      targets, whole: boundsFrame(whole.map(m => m.part.bounds)), frames: targets.map(own => boundsFrame(own.map(m => m.part.bounds))),
    };
  }, [meshes, parts, findings, pairId]);
  const shown = useMemo(() => [...model.targets.flatMap((own, i) => own.map((mesh): ComparisonItem => ({ mesh, color: findings[i].affected[who] ? AFFECTED : SPARED }))), ...model.nerve], [model, findings, who]);
  const frame = useMemo((): ComparisonFrame => {
    if (index === undefined) return { ...model.whole, radius: model.whole.radius * .85, half: model.whole.half * .9 };
    const own = model.frames[index], least = findings[index].area ? .13 : .06;
    return { ...own, radius: Math.max(least, own.radius * 1.4), half: Math.max(least, own.half * 1.4) };
  }, [model, index, findings]);

  const [seen, setSeen] = useState<{ view: View3; width: number; height: number }>();
  const tags = useRef<(HTMLButtonElement | null)[]>([]), leads = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    if (!seen || !leads.current || !meshes.size) return;
    const { view, width, height } = seen, points = model.frames.map(f => projectPoint(f.center, view, width, height));
    const order = points.map((_, i) => i).sort((a, b) => points[a][1] - points[b][1]), gap = 8, edge = 10;
    const lines: string[] = [];
    for (const column of [0, 1]) {
      const own = order.filter((_, n) => n % 2 === column), heights = own.map(i => tags.current[i]?.offsetHeight ?? 0);
      let top = edge;
      own.forEach((i, n) => {
        const tag = tags.current[i];
        if (!tag) return;
        const rest = heights.slice(n).reduce((sum, h) => sum + h + gap, 0), y = Math.max(top, Math.min(points[i][1] - heights[n] / 2, height - rest)), [px, py] = points[i];
        const visible = px > 0 && px < width && py > 0 && py < height;
        tag.style.top = `${y}px`;
        tag.style[column ? 'right' : 'left'] = `${edge}px`;
        tag.style[column ? 'left' : 'right'] = 'auto';
        tag.dataset.away = String(!visible);
        top = y + heights[n] + gap;
        if (visible) lines.push(`M${column ? width - edge - tag.offsetWidth : edge + tag.offsetWidth} ${y + heights[n] / 2}L${px} ${py}`);
      });
    }
    leads.current.querySelector('path')?.setAttribute('d', lines.join(''));
  }, [seen, model, meshes, who]);

  const pick = (next: number) => {
    setIndex(index === next ? undefined : next);
    setCamera(c => ({ ...c, pitch: 0, zoom: 1 }));
  };
  const groups = [
    { title: 'Ayırt ettiren bulgular', own: findings.filter(f => f.affected[0] !== f.affected[1]) },
    { title: 'İkisinde de görülebilenler', own: findings.filter(f => f.affected[0] === f.affected[1]) },
  ];
  return <section className="anatomy-lab cmp cmp-neuro glass" aria-label="Kök mü, sinir mi?">
    <header className="cmp-head">
      <Button className="cmp-close" variant="ghost" size="icon" onClick={onClose} aria-label="İncelemeyi kapat" title="Geri"><ArrowLeftIcon aria-hidden="true"/></Button>
      <h2 ref={heading} tabIndex={-1}>{clinical ? 'Klinik' : 'Kök mü, sinir mi?'}</h2>
      {clinical && <ClinicalNavigation active="compare"/>}
    </header>
    <div className="cmp-body">
      <div className="cmp-stage">
        <Segments label="Hangisi etkilendi?" value={String(who)} options={names.map((name, i) => [String(i), `${name} etkilenirse`] as const)} onChange={next => setWho(next === '1' ? 1 : 0)}/>
        <div className="cmp-views"><figure>
          <ComparisonCanvas label={`Sağ taraf · ${names[who]} etkilendiğinde ${findings.map(f => `${f.target}: ${status(f, who).toLocaleLowerCase('tr')}`).join(', ')}`} context={model.bones} first={shown} frame={frame} camera={camera} onCamera={setCamera} onView={(view, width, height) => setSeen({ view, width, height })}/>
          {meshes.size > 0 && <div className="cmp-tags"><svg ref={leads} aria-hidden="true"><path/></svg>
            {findings.map((f, i) => <button type="button" key={f.label} ref={el => { tags.current[i] = el; }} data-state={f.affected[who] ? 'affected' : 'spared'} aria-pressed={index === i} onClick={() => pick(i)}><strong>{f.target}</strong><small>{status(f, who)}</small></button>)}
          </div>}
        </figure><ComparisonStatus loading={loading} error={error} retry={retry}/></div>
        <ComparisonCameraBar camera={camera} home={pair.home} onCamera={next => { if (next.yaw === pair.home && next.zoom === 1 && next.pitch === 0) setIndex(undefined); setCamera(next); }}>
          <span className="cmp-key"><span data-state="affected">Etkilenebilir</span><span data-state="spared">Genellikle korunur</span><span data-state="nerve">{pair.nerveName}</span></span>
        </ComparisonCameraBar>
      </div>
      <div className="cmp-info">
        {clinical && <h3 className="cmp-info-title">Kök mü, sinir mi?</h3>}
        <Segments label="Klinik çift" value={pairId} options={[['l5-fibular', PAIRS['l5-fibular'].label], ['c8-t1', PAIRS['c8-t1'].label]]} onChange={onPair}/>
        <table className="cmp-table cmp-findings"><caption>Muayene bulguları</caption>
          <thead><tr><td/>{names.map((name, i) => <th key={name} scope="col" data-current={i === who}>{name}</th>)}</tr></thead>
          {groups.map(group => <tbody key={group.title}>
            <tr><th scope="rowgroup" colSpan={3}>{group.title}</th></tr>
            {group.own.map(f => {
              const i = findings.indexOf(f), open = index === i;
              return [
                <tr key={f.label} className="cmp-finding" data-open={open || undefined}><th scope="row"><button type="button" aria-expanded={open} onClick={() => pick(i)}>{f.label}<small>{open ? 'Tüm modeli göster' : 'Modelde göster'}</small></button></th>
                  {[0, 1].map(n => <td key={n} data-state={f.affected[n] ? 'affected' : 'spared'}>{f.affected[n] ? <ArrowDownIcon aria-hidden="true"/> : <CheckIcon aria-hidden="true"/>}{f.affected[n] ? 'Etkilenebilir' : 'Korunur'}</td>)}</tr>,
                open && <tr key={f.label + '-more'} className="cmp-finding-more"><td colSpan={3}>
                  <div className="cmp-finding-texts">{[f.root, f.nerve].map((text, n) => <p key={n} data-state={f.affected[n] ? 'affected' : 'spared'}>{f.affected[n] ? <ArrowDownIcon aria-hidden="true"/> : <CheckIcon aria-hidden="true"/>}<span><strong>{names[n]}:</strong> {text}</span></p>)}</div>
                  {f.area === 'forearm' ? <ForearmDiagram/> : f.area && <SensoryDiagram upper={f.area === 'hand'} marked={pair.level}/>}
                  <div className="cmp-actions">{f.card && <ClinicalLink route={f.card}>Atlas kartını aç</ClinicalLink>}<ClinicalLink route={{ lesson: 'clinical', clinicalMode: f.area ? 'dermatomes' : 'myotomes', clinicalLevel: pair.level }}>İlgili kökü incele</ClinicalLink></div>
                </td></tr>,
              ];
            })}
          </tbody>)}
        </table>
        <p className="cmp-lead">Motor ve duyu bulgularını öyküyle birlikte yorumla.</p>
        <div className="cmp-actions">
          <ClinicalLink route={{ lesson: 'study', nerve: pair.nerve }}>Sinir kartını aç</ClinicalLink>
          <ClinicalLink route={{ lesson: 'cases', caseId: pair.caseId }}>Kendini dene · vaka</ClinicalLink>
        </div>
        <a className="source-link" href={pair.source} target="_blank" rel="noreferrer">Klinik kaynak</a>
      </div>
    </div>
  </section>;
}

function ForearmDiagram() {
  return <figure className="clinical-study-diagram">
    <svg viewBox="0 0 360 220" role="img" aria-label="Medial önkol duyu bölgesi">
      <path className="study-limb" d="M26 69 Q76 69 118 79 L163 76 Q202 76 258 99 L281 102 Q295 97 308 100 L337 114 Q345 121 339 129 Q326 143 301 139 L257 132 Q205 129 159 126 Q127 129 105 119 L25 113Z"/>
      <path className="study-area" d="M126 99 Q141 99 157 101 Q199 101 243 115 L257 129 Q206 126 159 123 Q141 123 126 116Z"/>
    </svg>
    <figcaption>Medial önkol · Şematik duyu alanı</figcaption>
  </figure>;
}

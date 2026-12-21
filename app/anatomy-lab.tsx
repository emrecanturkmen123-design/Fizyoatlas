import { scrollHint } from './scroll-hint';
import { ArrowLeftIcon, ArrowLeftRightIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Atlas } from './anatomy';
import { CLINICAL_STRUCTURES, geometryLabel } from './clinical-structures';
import { ClinicalLink } from './clinical-navigation';
import ComparisonGuide from './comparison-guide';
import { boundsFrame, comparisonFrames, suggestedComparison } from './comparison-options';
import { contextColor, splitByHeight, type ComparisonCamera, type ComparisonItem } from './comparison-render';
import { ComparisonCameraBar, ComparisonCanvas, ComparisonStatus, Segments, useComparisonMeshes } from './comparison-stage';
import { connectiveSelection } from './connective-study';
import { Disclosure } from './disclosure';
import type { RenderMesh } from './finding-render';
import { COMPARISON_COLORS, MUSCLE_COMPARISON_ITEMS, MUSCLE_COMPARISON_PAIRS, comparisonHome, muscleComparisonPalette, muscleComparisonSelection, suggestedMuscleComparison } from './muscle-comparison';
import MuscleComparisonInfo from './muscle-comparison-info';
import NeurologyComparison, { neuroPair } from './neurology-study';
import { SelectionLegend } from './selection-legend';
import { TENDON_COMPARISONS } from './tendon-comparisons';
import TendonStudyPanel, { tendonPair } from './tendon-study-panel';
import type { WorkspaceRoute } from './workspace-route';

type Kind = 'muscles' | 'connective';
type Layout = NonNullable<WorkspaceRoute['labFrame']>;
type Side = 'right' | 'left';
type LabProps = {
  atlas: Atlas; clinical?: boolean; initialStructure?: string; initialRoute?: Partial<WorkspaceRoute>;
  onRouteChange?: (route: Partial<WorkspaceRoute>) => void; onClose: () => void; onStructure: (key: string) => void; onQuiz: (key: string) => void;
};

/** This pair compares two places on one tendon. */
const ZONES = 'achilles-location', ZONED = 'calcaneal tendon';
const suggest = (key: string) => key.startsWith('muscle:') ? suggestedMuscleComparison(key) : suggestedComparison(key);
const catalogOf = (kind: Kind): readonly { key: string; name: string }[] => kind === 'muscles' ? MUSCLE_COMPARISON_ITEMS : CLINICAL_STRUCTURES;
const readyPairs = (kind: Kind) => kind === 'muscles'
  ? MUSCLE_COMPARISON_PAIRS.map(p => ({ id: p.id, label: p.label.replace(' / ', ' ve '), left: 'muscle:' + p.left, right: 'muscle:' + p.right }))
  : TENDON_COMPARISONS.map(p => ({ id: p.id, label: p.title, left: p.sides[0].route.structure!, right: p.sides[1].route.structure! }));
const selectionOf = (atlas: Atlas, key: string, side: Side) => key.startsWith('muscle:') ? muscleComparisonSelection(atlas, key, side) : connectiveSelection(atlas, key, side);

function openingPair(route: Partial<WorkspaceRoute>, structure?: string) {
  const wanted = route.structure ?? structure;
  const kind: Kind = route.labKind === 'muscles' || wanted?.startsWith('muscle:') ? 'muscles' : 'connective';
  const known = (key?: string) => catalogOf(kind).some(s => s.key === key);
  const left = known(wanted) ? wanted! : kind === 'muscles' ? 'muscle:quadriceps' : 'quadriceps tendon';
  const linked = kind === 'connective' ? readyPairs(kind).find(p => p.id === route.clinicalPair) : undefined;
  // Links to the information page name the pair; older ones carry no second structure.
  if (linked && (route.labMode === 'clinical' && !(route.compare && tendonPair(left, route.compare)) || linked.id === ZONES && left === ZONED && route.compare === ZONED))
    return { kind, left: linked.left, right: linked.right };
  return { kind, left, right: route.compare !== left && known(route.compare) ? route.compare! : suggest(left) };
}

export default function AnatomyLab(props: LabProps) {
  return props.initialRoute?.labMode === 'neuro' ? <NeurologyLab {...props}/> : <ComparisonLab {...props}/>;
}

function NeurologyLab({ atlas, clinical, initialRoute = {}, onRouteChange, onClose }: LabProps) {
  const [pair, setPair] = useState(neuroPair(initialRoute.compare));
  const routeChange = useRef(onRouteChange);
  routeChange.current = onRouteChange;
  useEffect(() => { routeChange.current?.({ labMode: 'neuro', compare: pair }); }, [pair]);
  return <NeurologyComparison atlas={atlas} pair={pair} clinical={clinical} onPair={setPair} onClose={onClose}/>;
}

function ComparisonLab({ atlas, initialStructure, initialRoute = {}, onRouteChange, onClose, onStructure, onQuiz }: LabProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const [{ kind, left, right }, setPair] = useState(() => openingPair(initialRoute, initialStructure));
  const [side, setSide] = useState<Side>(initialRoute.side ?? 'right');
  const [info, setInfo] = useState<'compare' | 'clinical'>(initialRoute.labMode === 'clinical' ? 'clinical' : 'compare');
  const [layout, setLayout] = useState<Layout>(initialRoute.labFrame ?? 'centered'), [mix, setMix] = useState(.5);
  const [context, setContext] = useState(initialRoute.labContext ?? true);
  const a = useMemo(() => selectionOf(atlas, left, side), [atlas, left, side]), b = useMemo(() => selectionOf(atlas, right, side), [atlas, right, side]);
  const home = comparisonHome(atlas, left, right, a, b, side);
  const [camera, setCamera] = useState<ComparisonCamera>({ yaw: initialRoute.yaw ?? home, pitch: initialRoute.pitch ?? 0, zoom: initialRoute.zoom ?? 1 });

  const pairs = useMemo(() => readyPairs(kind), [kind]);
  const ready = pairs.find(p => p.left === left && p.right === right) ?? pairs.find(p => p.left === right && p.right === left);
  const zoned = ready?.id === ZONES;
  const choose = (next: { kind?: Kind; left?: string; right?: string; side?: Side }) => {
    const pair = { kind: next.kind ?? kind, left: next.left ?? left, right: next.right ?? right }, on = next.side ?? side;
    setPair(pair);
    setSide(on);
    setCamera({ yaw: comparisonHome(atlas, pair.left, pair.right, selectionOf(atlas, pair.left, on), selectionOf(atlas, pair.right, on), on), pitch: 0, zoom: 1 });
    setMix(.5);
  };

  const routeChange = useRef(onRouteChange);
  routeChange.current = onRouteChange;
  useEffect(() => {
    routeChange.current?.({
      structure: left, compare: right, side, labMode: info, labFrame: layout, labContext: context,
      clinicalPair: kind === 'connective' ? ready?.id : undefined, yaw: camera.yaw, pitch: camera.pitch, zoom: camera.zoom,
      labKind: kind === 'muscles' ? 'muscles' : undefined,
    });
  }, [left, right, side, info, layout, context, camera, kind, ready?.id]);

  const colors = useMemo(() => muscleComparisonPalette(atlas, a.selected, b.selected), [atlas, a, b]);
  const { meshes, error, loading, retry } = useComparisonMeshes(atlas, [...a.selected, ...b.selected, ...a.context, ...b.context]);
  const scene = useMemo(() => {
    const find = (ids: readonly string[]) => ids.flatMap(id => meshes.get(id) ?? []);
    const around = (ids: readonly string[], not: readonly string[]): ComparisonItem[] => context ? find(ids.filter(id => !not.includes(id))).map(mesh => ({ mesh, color: contextColor(mesh.part.system) })) : [];
    const plain = (ids: readonly string[], index: 0 | 1): ComparisonItem[] => find(ids).map(mesh => ({ mesh, color: colors[index].find(m => m.ids.includes(mesh.part.id))?.color ?? COMPARISON_COLORS[index][0] }));
    const both = [...a.selected, ...b.selected];
    let items: [ComparisonItem[], ComparisonItem[]] = [plain(a.selected, 0), plain(b.selected, 1)];
    let frames = comparisonFrames(atlas, a.selected, b.selected, 'centered'), shared = comparisonFrames(atlas, a.selected, b.selected, 'aligned')[0];
    const tendon = meshes.get(a.selected[0]), heel = zoned ? find(a.context).find(m => /calcaneus/i.test(m.part.name)) : undefined;
    if (tendon && heel) {
      // Midportion: about 2–6 cm above the insertion, which lies just below the top of the heel bone.
      const top = heel.part.bounds[1][1], zones = [[top + .008, top + .05], [-Infinity, top + .004]] as const;
      const cut = (index: 0 | 1) => {
        const [inside, outside] = splitByHeight(tendon, ...zones[index]);
        return { inside, items: [{ mesh: inside, color: COMPARISON_COLORS[index][0] }, { mesh: outside, color: COMPARISON_COLORS[index][0], muted: true }] };
      };
      const first = cut(0), second = cut(1), around = [meshBounds(first.inside), meshBounds(second.inside)];
      items = [first.items, second.items];
      const centers = around.map(box => boundsFrame([box])), size = { span: .12, radius: .04, half: .05 };
      frames = [{ ...centers[0], ...size }, { ...centers[1], ...size }];
      shared = boundsFrame(around);
    }
    return { items, frames, shared, around: [around(a.context, a.selected), around(b.context, b.selected), around([...new Set([...a.context, ...b.context])], both)] };
  }, [atlas, meshes, a, b, colors, context, zoned]);

  const names = kind === 'connective' ? tendonPair(left, right)?.sides.map(s => s.title) : undefined;
  const itemName = (key: string) => catalogOf(kind).find(s => s.key === key)!.name;
  const title = (i: 0 | 1) => names?.[i] ?? itemName(i ? right : left);
  const sideName = side === 'right' ? 'Sağ' : 'Sol';
  const options = (exclude?: string) => catalogOf(kind).map(s => <option key={s.key} value={s.key} disabled={s.key === exclude}>{s.name}</option>);
  const scope = (i: 0 | 1) => kind === 'muscles' ? `${(i ? b : a).selected.length} kaynak kas parçası` : geometryLabel(CLINICAL_STRUCTURES.find(c => c.key === (i ? right : left))!);
  const cards = [...new Set([left, right])];

  return <section className="anatomy-lab cmp glass" aria-label="Karşılaştırma">
    <header className="cmp-head">
      <Button className="cmp-close" variant="ghost" size="icon" onClick={onClose} aria-label="İncelemeyi kapat" title="Geri"><ArrowLeftIcon aria-hidden="true"/></Button>
      <h2 ref={heading} tabIndex={-1}>Karşılaştırma</h2>
      <Segments label="Karşılaştırılan yapı grubu" value={kind} options={[['muscles', 'Kaslar'], ['connective', 'Bağ ve tendonlar']]} onChange={next => { const first = next === 'muscles' ? 'muscle:quadriceps' : 'quadriceps tendon'; choose({ kind: next, left: first, right: suggest(first) }); }}/>
      <Segments label="İncelenen taraf" value={side} options={[['right', 'Sağ'], ['left', 'Sol']]} onChange={next => choose({ side: next })}/>
    </header>
    <div className="cmp-top">
    <div className="cmp-pick">
      <label data-side="a"><select aria-label="Birinci yapı" value={left} onChange={e => choose({ left: e.target.value, right: suggest(e.target.value) })}>{options()}</select></label>
      <Button variant="ghost" size="icon" aria-label="Yapıların yerini değiştir" disabled={left === right} onClick={() => choose({ left: right, right: left })}><ArrowLeftRightIcon aria-hidden="true"/></Button>
      <label data-side="b"><select aria-label="İkinci yapı" value={right} onChange={e => choose({ right: e.target.value })}>{options(zoned ? undefined : left)}</select></label>
    </div>
    <div ref={scrollHint} className="cmp-pairs" role="group" aria-label="Hazır çiftler">{pairs.map(p => <Button key={p.id} variant="ghost" aria-pressed={p === ready} onClick={() => choose(p)}>{p.label}</Button>)}</div>
    </div>

    <div className="cmp-body">
      <div className="cmp-stage">
        <Segments label="Karşılaştırma yerleşimi" value={layout === 'overlay' ? 'overlay' : 'pair'} options={[['pair', 'Yan yana'], ['overlay', 'Üst üste']]} onChange={next => setLayout(next === 'overlay' ? 'overlay' : 'centered')}/>
        <div className="cmp-views" data-layout={layout}>
          {layout === 'overlay' ? <figure><ComparisonCanvas label={`${sideName} taraf, aynı bedende: ${title(0)} ve ${title(1)}`} context={scene.around[2]} first={scene.items[0]} second={scene.items[1]} mix={mix} frame={scene.shared} camera={camera} onCamera={setCamera}/></figure>
            : ([0, 1] as const).map(i => <figure key={i} data-side={i ? 'b' : 'a'}>
              <ComparisonCanvas label={`${sideName} · Aynı açı ve ölçek · ${title(i)}`} context={scene.around[i]} first={scene.items[i]} frame={layout === 'aligned' ? scene.shared : scene.frames[i]} camera={camera} onCamera={setCamera}/>
              <figcaption><span className="sr-only">{sideName} · </span><i aria-hidden="true"/>{title(i)}<small>{sideName} · {scope(i)}</small></figcaption>
            </figure>)}
          <ComparisonStatus loading={loading} error={error} retry={retry}/>
        </div>
        {layout === 'overlay' && <label className="cmp-mix"><span data-side="a">{title(0)}</span><input type="range" aria-label="Öne çıkan yapı" min="0" max="1" step=".01" value={mix} onChange={e => setMix(Number(e.target.value))}/><span data-side="b">{title(1)}</span></label>}
        <ComparisonCameraBar camera={camera} home={home} onCamera={setCamera} side={side}>
          <label className="cmp-toggle"><input type="checkbox" aria-label="Çevre yapıları göster" checked={context} onChange={e => setContext(e.target.checked)}/>Çevre yapılar</label>
          {layout !== 'overlay' && <label className="cmp-toggle"><input type="checkbox" aria-label="Bedendeki yerinde göster" checked={layout === 'aligned'} onChange={e => setLayout(e.target.checked ? 'aligned' : 'centered')}/>Bedendeki yerinde</label>}
        </ComparisonCameraBar>
      </div>
      <div className="cmp-info">
        <Segments label="Bilgi türü" value={info} options={[['compare', 'Bilgi tablosu'], ['clinical', 'Klinik ayrım']]} onChange={setInfo}/>
        {kind === 'connective' ? <TendonStudyPanel left={left} right={right} side={side} view={info === 'clinical' ? 'clinical' : 'table'} onQuiz={onQuiz}/>
          : info === 'compare' ? <MuscleComparisonInfo left={left} right={right}/>
            : <ComparisonGuide key={left + '|' + right} left={left} right={right} onCamera={() => { setLayout('aligned'); setCamera({ yaw: home, pitch: 0, zoom: 1 }); }}/>}
        {kind === 'muscles' && colors.map((members, i) => <SelectionLegend key={i} members={members}/>)}
        <div className="cmp-actions">{cards.map(key => <Button key={key} variant="outline" onClick={() => onStructure(key)}>{itemName(key)} kartını aç</Button>)}{info === 'clinical' && <ClinicalLink route={{ lesson: 'lab', labMode: 'neuro' }}>Kök mü, sinir mi?</ClinicalLink>}</div>
        <Disclosure title="Kaynaklar ve gösterimin sınırları">
          <p>Bu görünüm 3D kaynak yüzeylerinin izdüşümüdür. Kaynaklarda bulunmayan dokular ve bireysel varyasyonlar bu görünümden çıkarılamaz. Anatomik sağ/sol, ekrandaki sağ/sol ile aynı anlamda değildir.</p>
          <p>BodyParts3D · CC BY 4.0; Z-Anatomy ve Open3DModel · CC BY-SA 4.0. Renkler eğitim için eklenmiştir. <a href="/ATTRIBUTION.md" target="_blank" rel="noreferrer">Kaynaklar ve değişiklikler</a></p>
        </Disclosure>
      </div>
    </div>
  </section>;
}

function meshBounds({ positions: p, indices }: RenderMesh): [number[], number[]] {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const i of indices) for (let k = 0; k < 3; k++) {
    low[k] = Math.min(low[k], p[i * 3 + k]);
    high[k] = Math.max(high[k], p[i * 3 + k]);
  }
  return [low, high];
}

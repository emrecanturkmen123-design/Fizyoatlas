import { useEffect, useMemo, useState } from 'react';
import type { Atlas } from './anatomy';
import { ClinicalLink } from './clinical-navigation';
import type { ComparisonCamera, ComparisonItem } from './comparison-render';
import { Segments, useComparisonMeshes } from './comparison-stage';
import { CURVE_IDS, CURVE_TEXTS } from './spine-clinic-data';
import { bend, curveAngles, curveChain, curvePoint, CURVE_DISCS, CURVE_LEVELS, CURVE_VERTEBRAE, type CurveId } from './spine-curve';
import { Facts, Sources, SPINE_COLORS as C, SpineStage, type SpineFigure } from './spine-stage';

const DISC = '#9fbccb', PELVIS = /^(sacrum|coccyx|(left|right) hip bone)$/i;
/** The vertebrae in which the shown change lies. */
const PAINTED: Record<CurveId, RegExp> = { kifoz: /^T([2-9]|1[0-2])$/, lordoz: /^L[1-5]$/, skolyoz: /^(T[789]|L[23])$/ };

export function curveParts(atlas: Atlas) {
  const named = new Map(atlas.parts.filter(p => p.system === 'skeletal').map(p => [p.name.toLowerCase(), p.id]));
  return { pelvis: atlas.parts.filter(p => p.system === 'skeletal' && PELVIS.test(p.name)).map(p => p.id), bones: CURVE_VERTEBRAE.map(n => named.get(n)!), discs: CURVE_DISCS.map(n => n ? named.get(n)! : null) };
}
const degrees = (v: number) => `${Math.round(v)}°`;

export function SpineCurves({ atlas, curve, onOpen }: { atlas: Atlas; curve: CurveId; onOpen: (curve: CurveId) => void }) {
  const text = CURVE_TEXTS[curve], [camera, setCamera] = useState<ComparisonCamera>({ yaw: text.home, pitch: 0, zoom: 1 }), [amount, setAmount] = useState(100);
  useEffect(() => { setCamera({ yaw: CURVE_TEXTS[curve].home, pitch: 0, zoom: 1 }); setAmount(100); }, [curve]);
  const parts = useMemo(() => curveParts(atlas), [atlas]);
  const { meshes, ...status } = useComparisonMeshes(atlas, [...parts.pelvis, ...parts.bones, ...parts.discs.flatMap(d => d ?? [])]);
  const [before, after] = useMemo(() => [0, amount / 100].map(share => {
    const chain = curveChain(curve, share), get = (id: string | null) => id ? meshes.get(id) : undefined;
    const items: ComparisonItem[] = parts.pelvis.flatMap(id => { const m = get(id); return m ? [{ mesh: bend(m, chain[0]), color: C.bone }] : []; });
    parts.bones.forEach((id, i) => {
      const bone = get(id), disc = get(parts.discs[i]);
      if (bone) items.push({ mesh: bend(bone, chain[i + 1]), color: PAINTED[curve].test(CURVE_LEVELS[i]) ? '#d98b7c' : C.bone });
      if (disc) items.push({ mesh: bend(disc, chain[i], chain[i + 1], i), color: DISC });
    });
    return { chain, items, angles: curveAngles(chain) };
  }), [meshes, parts, curve, amount]);

  const spoken = (a: typeof before.angles) => curve === 'kifoz' ? `Torakal kifoz ${degrees(a.kifoz)}` : curve === 'lordoz' ? `Lomber lordoz ${degrees(a.lordoz)}` : `Torakal ${degrees(a.torakal)}, lomber ${degrees(a.lomber)}`;
  const frame = { center: [0, 1.225, -.03] as [number, number, number], span: .8, radius: .17, half: .37 };
  const labels = (chain: typeof before.chain) => ['C7', curve === 'skolyoz' ? 'T8' : 'T7', 'T12', 'L3'].map(level => ({ text: level, at: curvePoint(chain, level, curve === 'skolyoz' ? [0, 0, -.05] : [0, 0, 0]) }));
  const figures: SpineFigure[] = [
    { id: 'normal', title: 'Modelin kendi duruşu', note: curve === 'skolyoz' ? 'Belirgin yana eğrilik yok' : spoken(before.angles), label: `Omurganın değişmemiş hâli. ${curve === 'skolyoz' ? 'Yana eğrilik yok' : spoken(before.angles)}`, context: before.items, first: [], frame, labels: labels(before.chain) },
    { id: 'egri', title: text.title, note: spoken(after.angles), label: `${text.title}. ${spoken(after.angles)}`, context: after.items, first: [], frame, labels: labels(after.chain) },
  ];
  return <>
    <SpineStage figures={figures} camera={camera} onCamera={setCamera} home={text.home} status={status}
      keys={[['#d98b7c', curve === 'kifoz' ? 'Göğüs omurları' : curve === 'lordoz' ? 'Bel omurları' : 'Tepe omurlar'], [DISC, 'Diskler']]}
      top={<label className="spine-amount"><span>Eğrilik</span><input type="range" min={0} max={100} step={5} value={amount} aria-valuetext={spoken(after.angles)} onChange={e => setAmount(Number(e.target.value))}/><output>{spoken(after.angles)}</output></label>}/>
    <div className="cmp-info">
      <h3 className="cmp-info-title">{text.title}</h3>
      <Segments label="Eğrilik" value={curve} options={CURVE_IDS.map(id => [id, CURVE_TEXTS[id].name] as const)} onChange={onOpen}/>
      <Facts rows={text.rows}/>
      <aside className="cmp-note"><h3>Dikkat</h3><p>{text.caution}</p></aside>
      <div className="cmp-actions">
        {curve === 'skolyoz' ? <ClinicalLink route={{ lesson: 'clinical', clinicalMode: 'tests', clinicalTest: 'adams' }}>Adams testi</ClinicalLink> : <ClinicalLink route={{ lesson: 'posture' }}>Postür konusu</ClinicalLink>}
        <ClinicalLink route={{ lesson: 'spine' }}>Omurgayı incele · Atlas</ClinicalLink>
      </div>
      <p className="spine-soft">Açılar modelde disk düzlemleri arasında hesaplanır; örnektir, hasta ölçümü değildir. Modelin kendi kifozu üst sınıra yakındır.</p>
      <Sources list={text.sources}/>
    </div>
  </>;
}

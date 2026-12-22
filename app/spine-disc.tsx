import { useEffect, useMemo, useState } from 'react';
import { ClinicalLink } from './clinical-navigation';
import { boundsFrame } from './comparison-options';
import type { ComparisonCamera, ComparisonItem } from './comparison-render';
import { Segments } from './comparison-stage';
import { DISC_FORMS, DISC_LEVELS, DISC_ROOTS, DISC_SOURCES, DISC_TEXTS, type DiscForm, type DiscLevel } from './spine-clinic-data';
import { useSpineModel, type SpineMesh } from './spine-models';
import { Facts, Sources, SpineStage, type SpineFigure, type SpineLabel } from './spine-stage';
import { RedFlags } from './spine-red-flags';

export type DiscView = 'kesit' | 'tam';
const COLORS: Record<string, string> = { bone: '#e9e2d0', annulus: '#93b6c8', nucleus: '#c8372d', sac: '#e9d79a', root: '#eebe3c' }, HIT = '#e0701a';
const START: Record<DiscView, ComparisonCamera> = { kesit: { yaw: 180, pitch: 66, zoom: 1 }, tam: { yaw: 155, pitch: 8, zoom: 1 } };

/** Parts of one picture: the displaced sac and root take the place of the undisturbed ones. */
export function discParts(meshes: readonly SpineMesh[], level: DiscLevel, form: DiscForm, view: DiscView) {
  const { root } = DISC_ROOTS[level], all = meshes.map(m => ({ mesh: m, ...m.info })), below = level === 'L4-L5' ? 'L5' : 'Sakrum';
  const bones = all.filter(p => p.kind === 'bone' && (view === 'tam' || p.name === below));
  const disc = all.filter(p => (p.kind === 'annulus' || p.kind === 'nucleus') && (p.level === level && p.form === form && p.view !== (view === 'kesit' ? 'tam' : 'kesit') || view === 'tam' && p.level !== level && p.form === 'normal' && p.view === 'tam'));
  const moved = all.filter(p => (p.kind === 'root' || p.kind === 'sac') && p.view === view && p.level === level && p.form === form && form !== 'normal');
  const still = all.filter(p => (p.kind === 'root' || p.kind === 'sac') && p.view === view && p.form === 'normal' && (view === 'tam' || p.level === level)
    && !moved.some(m => m.kind === p.kind && m.root === p.root && m.side === p.side));
  return { bones, disc, nerves: [...still, ...moved], root };
}

export function SpineDisc({ level, form, view, onOpen }: { level: DiscLevel; form: DiscForm; view: DiscView; onOpen: (level: DiscLevel, form: DiscForm, view: DiscView) => void }) {
  const [camera, setCamera] = useState<ComparisonCamera>(START[view]);
  useEffect(() => setCamera(START[view]), [view]);
  const { meshes, ...status } = useSpineModel('disk'), text = DISC_TEXTS[form], root = DISC_ROOTS[level], between = level.replace('-', '–');
  const figure = useMemo((): SpineFigure => {
    const { bones, disc, nerves } = discParts(meshes, level, form, view), pressed = form === 'protruzyon' || form === 'ekstruzyon' || form === 'sekestrasyon';
    const item = (p: (typeof bones)[number]): ComparisonItem => ({ mesh: p.mesh, color: p.kind === 'root' && p.root === root.root && p.side === 'sol' && pressed ? HIT : COLORS[p.kind] });
    const middle = (p?: (typeof bones)[number]) => p ? p.mesh.part.bounds[0].map((v, k) => (v + p.mesh.part.bounds[1][k]) / 2) : [0, 0, 0];
    const annulus = disc.find(p => p.kind === 'annulus' && p.level === level), core = disc.find(p => p.kind === 'nucleus' && p.level === level), top = (m: SpineMesh) => { let i = 0; for (let k = 3; k < m.positions.length; k += 3) if (m.positions[k + 1] > m.positions[i + 1]) i = k; return [...m.positions.subarray(i, i + 3)]; };
    const labels: SpineLabel[] = [];
    if (annulus) {
      const [low, high] = annulus.mesh.part.bounds, y = (low[1] + high[1]) / 2;
      if (view === 'kesit') {
        if (core) labels.push({ text: 'Nükleus', at: middle(core) });
        labels.push({ text: 'Halka lifleri', at: [0, high[1], high[2] - .004] }, { text: 'Sol', at: [high[0] + .012, y, 0] }, { text: 'Sağ', at: [low[0] - .012, y, 0] }, { text: 'Ön', at: [0, high[1], high[2] + .007] });
        const sac = nerves.find(p => p.kind === 'sac');
        if (sac) labels.push({ text: 'Dura kesesi', at: [0, top(sac.mesh)[1], top(sac.mesh)[2] - .004] });
        const leaving = nerves.find(p => p.kind === 'root' && p.root === root.leaving && p.side === 'sag');
        if (leaving) labels.push({ text: `${root.leaving} kökü`, at: [leaving.mesh.part.bounds[0][0], leaving.mesh.part.bounds[1][1], middle(leaving)[2]] });
      } else labels.push(...bones.map(p => ({ text: p.name, at: [0, middle(p)[1], p.mesh.part.bounds[0][2]] })));
      for (const side of ['sol', 'sag']) {
        const own = nerves.find(p => p.kind === 'root' && p.root === root.root && p.side === side);
        if (own && (side === 'sol' || view === 'kesit')) { const p = own.mesh.part.bounds; labels.push({ text: `${root.root} kökü`, at: [side === 'sol' ? p[1][0] : p[0][0], p[0][1] + .002, p[0][2]], strong: side === 'sol' && pressed }); }
      }
    }
    const frame = view === 'kesit' ? boundsFrame(annulus ? [annulus.mesh.part.bounds as [number[], number[]]] : []) : boundsFrame(bones.filter(p => p.name !== 'Sakrum').map(p => p.mesh.part.bounds as [number[], number[]]));
    return {
      id: 'disk', title: `${between} · ${text.name}`, note: view === 'kesit' ? 'Üstten bakış; diskin üst yarısı kaldırıldı' : 'Omurlar, dura kesesi ve kökler',
      label: `${between} diski, ${text.name}. ${text.what} ${form === 'normal' ? '' : `Sol ${root.root} kökü: ${text.root}`}`,
      context: bones.map(item), first: [...disc, ...nerves].map(item),
      frame: view === 'kesit' ? { ...frame, center: [frame.center[0], frame.center[1], frame.center[2] - .012], radius: frame.radius * 1.15, half: .02 } : { ...frame, center: [0, frame.center[1] - .02, frame.center[2]], half: frame.half * 1.35 },
      labels,
    };
  }, [meshes, level, form, view, root, text, between]);

  return <>
    <SpineStage figures={[figure]} camera={camera} onCamera={setCamera} home={START[view].yaw} tilt={START[view].pitch} status={status}
      top={<Segments label="Görünüm" value={view} options={[['kesit', 'Üstten kesit'], ['tam', 'Omurlarla birlikte']]} onChange={next => onOpen(level, form, next)}/>}
      keys={[[COLORS.annulus, 'Halka lifleri'], [COLORS.nucleus, 'Nükleus'], [COLORS.sac, 'Dura kesesi'], [COLORS.root, 'Sinir kökü'], [HIT, 'Bası altındaki kök']]}/>
    <div className="cmp-info">
      <h3 className="cmp-info-title">Disk hernisi</h3>
      <Segments label="Disk" value={level} options={DISC_LEVELS.map(l => [l, l.replace('-', '–')] as const)} onChange={next => onOpen(next, form, view)}/>
      <div className="cmp-pairs spine-forms" role="group" aria-label="Diskin biçimi">{DISC_FORMS.map(f => <button key={f} type="button" aria-pressed={f === form} onClick={() => onOpen(level, f, view)}>{DISC_TEXTS[f].short}</button>)}</div>
      <Facts rows={[
        ['Ne oluyor', text.what],
        ['Kök', text.root],
        ['Bu düzeyde', `Arka-yan (parasantral) fıtık çoğunlukla ${root.root} kökünü etkiler. Foramen içindeki ya da daha yandaki fıtık ise o aralıktan çıkan ${root.leaving} kökünü etkiler.`],
        [`${root.root} bulgusu`, <>{root.motor}. {root.reflex}. <span className="spine-soft">Duyu: {root.sense}. {root.walk}.</span></>],
      ]}/>
      <p className="spine-soft">Bunlar biçim adlarıdır; her disk bu sırayı izlemez. Görüntüdeki biçim ağrının şiddetini tek başına göstermez. Bel fıtıklarının büyük çoğunluğu L4–L5 ve L5–S1’dedir; belirtiler çoğu kişide haftalar ya da aylar içinde ameliyatsız azalır.</p>
      <RedFlags/>
      <div className="cmp-actions">
        <ClinicalLink route={{ lesson: 'clinical', clinicalMode: 'tests', clinicalTest: 'slr' }}>Düz bacak kaldırma testi</ClinicalLink>
        <ClinicalLink route={{ lesson: 'clinical', clinicalMode: 'dermatomes', clinicalLevel: root.root, side: 'left' }}>{root.root} dermatomu</ClinicalLink>
        <ClinicalLink route={{ lesson: 'spine', concept: level.slice(0, 2) }}>{level.slice(0, 2)} omuru · Atlas</ClinicalLink>
        {root.root === 'S1' && <ClinicalLink route={{ lesson: 'reflexes', compare: 'S1' }}>Aşil refleksi</ClinicalLink>}
      </div>
      <p className="spine-soft">Omurlar ve diskler Z-Anatomy modelindendir (CC BY-SA 4.0). Fıtık biçimleri, dura kesesi ve kanal içindeki kök yolu şematik olarak modellendi.</p>
      <Sources list={DISC_SOURCES}/>
    </div>
  </>;
}

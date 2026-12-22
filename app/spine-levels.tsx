import { useEffect, useMemo, useState } from 'react';
import type { Atlas } from './anatomy';
import { levels } from './clinical-model';
import { ClinicalLink } from './clinical-navigation';
import { boundsFrame } from './comparison-options';
import type { ComparisonCamera, ComparisonItem } from './comparison-render';
import { Segments, useComparisonMeshes } from './comparison-stage';
import { dermatomeAt } from './dermatome-surface';
import { myotomeMuscles } from './myotome-muscles';
import { splitSkin } from './skin-map';
import { LEVEL_CARDS, LUMBAR, type Lumbar } from './spine-clinic-data';
import { Facts, legBones, legFrame, skinPart, Sources, SPINE_COLORS as C, SpineStage, type SpineFigure } from './spine-stage';

const VERTEBRA: Record<Lumbar, string> = { L1: 'First', L2: 'Second', L3: 'Third', L4: 'Fourth', L5: 'Fifth' };

const TESTS = { femoral_stretch: 'Femoral sinir germe', slr: 'Düz bacak kaldırma' };

export function SpineLevels({ atlas, level, view, onOpen }: { atlas: Atlas; level: Lumbar; view: 'sinir' | 'yer'; onOpen: (level: Lumbar, view: 'sinir' | 'yer') => void }) {
  const home = view === 'yer' ? 145 : 20;
  const [camera, setCamera] = useState<ComparisonCamera>({ yaw: home, pitch: 0, zoom: 1 });
  useEffect(() => setCamera({ yaw: home, pitch: 0, zoom: 1 }), [home]);
  const card = LEVEL_CARDS[level], root = levels.find(l => l.id === level)!;
  const muscles = useMemo(() => myotomeMuscles(atlas, level, 'right'), [atlas, level]);
  const keyMuscles = muscles.filter(m => m.primary), others = muscles.filter(m => !m.primary);
  const bones = useMemo(() => legBones(atlas), [atlas]), skinId = skinPart(atlas).id;
  // Muscles of every lumbar root are asked for together, so changing the level does not empty the picture.
  const all = useMemo(() => LUMBAR.flatMap(l => myotomeMuscles(atlas, l, 'right').flatMap(m => m.parts.map(p => p.id))), [atlas]);
  const { meshes, ...status } = useComparisonMeshes(atlas, [skinId, ...bones.map(p => p.id), ...all]);
  const surface = meshes.get(skinId);
  const areas = useMemo(() => surface && splitSkin(surface, dermatomeAt), [surface]);
  const vertebra = `${VERTEBRA[level]} lumbar vertebra`;

  const figures = useMemo((): SpineFigure[] => {
    const items = (own: typeof bones, color: string): ComparisonItem[] => own.flatMap(p => { const mesh = meshes.get(p.id); return mesh ? [{ mesh, color }] : []; });
    const skeleton = items(bones.filter(p => p.name !== vertebra), C.bone), own = items(bones.filter(p => p.name === vertebra), C.main);
    if (view === 'yer') {
      const spine = bones.filter(p => /lumbar vertebra$/i.test(p.name));
      const labels = LUMBAR.flatMap(l => { const p = spine.find(b => b.name === `${VERTEBRA[l]} lumbar vertebra`); return p ? [{ text: l, at: [0, (p.bounds[0][1] + p.bounds[1][1]) / 2, (p.bounds[0][2] + p.bounds[1][2]) / 2], strong: l === level }] : []; });
      return [{ id: 'yer', title: `${level} omuru`, label: `Bel omurları ve leğen kemiği; ${level} omuru boyalı`, context: [...skeleton, ...own], first: [], frame: boundsFrame(spine.map(p => p.bounds as [number[], number[]])), labels }];
    }
    const painted = [...areas ?? []].map(([area, mesh]): ComparisonItem => ({ mesh, color: area === level ? C.area : /^(L|S[12])/.test(area) ? C.nearby : C.skin }));
    const motor = [...items(others.flatMap(m => m.parts), C.other), ...items(keyMuscles.flatMap(m => m.parts), C.main)];
    return [
      { id: 'duyu', title: 'Duyu alanı (dermatom)', note: card.area, label: `${level} dermatomu: ${card.area}`, context: painted, first: [], frame: legFrame(0) },
      { id: 'kas', title: 'Kaslar (miyotom)', note: root.motor || 'Tek anahtar kası yok', label: `Sağ bacak; ${level} kökünün kasları: ${muscles.map(m => m.name).join(', ')}`, context: [...skeleton, ...own], first: motor, frame: legFrame(-.09) },
    ];
  }, [meshes, bones, vertebra, view, areas, others, keyMuscles, level, card, root, muscles]);

  return <>
    <SpineStage figures={figures} camera={camera} onCamera={setCamera} home={home} status={status}
      top={<Segments label="Görünüm" value={view} options={[['sinir', 'Duyu ve kaslar'], ['yer', 'Omurun yeri']]} onChange={next => onOpen(level, next)}/>}
      keys={view === 'yer' ? [[C.main, `${level} omuru`]] : [[C.area, `${level} dermatomu`], ...(keyMuscles.length ? [[C.main, 'Anahtar kas'] as const] : []), [C.other, 'Kökten lif alan diğer kaslar']]}/>
    <div className="cmp-info">
      <h3 className="cmp-info-title">{level} omuru ve kökü</h3>
      <Segments label="Bel omuru" value={level} options={LUMBAR.map(l => [l, l] as const)} onChange={next => onOpen(next, view)}/>
      <Facts rows={[
        ['Nerede', card.where],
        ['Kök', `${level} kökü, ${level} omurunun altındaki delikten çıkar.`],
        ['Duyu', <>{card.area}. <span className="spine-soft">Anahtar nokta: {root.sensory}</span></>],
        ['Hareket', root.motor ? <>{root.motor}. <span className="spine-soft">Anahtar kas: {keyMuscles.map(m => m.name).join(', ')}</span></> : 'Tek başına sınanan bir anahtar kası yok.'],
        ['Refleks', card.reflex],
        ['Test', card.tests.length ? card.tests.map((t, i) => i ? TESTS[t].toLocaleLowerCase('tr') : TESTS[t]).join(' ve ') + '. Duyu, kas gücü ve refleksle birlikte yorumla.' : 'Duyu muayenesi. Bu köke özgü bir germe testi yok.'],
      ]}/>
      <aside className="cmp-note"><h3>Dikkat</h3><p>{card.caution}</p></aside>
      {others.length > 0 && <details className="spine-sources"><summary>Kökten lif alan diğer kaslar ({others.length})</summary><p>{others.map(m => m.name).join(', ')}</p></details>}
      <div className="cmp-actions">
        {card.tests.map(t => <ClinicalLink key={t} route={{ lesson: 'clinical', clinicalMode: 'tests', clinicalTest: t }}>{TESTS[t]} testi</ClinicalLink>)}
        {(level === 'L3' || level === 'L4') && <ClinicalLink route={{ lesson: 'reflexes', compare: 'L4' }}>Patellar refleks</ClinicalLink>}
        <ClinicalLink route={{ lesson: 'clinical', clinicalMode: 'myotomes', clinicalLevel: level, side: 'right' }}>Miyotomu incele</ClinicalLink>
      </div>
      <p className="spine-soft">Dermatom sınırları yaklaşıktır, komşu kökler örtüşür ve kişiden kişiye değişir.</p>
      <Sources list={card.sources}/>
    </div>
  </>;
}

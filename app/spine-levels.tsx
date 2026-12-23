import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Atlas } from './anatomy';
import { levels } from './clinical-model';
import { ALSO_CHECKED, ALSO_NOTE, alsoSources } from './root-level-data';
import { ClinicalLink } from './clinical-navigation';
import type { ComparisonFrame } from './comparison-options';
import type { ComparisonCamera, ComparisonItem } from './comparison-render';
import { ComparisonCanvas, ComparisonStatus, useComparisonMeshes } from './comparison-stage';
import { dermatomeAt } from './dermatome-surface';
import { myotomeMuscles } from './myotome-muscles';
import { splitSkin } from './skin-map';
import { spineVariant } from './spine-clinic-route';
import { LEVEL_TESTS, rootExit, SPINE_CARDS, vertebraName, type SpineLevel } from './spine-level-data';
import { Facts, skinPart, Sources, SPINE_COLORS as C } from './spine-stage';

const BODY = {
  neck: { bones: /^(atlas|axis|.*cervical vertebra|(first|second|third) thoracic vertebra|occipital bone|mandible|hyoid bone|(right|left) (parietal bone|temporal bone|clavicle|scapula|maxilla|zygomatic bone|first rib|second rib)|frontal bone|manubrium)$/i, skin: { center: [0, 1.545, -.01], span: .4, radius: .14, half: .2 }, muscle: { center: [-.02, 1.49, -.02], span: .4, radius: .14, half: .2 } },
  arm: { bones: /^(.*cervical vertebra|first thoracic vertebra|right (clavicle|scapula|humerus|radius|ulna|capitate|hamate|lunate|scaphoid|triquetral|trapezium|trapezoid|pisiform|.*metacarpal bone)|.*phalanx of right (thumb|.*finger))$/i, skin: { center: [-.2, 1.1, 0], span: .8, radius: .16, half: .41 }, muscle: { center: [-.17, 1.1, -.02], span: .8, radius: .16, half: .41 } },
  trunk: { bones: /^(.*(thoracic|lumbar) vertebra|(right|left) .*(rib|costal cartilage)|manubrium|body of sternum|sacrum|(right|left) hip bone)$/i, skin: { center: [0, 1.21, 0], span: .6, radius: .2, half: .29 }, muscle: { center: [0, 1.17, 0], span: .6, radius: .17, half: .29 } },
  leg: { bones: /^(right (hip bone|femur|tibia|fibula|patella|talus|calcaneus|cuboid bone|.*metatarsal bone|.*cuneiform bone)|navicular bone of right foot|.*phalanx of right .*toe|sacrum|coccyx|.*lumbar vertebra)$/i, skin: { center: [0, .535, -.005], span: 1.15, radius: .2, half: .555 }, muscle: { center: [-.09, .535, -.005], span: 1.15, radius: .2, half: .555 } },
} satisfies Record<string, { bones: RegExp; skin: ComparisonFrame; muscle: ComparisonFrame }>;
const bodyOf = (level: SpineLevel) => level[0] === 'L' ? 'leg' : /^C[1-4]$/.test(level) ? 'neck' : level[0] === 'C' || level === 'T1' ? 'arm' : 'trunk';
/** The side from which the area of a root is seen best. */
const turned = (level: SpineLevel) => level === 'C2' ? 160 : level === 'C5' || level === 'C6' ? -40 : level === 'C7' ? 180 : level[0] === 'L' ? 20 : 0;

function RootFigures({ atlas, level }: { atlas: Atlas; level: SpineLevel }) {
  const home = turned(level), [camera, setCamera] = useState<ComparisonCamera>({ yaw: home, pitch: 0, zoom: 1 });
  useEffect(() => setCamera({ yaw: home, pitch: 0, zoom: 1 }), [home, level]);
  const body = BODY[bodyOf(level)], card = SPINE_CARDS[level], skinId = skinPart(atlas).id;
  const bones = useMemo(() => atlas.parts.filter(p => p.system === 'skeletal' && body.bones.test(p.name)), [atlas, body]);
  const muscles = useMemo(() => myotomeMuscles(atlas, level, 'right'), [atlas, level]);
  const { meshes, ...status } = useComparisonMeshes(atlas, [skinId, ...bones.map(p => p.id), ...muscles.flatMap(m => m.parts.map(p => p.id))]);
  const surface = meshes.get(skinId), areas = useMemo(() => surface && splitSkin(surface, dermatomeAt), [surface]);
  const skin = useMemo(() => [...areas ?? []].map(([area, mesh]): ComparisonItem => ({ mesh, color: area === level ? C.area : C.skin })), [areas, level]);
  const { context, motor } = useMemo(() => {
    const items = (parts: typeof bones, color: string) => parts.flatMap((p): ComparisonItem[] => { const mesh = meshes.get(p.id); return mesh ? [{ mesh, color }] : []; });
    const own = vertebraName(level);
    return { context: [...items(bones.filter(p => p.name !== own), C.bone), ...items(bones.filter(p => p.name === own), C.nerve)], motor: [...items(muscles.filter(m => !m.primary).flatMap(m => m.parts), C.other), ...items(muscles.filter(m => m.primary).flatMap(m => m.parts), C.main)] };
  }, [meshes, bones, muscles, level]);
  const both = muscles.length > 0, felt = level !== 'C1';
  if (!both && !felt) return null;
  return <div className="spine-pair">
    <div className="cmp-views">
      {felt && <figure><ComparisonCanvas label={`${level} dermatomu: ${card.area}`} context={skin} first={[]} frame={body.skin} camera={camera} onCamera={setCamera}/><figcaption><i style={{ background: C.area }}/>Duyu alanı</figcaption></figure>}
      {both && <figure><ComparisonCanvas label={`${level} kökünün kasları: ${muscles.map(m => m.name).join(', ')}`} context={context} first={motor} frame={body.muscle} camera={camera} onCamera={setCamera}/><figcaption>{muscles.some(m => m.primary) && <><i style={{ background: C.main }}/>Anahtar kas</>}<i style={{ background: C.other }}/>{muscles.some(m => m.primary) ? 'Diğer' : 'Kökün kasları'}</figcaption></figure>}
      <ComparisonStatus {...status}/>
    </div>
    <div className="spine-turn" role="group" aria-label="Figürlerin yönü">{([['Ön', 0], ['Arka', 180], ['Yan', -90]] as const).map(([name, yaw]) => <Button key={name} variant="ghost" size="sm" aria-current={camera.yaw === yaw || undefined} onClick={() => setCamera({ yaw, pitch: 0, zoom: 1 })}>{name}</Button>)}</div>
  </div>;
}

/** The card of one vertebra and its root, beside the model of the spine. */
export default function SpineLevelCard({ atlas, level }: { atlas?: Atlas; level: SpineLevel }) {
  const card = SPINE_CARDS[level], root = levels.find(l => l.id === level);
  const muscles = useMemo(() => atlas ? myotomeMuscles(atlas, level, 'right') : [], [atlas, level]);
  const keyMuscles = muscles.filter(m => m.primary), others = muscles.filter(m => !m.primary);
  const map = level === 'C1' ? undefined : level;
  return <div className="spine-card">
    <Facts rows={[
      ['Nerede', card.where],
      !!card.shape && ['Özelliği', card.shape],
      ['Kök', rootExit(level)],
      ['Duyu', <>{card.area}.{root?.sensory && <span className="spine-soft">Anahtar nokta: {root.sensory}</span>}</>],
      ['Hareket', root?.motor ? <>{root.motor}. {keyMuscles.length > 0 && <span className="spine-soft">Anahtar kas: {keyMuscles.map(m => m.name).join(', ')}</span>}</> : card.motor ?? 'Tek başına sınanan bir anahtar kası yok.'],
      !!ALSO_CHECKED[level] && ['Klinikte ayrıca bakılır', <>{ALSO_CHECKED[level].map(a => `${a.move} (${a.muscles})`).join(' · ')}.{ALSO_NOTE[level] && <span className="spine-soft">{ALSO_NOTE[level]}</span>}</>],
      ['Refleks', card.reflex],
    ]}/>
    {atlas && <RootFigures atlas={atlas} level={level}/>}
    <aside className="cmp-note"><h3>Dikkat</h3><p>{card.caution}</p></aside>
    <div className="clinical-study-actions">
      {card.tests.map(t => <ClinicalLink key={t} route={{ lesson: 'clinical', clinicalMode: 'tests', clinicalTest: t }}>{LEVEL_TESTS[t]} testi</ClinicalLink>)}
      {card.reflexPage && <ClinicalLink route={{ lesson: 'reflexes', compare: card.reflexPage }}>Refleksi gör</ClinicalLink>}
      {root?.motor && <ClinicalLink route={{ lesson: 'clinical', clinicalMode: 'myotomes', clinicalLevel: level, side: 'right' }}>Miyotomu incele</ClinicalLink>}
      {level === 'C7' && <ClinicalLink route={{ lesson: 'clinical', clinicalMode: 'myotomes', clinicalLevel: 'C8', side: 'right' }}>C8 miyotomu</ClinicalLink>}
      {map && <ClinicalLink route={{ lesson: 'clinical', clinicalMode: 'dermatomes', clinicalLevel: map, side: 'right' }}>Duyu haritasında gör</ClinicalLink>}
      {(level === 'L4' || level === 'L5') && <ClinicalLink route={{ lesson: 'spine-topic', compare: spineVariant('disk', level === 'L4' ? 'L4-L5' : 'L5-S1') }}>Disk hernisi</ClinicalLink>}
    </div>
    {others.length > 0 && <details className="spine-sources"><summary>Kökten lif alan diğer kaslar ({others.length})</summary><p>{others.map(m => m.name).join(', ')}</p></details>}
    <p className="spine-soft">Dermatom sınırları yaklaşıktır; komşu kökler örtüşür ve kişiden kişiye değişir.</p>
    <Sources list={[...card.sources, ...alsoSources(level)]}/>
  </div>;
}

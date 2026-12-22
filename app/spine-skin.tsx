import { useEffect, useMemo, useState } from 'react';
import type { Atlas } from './anatomy';
import { ClinicalLink } from './clinical-navigation';
import type { ComparisonCamera, ComparisonItem } from './comparison-render';
import { Segments, useComparisonMeshes } from './comparison-stage';
import { cutaneousAt, CUTANEOUS_IDS, type CutaneousId } from './cutaneous-surface';
import { dermatomeAt } from './dermatome-surface';
import type { RenderMesh } from './finding-render';
import { splitSkin } from './skin-map';
import { CUTANEOUS, LOOKALIKES, ROOT_AREAS, ROOT_COLORS, ROOT_TEXTS, SKIN_SOURCES, type RootArea } from './spine-clinic-data';
import { chosen, spineVariant } from './spine-clinic-route';
import { Facts, legFrame, skinPart, Sources, SPINE_COLORS as C, SpineStage, type SpineFigure } from './spine-stage';

export type SkinView = 'kok' | 'sinir' | 'ikisi';
/** Areas that are only seen from above or below the foot; the rest of the body is left out there. */
export const FOOT_AREAS: readonly string[] = ['calcaneal', 'medial-plantar', 'lateral-plantar', 'deep-fibular'];
export const footFrame = { center: [0, .05, .03] as [number, number, number], span: .38, radius: .19, half: .15 };
const ABOVE = '-';
const mix = (color: string, share: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(color.slice(i, i + 2), 16) * share + parseInt(C.skin.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('');

/** Colours of a map: all areas alike, or one area in full colour over the pale others. */
export function paintSkin(areas: ReadonlyMap<string, RenderMesh>, color: (area: string) => string | undefined, own: readonly string[] = []): ComparisonItem[] {
  return [...areas].flatMap(([area, mesh]) => { const c = color(area); return area === ABOVE ? [] : [{ mesh, color: !c ? C.skin : !own.length || own.includes(area) ? c : mix(c, .22) }]; });
}
const rootColor = (area: string) => ROOT_COLORS[area as RootArea], nerveColor = (area: string) => CUTANEOUS[area as CutaneousId]?.color;

function start(view: SkinView, area: string | undefined): ComparisonCamera {
  if (view === 'ikisi') return { yaw: LOOKALIKES.find(l => l.id === area)?.yaw ?? 0, pitch: 0, zoom: 1 };
  if (view === 'sinir' && area) return { yaw: CUTANEOUS[area as CutaneousId].yaw, pitch: !FOOT_AREAS.includes(area) ? 0 : area === 'deep-fibular' ? 55 : -72, zoom: 1 };
  return { yaw: area && /^S/.test(area) ? 180 : 20, pitch: 0, zoom: 1 };
}

export function SpineSkin({ atlas, view, area: asked, onOpen }: { atlas: Atlas; view: SkinView; area?: string; onOpen: (view: SkinView, area?: string) => void }) {
  const area = view === 'ikisi' ? chosen(asked, LOOKALIKES.map(l => l.id)) : (view === 'kok' ? ROOT_AREAS : CUTANEOUS_IDS as readonly string[]).find(a => a === asked);
  const [camera, setCamera] = useState(start(view, area));
  useEffect(() => setCamera(start(view, area)), [view, area]);
  const skinId = skinPart(atlas).id, { meshes, ...status } = useComparisonMeshes(atlas, [skinId]), surface = meshes.get(skinId);
  const foot = view === 'sinir' && !!area && FOOT_AREAS.includes(area);
  const roots = useMemo(() => surface && view !== 'sinir' ? splitSkin(surface, dermatomeAt) : undefined, [surface, view]);
  const nerves = useMemo(() => surface && view !== 'kok' ? splitSkin(surface, foot ? (x, y, z) => y > .2 ? ABOVE : cutaneousAt(x, y, z) : cutaneousAt) : undefined, [surface, view, foot]);
  const pair = LOOKALIKES.find(l => l.id === area), root = view === 'kok' ? area as RootArea | undefined : pair?.root, nerve = view === 'sinir' ? area as CutaneousId | undefined : undefined;
  const nerveNote = pair ? pair.nerve : nerve && `${CUTANEOUS[nerve].name}: ${CUTANEOUS[nerve].area}`;
  const figures = useMemo(() => {
    const out: SpineFigure[] = [];
    if (view !== 'sinir') out.push({ id: 'kok', title: 'Kök haritası (dermatom)', note: root ? `${root}: ${ROOT_TEXTS[root]}` : 'Her renk bir omurilik kökü', label: `Bacak derisinde dermatomlar. ${root ? `${root} boyalı: ${ROOT_TEXTS[root]}` : ''}`, context: paintSkin(roots ?? new Map(), rootColor, root ? [root] : []), first: [], frame: legFrame(0) });
    if (view !== 'kok') out.push({ id: 'sinir', title: 'Periferik sinir haritası', note: nerveNote ?? 'Her renk bir deri siniri', label: `Bacak derisinde periferik sinir alanları. ${nerveNote ? `Boyalı alan ${nerveNote}` : ''}`, context: paintSkin(nerves ?? new Map(), pair ? a => (pair.areas as readonly string[]).includes(a) ? CUTANEOUS[pair.areas[0]].color : nerveColor(a) : nerveColor, pair ? pair.areas : nerve ? [nerve] : []), first: [], frame: foot ? footFrame : legFrame(0) });
    return out;
  }, [view, roots, nerves, root, nerve, nerveNote, pair, foot]);
  const home = start(view, area);

  return <>
    <SpineStage figures={figures} camera={camera} onCamera={setCamera} home={home.yaw} tilt={home.pitch} status={status} keys={[]}
      top={<Segments label="Harita" value={view} options={[['kok', 'Kök'], ['sinir', 'Periferik sinir'], ['ikisi', 'Yan yana']]} onChange={next => onOpen(next)}/>}/>
    <div className="cmp-info">
      <h3 className="cmp-info-title">{view === 'ikisi' ? 'Kök mü, periferik sinir mi?' : 'Duyu haritası'}</h3>
      {view === 'ikisi' ? <>
        <div className="cmp-pairs spine-forms" role="group" aria-label="Yakınma">{LOOKALIKES.map(l => <button key={l.id} type="button" aria-pressed={l.id === area} onClick={() => onOpen('ikisi', l.id)}>{l.title}</button>)}</div>
        <Facts rows={[[`${pair!.root === 'L3' ? 'L2–L3' : pair!.root} kökü`, pair!.rootSign], [pair!.nerve, pair!.nerveSign]]}/>
        <p className="spine-soft">Ayırmak için duyu alanına, kas gücüne ve reflekse birlikte bak. Yalnız deri siniri etkilendiyse güç ve refleks bozulmaz.</p>
      </> : <>
        <p className="spine-lead">{view === 'kok' ? 'Dermatom, bir omurilik kökünden duyu lifi alan deri alanıdır.' : 'Kökler pleksusta karışır; bu yüzden bir deri siniri birden çok kökten lif taşır ve alanı dermatomla örtüşmez.'}</p>
        {view === 'sinir' && <Facts rows={[['Kökler', nerve ? <>{CUTANEOUS[nerve].roots} <span className="spine-soft">{CUTANEOUS[nerve].name}</span></> : 'Listeden bir sinir seç.']]}/>}
        <div className="spine-legend" role="group" aria-label={view === 'kok' ? 'Kökler' : 'Deri sinirleri'}>
          {view === 'kok' ? ROOT_AREAS.map(r => <button key={r} type="button" aria-pressed={r === area} onClick={() => onOpen('kok', r === area ? undefined : r)}><i style={{ background: ROOT_COLORS[r] }}/><span>{r}<small>{ROOT_TEXTS[r]}</small></span></button>)
            : CUTANEOUS_IDS.map(id => <button key={id} type="button" aria-pressed={id === area} onClick={() => onOpen('sinir', id === area ? undefined : id)}><i style={{ background: CUTANEOUS[id].color }}/><span>{CUTANEOUS[id].name}<small>{CUTANEOUS[id].area}</small></span></button>)}
        </div>
      </>}
      <div className="cmp-actions">
        {root && /^L/.test(root) && <ClinicalLink route={{ lesson: 'spine-clinic', compare: spineVariant('seviye', root) }}>{root} omuru ve kökü</ClinicalLink>}
        {nerve && CUTANEOUS[nerve].card && <ClinicalLink route={{ lesson: 'spine-clinic', compare: spineVariant('sinir', CUTANEOUS[nerve].card!) }}>Sinir kartı</ClinicalLink>}
        {pair && <ClinicalLink route={{ lesson: 'spine-clinic', compare: spineVariant('sinir', CUTANEOUS[pair.areas[pair.areas.length - 1]].card!) }}>{pair.nerve.split(' ve ')[0]} kartı</ClinicalLink>}
        {root && /^S[12]$/.test(root) && <ClinicalLink route={{ lesson: 'clinical', clinicalMode: 'myotomes', clinicalLevel: root, side: 'right' }}>{root} miyotomu</ClinicalLink>}
      </div>
      <p className="spine-soft">Sınırlar yaklaşıktır; komşu alanlar örtüşür ve kişiden kişiye değişir.</p>
      <Sources list={SKIN_SOURCES}/>
    </div>
  </>;
}

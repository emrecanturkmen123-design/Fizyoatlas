import { useEffect, useMemo, useState } from 'react';
import type { Atlas, Part } from './anatomy';
import { ClinicalLink } from './clinical-navigation';
import { boundsFrame } from './comparison-options';
import type { ComparisonCamera, ComparisonItem } from './comparison-render';
import { useComparisonMeshes } from './comparison-stage';
import { cutaneousAt } from './cutaneous-surface';
import { splitSkin } from './skin-map';
import { mapVariant } from './spine-clinic-route';
import { useSpineModel } from './spine-models';
import { NERVE_CARDS, NERVE_GROUPS, type NerveCard } from './spine-nerve-data';
import { FOOT_AREAS, footFrame, paintSkin } from './skin-paint';
import { Facts, legBones, legFrame, skinPart, Sources, SPINE_COLORS as C, SpineStage, type SpineFigure } from './spine-stage';

const view = (card: NerveCard): ComparisonCamera => ({ yaw: card.yaw, pitch: card.pitch ?? 0, zoom: 1 });
export function nerveMuscles(atlas: Atlas, card: NerveCard) {
  const of = (list: NerveCard['branch'] = []) => list.flatMap(([, names]) => atlas.parts.filter(p => p.system === 'muscular' && names.test(p.name)));
  return { own: of(card.muscles), branch: of(card.branch) };
}
type Box = [number[], number[]];

export function SpineNerves({ atlas, id, onOpen }: { atlas: Atlas; id: string; onOpen: (id: string) => void }) {
  const card = NERVE_CARDS.find(c => c.id === id)!, home = view(card);
  const [camera, setCamera] = useState<ComparisonCamera>(home);
  useEffect(() => setCamera(view(card)), [card]);
  const bones = useMemo(() => legBones(atlas), [atlas]), skinId = skinPart(atlas).id, muscles = useMemo(() => nerveMuscles(atlas, card), [atlas, card]);
  const { meshes, ...status } = useComparisonMeshes(atlas, [skinId, ...bones.map(p => p.id), ...muscles.own.map(p => p.id), ...muscles.branch.map(p => p.id)]);
  const model = useSpineModel('sinir'), surface = meshes.get(skinId), nerve = model.meshes.find(m => m.info.name === id);
  const foot = card.areas.length > 0 && card.areas.every(a => FOOT_AREAS.includes(a));
  const areas = useMemo(() => surface && card.areas.length ? splitSkin(surface, foot ? (x, y, z) => y > .2 ? '-' : cutaneousAt(x, y, z) : cutaneousAt) : undefined, [surface, card, foot]);
  const figures = useMemo(() => {
    const items = (parts: Part[], color: string): ComparisonItem[] => parts.flatMap(p => { const mesh = meshes.get(p.id); return mesh ? [{ mesh, color }] : []; });
    const shown = [...muscles.own, ...muscles.branch].map(p => p.bounds as Box);
    if (nerve) shown.push(nerve.part.bounds as Box);
    const tight = boundsFrame(shown), low = (card.pitch ?? 0) < -60 ? bones.filter(p => p.bounds[1][1] < .13) : bones;
    const out: SpineFigure[] = [{
      id: 'kas', title: muscles.own.length ? 'Sinir ve kasları' : 'Sinirin yolu', note: card.drawn === false ? 'Sinirin kendisi modelde yok' : 'Sağ taraf',
      label: `Sağ taraf; ${card.name}. ${muscles.own.length ? `Boyalı kaslar: ${card.muscles.map(m => m[0]).join(', ')}` : 'Kas dalı yok'}`,
      context: [...items(low, C.bone), ...items(muscles.branch, C.other), ...items(muscles.own, C.main)], first: nerve ? [{ mesh: nerve, color: C.nerve }] : [],
      frame: { ...tight, half: tight.half * 1.12 + .015, radius: tight.radius * 1.12 + .015 },
    }];
    if (card.areas.length) out.push({ id: 'duyu', title: 'Duyu alanı', note: card.skin, label: `${card.name} duyu alanı: ${card.skin}`, context: paintSkin(areas ?? new Map(), a => (card.areas as readonly string[]).includes(a) ? C.area : undefined), first: [], frame: foot ? footFrame : legFrame(0) });
    return out;
  }, [meshes, muscles, nerve, bones, card, areas, foot]);
  const list = (items: NerveCard['branch'] = []) => items.map(m => m[0]).join(', ');

  return <>
    <SpineStage figures={figures} camera={camera} onCamera={setCamera} home={home.yaw} tilt={home.pitch}
      status={{ loading: status.loading || model.loading, error: status.error || model.error, retry: () => { if (status.error) status.retry(); if (model.error) model.retry(); } }}
      keys={[...(card.drawn === false ? [] : [[C.nerve, 'Sinir'] as const]), ...(muscles.own.length ? [[C.main, 'Kasları'] as const] : []), ...(muscles.branch.length ? [[C.other, 'Dallarının kasları'] as const] : []), ...(card.areas.length ? [[C.area, 'Duyu alanı'] as const] : [])]}/>
    <div className="cmp-info">
      <h3 className="cmp-info-title">{card.name}</h3>
      <label className="spine-select"><span>Sinir</span><select value={id} onChange={e => onOpen(e.target.value)}>
        {NERVE_GROUPS.map(g => <optgroup key={g} label={g}>{NERVE_CARDS.filter(c => c.group === g).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}
      </select></label>
      <Facts rows={[
        ['Kök', card.roots],
        ['Kaslar', <>{card.muscles.length ? list(card.muscles) : card.motor}{card.branch && <span className="spine-soft"> Dallarıyla: {list(card.branch)}</span>}</>],
        ['Duyu', card.skin],
        card.injury ? ['Sık neden', card.injury] : undefined,
        ['Test', card.test],
        ['Hasarda', card.loss],
      ]}/>
      {(card.note || card.drawn === false) && <aside className="cmp-note"><h3>Dikkat</h3><p>{card.drawn === false ? 'Bu sinir kaynak modelde yok; bu yüzden çizilmedi, yalnız kası boyandı.' : card.note}</p></aside>}
      <div className="cmp-actions">
        {card.links?.map(([label, kind, to]) => <ClinicalLink key={label} route={kind === 'test' ? { lesson: 'clinical', clinicalMode: 'tests', clinicalTest: to } : kind === 'reflex' ? { lesson: 'reflexes', compare: to } : { lesson: 'clinical', clinicalMode: 'dermatomes', compare: mapVariant({ mode: 'ikisi', area: to }) }}>{label}</ClinicalLink>)}
        <ClinicalLink route={{ lesson: 'clinical', clinicalMode: 'dermatomes', side: 'right', compare: mapVariant({ mode: 'sinir', area: card.areas[0] }) }}>Duyu haritası</ClinicalLink>
        <ClinicalLink route={{ lesson: 'spine' }}>Omurgayı incele · Atlas</ClinicalLink>
      </div>
      <p className="spine-soft">Sinir yolları Z-Anatomy modelindendir (CC BY-SA 4.0), atlasın kemiklerine uyarlandı. Duyu sınırları yaklaşıktır.</p>
      <Sources list={card.sources}/>
    </div>
  </>;
}

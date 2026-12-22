import { useEffect, useRef, useSyncExternalStore } from 'react';
import { ClinicalLink } from './clinical-navigation';
import { levels } from './clinical-model';
import { Segments } from './comparison-stage';
import { Button } from '@/components/ui/button';
import { areasOf, faceOf, SensoryFigure, type Face, type SensoryMode } from './sensory-figure';
import { FROM_BEHIND, MAP_ROOTS, MAP_SOURCES, rootText, SENSORY_LOOK, SKIN_NERVE_GROUPS, SKIN_NERVES } from './sensory-map-data';
import { CUTANEOUS, LOOKALIKES } from './spine-clinic-data';
import { chosen, spineVariant } from './spine-clinic-route';
import { spineLevel } from './spine-level-data';
import { Facts, Sources } from './spine-stage';

export type SkinView = SensoryMode | 'ikisi';
const PHONE = '(max-width:767px)';
const usePhone = () => useSyncExternalStore(change => { const m = window.matchMedia(PHONE); m.addEventListener('change', change); return () => m.removeEventListener('change', change); }, () => window.matchMedia(PHONE).matches, () => false);
const homeFace = (mode: SensoryMode, id?: string): Face => !id ? 'on' : FROM_BEHIND.includes(id) ? 'arka' : faceOf(mode, [id]);

/** The chosen area in a few lines. */
function AreaCard({ mode, id, onClose }: { mode: SensoryMode; id: string; onClose: () => void }) {
  const nerve = mode === 'sinir' ? SKIN_NERVES[id] : undefined, root = nerve ? undefined : rootText(id), level = levels.find(l => l.id === (/^S[45]$/.test(id) ? 'S4–5' : id)), face = /^V/.test(id);
  return <section className="sensory-card" aria-label={nerve?.name ?? id} aria-live="polite">
    <header><i style={{ background: SENSORY_LOOK[mode].color(id) }}/><h4>{nerve ? nerve.name : face ? SKIN_NERVES[id].name : `${id} dermatomu`}</h4><Button variant="ghost" size="sm" aria-label="Kartı kapat" onClick={onClose}>Kapat</Button></header>
    <Facts rows={nerve ? [['Alan', nerve.area], ['Kökler', nerve.roots]] : [
      ['Alan', root!.area], face && ['Kaynağı', SKIN_NERVES[id].roots], !!level && ['Anahtar nokta', level.sensory], !!level?.motor && ['Hareket', level.motor], !!root!.reflex && ['Refleks', root!.reflex]]}/>
    <div className="cmp-actions">
      {spineLevel(id) && !nerve && <ClinicalLink route={{ lesson: 'spine', concept: id }}>{id} omuru · Atlas</ClinicalLink>}
      {!nerve && !!level?.motor && <ClinicalLink route={{ lesson: 'clinical', clinicalMode: 'myotomes', clinicalLevel: id, side: 'right' }}>{id} miyotomu</ClinicalLink>}
      {nerve?.card && <ClinicalLink route={{ lesson: 'spine-clinic', compare: spineVariant('sinir', nerve.card) }}>Sinir kartı</ClinicalLink>}
    </div>
  </section>;
}

export function SpineSkin({ view, area: asked, face: askedFace, onOpen }: { view: SkinView; area?: string; face?: string; onOpen: (view: SkinView, area?: string, face?: Face) => void }) {
  const stage = useRef<HTMLDivElement>(null), fromList = useRef(false), phone = usePhone(), mode: SensoryMode = view === 'sinir' ? 'sinir' : 'kok', known = asked === 'S4–5' ? 'S4' : asked;
  const area = view === 'ikisi' ? chosen(known, LOOKALIKES.map(l => l.id)) : (mode === 'kok' ? MAP_ROOTS : Object.keys(SKIN_NERVES)).find(a => a === known);
  const pair = view === 'ikisi' ? LOOKALIKES.find(l => l.id === area)! : undefined;
  const face: Face = pair ? homeFace('kok', pair.root) : askedFace === 'on' || askedFace === 'arka' ? askedFace : homeFace(mode, area);
  // On a phone the list is below the map: the map comes back with the chosen area above its card.
  useEffect(() => { if (fromList.current && area) (stage.current?.querySelector(`.sensory-labels [data-area="${area}"]`) ?? stage.current?.querySelector(`[data-area="${area}"]`))?.scrollIntoView({ block: 'center' }); fromList.current = false; }, [area]);
  // From the list the map turns to the side on which the area is seen; a tap on the map keeps the side.
  const pick = (id: string, stay = false) => onOpen(view, id === area ? undefined : id, stay || areasOf(mode, face).some(a => a.id === id) ? face : homeFace(mode, id));
  const seen = face === 'on' ? 'Önden' : 'Arkadan', look = SENSORY_LOOK[mode];
  const tabs = <Segments label="Harita" value={view} options={[['kok', 'Kök'], ['sinir', 'Periferik sinir'], ['ikisi', 'Yan yana']]} onChange={next => onOpen(next, undefined, next === 'ikisi' || view === 'ikisi' ? undefined : face)}/>;
  const chip = (id: string, text: string, number?: number) => <button key={id} type="button" aria-pressed={id === area} onClick={() => { fromList.current = phone; pick(id); }}><i style={{ background: look.color(id) }}/><span>{number && <b>{number}. </b>}{text}</span></button>;

  return <>
    <div className="cmp-stage sensory-stage" ref={stage}>
      <div className="sensory-bar">{tabs}{!pair && <Segments label="Görünüş" value={face} options={[['on', 'Ön'], ['arka', 'Arka']]} onChange={next => onOpen(view, area && areasOf(mode, next).some(a => a.id === area) ? area : undefined, next)}/>}</div>
      {pair ? <div className="cmp-views sensory-pair">
        {([['kok', 'Kök haritası', [pair.root], `${pair.root} dermatomu`], ['sinir', 'Periferik sinir haritası', pair.areas, pair.nerve]] as const).map(([m, title, on, note]) => <figure key={m}>
          <SensoryFigure mode={m} face={face} on={on} look={SENSORY_LOOK[m]} names="none" legs box={[64, 148, 82, 200]} label={`${title}, ${seen.toLowerCase()}. Boyalı alan: ${note}`}/><figcaption>{title}<small>{note}</small></figcaption></figure>)}
      </div> : <>
        <div className="sensory-scroll"><SensoryFigure key={mode + face} mode={mode} face={face} on={area ? [area] : []} look={look} names={phone ? 'number' : 'beside'} box={mode === 'kok' || phone ? [34, 4, 142, 346] : [-42, 4, 294, 346]}
          label={`${seen} vücut: ${mode === 'kok' ? 'omurilik köklerinin deri alanları (dermatomlar)' : 'periferik sinirlerin deri alanları'}. Alanları aşağıdaki listeden de seçebilirsin.`} onPick={id => pick(id, true)}/></div>
        {phone && area && <AreaCard mode={mode} id={area} onClose={() => onOpen(view, undefined, face)}/>}
      </>}
    </div>
    <div className="cmp-info">
      <h3 className="cmp-info-title">{pair ? 'Kök mü, periferik sinir mi?' : 'Duyu haritası'}</h3>
      {pair ? <>
        <div className="cmp-pairs spine-forms" role="group" aria-label="Yakınma">{LOOKALIKES.map(l => <button key={l.id} type="button" aria-pressed={l.id === area} onClick={() => onOpen('ikisi', l.id)}>{l.title}</button>)}</div>
        <Facts rows={[[`${pair.root === 'L3' ? 'L2–L3' : pair.root} kökü`, pair.rootSign], [pair.nerve, pair.nerveSign]]}/>
        <p className="spine-soft">Ayırmak için duyu alanına, kas gücüne ve reflekse birlikte bak. Yalnız deri siniri etkilendiyse güç ve refleks bozulmaz.</p>
        <div className="cmp-actions">
          {spineLevel(pair.root) && <ClinicalLink route={{ lesson: 'spine', concept: pair.root }}>{pair.root} omuru · Atlas</ClinicalLink>}
          <ClinicalLink route={{ lesson: 'spine-clinic', compare: spineVariant('sinir', CUTANEOUS[pair.areas[pair.areas.length - 1]].card!) }}>{pair.nerve.split(' ve ')[0]} kartı</ClinicalLink>
          {pair.root === 'S1' && <ClinicalLink route={{ lesson: 'clinical', clinicalMode: 'myotomes', clinicalLevel: 'S1', side: 'right' }}>S1 miyotomu</ClinicalLink>}
        </div>
      </> : <>
        <p className="spine-lead">{mode === 'kok' ? 'Dermatom, bir omurilik kökünden duyu lifi alan deri alanıdır.' : 'Kökler pleksusta karışır; bu yüzden bir deri siniri birden çok kökten lif taşır ve alanı dermatomla örtüşmez.'} {!area && 'Haritada bir alana dokun; kısa kartı açılır.'}</p>
        {!phone && area && <AreaCard mode={mode} id={area} onClose={() => onOpen(view, undefined, face)}/>}
        {mode === 'kok' ? <div className="spine-legend sensory-roots" role="group" aria-label="Kökler">{[...MAP_ROOTS.slice(3), ...MAP_ROOTS.slice(0, 3)].map(id => chip(id, id))}</div>
          : SKIN_NERVE_GROUPS.map(([title, nerves]) => <div key={title} className="sensory-group"><h4>{title}</h4><div className="spine-legend" role="group" aria-label={title}>{Object.entries(nerves).map(([id, n]) => chip(id, n.name, phone ? look.number!(id) : undefined))}</div></div>)}
      </>}
      <p className="spine-soft">Sınırlar yaklaşıktır; komşu alanlar örtüşür, kişiden kişiye ve kaynaktan kaynağa değişir.</p>
      <Sources list={pair ? [...MAP_SOURCES.kok, ...MAP_SOURCES.sinir.slice(-3)] : MAP_SOURCES[mode]}/>
    </div>
  </>;
}

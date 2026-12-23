import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { AlsoChecked } from './also-checked';
import type { Part } from './anatomy';
import { ClinicalLink } from './clinical-navigation';
import { rootGroup, sensoryLevels, tests, type ClinicalSelection } from './clinical-model';
import { DermatomeFigure } from './dermatome-figure';
import { MUSCLES } from './education-data';
import { NERVES } from './innervation';
import type { MyotomeMuscle } from './myotome-muscles';
import { BASICS_SOURCES, LIMB_ROOTS, neighbours, OTHER_ROOTS, ROOT_BASICS, ROOT_CARDS, ROOT_INTRO } from './root-card-data';
import { rootText, SKIN_NERVES } from './sensory-map-data';
import { spineLevel } from './spine-level-data';
import { workspaceHash } from './workspace-route';

/** The three pictures of one root: the drawn skin map, its muscles and its key point on the model. */
type RootView = 'harita' | 'kas' | 'nokta';
type Props = {
  value: ClinicalSelection;
  onChange: (value: Partial<ClinicalSelection>) => void;
  parts: Part[];
  muscles: MyotomeMuscle[];
  hasPin: boolean;
  dermatome3D?: boolean;
  onDermatomeView?: (useModel: boolean) => void;
  dermatomeMap?: ReactNode;
  onPickLevel: (id: string) => void;
  sources: ReactNode;
};
const area = (level: string) => (level === 'S4–5' ? ['S4', 'S5'] : [level]).map((id, i) => { const text = rootText(id).area; return i ? text.charAt(0).toLocaleLowerCase('tr') + text.slice(1) : text; }).join('; ');
const levelOf = (id: string) => sensoryLevels.find(level => level.id === id)!;
const reflexText = (level: string) => { const reflex = ROOT_CARDS[level]?.reflex; return reflex ? `${reflex.name} · ${reflex.roots}` : rootText(level === 'S4–5' ? 'S4' : level).reflex; };

/** Klinik > Nöroloji > Kök düzeyi: what one root feels, moves and answers, on one screen. */
export function RootLevel({ value, onChange, parts, muscles, hasPin, dermatome3D, onDermatomeView, dermatomeMap, onPickLevel, sources }: Props) {
  const { mode, side, levelId } = value, view: RootView = mode === 'myotomes' ? 'kas' : dermatome3D ? 'nokta' : 'harita';
  const level = levelOf(levelId), card = ROOT_CARDS[levelId], group = rootGroup(levelId), face = levelId.startsWith('V');
  const active = muscles.find(muscle => muscle.key === value.motorMuscleKey), detail = useRef<HTMLDivElement>(null);
  const key = muscles.filter(muscle => muscle.primary), others = muscles.filter(muscle => !muscle.primary);
  const relatedTests = tests.filter(item => item.levels.some(id => id === levelId)), near = neighbours(levelId);
  useEffect(() => { if (view === 'kas' && active) detail.current?.scrollIntoView({ block: 'nearest' }); }, [view, active?.key]);

  const go = (next: RootView, id = levelId, muscle?: string) => {
    onDermatomeView?.(next === 'nokta');
    const clinicalMode = next === 'kas' ? 'myotomes' : 'dermatomes';
    if (clinicalMode !== mode || id !== levelId) location.hash = workspaceHash({ lesson: 'clinical', clinicalMode, clinicalLevel: id, clinicalMuscle: muscle, side });
  };
  // The face has no myotome picture, so its areas open on the map.
  const pickLevel = (id: string) => id.startsWith('V') && view === 'kas' ? go('harita', id) : onPickLevel(id);
  const pickMuscle = (muscle: string) => view === 'kas' ? onChange({ motorMuscleKey: muscle, focus: value.focus + 1 }) : go('kas', levelId, muscle);
  const choice = (id: string) => <Button key={id} variant="outline" aria-pressed={id === levelId} onClick={() => pickLevel(id)}>{id}</Button>;
  const inOther = OTHER_ROOTS.some(other => (other.levels as readonly string[]).includes(levelId));

  return <>
    <details className="root-intro">
      <summary><span>{ROOT_INTRO}</span> <strong>Sinir kökü nedir?</strong></summary>
      {ROOT_BASICS.map(text => <p key={text}>{text}</p>)}
      <p className="root-intro-links">Kaynak: {BASICS_SOURCES.map(([label, url], i) => <span key={url}>{i > 0 && ', '}<a href={url} target="_blank" rel="noreferrer">{label}</a></span>)}</p>
    </details>
    <div className="root-picker" role="group" aria-label="Sinir kökleri">
      {LIMB_ROOTS.map(limb => <div key={limb.id} role="group" aria-label={limb.name}><span>{limb.name}</span>{limb.levels.map(choice)}</div>)}
      <details key={String(inOther)} open={inOther}>
        <summary>Öteki düzeyler: boyun, gövde, sakral, yüz</summary>
        {OTHER_ROOTS.map(other => <div key={other.name} role="group" aria-label={other.name}><span>{other.name}</span>{other.levels.map(choice)}</div>)}
      </details>
    </div>
    <div className="root-view">
      <div role="group" aria-label="Görünüm">
        {([['harita', 'Harita'], ['kas', '3D kaslar'], ['nokta', '3D duyu']] as const).filter(([id]) => id !== 'kas' || !face).map(([id, name]) =>
          <button key={id} type="button" aria-pressed={view === id} onClick={() => go(id)}>{name}</button>)}
      </div>
      <div role="group" aria-label="Taraf">
        <button type="button" aria-pressed={side === 'left'} onClick={() => onChange({ side: 'left' })}>Sol</button>
        <button type="button" aria-pressed={side === 'right'} onClick={() => onChange({ side: 'right' })}>Sağ</button>
      </div>
      {view !== 'harita' && <div role="group" aria-label="Model yönü">
        <button type="button" aria-pressed={value.view === 'front'} onClick={() => onChange({ view: 'front', focus: 0 })}>Ön</button>
        <button type="button" aria-pressed={value.view === 'back'} onClick={() => onChange({ view: 'back', focus: 0 })}>Arka</button>
        {(hasPin || parts.length > 0) && <button type="button" onClick={() => onChange({ focus: value.focus + 1 })}>Yakından</button>}
      </div>}
    </div>
    {dermatomeMap}
    <article className="root-cards" aria-live="polite" style={{ '--root-color': group?.color } as CSSProperties}>
      <header>
        <span className="clinical-root-badge">{levelId}</span>
        <div><p>{group?.name} · {side === 'left' ? 'Sol' : 'Sağ'}</p><h3>{face ? `${SKIN_NERVES[levelId].name}` : levelId === 'S4–5' ? 'S4–S5 sinir kökleri' : `${levelId} sinir kökü`}</h3></div>
      </header>
      <section><h4>Hisseder</h4>
        <p className="root-main">{area(levelId)}</p>
        <p>{face ? `Kaynağı: ${SKIN_NERVES[levelId].roots}` : <>Anahtar duyu noktası: {level.sensory}</>}</p>
      </section>
      {!face && <section><h4>Hareket ettirir</h4>
        <p className="root-main">{card?.move ?? (levelId === 'C4' || levelId === 'C3' ? 'Diyafram ve boyun kasları' : 'Tek başına sınanan bir hareketi yok')}</p>
        <p>{level.motor ? `Muayenedeki adı: ${level.motor.toLocaleLowerCase('tr')}` : 'ISNCSCI bu düzey için anahtar motor testi tanımlamaz.'}</p>
        {active && <div className="clinical-innervation" ref={detail} aria-label="Seçili kasın innervasyonu">
          <h4>{active.name}</h4>
          <dl>{active.innervation.map(entry => {
            const nerve = NERVES.find(item => item.name === entry.nerve);
            return <div key={entry.nerve}><dt>{entry.nerve}</dt><dd>{entry.roots}</dd>{nerve && <ClinicalLink route={{ lesson: 'study', nerve: nerve.id, side }}>Siniri modelde göster</ClinicalLink>}</div>;
          })}</dl>
          {active.note && <p>{active.note}</p>}
          <div className="clinical-reference-views">
            {MUSCLES.some(item => item.key === active.key) && <ClinicalLink route={{ lesson: 'study', muscle: active.key, side }}>Atlas kas kartı</ClinicalLink>}
            <Button variant="outline" size="sm" onClick={() => onChange({ motorMuscleKey: undefined })}>Kök görünümüne dön</Button>
          </div>
        </div>}
        {key.length > 0 && <MuscleList title="Anahtar kaslar" muscles={key} active={active?.key} onPick={pickMuscle}/>}
        <AlsoChecked level={levelId} active={active?.key} onPick={pickMuscle}/>
        {others.length > 0 && <details className="clinical-related-muscles">
          <summary>{key.length ? 'Lif alan bütün kaslar' : 'İlişkili kaslar'} ({others.length})</summary>
          {key.length > 0 && view === 'kas' && <Button variant="outline" aria-pressed={!!value.showRelatedMotorMuscles}
            onClick={() => onChange({ showRelatedMotorMuscles: !value.showRelatedMotorMuscles, motorMuscleKey: undefined })}>
            {value.showRelatedMotorMuscles ? 'Yalnızca anahtar kasları göster' : 'İlişkili kasları modelde göster'}
          </Button>}
          <MuscleList muscles={others} active={active?.key} onPick={pickMuscle}/>
        </details>}
      </section>}
      {!face && <section><h4>Refleks</h4>
        <p className="root-main">{reflexText(levelId)}</p>
        {card?.reflex && <ClinicalLink className="root-link" route={{ lesson: 'reflexes', compare: levelId === 'L3' ? 'L4' : levelId }}>Nasıl bakılır?</ClinicalLink>}
      </section>}
      {card?.daily && <section data-tone="daily"><h4>Günlük hayatta</h4><p className="root-main">{card.daily.when}</p><p>{card.daily.text}</p></section>}
      {card?.affected && <section><h4>Etkilenirse</h4><p>{card.affected}</p></section>}
      <div className="root-actions">
        {!face && view !== 'kas' && <Button variant="outline" size="sm" onClick={() => go('kas')}>Kasları modelde gör</Button>}
        {spineLevel(levelId) && <ClinicalLink route={{ lesson: 'spine', concept: levelId }}>{levelId} omuru · Atlas</ClinicalLink>}
        {(levelId === 'C8' || levelId === 'T1') && <ClinicalLink route={{ lesson: 'lab', labMode: 'neuro', compare: 'c8-t1' }}>C8–T1 mi, ulnar sinir mi?</ClinicalLink>}
        {levelId === 'L5' && <ClinicalLink route={{ lesson: 'lab', labMode: 'neuro', compare: 'l5-fibular' }}>L5 mi, fibular sinir mi?</ClinicalLink>}
        {near.length > 0 && <ClinicalLink route={{ lesson: 'neuro-exam', compare: levelId.startsWith('C') || levelId === 'T1' ? 'ust' : 'alt' }}>Kendini dene</ClinicalLink>}
      </div>
      {near.length > 0 && <details className="root-more"><summary>{near.join(' ve ')} ile farkı</summary>
        <div className="root-table"><table>
          <thead><tr><td/>{[levelId, ...near].map(id => <th key={id} scope="col">{id}</th>)}</tr></thead>
          <tbody>
            <tr><th scope="row">Hisseder</th>{[levelId, ...near].map(id => <td key={id}>{area(id)}</td>)}</tr>
            <tr><th scope="row">Hareket</th>{[levelId, ...near].map(id => <td key={id}>{ROOT_CARDS[id].move}</td>)}</tr>
            <tr><th scope="row">Refleks</th>{[levelId, ...near].map(id => <td key={id}>{ROOT_CARDS[id].reflex ? reflexText(id) : 'Yok'}</td>)}</tr>
          </tbody>
        </table></div>
      </details>}
      {relatedTests.length > 0 && <details className="root-more"><summary>İlişkili klinik testler</summary>
        <div className="clinical-reference-views">{relatedTests.map(item => <ClinicalLink key={item.id} route={{ lesson: 'clinical', clinicalMode: 'tests', clinicalTest: item.id, side }}>{item.title}</ClinicalLink>)}</div>
      </details>}
      <details className="root-more"><summary>Etiketli figür</summary><DermatomeFigure level={levelId}/></details>
      <p className="clinical-reference-hint">Alanlar şematiktir. Komşu köklerin duyu alanları örtüşür, kişiden kişiye değişir.</p>
      {sources}
    </article>
  </>;
}

function MuscleList({ title, muscles, active, onPick }: { title?: string; muscles: MyotomeMuscle[]; active?: string; onPick: (key: string) => void }) {
  return <div className="root-muscles">
    {title && <h5>{title}</h5>}
    <ul>{muscles.map(muscle => <li key={muscle.key}><button type="button" aria-pressed={active === muscle.key} onClick={() => onPick(muscle.key)}>{muscle.name}</button></li>)}</ul>
  </div>;
}

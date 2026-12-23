import { ClinicalLink } from './clinical-navigation';
import type { ClinicalSide } from './clinical-model';
import { SENSORY_LOOK, MAP_SOURCES, rootText, SKIN_NERVE_GROUPS, SKIN_NERVES } from './sensory-map-data';
import { CUTANEOUS, LOOKALIKES } from './spine-clinic-data';
import type { MapMode } from './spine-clinic-route';
import { spineLevel } from './spine-level-data';
import { Facts, Sources } from './spine-stage';
import './spine-clinic.css';

const sideName = (side: ClinicalSide) => side === 'left' ? 'Sol' : 'Sağ';

/** Skin area and reflex of the chosen root, as on the map. S4 and S5 are one level with two areas. */
export function RootArea({ level }: { level: string }) {
  const ids = level === 'S4–5' ? ['S4', 'S5'] : [level], reflexes = [...new Set(ids.map(id => rootText(id).reflex))].filter(Boolean);
  return <><Facts rows={[
    ...ids.map(id => [ids.length > 1 ? `${id} alanı` : 'Alan', rootText(id).area] as const),
    level.startsWith('V') && ['Kaynağı', SKIN_NERVES[level].roots],
    !!reflexes.length && ['Refleks', reflexes.join(' ')],
  ]}/>
    {spineLevel(level) && <div className="clinical-reference-views"><ClinicalLink route={{ lesson: 'spine', concept: level }}>{level} omuru · Atlas</ClinicalLink></div>}</>;
}

/** The skin nerves: the chosen one in a few lines, then all of them by region. */
export function NerveList({ area, side, phone, onArea }: { area?: string; side: ClinicalSide; phone: boolean; onArea: (area?: string) => void }) {
  const nerve = area ? SKIN_NERVES[area] : undefined, look = SENSORY_LOOK.sinir;
  return <div className="dermatome-side">
    <p className="spine-soft">Kökler pleksusta karışır; bu yüzden bir deri siniri birden çok kökten lif taşır ve alanı dermatomla örtüşmez.</p>
    {nerve && area && <section className="sensory-card" aria-label={nerve.name} aria-live="polite">
      <header><i style={{ background: look.color(area) }}/><h4>{nerve.name} · {sideName(side)}</h4></header>
      <Facts rows={[['Alan', nerve.area], ['Kökler', nerve.roots]]}/>
      {nerve.card && <div className="cmp-actions"><ClinicalLink route={{ lesson: 'nerve-cards', compare: nerve.card }}>Sinir kartı</ClinicalLink></div>}
    </section>}
    {SKIN_NERVE_GROUPS.map(([title, nerves]) => <div key={title} className="sensory-group"><h4>{title}</h4><div className="spine-legend" role="group" aria-label={title}>
      {Object.entries(nerves).map(([id, n]) => <button key={id} type="button" aria-pressed={id === area} onClick={() => onArea(id === area ? undefined : id)}><i style={{ background: look.color(id) }}/><span>{phone && <b>{look.number!(id)}. </b>}{n.name}</span></button>)}
    </div></div>)}
  </div>;
}

/** A root and a nerve with nearly the same numb area, and what tells them apart. */
export function LookalikePair({ area, onArea }: { area?: string; onArea: (area: string) => void }) {
  const pair = LOOKALIKES.find(l => l.id === area) ?? LOOKALIKES[0], card = CUTANEOUS[pair.areas[pair.areas.length - 1]].card!;
  return <div className="dermatome-side">
    <div className="dermatome-pairs" role="group" aria-label="Yakınma">{LOOKALIKES.map(l => <button key={l.id} type="button" aria-pressed={l.id === pair.id} onClick={() => onArea(l.id)}>{l.title}</button>)}</div>
    <Facts rows={[[`${pair.root === 'L3' ? 'L2–L3' : pair.root} kökü`, pair.rootSign], [pair.nerve, pair.nerveSign]]}/>
    <p className="spine-soft">Ayırmak için duyu alanına, kas gücüne ve reflekse birlikte bak. Yalnız deri siniri etkilendiyse güç ve refleks bozulmaz.</p>
    <div className="clinical-reference-views">
      {spineLevel(pair.root) && <ClinicalLink route={{ lesson: 'spine', concept: pair.root }}>{pair.root} omuru · Atlas</ClinicalLink>}
      <ClinicalLink route={{ lesson: 'nerve-cards', compare: card }}>{pair.nerve.split(' ve ')[0]} kartı</ClinicalLink>
      <ClinicalLink route={{ lesson: 'clinical', clinicalMode: 'myotomes', clinicalLevel: pair.root, side: 'right' }}>{pair.root} miyotomu</ClinicalLink>
    </div>
  </div>;
}

export function MapSources({ mode }: { mode: MapMode }) {
  return <Sources list={mode === 'ikisi' ? [...MAP_SOURCES.kok, ...MAP_SOURCES.sinir.slice(-3)] : MAP_SOURCES[mode]}/>;
}

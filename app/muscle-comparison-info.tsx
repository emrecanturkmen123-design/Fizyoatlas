import ComparisonTable from './comparison-table';
import { Disclosure } from './disclosure';
import { muscleComparisonFacts, muscleComparisonItem } from './muscle-comparison';

const FIELDS = [['action', 'Hareket katkısı'], ['nerve', 'Motor innervasyon'], ['origin', 'Origo'], ['insertion', 'Insertio']] as const;

export default function MuscleComparisonInfo({ left, right }: { left: string; right: string }) {
  const keys = [left, right], name = (key: string) => muscleComparisonItem(key)?.name ?? key;
  const rows = FIELDS.map(([field, label]) => {
    const facts = keys.map(key => muscleComparisonFacts(key, field));
    const cell = (i: number) => facts[i].map(f => <p key={f.key}>{facts[i].length > 1 && <strong>{f.name}: </strong>}{f.text}</p>);
    return { label, values: [cell(0), cell(1)] as const, same: facts.every(f => f.length === 1) && facts[0][0].text === facts[1][0].text };
  });
  return <section className="muscle-comparison-info" aria-label="Kasların işlev ve bağlantı karşılaştırması">
    <ComparisonTable caption="Kasların kaynaklı anatomik bilgileri" names={[name(left), name(right)]} rows={rows}/>
    <Disclosure title="Anatomi kaynakları"><div className="muscle-comparison-sources">{keys.map(key => <div key={key}><h3>{name(key)}</h3>
      {muscleComparisonFacts(key, 'action').map(f => <p key={f.key}><a href={f.source} target="_blank" rel="noreferrer">{f.name} · Anatomi kaynağı</a>{f.additionalSource && <> · <a href={f.additionalSource} target="_blank" rel="noreferrer">Ek baş kaynağı</a></>}</p>)}
    </div>)}</div></Disclosure>
  </section>;
}

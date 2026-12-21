import { Button } from '@/components/ui/button';
import { clinicalStructure } from './clinical-structures';
import ComparisonTable from './comparison-table';
import { LIGAMENT_INFO } from './ligament-data';
import { TENDON_COMPARISONS, type TendonComparison } from './tendon-comparisons';
import { TENDON_INFO } from './tendon-data';
import { workspaceHash } from './workspace-route';

const CLINICAL = ['Yerel değerlendirme', 'Klinik değerlendirme', 'Yükleme', 'Karıştırma'];

/** The prepared pair for two structures, with its sides in the order they were chosen. */
export function tendonPair(left: string, right: string): TendonComparison | undefined {
  for (const pair of TENDON_COMPARISONS) {
    const [a, b] = pair.sides.map(s => s.route.structure);
    if (a === left && b === right) return pair;
    if (a === right && b === left) return {
      ...pair, sides: [...pair.sides].reverse(),
      rows: pair.rows.map(row => ({ ...row, values: [row.values[1], row.values[0]] })),
    };
  }
}

/** Any two structures can be compared; without a prepared pair their own cards supply the text. */
function ownCards(left: string, right: string): Omit<TendonComparison, 'id' | 'title' | 'intro'> {
  const keys = [left, right], cards = keys.map(key => TENDON_INFO[key] ?? LIGAMENT_INFO[key]);
  const row = (label: string, read: (i: number) => string | undefined) => ({ label, values: [0, 1].map(i => read(i) ?? 'Bu yapının kartında ayrıca belirtilmiyor.') as [string, string] });
  return {
    sides: keys.map(key => ({ title: clinicalStructure(key)!.name, route: { lesson: 'study', tab: 'connective', structure: key }, quizKey: key, scope: clinicalStructure(key)!.note })),
    rows: [
      ...(keys.some(key => TENDON_INFO[key]) ? [row('Bağlı kas', i => TENDON_INFO[keys[i]]?.muscles)] : []),
      row('Kemik bağlantısı', i => cards[i]?.attachment),
      row('İşlev', i => cards[i]?.action),
      row('Klinik değerlendirme', i => cards[i]?.clinical),
    ],
    sources: [...new Map(cards.flatMap(card => card?.sources ?? []).map(s => [s.url, s])).values()],
  };
}

export default function TendonStudyPanel({ left, right, side, view, onQuiz }: { left: string; right: string; side: 'right' | 'left'; view: 'table' | 'clinical'; onQuiz: (key: string) => void }) {
  const prepared = tendonPair(left, right), { sides, rows, sources } = prepared ?? ownCards(left, right);
  const names = [sides[0].title, sides[1].title] as const;
  const listed = rows.filter(row => CLINICAL.includes(row.label) === (view === 'clinical') && row.label !== 'Karıştırma').map(row => ({ ...row, same: row.values[0] === row.values[1] }));
  const mixUps = view === 'clinical' ? rows.find(row => row.label === 'Karıştırma') : undefined;
  // A pair without other clinical rows shows its mix-ups in the table instead of an empty one.
  const inTable = mixUps && !listed.length, shown = inTable ? [{ ...mixUps, label: 'Sık karıştırılan' }] : listed;
  return <section className="tendon-study-panel" aria-label="Tendon ve bağ karşılaştırması">
    {prepared && view === 'table' && <p className="cmp-lead">{prepared.intro}</p>}
    <ComparisonTable caption={view === 'table' ? 'Anatomik bağlantı farkları' : 'Değerlendirme farkları'} names={names} rows={view === 'table' ? [...shown, {
      label: 'Atlas kapsamı', values: [0, 1].map(i => <>{sides[i].scope}<a className="tendon-atlas-link" href={workspaceHash({ ...sides[i].route, side })}>Atlas&apos;ta incele</a></>) as [React.ReactNode, React.ReactNode],
    }] : shown}/>
    {mixUps && !inTable && <div className="cmp-note"><h3>Sık karıştırılan</h3>{mixUps.values.map(text => <p key={text}>{text}</p>)}</div>}
    <div className="tendon-study-actions">{[...new Set(sides.map(s => s.quizKey))].map(key => <Button key={key} variant="outline" onClick={() => onQuiz(key)}>{clinicalStructure(key)!.name} · 5 soru</Button>)}</div>
    <p className="edu-footnote">Konum ve bağlantı bilgisi tek başına tanı koydurmaz. Atlas sağlıklı referans anatomiyi gösterir; tendon yükünü veya yırtık derecesini hesaplamaz.</p>
    <div className="tendon-sources"><strong>Kaynaklar</strong>{sources.map(s => <a key={s.url} href={s.url} target="_blank" rel="noreferrer">{s.label}</a>)}</div>
  </section>;
}

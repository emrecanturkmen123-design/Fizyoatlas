import { GONIOMETRY, goniometryVariant } from './goniometry-data';
import { SPINE_MEASURES, spineMeasureVariant } from './spine-measures-data';
import { MUSCLE_TESTS, mmtVariant } from './muscle-testing-data';
import { muscleFor } from './education-data';
import type { Concept } from './anatomy';
import { normalizeSearch, SEARCH_RESULT_LIMIT } from './anatomy-search';
import { anatomyLabel } from './anatomy-label';
import { MUSCLE_GROUPS } from './attachments';
import { levels, sensoryLevels, tests } from './clinical-model';
import { NERVE_CARDS } from './spine-nerve-data';
import { CURVE_IDS, CURVE_TEXTS } from './spine-clinic-data';
import { SPINE_CARDS, SPINE_LEVELS } from './spine-level-data';
import { spineVariant } from './spine-clinic-route';
import { CASE_JOURNEYS } from './case-journeys';
import type { WorkspaceRoute } from './workspace-route';

export type WorkspaceSearchResult = Concept & { route?: WorkspaceRoute; category?: string };

function destination(category: string, name: string, route: WorkspaceRoute, ...aliases: string[]) {
  return { result: { id: category + ':' + name, name, category, route, elements: [] } satisfies WorkspaceSearchResult,
    words: [name, ...aliases].map(normalizeSearch) };
}

const levelAliases = (id: string, description: string) => [
  id, id.replace('–', '-'), description,
];
const caseAliases: Record<string, string[]> = {
  radiculopathy: ['bel fıtığı', 'fıtık', 'disk hernisi', 'siyatik', 'siyatalji'],
  'rotator-cuff': ['rotator cuff', 'döndürücü manşet'],
  'lateral-elbow': ['tenisçi dirseği'],
  'acl-rehab': ['ÖÇB', 'ACL'],
  stroke: ['hemipleji', 'felç'],
  'foot-drop': ['L5', 'düşük ayak', 'fibularis', 'peroneal'],
  'lumbar-foot-drop': ['L5', 'düşük ayak', 'bel fıtığı', 'fıtık', 'disk hernisi', 'siyatik', 'siyatalji'],
  'ulnar-hand': ['C8', 'T1', 'ulnar sinir', 'küçük parmak'],
};
const destinations = [
  ...tests.map(test => destination('Klinik test', test.title,
    { lesson: 'clinical', clinicalMode: 'tests', clinicalTest: test.id },
    'testi', test.focus, test.tag, test.region, ...(test.id === 'mcmurray' || test.id === 'apley' ? ['menisküs yırtığı'] : []), ...(test.id === 'slr' ? ['SLR', 'Lasegue', 'Straight leg raise'] : []), ...(test.id === 'passive_lumbar_extension' ? ['PLE', 'bel instabilitesi'] : []), ...(test.id === 'si_cluster' ? ['SI eklem', 'uyluk itme', 'sakral itme', 'distraksiyon', 'kompresyon', 'thigh thrust', 'sacral thrust', 'Laslett'] : []))),
  destination('Konu', 'Kök düzeyi', { lesson: 'clinical', clinicalMode: 'dermatomes' }, 'sinir kökü', 'sinir kökü nedir', 'dermatom', 'miyotom', 'refleks', 'nöroloji', 'radikülopati'),
  destination('Konu', 'Periferik sinir haritası', { lesson: 'clinical', clinicalMode: 'dermatomes', compare: 'sinir' }, 'periferik sinir', 'sinir haritası', 'deri siniri', 'duyu haritası', 'kutanöz sinir'),
  ...sensoryLevels.map(level => destination('Dermatom', level.id + ' dermatomu',
    { lesson: 'clinical', clinicalMode: 'dermatomes', clinicalLevel: level.id }, level.id + ' kök', level.id + ' sinir kökü', level.id + ' kök düzeyi', ...levelAliases(level.id, level.sensory))),
  ...levels.map(level => destination('Miyotom', level.id + ' miyotomu',
    { lesson: 'clinical', clinicalMode: 'myotomes', clinicalLevel: level.id }, ...levelAliases(level.id, level.motor ?? ''))),
  ...CASE_JOURNEYS.map(c => destination('Vaka', c.title, { lesson: 'cases', caseId: c.id }, c.region, c.diagnosis, ...(caseAliases[c.id] ?? []))),
  destination('Karşılaştırma', 'L5 ve fibular sinir', { lesson: 'lab',labMode:'neuro',compare:'l5-fibular' }, 'L5', 'ayak düşmesi', 'düşük ayak', 'peroneal'),
  destination('Alıştırma', 'Nörolojik uygulama', { lesson: 'neuro-exam' }, 'sinir kas hareket'),
  destination('Dersler', 'Baştan Sona Öğren', { lesson: 'courses' }, 'bölgesel ders omuz diz dirsek el kalça ayak bileği'),
  destination('Konu', 'Postür', { lesson: 'posture' }, 'duruş', 'çekül', 'kifoz', 'lordoz', 'kamburluk', 'düz sırt', 'sway back', 'baş önde', 'posture'),
  destination('Konu', 'Solunum', { lesson: 'breathing' }, 'nefes', 'solunum kasları', 'akciğer hacimleri', 'akciğer kapasiteleri', 'tidal hacim', 'vital kapasite', 'inspirasyon ekspirasyon', 'solunum egzersizleri', 'büzük dudak'),
  destination('Ders', 'Diz anatomisi dersi', { lesson: 'knee-course' }, 'diz', 'ön çapraz bağ', 'ÖÇB'),
  destination('Model', 'Omurga bölgeleri', { lesson: 'spine' }, 'omur vertebra disk servikal torakal lomber sakral sakrum koksiks', 'kuyruk sokumu'),
  destination('Hareket', 'Yürüyüş evreleri', { lesson: 'gait' }, 'yürüme gait'),
  destination('Hareket', 'El ve parmak hareketleri', { lesson: 'hand' }, 'el bileği parmak'),
  ...SPINE_LEVELS.map(level => destination('Omurga', level + ' omuru ve kökü', { lesson: 'spine', concept: level }, { C: 'boyun omuru servikal seviye kartı', T: 'sırt omuru torakal seviye kartı', L: 'bel omuru lomber seviye kartı' }[level[0] as 'C'] + (level === 'C1' ? ' atlas' : level === 'C2' ? ' axis aksis dens' : ''), SPINE_CARDS[level].area)),
  destination('Konu', 'Disk hernisi', { lesson: 'spine-topic', compare: spineVariant('disk') }, 'bel fıtığı', 'protrüzyon', 'ekstrüzyon', 'sekestrasyon', 'bulging', 'disk kayması', 'kırmızı bayrak', 'kauda equina'),
  ...NERVE_CARDS.map(c => destination('Nöroloji', c.name + ' · sinir kartı', { lesson: 'nerve-cards', compare: c.id }, c.id.replaceAll('-', ' ') + ' nerve', 'sinir hasarı', 'periferik sinir')),
  ...CURVE_IDS.map(id => destination('Konu', CURVE_TEXTS[id].title, { lesson: 'spine-topic', compare: spineVariant('egrilik', id) }, CURVE_TEXTS[id].name, 'omurga eğriliği', 'Cobb')),
  destination('Nöroloji', 'Duyu haritası: kök ve periferik sinir', { lesson: 'clinical', clinicalMode: 'dermatomes', compare: 'sinir' }, 'dermatom', 'deri siniri', 'uyuşma', 'periferik sinir', 'duyu alanı'),
  destination('Muayene', 'Derin tendon refleksleri', { lesson: 'reflexes' }, 'refleks aşil patellar biseps triseps'),
  ...GONIOMETRY.map(move => destination('Ölçüm', 'Gonyometri · ' + move.title.toLocaleLowerCase('tr'), { lesson: 'measures',compare:goniometryVariant(move.id) }, 'gonyometri', 'gonyometre', 'goniometri', 'goniometre', 'goniyometri', 'goniyometre', 'ROM', 'eklem hareket açıklığı')),
  ...SPINE_MEASURES.map(measure => destination('Ölçüm', 'Omurga ölçümü · ' + measure.title, { lesson: 'measures',compare:spineMeasureVariant(measure.id) }, 'omurga', 'testi', 'ROM', 'eklem hareket açıklığı', measure.name, measure.joint === 'neck' ? 'boyun' : 'bel gövde sırt')),
  destination('Ölçüm', 'Manuel kas testi', { lesson: 'measures',compare:'mmt' }, 'MMT', 'kas kuvveti'),
  ...MUSCLE_TESTS.map(test => destination('Ölçüm', 'Kas testi · ' + test.title, { lesson: 'measures',compare:mmtVariant(test.id) },
    'MMT', 'manuel kas testi', ...test.muscles.flatMap(key => [key, muscleFor(key)?.name ?? key]), test.others ?? '')),
  destination('Ölçüm', 'Timed Up and Go', { lesson: 'measures',compare:'tug' }, 'TUG'),
  destination('Ölçüm', '5 Kez Otur-Kalk', { lesson: 'measures',compare:'sts' }, '5xSTS', '5 kez otur kalk'),
  destination('Ölçüm', 'Berg denge ölçeği', { lesson: 'measures',compare:'berg' }, 'BBS', 'Berg balance scale', 'denge testi', 'düşme riski'),
  destination('İstasyon', 'Uygulama sınavı', { lesson: 'osce' }, 'OSCE'),
  destination('Karşılaştırma', 'C8–T1 ve ulnar sinir', { lesson: 'lab',labMode:'neuro',compare:'c8-t1' }, 'C8', 'T1', 'ulnar'),
  destination('Tekrar', 'Çalışmalarım', { lesson: 'learning' }, 'tekrar', 'favoriler', 'ilerleme'),
];

// Every word a search can match, for joined and mistyped words (search-correction.ts).
export const destinationTerms = destinations.flatMap(item => item.words);

export function workspaceSearch(query: string, anatomy: Concept[]): WorkspaceSearchResult[] {
  const name = normalizeSearch(query);
  if (!name) return anatomy;
  const tokens = name.split(' ');
  const matches = destinations.filter(item => tokens.every(token =>
    item.words.some(label => label.split(' ').some(word => word.startsWith(token)))));
  matches.sort((a,b) => Number(b.words.includes(name)) - Number(a.words.includes(name)));
  return [...matches.filter(x => x.words.includes(name)).map(x => x.result),
    ...anatomy, ...matches.filter(x => !x.words.includes(name)).map(x => x.result)].slice(0, SEARCH_RESULT_LIMIT);
}

// Arama satırında görünen ad.
export function searchRowName(c: WorkspaceSearchResult) {
  return c.category || c.id.startsWith('nerve:') ? c.name : anatomyLabel(c.name);
}
const sourceOf = (id: string) => id.startsWith('ZA-') ? 'Z-Anatomy' : id.startsWith('O3D-') ? 'Open3DModel' : 'BodyParts3D';
const HEADS: Record<string, string> = { long: 'uzun baş', short: 'kısa baş', medial: 'medial baş', lateral: 'lateral baş' };
// Modelin kendi adı, satırda görünen addan farklıysa (ör. "long head of biceps brachii" → "uzun baş").
function modelName(c: WorkspaceSearchResult) {
  const plain = c.name.replace(/^(left|right)\s+/i, '');
  const head = /^(long|short|medial|lateral) head of /i.exec(plain);
  if (head) return HEADS[head[1]!.toLowerCase()]!;
  return plain.toLowerCase() === searchRowName(c).replace(/^(Sol|Sağ) · /, '').toLowerCase() ? '' : plain;
}
function rowDetail(c: WorkspaceSearchResult, level = 0) {
  if (c.category) return c.category;
  if (c.id.startsWith('nerve:')) return 'Sinir kartı';
  const count = c.elements.length + ' parça';
  if (c.id.startsWith('edu-')) return (c.id.replace(/^edu-(left-|right-)?/, '') in MUSCLE_GROUPS ? 'Kas grubu kartı' : 'Kas kartı') + ' · ' + count;
  if (c.id.startsWith('clinical-study:')) return 'Klinik kart · ' + count;
  const own = level >= 1 ? modelName(c) : '';
  return 'Model · ' + (own ? own + ' · ' : '') + (level >= 2 ? sourceOf(c.id) + ' · ' : '') + count;
}
// Her sonuç satırına, aynı adı taşıyan başka satırdan ayıran kısa bir ek bilgi verir
// (satır türü, parça sayısı; gerekirse model kaynağı, en sonda sıra numarası). Sonuç eklenmez, çıkarılmaz, sıra değişmez.
export function searchRowDetails(results: WorkspaceSearchResult[]) {
  const key = (name: string, detail: string) => name + '\u0000' + detail;
  const names = results.map(searchRowName);
  let details = results.map(c => rowDetail(c));
  const counts = (list: string[]) => { const m = new Map<string, number>(); list.forEach((d, i) => m.set(key(names[i]!, d), (m.get(key(names[i]!, d)) ?? 0) + 1)); return m; };
  let seen = counts(details);
  details = details.map((d, i) => seen.get(key(names[i]!, d))! > 1 ? rowDetail(results[i]!, 1) : d);
  seen = counts(details);
  details = details.map((d, i) => seen.get(key(names[i]!, d))! > 1 ? rowDetail(results[i]!, 2) : d);
  seen = counts(details);
  const ordinal = new Map<string, number>();
  details = details.map((d, i) => {
    const k = key(names[i]!, d);
    if (seen.get(k)! <= 1) return d;
    const n = (ordinal.get(k) ?? 0) + 1;
    ordinal.set(k, n);
    return d + ' · ' + n + '. kayıt';
  });
  return new Map(results.map((c, i) => [c, details[i]!] as const));
}

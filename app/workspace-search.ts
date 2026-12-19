import { GONIOMETRY, goniometryVariant } from './goniometry-data';
import { SPINE_MEASURES, spineMeasureVariant } from './spine-measures-data';
import { MUSCLE_TESTS, mmtVariant } from './muscle-testing-data';
import { muscleFor } from './education-data';
import type { Concept } from './anatomy';
import { normalizeSearch, SEARCH_RESULT_LIMIT } from './anatomy-search';
import { levels, sensoryLevels, tests } from './clinical-model';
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
    'testi', test.focus, test.tag, test.region, ...(test.id === 'mcmurray' || test.id === 'apley' ? ['menisküs yırtığı'] : []), ...(test.id === 'slr' ? ['SLR', 'Lasegue', 'Straight leg raise'] : []))),
  ...sensoryLevels.map(level => destination('Dermatom', level.id + ' dermatomu',
    { lesson: 'clinical', clinicalMode: 'dermatomes', clinicalLevel: level.id }, ...levelAliases(level.id, level.sensory))),
  ...levels.map(level => destination('Miyotom', level.id + ' miyotomu',
    { lesson: 'clinical', clinicalMode: 'myotomes', clinicalLevel: level.id }, ...levelAliases(level.id, level.motor ?? ''))),
  ...CASE_JOURNEYS.map(c => destination('Vaka', c.title, { lesson: 'cases', caseId: c.id }, c.region, c.diagnosis, ...(caseAliases[c.id] ?? []))),
  destination('Karşılaştırma', 'L5 ve fibular sinir', { lesson: 'lab',labMode:'neuro',compare:'l5-fibular' }, 'L5', 'ayak düşmesi', 'düşük ayak', 'peroneal'),
  destination('Alıştırma', 'Nörolojik uygulama', { lesson: 'neuro-exam' }, 'sinir kas hareket'),
  destination('Dersler', 'Baştan Sona Öğren', { lesson: 'courses' }, 'bölgesel ders omuz diz dirsek el kalça ayak bileği'),
  destination('Ders', 'Diz anatomisi dersi', { lesson: 'knee-course' }, 'diz', 'ön çapraz bağ', 'ÖÇB'),
  destination('Model', 'Omurga bölgeleri', { lesson: 'spine' }, 'omur vertebra disk servikal torakal lomber sakral sakrum koksiks', 'kuyruk sokumu'),
  destination('Hareket', 'Yürüyüş evreleri', { lesson: 'gait' }, 'yürüme gait'),
  destination('Hareket', 'El ve parmak hareketleri', { lesson: 'hand' }, 'el bileği parmak'),
  destination('Muayene', 'Derin tendon refleksleri', { lesson: 'reflexes' }, 'refleks aşil patellar biseps triseps'),
  ...GONIOMETRY.map(move => destination('Ölçüm', 'Gonyometri · ' + move.title.toLocaleLowerCase('tr'), { lesson: 'measures',compare:goniometryVariant(move.id) }, 'gonyometri', 'gonyometre', 'goniometri', 'goniometre', 'ROM', 'eklem hareket açıklığı')),
  ...SPINE_MEASURES.map(measure => destination('Ölçüm', 'Omurga ölçümü · ' + measure.title, { lesson: 'measures',compare:spineMeasureVariant(measure.id) }, 'omurga', 'testi', 'ROM', 'eklem hareket açıklığı', measure.name, measure.joint === 'neck' ? 'boyun' : 'bel gövde sırt')),
  destination('Ölçüm', 'Manuel kas testi', { lesson: 'measures',compare:'mmt' }, 'MMT', 'kas kuvveti'),
  ...MUSCLE_TESTS.map(test => destination('Ölçüm', 'Kas testi · ' + test.title, { lesson: 'measures',compare:mmtVariant(test.id) },
    'MMT', 'manuel kas testi', ...test.muscles.flatMap(key => [key, muscleFor(key)?.name ?? key]), test.others ?? '')),
  destination('Ölçüm', 'Timed Up and Go', { lesson: 'measures',compare:'tug' }, 'TUG'),
  destination('Ölçüm', '5 Kez Otur-Kalk', { lesson: 'measures',compare:'sts' }, '5xSTS', '5 kez otur kalk'),
  destination('İstasyon', 'Uygulama sınavı', { lesson: 'osce' }, 'OSCE'),
  destination('Karşılaştırma', 'C8–T1 ve ulnar sinir', { lesson: 'lab',labMode:'neuro',compare:'c8-t1' }, 'C8', 'T1', 'ulnar'),
  destination('Tekrar', 'Çalışmalarım', { lesson: 'learning' }, 'tekrar', 'favoriler', 'ilerleme'),
];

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

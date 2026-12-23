// Texts of Klinik > Nöroloji > Kök düzeyi, in our own words. Skin areas and key points come from the map and
// the ISNCSCI list; the pages read for an everyday example or a sign are named with the level.
import { alsoSources } from './root-level-data';

const book = (title: string, id: string) => [`StatPearls · ${title}`, `https://www.ncbi.nlm.nih.gov/books/${id}/`] as const;
const cervical = book('Servikal radikülopati', 'NBK441828'), lumbar = book('Radiküler bel ağrısı', 'NBK546593');
const pelvicFloor = book('Levator ani', 'NBK556078');
type Source = readonly [string, string];

export type RootCard = {
  /** The key movement in everyday words; the examination term stands below it. */
  move?: string;
  reflex?: { name: string; roots: string };
  daily?: { when: string; text: string };
  affected?: string;
  sources: readonly Source[];
};

const sacral = (level: string): RootCard => ({
  daily: { when: 'İdrarını ve dışkını tutarken', text: 'Pelvik tabanı ve anüsün istemli halka kasını S2–S4 kökleri çalıştırır.' },
  affected: `${level === 'S2' ? 'Uyluğun arkasında' : 'Oturduğun bölgede'} uyuşma görülebilir. Eyer bölgesinde yeni uyuşma, idrar yapamama ya da kaçırma acil servise gitmeyi gerektirir.`,
  sources: [pelvicFloor, book('Anal üçgen', 'NBK557585')],
});

export const ROOT_CARDS: Record<string, RootCard> = {
  C5: {
    move: 'Dirseği bükme', reflex: { name: 'Biseps', roots: 'C5–C6' },
    daily: { when: 'Bardağı ağzına götürürken', text: 'Dirsek bükülür, omuz kolu yandan yukarı taşır.' },
    affected: 'Dirseği bükmede ve kolu yana kaldırmada güçsüzlük, üst kolun dış yanında uyuşma ve azalmış biseps refleksi görülebilir.',
    sources: [cervical, ['Su içme hareketinin analizi, 2023', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10740664/']],
  },
  C6: {
    move: 'El bileğini geriye kaldırma', reflex: { name: 'Brakiyoradiyal', roots: 'C6 ağırlıklı' },
    daily: { when: 'Bardaktan su içerken', text: 'El bileği bardağın duruşunu ayarlar, dirsek bükülür, başparmak bardağı hisseder.' },
    affected: 'Bileği kaldırmada ve dirseği bükmede güçsüzlük, önkolun dış yanında ve başparmakta uyuşma, azalmış brakiyoradiyal refleks görülebilir.',
    sources: [cervical, ['Su içme hareketinin analizi, 2023', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10740664/'], ['Günlük işlerde el bileği hareketi, 1991', 'https://pubmed.ncbi.nlm.nih.gov/1861019/']],
  },
  C7: {
    move: 'Dirseği düzeltme', reflex: { name: 'Triseps', roots: 'C7 ağırlıklı' },
    daily: { when: 'Bir şeyi iterken', text: 'Triseps dirseği düzeltir. Şınavda gövdeyi yerden iten de budur.' },
    affected: 'Dirseği düzeltmede güçsüzlük, orta parmakta uyuşma ve azalmış triseps refleksi görülebilir. Boyunda en sık etkilenen kök C7’dir.',
    sources: [cervical, book('M. triceps brachii', 'NBK536996')],
  },
  C8: {
    move: 'Parmak uçlarını bükme',
    daily: { when: 'Bir sapı sıkıca kavrarken', text: 'Derin parmak bükücüsü parmak uçlarını kapatır; güçlü kavrama buna dayanır.' },
    affected: 'Kavramada güçsüzlük, yüzük ve küçük parmakta uyuşma görülebilir.',
    sources: [cervical, book('M. flexor digitorum profundus', 'NBK526046')],
  },
  T1: {
    move: 'Küçük parmağı yana açma',
    daily: { when: 'Parmaklarını iki yana açarken', text: 'Elin küçük kasları parmakları birbirinden ayırır ve yeniden yaklaştırır.' },
    affected: 'Parmakları açıp kapamada güçsüzlük, önkolun iç yüzünde uyuşma görülebilir.',
    sources: [cervical, book('Elin interosseöz kasları', 'NBK534772')],
  },
  L2: {
    move: 'Uyluğu öne kaldırma',
    daily: { when: 'Koşarken bacağını öne alırken', text: 'İliopsoas uyluğu öne kaldırır; iliacus bu sırada pelvisi de sabitler.' },
    affected: 'Uyluğu kaldırmada güçsüzlük ve uyluğun önünde uyuşma görülebilir. L2, L3 ve L4 birlikte değerlendirilir, çünkü uyluğun önünü paylaşırlar.',
    sources: [lumbar, book('M. iliopsoas', 'NBK531508')],
  },
  L3: {
    move: 'Dizi düzeltme', reflex: { name: 'Patellar', roots: 'L4 ağırlıklı' },
    daily: { when: 'Sandalyeden kalkarken', text: 'Kuadriseps dizi düzeltir. Merdiven çıkarken de aynı kas çalışır.' },
    affected: 'Sandalyeden kalkmak zorlaşabilir, diz boşalabilir. Uyluğun önünde uyuşma ve azalmış patellar refleks görülebilir.',
    sources: [lumbar, book('M. quadriceps femoris', 'NBK513334')],
  },
  L4: {
    move: 'Ayağı bilekten yukarı çekme', reflex: { name: 'Patellar', roots: 'L4 ağırlıklı' },
    daily: { when: 'Yürürken ayağını öne alırken', text: 'Tibialis anterior ayağı yukarı çeker; ayak yere takılmaz.' },
    affected: 'Dizi düzeltmede ya da ayağı kaldırmada güçsüzlük, bacağın iç yanında uyuşma ve azalmış patellar refleks görülebilir.',
    sources: [lumbar, book('M. tibialis anterior', 'NBK513304')],
  },
  L5: {
    move: 'Ayak başparmağını yukarı kaldırma',
    daily: { when: 'Yürürken tek ayak üstünde kaldığın anda', text: 'Gluteus medius pelvisi düz tutar. Öne giden ayakta başparmak yukarı kalkar ve yere takılmaz.' },
    affected: 'Başparmağı ve ayağı kaldırmada güçsüzlük, bacağın dış yanında ve ayak sırtında uyuşma görülebilir. Belirgin etkilenmede kalça abdüksiyonu da zayıflayabilir.',
    sources: [lumbar, book('M. gluteus medius', 'NBK557509'), book('M. extensor hallucis longus', 'NBK539875')],
  },
  S1: {
    move: 'Ayağı aşağı basma', reflex: { name: 'Aşil', roots: 'S1 ağırlıklı' },
    daily: { when: 'Adımın sonunda yeri iterken', text: 'Baldır kasları topuğu kaldırır ve seni öne iter. Zıplarken de çalışırlar.' },
    affected: 'Parmak ucuna kalkmada güçsüzlük, bacağın arkasında ve ayağın dış yanında uyuşma, azalmış Aşil refleksi görülebilir.',
    sources: [lumbar, book('M. gastrocnemius', 'NBK532946')],
  },
  S2: sacral('S2'), S3: sacral('S3'), 'S4–5': sacral('S4–5'),
};

export const ROOT_INTRO = 'Her sinir kökü bir deri alanını hisseder ve bazı hareketleri yaptırır.';
export const ROOT_BASICS: readonly string[] = [
  'Omurilikten sağlı sollu 31 çift spinal sinir çıkar. Her birini iki kök oluşturur: arka kök duyuyu omuriliğe getirir, ön kök hareket emrini kaslara götürür.',
  'Bir kökün duyusunu taşıdığı deri alanına dermatom, çalıştırdığı kasların tümüne miyotom denir.',
  'Kökler kola ve bacağa giderken birbirine karışır. Bu yüzden bir kas birkaç kökten lif alır, komşu deri alanları da örtüşür.',
  'Refleks, tendona vurunca kasın kendiliğinden kasılmasıdır. Aynı kökün duyu ve hareket yolunu birlikte sınar.',
];
export const BASICS_SOURCES: readonly Source[] = [book('Spinal sinirler', 'NBK542218'), book('Dermatomlar', 'NBK535401')];

export const LIMB_ROOTS = [
  { id: 'kol', name: 'Kol', levels: ['C5', 'C6', 'C7', 'C8', 'T1'] },
  { id: 'bacak', name: 'Bacak', levels: ['L2', 'L3', 'L4', 'L5', 'S1'] },
] as const;
export const OTHER_ROOTS = [
  { name: 'Boyun', levels: ['C2', 'C3', 'C4'] },
  { name: 'Gövde', levels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'L1'] },
  { name: 'Sakral', levels: ['S2', 'S3', 'S4–5'] },
  { name: 'Yüz', levels: ['V1', 'V2', 'V3'] },
] as const;
/** The levels next to a limb level, which it is most easily mixed up with. */
export function neighbours(level: string): string[] {
  const row: readonly string[] = LIMB_ROOTS.find(limb => (limb.levels as readonly string[]).includes(level))?.levels ?? [], at = row.indexOf(level);
  return at < 0 ? [] : [row[at - 1], row[at + 1]].filter(Boolean);
}
export function rootSources(level: string): readonly Source[] {
  const all = [...(ROOT_CARDS[level]?.sources ?? []), ...alsoSources(level)];
  return all.filter(([, url], i) => all.findIndex(other => other[1] === url) === i);
}

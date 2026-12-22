// Texts of Klinik > Omurga, in our own words; every card names the pages its facts were read on.
export const LUMBAR = ['L1', 'L2', 'L3', 'L4', 'L5'] as const;
export type Lumbar = (typeof LUMBAR)[number];

const kenhub = ['Kenhub · Bel omurları', 'https://www.kenhub.com/en/library/anatomy/lumbar-vertebrae'] as const;
const conus = ['Kenhub · Conus medullaris ve kauda equina', 'https://www.kenhub.com/en/library/anatomy/conus-medullaris-medullary-cone-and-cauda-equina'] as const;
const crest = ['Anatomy.co.uk · L4 ve interkristal düzlem', 'https://anatomy.co.uk/intercristal-plane-l4'] as const;
const skin = ['TeachMeAnatomy · Bacağın deri innervasyonu', 'https://teachmeanatomy.info/lower-limb/nerves/cutaneous-innervation/'] as const;
const plexus = ['TeachMeAnatomy · Lomber pleksus', 'https://teachmeanatomy.info/lower-limb/nerves/lumbar-plexus/'] as const;
const obturator = ['TeachMeAnatomy · N. obturatorius', 'https://teachmeanatomy.info/lower-limb/nerves/obturator-nerve/'] as const;
const femoral = ['TeachMeAnatomy · N. femoralis', 'https://teachmeanatomy.info/lower-limb/nerves/femoral-nerve/'] as const;
const roots = ['Lumbosakral radikülopati · kök tablosu', 'https://armandoh.org/disease/lumbosacral-radiculopathy/'] as const;
const pars = ['AAOS OrthoInfo · Spondilolizis', 'https://www.orthoinfo.org/en/diseases--conditions/spondylolysis-and-spondylolisthesis/'] as const;

export const LEVEL_CARDS: Record<Lumbar, { where: string; area: string; reflex: string; tests: readonly ('femoral_stretch' | 'slr')[]; caution: string; sources: readonly (readonly [string, string])[] }> = {
  L1: {
    where: 'Bel omurlarının en üstteki ve en küçüğü. Yaklaşık dokuzuncu kaburganın ucu hizasındadır.',
    area: 'Kasık ve uyluğun üst iç yanı', reflex: 'Rutin bakılan tendon refleksi yok.', tests: [],
    caution: 'Omurilik çoğu kişide bu düzeyde biter; sınır T12 ile L3 arasında değişir. Daha aşağıda kanalın içinde kauda equina kökleri vardır.', sources: [kenhub, conus, skin],
  },
  L2: {
    where: 'L1 ile L3 arasındadır.',
    area: 'Uyluğun ön yüzünün orta ve dış bölümü', reflex: 'Rutin bakılan tendon refleksi yok.', tests: ['femoral_stretch'],
    caution: 'Yalnız uyluğun ön-dış yanında duyu yakınması varsa n. cutaneus femoris lateralis’i de düşün. Motor lifi yoktur; kas gücü korunur.', sources: [skin, plexus, femoral],
  },
  L3: {
    where: 'Belin orta omurudur. Kaburga kemerinin alt kenarından geçen düzlem yaklaşık bu hizadadır.',
    area: 'Uyluğun önünden dizin iç yanına inen kuşak', reflex: 'Patellar refleks azalabilir; bu refleks L4 ağırlıklıdır.', tests: ['femoral_stretch'],
    caution: 'Diz ekstansiyonu zayıfsa kalça adduksiyonunu da dene. N. femoralis de n. obturatorius da L2–L4’ten gelir; yalnız femoral sinir hasarında adduksiyon genellikle korunur.', sources: [crest, skin, femoral, obturator],
  },
  L4: {
    where: 'Leğen kemiği tepelerini birleştiren çizgi yaklaşık L4 dikensi çıkıntısından ya da L4–L5 aralığından geçer. Hiza kişiden kişiye değişir.',
    area: 'Bacağın iç yanı ve iç ayak bileği', reflex: 'Patellar refleks azalabilir.', tests: ['femoral_stretch', 'slr'],
    caution: 'Dorsifleksiyon zayıflığı L5 kökünde de görülür. Patellar refleks, diz ekstansiyonu ve iç ayak bileği duyusu ayırmaya yardım eder.', sources: [crest, skin, roots],
  },
  L5: {
    where: 'En alttaki bel omuru, sakrumun hemen üstündedir. Gövdesi önde arkadan daha yüksektir; dikensi çıkıntısı küçüktür.',
    area: 'Bacağın dış yanı ve ayak sırtı', reflex: 'Güvenilir rutin tendon refleksi yok.', tests: ['slr'],
    caution: 'Spondilolizis (pars interarticularis kırığı) en sık bu omurdadır; tekrarlı aşırı ekstansiyon isteyen sporlarda risk artar. Topuk üstünde yürüyememe L5 kökünü düşündürür.', sources: [kenhub, skin, roots, pars],
  },
};

const nomenclature = ['Radiology Assistant · Disk terimleri', 'https://radiologyassistant.nl/neuroradiology/spine/lumbar-disc-nomenclature-2-0'] as const;
const orthobullets = ['Orthobullets · Lomber disk hernisi', 'https://www.orthobullets.com/spine/2035/lumbar-disc-herniation'] as const;
const aaosDisc = ['AAOS OrthoInfo · Bel fıtığı', 'https://www.orthoinfo.org/en/diseases--conditions/herniated-disk-in-the-lower-back/'] as const;

export const DISC_FORMS = ['normal', 'tasma', 'protruzyon', 'ekstruzyon', 'sekestrasyon'] as const;
export type DiscForm = (typeof DISC_FORMS)[number];
export const DISC_TEXTS: Record<DiscForm, { name: string; short: string; what: string; root: string }> = {
  normal: { name: 'Normal disk', short: 'Normal', what: 'Nükleus (jöle kıvamlı iç bölüm) sağlam halka liflerinin içindedir. Diskin kenarı omur gövdelerinin kenarını aşmaz.', root: 'Kök serbesttir.' },
  tasma: { name: 'Taşma (bulging)', short: 'Taşma', what: 'Disk, çevresinin geniş bir bölümünde omur kenarını biraz aşar. Bu bir herniasyon türü sayılmaz.', root: 'Kök çoğu zaman serbesttir; kanal dardıysa yer azalabilir.' },
  protruzyon: { name: 'Protrüzyon', short: 'Protrüzyon', what: 'Çıkıntı diskin sınırlı bir yerindedir. Çıkıntının tabanı, dışarı uzanan bölümünden geniştir.', root: 'Kese ile kökün arasında yer daralır; köke değebilir.' },
  ekstruzyon: { name: 'Ekstrüzyon', short: 'Ekstrüzyon', what: 'Nükleus, halkadaki yırtıktan dışarı çıkar. Dışarıdaki bölüm boynundan geniştir ama diskle bağı sürer.', root: 'Kök yana ve arkaya itilir.' },
  sekestrasyon: { name: 'Sekestrasyon', short: 'Sekestrasyon', what: 'Dışarı çıkan parça diskten kopar. Kanalda yukarı ya da aşağı yer değiştirebilir.', root: 'Kopan parça kökün yanında basıya yol açabilir. Modelde aşağı kaymış bir örnek vardır.' },
};
export const DISC_LEVELS = ['L4-L5', 'L5-S1'] as const;
export type DiscLevel = (typeof DISC_LEVELS)[number];
export const DISC_ROOTS: Record<DiscLevel, { root: 'L5' | 'S1'; leaving: 'L4' | 'L5'; sense: string; motor: string; reflex: string; walk: string }> = {
  'L4-L5': { root: 'L5', leaving: 'L4', sense: 'Bacağın dış yanı, ayak sırtı, ayak başparmağı', motor: 'Başparmak ekstansiyonu ve dorsifleksiyon zayıflayabilir', reflex: 'Güvenilir rutin refleksi yoktur', walk: 'Topuk üstünde yürümek zorlaşabilir' },
  'L5-S1': { root: 'S1', leaving: 'L5', sense: 'Baldırın arkası ve ayağın dış yanı', motor: 'Plantar fleksiyon zayıflayabilir', reflex: 'Aşil refleksi azalabilir', walk: 'Parmak ucunda yürümek zorlaşabilir' },
};
export const DISC_SOURCES = [nomenclature, orthobullets, aaosDisc, roots] as const;

export const RED_FLAGS: readonly { when: string; signs: readonly (readonly [string, string])[] }[] = [
  { when: 'Hemen acil servis', signs: [
    ['Kauda equina', 'eyer bölgesinde uyuşma, yeni idrar yapamama ya da kaçırma, dışkı kaçırma, cinsel işlevde değişiklik, iki bacakta birden ağrı, uyuşma veya güçsüzlük. Hepsinin birlikte görülmesini bekleme.'],
    ['Omurilik basısı', 'belli bir düzeyin altında güç ve duyu kaybı.'],
    ['Karın aortu', 'karında hassas ve genişlemiş aort ya da bacak nabızlarında kayıp.'],
  ] },
  { when: 'Gecikmeden hekime', signs: [
    ['İlerleyen güçsüzlük', 'kas gücü ya da duyu kaybı artıyorsa cerrahi görüş gerekir; örneğin yeni gelişen düşük ayak.'],
    ['Kırık', 'yaşa göre ciddi travma, uzun süreli kortizon, 70 yaş üstü ya da osteoporoz.'],
    ['Enfeksiyon', 'ateş, son bir yılda omurgaya girişim, damar içi madde kullanımı ya da bağışıklık baskılanması.'],
    ['Kanser', 'kanser öyküsü, açıklanamayan kilo kaybı, geceleri şiddetli ağrı.'],
  ] },
];
export const RED_FLAG_SOURCES = [
  ['AAFP · Bel ağrısında kırmızı bayraklar', 'https://www.aafp.org/pubs/afp/issues/2018/1001/p421.html'],
  ['MSD Manual · Boyun ve sırt ağrısının değerlendirilmesi', 'https://www.msdmanuals.com/professional/musculoskeletal-and-connective-tissue-disorders/neck-and-back-pain/evaluation-of-neck-and-back-pain'],
  ['AAOS OrthoInfo · Kauda equina sendromu', 'https://www.orthoinfo.org/en/diseases--conditions/cauda-equina-syndrome/'],
  ['NHS · Sırt ağrısı', 'https://www.nhs.uk/conditions/back-pain/'],
] as const;

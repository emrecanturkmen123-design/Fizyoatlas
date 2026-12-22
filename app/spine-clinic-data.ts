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

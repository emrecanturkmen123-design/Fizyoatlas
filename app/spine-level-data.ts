// Level cards of Atlas > Omurgayı incele, in our own words. Every card names the pages its facts were read on.
import { LEVEL_CARDS, LUMBAR, type Lumbar } from './spine-clinic-data';

export const CERVICAL = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7'] as const;
export const THORACIC = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'] as const;
export const SPINE_LEVELS = [...CERVICAL, ...THORACIC, ...LUMBAR] as const;
export type SpineLevel = (typeof SPINE_LEVELS)[number];
type Upper = Exclude<SpineLevel, Lumbar>;
export const LEVEL_TESTS = { femoral_stretch: 'Femoral sinir germe', slr: 'Düz bacak kaldırma', spurling: 'Spurling', adams: 'Adams öne eğilme' } as const;
export type LevelCard = {
  where: string; /** What tells this vertebra from its neighbours. */ shape?: string; root?: string; area: string; /** Used when the root has no key muscle. */ motor?: string;
  reflex: string; reflexPage?: 'C5' | 'C6' | 'C7' | 'L4'; tests: readonly (keyof typeof LEVEL_TESTS)[]; caution: string; sources: readonly (readonly [name: string, url: string])[];
};

const neck = ['TeachMeAnatomy · Boyun omurları', 'https://teachmeanatomy.info/neck/bones/cervical-spine/'] as const;
const cervical = ['Vikipedi (İngilizce) · Boyun omurları', 'https://en.wikipedia.org/wiki/Cervical_vertebrae'] as const;
const plexus = ['TeachMeAnatomy · Servikal pleksus', 'https://teachmeanatomy.info/neck/nerves/cervical-plexus/'] as const;
const atlasAxis = ['Yang ve ark. 2014 · Atlantoaksiyel instabilite', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4111952/'] as const;
const landmarks = ['Boyun yüzey işaretlerinin omur düzeyi · BT ölçümü, 2018', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6284114/'] as const;
const radiculopathy = ['AAFP 2016 · Servikal radikülopati', 'https://www.aafp.org/pubs/afp/issues/2016/0501/p746.html'] as const;
const myelopathy = ['AAOS OrthoInfo · Servikal miyelopati', 'https://www.orthoinfo.org/en/diseases--conditions/cervical-spondylotic-myelopathy-spinal-cord-compression/'] as const;
const dermatomes = ['Kenhub · Dermatomlar', 'https://www.kenhub.com/en/library/anatomy/dermatomes'] as const;
const axillary = ['TeachMeAnatomy · N. axillaris', 'https://teachmeanatomy.info/upper-limb/nerves/axillary-nerve/'] as const;
const median = ['TeachMeAnatomy · N. medianus', 'https://teachmeanatomy.info/upper-limb/nerves/median-nerve/'] as const;
const thoracic = ['Kenhub · Sırt omurları', 'https://www.kenhub.com/en/library/anatomy/thoracic-vertebrae'] as const;
const back = ['TeachMeAnatomy · Sırt omurları', 'https://teachmeanatomy.info/thorax/bones/thoracic-spine/'] as const;
const slope = ['Vikipedi (İngilizce) · Sırt omurları', 'https://en.wikipedia.org/wiki/Thoracic_vertebrae'] as const;
const intercostal = ['Kenhub · Nn. intercostales', 'https://www.kenhub.com/en/library/anatomy/intercostal-nerves'] as const;
const scapula = ['Kürek kemiği alt açısının omur düzeyi · ölçüm, 2009', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2647093/'] as const;
const compression = ['Merck Manual · Omur çökme kırıkları', 'https://www.merckmanuals.com/professional/injuries-poisoning/fractures/vertebral-compression-fractures'] as const;
const zoster = ['CDC · Zona bulguları', 'https://www.cdc.gov/shingles/hcp/clinical-signs/'] as const;
const scheuermann = ['AO Surgery Reference · Scheuermann kifozu', 'https://surgeryreference.aofoundation.org/spine/deformities/scheuermanns-kyphosis/scheuermann-kyphosis/definition'] as const;
const abdominal = ['GPnotebook · Karın derisi refleksi', 'https://gpnotebook.com/en-GB/pages/surgery/abdominal-reflexes'] as const;
const beevor = ['Vikipedi (İngilizce) · Beevor bulgusu', 'https://en.wikipedia.org/wiki/Beevor%27s_sign'] as const;
const pancoast = ['Vikipedi (İngilizce) · Pancoast tümörü', 'https://en.wikipedia.org/wiki/Pancoast_tumor'] as const;

const NONE = 'Rutin bakılan tendon refleksi yok.';
const typical = 'Tipik boyun omurudur: kanalı üçgen, dikensi çıkıntısı çatallıdır. Yan çıkıntısındaki delikten vertebral arter geçer.';
const chest = 'Anahtar kas testi yok. Kendi kaburga aralığındaki interkostal kasları besler.', belly = 'Anahtar kas testi yok. İnterkostal kasları ve karın duvarı kaslarını besler.';
const ribs = (n: number) => `Gövdesinde ${n}. ve ${n + 1}. kaburga başları için yarım eklem yüzleri vardır. Yan çıkıntısı ${n}. kaburgayla eklem yapar.`;

const UPPER_CARDS: Record<Upper, LevelCard> = {
  C1: {
    where: 'Kafatasının hemen altındaki halka biçimli omurdur (atlas).', shape: 'Gövdesi ve dikensi çıkıntısı yoktur. Kafatasıyla yaptığı eklem, boyun fleksiyon ve ekstansiyonunun yaklaşık yarısını sağlar.',
    root: 'C1 kökü, kafatası ile atlas arasından çıkar.', area: 'Çoğu kişide C1 dermatomu yoktur', motor: 'Anahtar kas testi yok. Lifleri dil kemiğine bağlı küçük kaslara gider.', reflex: NONE, tests: [],
    caution: 'Romatoid artrit, Down sendromu veya travma, atlas ile axis arasındaki bağı yetersiz bırakabilir. Bu öykü varsa boyuna germe veya mobilizasyon uygulamadan önce hekim değerlendirmesi iste.', sources: [neck, atlasAxis, plexus, dermatomes],
  },
  C2: {
    where: 'Atlasın altındaki ikinci boyun omurudur (axis).', shape: 'Yukarı uzanan dişi (dens), atlasın ön kemeriyle eklem yapar; transvers bağ onu yerinde tutar. Boyun rotasyonunun yaklaşık yarısı C1–C2 arasında olur.',
    area: 'Başın arkası', motor: 'Anahtar kas testi yok.', reflex: NONE, tests: [],
    caution: 'Düşme veya kazadan sonra boyun ağrısı varsa dens kırığını da düşün. Kırık dışlanmadan boyun hareketlerini muayene etme.', sources: [neck, atlasAxis, dermatomes],
  },
  C3: {
    where: 'Kitaplar dil kemiğinin (hiyoid) hizasını C3 verir. Tomografi ölçümünde bu hiza en sık C4 çıkmıştır.', shape: typical, area: 'Boynun üst bölümü ve köprücük üstü çukur',
    motor: 'Anahtar kas testi yok. C3, C4 ve C5 birlikte diyaframı besler.', reflex: NONE, tests: [],
    caution: 'Omurilik C3–C5 düzeyinde hasar görürse diyafram zayıflayabilir. Solunum sıkıntısı varsa acil yardım iste.', sources: [cervical, landmarks, plexus, dermatomes],
  },
  C4: {
    where: 'Kitaplar tiroid kıkırdağın üst kenarını C4 hizasında verir. Hiza kişiden kişiye değişir.', shape: typical, area: 'Omuzun üstü ve köprücük kemiği çevresi',
    motor: 'Anahtar kas testi yok. C3 ve C5 ile birlikte diyaframı besler.', reflex: NONE, tests: ['spurling'],
    caution: 'Elde beceri kaybı, denge bozukluğu ve canlı refleksler birlikteyse omurilik basısını (servikal miyelopati) düşün. Bunu tek bir kök bulgusu gibi yorumlama; hekime yönlendir.', sources: [cervical, landmarks, plexus, myelopathy],
  },
  C5: {
    where: 'Boynun alt yarısındadır. Tomografi ölçümünde tiroid kıkırdağın hizası en sık C5 çıkmıştır.', shape: typical, area: 'Üst kolun dış yanı',
    reflex: 'Biseps refleksi azalabilir.', reflexPage: 'C5', tests: ['spurling'],
    caution: 'Omuz abdüksiyonu zayıfsa n. axillaris hasarını da düşün. Dirsek fleksiyonu ve biseps refleksi de bozuksa C5 kökü daha olasıdır.', sources: [cervical, landmarks, radiculopathy, axillary],
  },
  C6: {
    where: 'Kitaplar krikoid kıkırdağı C6 hizasında verir; tomografi ölçümünde en sık C7 çıkmıştır.', shape: 'Tipik boyun omurudur. Yan çıkıntısının öndeki kabarıklığına karotis tüberkülü denir; şah damarı nabzı burada kemiğe karşı alınabilir.', area: 'Önkolun dış yanı ve başparmak',
    reflex: 'Brakiyoradiyal refleks azalabilir.', reflexPage: 'C6', tests: ['spurling'],
    caution: 'Başparmak ve işaret parmağında uyuşma, n. medianus sıkışmasında da olur. Önkolun dış yanındaki duyu, el bileği ekstansiyonu ve refleks kökü ayırmaya yardım eder.', sources: [cervical, landmarks, radiculopathy, median],
  },
  C7: {
    where: 'Boynun altında elle bulunan uzun dikensi çıkıntı çoğu kişide C7’dir (vertebra prominens).', shape: 'Dikensi çıkıntısı uzundur ve çatallı değildir. Vertebral arter yan çıkıntısındaki delikten değil, çoğunlukla önünden geçer.',
    root: 'C7 kökü, C7 omurunun üstündeki delikten çıkar. Altındaki delikten C8 kökü çıkar; C8 kökünün kendi adını taşıyan omuru yoktur.', area: 'Orta parmak ve önkolun arkası',
    reflex: 'Triseps refleksi azalabilir.', reflexPage: 'C7', tests: ['spurling'],
    caution: 'Boyun radikülopatisinde en sık etkilenen kök C7’dir, ardından C6 gelir. Yakınma küçük parmaktaysa C8 kökünü ve n. ulnaris’i düşün.', sources: [neck, cervical, radiculopathy],
  },
  T1: {
    where: 'C7’nin hemen altındadır. İlk kaburga bu omura bağlanır.', shape: '1. kaburga için tam, 2. kaburga için yarım eklem yüzü taşır. Dikensi çıkıntısı kalın, uzun ve neredeyse yataydır.', area: 'Dirseğin iç yanı ve önkolun iç yüzü',
    reflex: NONE, tests: [],
    caution: 'Elin küçük kaslarında zayıflık ve kolun iç yanında ağrı varken göz kapağı düşük, göz bebeği küçükse akciğer tepesi tümörünü (Pancoast) düşün. Hemen hekime yönlendir.', sources: [thoracic, back, radiculopathy, pancoast],
  },
  T2: {
    where: 'T1 ile T3 arasında, kürek kemiklerinin üst bölümündedir.', shape: ribs(2), area: 'Koltuk altı ve üst kolun iç yanı', motor: chest, reflex: NONE, tests: [],
    caution: 'Koltuk altı ve üst kolun iç yanı, T2’den gelen n. intercostobrachialis’ten duyu alır. Bu alandaki uyuşmada kolun yanında üst sırtı da değerlendir.', sources: [thoracic, back, intercostal, dermatomes],
  },
  T3: {
    where: 'Kürek kemiği dikeninin (spina scapulae) iç ucu yaklaşık T3 hizasındadır. Bu pratik bir kuraldır; kişiden kişiye değişir.', shape: ribs(3), area: 'Göğsün üst bölümü, 3. kaburga aralığı', motor: chest, reflex: NONE, tests: [],
    caution: 'T4’ün üstünde tek bir omur kırığı, osteoporozdan çok kanseri düşündürür. Hekime yönlendir.', sources: [thoracic, back, scapula, compression],
  },
  T4: {
    where: 'Göğüs kemiğinin çıkıntılı açısı (angulus sterni) yaklaşık T4–T5 hizasındadır.', shape: ribs(4), area: 'Meme ucu hizası, 4. kaburga aralığı', motor: chest, reflex: NONE, tests: ['adams'],
    caution: 'Meme ucunun yeri kişiden kişiye değişir. Duyuya bakarken kaburga aralığını sayarak ilerle.', sources: [thoracic, back, dermatomes],
  },
  T5: {
    where: 'Soluk borusunun iki ana bronşa ayrıldığı yer yaklaşık T5 hizasındadır.', shape: 'T5–T8’de dikensi çıkıntılar aşağı doğru çok eğiktir ve üst üste biner. Elle bulduğun uç, kendi gövdesinin altında kalır.', area: 'Meme ucunun hemen altı', motor: chest, reflex: NONE, tests: ['adams'],
    caution: 'Gövdenin tek yanında kuşak gibi yanma varsa deriye de bak. Zonada ağrı, döküntüden günler önce başlayabilir.', sources: [thoracic, slope, dermatomes, zoster],
  },
  T6: {
    where: 'Kürek kemiklerinin arasında, T5 ile T7 arasındadır.', shape: ribs(6), area: 'Göğüs kemiğinin alt ucu (ksifoid) hizası', motor: chest, reflex: NONE, tests: ['adams'],
    caution: 'Omurun hizası ile dermatomun hizası aynı değildir. Ksifoid yaklaşık T8–T9 omurlarının hizasındadır ama üstündeki deri T6’dan duyu alır.', sources: [thoracic, back, dermatomes],
  },
  T7: {
    where: 'Kitaplar kürek kemiğinin alt açısını T7 hizasında verir. Ölçümde ortalama T8 çıkmıştır; çoğu kişide T7–T9 arasındadır.', shape: ribs(7), area: 'Karnın üst bölümü, ksifoidin hemen altı', motor: belly, reflex: NONE, tests: ['adams'],
    caution: 'Omur sayarken yalnız kürek kemiğine güvenme; C7’den de say. Osteoporotik çökme kırıkları T6’nın altında sıklaşır.', sources: [thoracic, scapula, intercostal, compression],
  },
  T8: {
    where: 'Göğüs kemiğinin alt ucu (ksifoid) yaklaşık T8–T9 omurlarının hizasındadır.', shape: ribs(8), area: 'Ksifoid ile göbek arasının ortası', motor: belly, reflex: NONE, tests: ['adams'],
    caution: 'Gençte düzelmeyen, sert bir kamburluk varsa Scheuermann hastalığını düşün. Klasik ölçütte art arda üç omurda 5°’den fazla kamalaşma aranır.', sources: [thoracic, intercostal, dermatomes, scheuermann],
  },
  T9: {
    where: 'Ksifoid ile yaklaşık aynı hizadadır.', shape: 'T8 gibidir; bazı kişilerde gövdesinin alt kenarındaki yarım kaburga yüzü bulunmaz.', area: 'Göbeğin üstü', motor: belly, reflex: 'Karın derisi refleksi, üst bölüm (T9–T11).', tests: ['adams'],
    caution: 'Kaynaklar karın derisi refleksinin köklerini biraz farklı verir. Tek başına bu refleksle düzey belirleme; duyu ve kas gücüyle birlikte yorumla.', sources: [thoracic, slope, abdominal, intercostal],
  },
  T10: {
    where: 'T9 ile T11 arasındadır. 10. kaburga yalnız bu omurla eklem yapar.', shape: 'Her yanda tek ve tam bir kaburga yüzü vardır.', area: 'Göbek hizası', motor: belly, reflex: 'Karın derisi refleksi, üst bölüm (T9–T11).', tests: ['adams'],
    caution: 'Sırtüstü baş kaldırılınca göbek yukarı kayıyorsa (Beevor bulgusu) alt karın kasları zayıftır. T9–T10 düzeyindeki omurilik hasarında ve bazı kas hastalıklarında görülür.', sources: [thoracic, abdominal, beevor, dermatomes],
  },
  T11: {
    where: 'Sondan ikinci sırt omurudur. 11. kaburga buraya bağlanır; ön ucu serbesttir.', shape: 'Dikensi çıkıntısı kısa ve neredeyse yataydır. Yan çıkıntısında kaburga yüzü yoktur.', area: 'Göbek ile kasık arasının ortası', motor: belly, reflex: 'Karın derisi refleksi, alt bölüm (T11–T12).', tests: ['adams'],
    caution: 'Gövdede bir düzeyin altında iki yanlı duyu kaybı ve bacaklarda güçsüzlük varsa tek kökü değil omuriliği düşün. Acil değerlendirme gerekir.', sources: [thoracic, back, abdominal, dermatomes],
  },
  T12: {
    where: 'Son kaburganın bağlandığı omurdur. Sırttan bele geçiş burada olur.', shape: 'Üst bölümü sırt omuruna, alt bölümü bel omuruna benzer: alt eklem yüzleri dışa bakar.', area: 'Kasık bağının hemen üstü', motor: 'Anahtar kas testi yok. Ön dalı n. subcostalis adını alır ve karın duvarının alt bölümünü besler.', reflex: 'Karın derisi refleksi, alt bölüm (T11–T12).', tests: ['adams'],
    caution: 'Osteoporotik çökme kırıkları en çok T12–L1 çevresinde görülür. İleri yaşta aniden başlayan bel-sırt ağrısında kırığı düşün; egzersizden önce hekim değerlendirmesi iste.', sources: [thoracic, intercostal, abdominal, compression],
  },
};
export const SPINE_CARDS: Record<SpineLevel, LevelCard> = { ...UPPER_CARDS, ...LEVEL_CARDS };

const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'];
/** Name of the vertebra in the model. */
export const vertebraName = (level: SpineLevel) => level === 'C1' ? 'Atlas' : level === 'C2' ? 'Axis' : `${ORDINALS[Number(level.slice(1)) - 1]} ${{ C: 'cervical', T: 'thoracic', L: 'lumbar' }[level[0] as 'C']} vertebra`;
export const spineLevel = (code?: string) => SPINE_LEVELS.find(level => level === code);
export const rootExit = (level: SpineLevel) => SPINE_CARDS[level].root ?? `${level} kökü, ${level} omurunun ${level[0] === 'C' ? 'üstündeki' : 'altındaki'} delikten çıkar.`;

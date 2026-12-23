import type { Region } from './case-schema';
import {lachmanTechnique} from './lachman-practice-data';
import {alsoSentence} from './root-level-data';
import {sensoryPointQuestions,reflexDrillQuestions} from './neuro-drill-data';

const isncsci = 'https://asia-spinalinjury.org/wp-content/uploads/2019/10/ASIA-ISCOS-Worksheet_10.2019_PRINT-Page-1-2.pdf';
const uw = 'https://rad.uw.edu/muscle-atlas/';
export const footDropSource = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6637663/';
export const upperLimbSource = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3908974/';

type Choice = { prompt: string; answer: string; options: string[]; explanation: string };
type MotorCheck = {
  key: string; root: string; muscleSource: string;
  nerve: Choice; motion: Choice;
};

function check(prompt: string, answer: string, distractors: string[], explanation: string): Choice {
  return {prompt,answer,options:[...distractors.slice(0,1),answer,...distractors.slice(1)],explanation};
}

// Offers nerves of the same limb only, so the limb itself never rules an option out.
const upperNerves=['N. musculocutaneus','N. medianus','N. radialis','N. ulnaris'];
const lowerNerves=['N. tibialis','N. fibularis profundus','N. fibularis superficialis','N. femoralis'];
const nerveWhy:Record<string,string>={
  'N. musculocutaneus':'Bu sinir üst kolun ön tarafındaki biceps brachii, brachialis ve coracobrachialis kaslarını çalıştırır.',
  'N. radialis':'Bu sinir üst kol ve önkolun arka tarafındaki ekstansörleri çalıştırır; triseps ve el bileği ekstansörleri buna örnektir.',
  'N. fibularis profundus':'Bu sinir bacağın ön tarafındaki dorsifleksörleri ve parmak ekstansörlerini çalıştırır.',
  'N. medianus':'Kasın işaret ve orta parmağa giden bölümünü n. medianusun dalı olan n. interosseus anterior çalıştırır. Yüzük ve küçük parmağa giden bölümü n. ulnaris çalıştırır.',
  'N. ulnaris':'Bu sinir küçük parmak kaslarını ve interosseusları, yani elin küçük kaslarının çoğunu çalıştırır.',
  'N. femoralis':'Bu sinir uyluğun ön tarafındaki kuadrisepsi ve pelvisin içindeki iliacusu çalıştırır.',
  'N. tibialis':'Bu sinir bacağın arka tarafındaki plantar fleksörleri ve uzun parmak fleksörlerini çalıştırır.',
};
const motorMap='Düzeyleri birlikte hatırla: C5 dirsek fleksiyonu, C6 el bileği ekstansiyonu, C7 dirsek ekstansiyonu, C8 orta parmak ucunu bükme, T1 küçük parmağı açma, L2 kalça fleksiyonu, L3 diz ekstansiyonu, L4 dorsifleksiyon, L5 başparmak ekstansiyonu, S1 plantar fleksiyon.';
function motor(key: string, root: string, nerve: string, movement: string, alternatives: string[], ask?: {prompt?:string;others?:string[];source?:string}): MotorCheck {
  return {key,root,muscleSource:ask?.source??uw+key.replaceAll(' ','-'),
    nerve:check(ask?.prompt??'Hangi periferik sinir bu kası innerve eder?',nerve,
      ask?.others??(upperNerves.includes(nerve)?upperNerves:lowerNerves).filter(n=>n!==nerve),nerveWhy[nerve]),
    motion:check(root+' düzeyinin anahtar motor değerlendirmesi hangisidir?',movement,alternatives,
      [motorMap,alsoSentence(root)].filter(Boolean).join(' '))};
}

export const motorChecks = [
  motor('biceps brachii','C5','N. musculocutaneus','Dirsek fleksiyonu',['Dirsek ekstansiyonu','El bileği ekstansiyonu','Küçük parmak abdüksiyonu']),
  motor('extensor carpi radialis longus','C6','N. radialis','El bileği ekstansiyonu',['Dirsek ekstansiyonu','Orta parmak fleksiyonu','Küçük parmak abdüksiyonu']),
  motor('triceps brachii','C7','N. radialis','Dirsek ekstansiyonu',['Dirsek fleksiyonu','El bileği ekstansiyonu','Orta parmak fleksiyonu']),
  motor('tibialis anterior','L4','N. fibularis profundus','Ayak bileği dorsifleksiyonu',['Ayak bileği plantar fleksiyonu','Ayak başparmağı ekstansiyonu','Kalça fleksiyonu']),
  motor('extensor hallucis longus','L5','N. fibularis profundus','Ayak başparmağı ekstansiyonu',['Ayak bileği plantar fleksiyonu','Ayak bileği dorsifleksiyonu','Kalça fleksiyonu']),
  motor('gastrocnemius','S1','N. tibialis','Ayak bileği plantar fleksiyonu',['Ayak bileği dorsifleksiyonu','Ayak başparmağı ekstansiyonu','Diz ekstansiyonu']),
  // Added after S1, so a first round of the leg still begins at L4.
  motor('iliacus','L2','N. femoralis','Kalça fleksiyonu',['Diz ekstansiyonu','Ayak bileği dorsifleksiyonu','Ayak başparmağı ekstansiyonu']),
  motor('rectus femoris','L3','N. femoralis','Diz ekstansiyonu',['Kalça fleksiyonu','Ayak bileği dorsifleksiyonu','Ayak bileği plantar fleksiyonu']),
  motor('flexor digitorum profundus','C8','N. medianus','Orta parmak distal eklem fleksiyonu',['El bileği ekstansiyonu','Dirsek ekstansiyonu','Küçük parmak abdüksiyonu'],
    {prompt:'Bu kasın orta parmağa giden bölümünü hangi periferik sinir innerve eder?',others:['N. radialis','N. musculocutaneus','N. axillaris']}),
  motor('abductor digiti minimi','T1','N. ulnaris','Küçük parmak abdüksiyonu',['Orta parmak distal eklem fleksiyonu','El bileği ekstansiyonu','Dirsek fleksiyonu'],
    {source:'https://www.kenhub.com/en/library/anatomy/abductor-digiti-minimi-muscle-of-hand'}),
];

export const stations = [
  {
    id:'diz',title:'Diz · Lachman',region:'knee' as Region, key:'rectus femoris',
    finding:'locate:anterior cruciate ligament:right',testId:'lachman',
    scenario:'Kurgusal vaka. Yön değiştirirken dizinden ses gelen bir sporcu ön çapraz bağ açısından değerlendiriliyor.',
    questions:[
      check('Lachman’da hangi uygulama doğrudur?','Diz hafif fleksiyondayken femuru sabitle ve tibiayı öne çek.',
        ['Diz 90° fleksiyondayken femuru sabitle ve tibiayı arkaya it.','Diz tam ekstansiyondayken femuru sabitle ve tibiayı dışa döndür.','Diz hafif fleksiyondayken tibiayı sabitle ve femuru yana it.'],'Femur sabitlenince hareket yalnız tibiada görülür. Öne çekiş ön çapraz bağı, arkaya itiş arka çapraz bağı zorlar.'),
      check('Karşı tarafa göre artmış öne hareket ve yumuşak son his neyi düşündürür?','Ön çapraz bağ yaralanması olasılığını',
        ['Arka çapraz bağ yaralanması olasılığını','İç yan bağın izole yaralanması olasılığını','Patellar tendinopati olasılığını'],'Öne kaymayı durduran bağ gerilmediğinde hareket artar ve sert bir bitiş hissedilmez. Arka çapraz bağda artış arkaya, iç yan bağda valgus yönündedir. Sonuç öyküyle birlikte değerlendirilir.'),
    ],
    source:'https://www.aafp.org/pubs/afp/issues/2018/1101/p576.html',
  },
  {
    id:'ayak',title:'Alt ekstremite · Motor muayene',region:'ankle' as Region,key:'extensor hallucis longus',
    finding:'locate:muscle:extensor hallucis longus:right',testId:undefined,
    scenario:'Kurgusal vaka. Kişinin sağ ayağı yürürken yere takılıyor. Ayak bileği dorsifleksiyonu ve eversiyonu zayıf.',
    questions:[
      check('Bulguları ayırt etmek için hangi ek motor değerlendirme anlamlıdır?','İnversiyon ve kalça abdüksiyonu',
        ['Ayak başparmağı ekstansiyonu ve eversiyon','Diz ekstansiyonu ve kalça fleksiyonu','Plantar fleksiyon ve diz fleksiyonu'],'Bu iki harekette çalışan tibialis posterior ve gluteus medius L5 katkısı alır ama fibular sinirle çalışmaz. Zayıflarsa kök, korunursa fibular sinir düşünülür. Başparmak ekstansiyonu ve eversiyon ise iki tabloda da zayıflayabilir.'),
      check('İnversiyon ve kalça abdüksiyonu korunmuşsa bu örnekte hangisi daha olasıdır?','Ortak fibular sinir tutulumu',
        ['Tibial sinir tutulumu','Femoral sinir tutulumu','L5 kök tutulumu'],'Zayıf hareketler fibular dallarla çalışır; korunan inversiyon tibial, kalça abdüksiyonu superior gluteal sinirle çalışır. L5 kökü tutulsaydı bunların da zayıflaması beklenirdi.'),
    ],
    source:footDropSource,
  },
  {
    id:'omuz',title:'Omuz · Hawkins–Kennedy',region:'shoulder' as Region,key:'supraspinatus',
    finding:'locate:muscle:supraspinatus:right',testId:'hawkins',
    scenario:'Kurgusal vaka. Baş üstüne uzanırken ön-yan omuz ağrısı artan bir kişi değerlendiriliyor.',
    questions:[
      check('Hawkins–Kennedy’de hangi manevra kullanılır?','Omuz ve dirsek fleksiyondayken pasif iç rotasyon',
        ['Omuz ve dirsek fleksiyondayken pasif dış rotasyon','Kol yandayken dirence karşı dış rotasyon','Dirsek ekstansiyondayken dirence karşı omuz fleksiyonu'],'Dirsek desteklenir, önkol aşağı doğru yönlendirilir ve omuz içe döner. Hareketi klinisyen yapar; hasta direnç göstermez.'),
      check('Tanıdık ağrı oluşursa en uygun yorum hangisidir?','Subakromiyal ağrı olasılığını diğer bulgularla değerlendir.',
        ['Supraspinatusta tam kat yırtığı kesinleşmiş kabul et.','Boyun taramasına gerek kalmadığını düşün.','Donuk omuz tanısını koy ve pasif hareketi ölçme.'],'Test ağrıyı yeniden oluşturur ama hangi dokunun hasarlı olduğunu göstermez. Kuvvet, pasif hareket ve boyun taraması yorumu tamamlar.'),
    ],
    source:'https://www.aafp.org/pubs/afp/issues/2008/0215/p453.html',
  },
];

export const motorQuestionId = (root: string, kind: 'nerve' | 'motion') => 'foundation:motor-'+root+':'+kind;
export const stationQuestionId = (id: string, index: number) => 'foundation:station-'+id+':'+index;

export const clinicalLearningQuestions = [
  ...sensoryPointQuestions,
  ...reflexDrillQuestions,
  ...lachmanTechnique,
  ...motorChecks.flatMap(m=>(['nerve','motion'] as const).map(kind=>({
    ...m[kind],id:motorQuestionId(m.root,kind),prompt:m.key+' · '+m[kind].prompt,
    muscleKey:m.key,displayName:m.root+' nörolojik değerlendirme',region:'neuro' as Region,
    topic:kind==='nerve'?'nerve' as const:'action' as const,source:kind==='nerve'?m.muscleSource:isncsci,
  }))),
  ...stations.flatMap(s=>s.questions.map((q,i)=>({
    // Mixed quizzes show no separate case text, so the question carries it.
    ...q,prompt:s.scenario+' '+q.prompt,id:stationQuestionId(s.id,i),muscleKey:s.key,displayName:s.title,region:s.region,topic:'clinical' as const,source:s.source,
  }))),
];

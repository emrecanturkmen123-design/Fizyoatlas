/** Breathing: phases, muscles, lung volumes and breathing exercises in our own words.
 * Volumes are the average adult male values of the OpenStax table; the capacities are their sums. */
export type BreathMuscle='diaphragm'|'intercostals'|'scalenes'|'neck'|'abdominals';
export interface BreathPhase {id:string;name:string;/** Muscles that contract. */active:readonly BreathMuscle[];muscles:string;change:string;/** Volumes still in the lungs at the end of the phase. */holds:readonly VolumeId[]}
export type VolumeId='tv'|'irv'|'erv'|'rv';

export const LUNG_VOLUMES:Record<VolumeId,{name:string;short:string;litres:number;text:string}>={
 irv:{name:'İnspirasyon yedek hacmi',short:'IRV',litres:3.1,text:'Sakin nefes aldıktan sonra zorlayarak içeri çekilebilen ek hava.'},
 tv:{name:'Tidal hacim',short:'TV',litres:.5,text:'Sakin solunumda her nefeste alınıp verilen hava.'},
 erv:{name:'Ekspirasyon yedek hacmi',short:'ERV',litres:1.2,text:'Sakin nefes verdikten sonra zorlayarak çıkarılabilen ek hava.'},
 rv:{name:'Rezidüel hacim',short:'RV',litres:1.2,text:'Sonuna kadar nefes verince de akciğerde kalan hava. Alveollerin kapanmasını önler, spirometreyle ölçülemez.'},
};
/** From the bottom of the stack to the top. */
export const VOLUME_ORDER:readonly VolumeId[]=['rv','erv','tv','irv'];
export const LUNG_CAPACITIES:readonly {id:string;name:string;short:string;parts:readonly VolumeId[];text:string}[]=[
 {id:'vc',name:'Vital kapasite',short:'VC',parts:['erv','tv','irv'],text:'En derin nefesten sonra sonuna kadar verilebilen hava.'},
 {id:'ic',name:'İnspirasyon kapasitesi',short:'IC',parts:['tv','irv'],text:'Sakin nefes verdikten sonra alınabilen en çok hava.'},
 {id:'frc',name:'Fonksiyonel rezidüel kapasite',short:'FRC',parts:['rv','erv'],text:'Sakin nefes verdikten sonra akciğerde kalan hava.'},
 {id:'tlc',name:'Total akciğer kapasitesi',short:'TLC',parts:['rv','erv','tv','irv'],text:'En derin nefesten sonra akciğerdeki bütün hava.'},
];
export const litres=(parts:readonly VolumeId[])=>Math.round(parts.reduce((n,id)=>n+LUNG_VOLUMES[id].litres,0)*10)/10;
export const litreText=(value:number)=>value.toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1})+' L';

export const BREATH_PHASES:readonly BreathPhase[]=[
 {id:'rest',name:'Sakin nefes verme sonu',active:[],holds:['rv','erv'],
  muscles:'Nefes almayı yapan kaslar gevşer. Sakin nefes verme için kas gücü gerekmez.',
  change:'Akciğer esnekliğiyle küçülür, diyafram kubbesi yükselir, kaburgalar iner.'},
 {id:'quiet',name:'Sakin nefes alma',active:['diaphragm','intercostals','scalenes'],holds:['rv','erv','tv'],
  muscles:'Asıl iş diyaframındır. Dış interkostaller, kıkırdaklar arası (parasternal) lifler ve skalenler kaburgaları kaldırır.',
  change:'Diyafram kubbesi iner, karın duvarı öne çıkar, göğüs kafesi genişler.'},
 {id:'deep',name:'Derin nefes alma',active:['diaphragm','intercostals','scalenes','neck'],holds:['rv','erv','tv','irv'],
  muscles:'Aynı kaslar daha güçlü kasılır. Sternokleidomastoid sternumu kaldırarak yardım eder.',
  change:'Göğüs kafesi yanlara, öne ve yukarı en çok genişler.'},
 {id:'forced',name:'Zorlu nefes verme',active:['abdominals'],holds:['rv'],
  muscles:'Karın kasları kasılır. İç interkostallerin kemikler arası lifleri kaburgaları aşağı çeker.',
  change:'Karın içi basıncı artar, diyafram yukarı itilir, göğüs kafesi daralır. Öksürük de bu güçle olur.'},
];

export const BREATHING_SOURCES=[
 {label:'OpenStax Anatomy & Physiology 2e · Solunumun mekaniği ve solunum hızı',url:'https://openstax.org/books/anatomy-and-physiology-2e/pages/22-3-the-process-of-breathing'},
 {label:'OpenStax Biology 2e · Akciğer hacimleri tablosu',url:'https://openstax.org/books/biology-2e/pages/39-2-gas-exchange-across-respiratory-surfaces'},
 {label:'De Troyer ve Boriek 2011 · Solunum kaslarının mekaniği',url:'https://pubmed.ncbi.nlm.nih.gov/23733642/'},
 {label:'De Troyer ve Estenne 1984 · Skalenlerin sakin solunumdaki etkinliği',url:'https://pubmed.ncbi.nlm.nih.gov/6238017/'},
 {label:'StatPearls · Göğüs duvarı kasları ve yardımcı solunum kasları',url:'https://www.ncbi.nlm.nih.gov/books/NBK538321/'},
 {label:'Holland 2012 · KOAH’ta solunum egzersizleri (Cochrane)',url:'https://pubmed.ncbi.nlm.nih.gov/23076942/'},
 {label:'Burge 2024 · Ciddi solunum hastalığında solunum teknikleri (ERS)',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC11522968/'},
 {label:'Mayer 2018 · Egzersiz sırasında büzük dudak solunumu',url:'https://pubmed.ncbi.nlm.nih.gov/28969859/'},
 {label:'Cahalin 2002 · KOAH’ta diyafram solunumu',url:'https://pubmed.ncbi.nlm.nih.gov/11839992/'},
 {label:'Gosselink 2004 · KOAH’ta solunum teknikleri',url:'https://pubmed.ncbi.nlm.nih.gov/16281658/'},
 {label:'StatPearls · Büzük dudak solunumu',url:'https://www.ncbi.nlm.nih.gov/books/NBK545289/'},
 {label:'NHS · Nefes darlığında acil belirtiler',url:'https://www.nhs.uk/symptoms/shortness-of-breath/'},
] as const;

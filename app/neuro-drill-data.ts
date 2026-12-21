import type { Region } from './case-schema';

export type NeuroRegion='lower'|'upper'|'mixed';
export type DrillKind='all'|'motor'|'sensory'|'reflex';

export const keySensorySource='https://asia-spinalinjury.org/wp-content/uploads/2016/02/Key_Sensory_Points.pdf';
export const reflexSource='https://www.msdmanuals.com/professional/neurologic-disorders/neurologic-examination/how-to-assess-reflexes';

export const sensoryPoints={
  L4:'Medial malleol',
  L5:'Ayak sırtında üçüncü metatarsofalangeal eklem',
  S1:'Topuğun dış yanı',
  C6:'Başparmağın proksimal falanksının sırtı',
  C7:'Orta parmağın proksimal falanksının sırtı',
  C8:'Küçük parmağın proksimal falanksının sırtı',
} as const;
export type SensoryRoot=keyof typeof sensoryPoints;
export const lowerSensory=['L4','L5','S1'] as const;
export const upperSensory=['C6','C7','C8'] as const;

const sensoryMuscles:Record<SensoryRoot,string>={L4:'tibialis anterior',L5:'extensor hallucis longus',S1:'gastrocnemius',C6:'extensor carpi radialis longus',C7:'triceps brachii',C8:'flexor digitorum profundus'};
// A neighbouring level that appears only as a wrong option, so every question has four choices.
const extraOption=(root:SensoryRoot)=>root.startsWith('C')?{root:'C5',point:'Antekubital fossanın dış (radial) yanı'}:{root:'L3',point:'Diz üstünde medial femoral kondil'};
const rootsFor=(root:SensoryRoot)=>root.startsWith('C')?upperSensory:lowerSensory;
export const sensoryPointQuestions=(Object.keys(sensoryPoints) as SensoryRoot[]).flatMap(root=>{
  const options=rootsFor(root),extra=extraOption(root);
  const neighbours=`Aynı uzuvdaki düzeyler: ${options.map(point=>point+' '+sensoryPoints[point].toLocaleLowerCase('tr')).join(', ')}.`;
  const meta={muscleKey:sensoryMuscles[root],displayName:root+' anahtar duyu noktası',region:'neuro' as Region,topic:'clinical' as const,source:keySensorySource};
  return [
    {...meta,id:'foundation:sensory:'+root+':point',prompt:`${root} kökünün ISNCSCI anahtar duyu noktası hangisi?`,
      answer:sensoryPoints[root],options:[extra.point,...options.map(point=>sensoryPoints[point])],explanation:`Bu nokta standart muayenede kullanılır. ${neighbours}`},
    {...meta,id:'foundation:sensory:'+root+':root',prompt:`${sensoryPoints[root]} hangi kökün anahtar duyu noktasıdır?`,
      answer:root,options:[extra.root,...options],explanation:`${neighbours} Komşu dermatomlar örtüşebildiği için standart nokta kullanılır.`},
  ];
});

const reflexQuestions=[
  {level:'L4',name:'Patellar',key:'rectus femoris',movement:'Diz ekstansiyonu',why:'Patellanın altındaki tendona vurulunca quadriceps gerilir ve refleks olarak kasılır. Bu kası femoral sinir çalıştırır.',rootOptions:['L2','L4','L5','S1']},
  {level:'S1',name:'Aşil',key:'gastrocnemius',movement:'Ayak bileği plantar fleksiyonu',why:'Topuğun üstündeki tendona vurulunca gastrocnemius ve soleus gerilir ve refleks olarak kasılır. Bu kasları tibial sinir çalıştırır.',rootOptions:['L3','L4','L5','S1']},
  {level:'C5',name:'Biseps',key:'biceps brachii',movement:'Dirsek fleksiyonu',why:'Dirseğin önündeki tendona vurulunca biceps brachii gerilir ve refleks olarak kasılır. Bu kası musculocutaneus siniri çalıştırır.',rootOptions:['C3–C4','C5–C6','C7–C8','C8–T1']},
] as const;
export const reflexDrillQuestions=reflexQuestions.flatMap(item=>{
  const meta={muscleKey:item.key,displayName:item.name+' refleksi',region:'neuro' as Region,topic:'clinical' as const,source:reflexSource};
  const choices=item.level==='C5'?['Dirsek ekstansiyonu','Dirsek fleksiyonu','El bileği ekstansiyonu','Parmak abdüksiyonu']:
    ['Diz ekstansiyonu','Diz fleksiyonu','Ayak bileği dorsifleksiyonu','Ayak bileği plantar fleksiyonu'];
  const root=item.level==='C5'?'C5–C6':item.level;
  return [
    {...meta,id:'foundation:reflex:'+item.level+':response',prompt:`${item.name} refleksinde hangi hareket beklenir?`,answer:item.movement,options:choices,
      explanation:item.why},
    {...meta,id:'foundation:reflex:'+item.level+':root',prompt:`${item.name} refleksi değerlendirilirken hangi kök düzeyi öne çıkar?`,answer:root,options:[...item.rootOptions],
      explanation:`${item.why} Refleksleri düzeyle birlikte hatırla: biseps C5–C6, patellar L4, Aşil S1.`},
  ];
});

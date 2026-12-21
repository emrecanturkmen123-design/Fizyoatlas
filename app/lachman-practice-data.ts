import type { Region } from './case-schema';

const meta={
  displayName:'Diz · Lachman',muscleKey:'rectus femoris',region:'knee' as Region,topic:'clinical' as const,
  source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3782299/',
};

export const lachmanBounds=[16,60,288,126] as const;
export const lachmanSpots=[
  {id:'femur',x:133,y:116,label:'1. bölge'},
  {id:'tibia',x:188,y:129,label:'2. bölge'},
  {id:'ankle',x:252,y:137,label:'3. bölge'},
] as const;

export const lachmanDirectionSpots=[
  {id:'Öne doğru',x:218,y:91,label:'Öne doğru',symbol:'↗'},
  {id:'Arkaya doğru',x:191,y:155,label:'Arkaya doğru',symbol:'↙'},
  {id:'Yana doğru',x:255,y:112,label:'Yana doğru',symbol:'↔'},
] as const;

export const lachmanPlacementOptions={
  femur:'Distal femur',
  tibia:'Proksimal tibia',
  ankle:'Ayak bileği',
} as const;

// The drawing has three spots; the written question adds a fourth choice.
const placements=[...Object.values(lachmanPlacementOptions),'Patella'];
export const lachmanTechnique = [
  {...meta,id:'foundation:lachman:stabilize',prompt:'Sabitleyen el nereye yerleşir?',options:placements,
    answer:lachmanPlacementOptions.femur,explanation:'Femur sabit kalırsa görülen hareketin tamamı tibiaya aittir. Bu yüzden el dizin hemen üstünden kavrar.'},
  {...meta,id:'foundation:lachman:grasp',prompt:'Hareketi uygulayan el nereye yerleşir?',options:placements,
    answer:lachmanPlacementOptions.tibia,explanation:'El tibiayı arkadan, ekleme yakın kavrar; böylece çekiş kuvveti doğrudan ekleme aktarılır.'},
  {...meta,id:'foundation:lachman:direction',prompt:'Femur sabitken tibiayı hangi yöne hareket ettirirsin?',
    options:[...lachmanDirectionSpots.map(spot=>spot.id),'Dış rotasyona doğru'],answer:'Öne doğru',explanation:'Ön çapraz bağ tibianın öne kaymasını sınırlar. Çekiş bu yönde olduğu için bağın direnci ve son his değerlendirilir.'},
];

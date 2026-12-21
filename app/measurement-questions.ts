import {GONIOMETRY,GONIOMETRY_JOINTS,GONIOMETRY_SOURCES,type GoniometryJoint,type GoniometryMove} from './goniometry-data';
import {MUSCLE_TESTS,MMT_SOURCES,POSTURES,type MmtRegion,type MuscleTest,type Posture} from './muscle-testing-data';
import {MUSCLES} from './education-data';
import type {Region} from './case-schema';

/** Questions built only from the measurement pages' own data. Every answer, option and
 *  number below is a value of goniometry-data.ts or muscle-testing-data.ts; nothing is
 *  added here. Wrong options are other entries of the same files, nearest first. */
export interface MeasurementQuestion {id:string;prompt:string;answer:string;options:string[];rationales:Record<string,string>;explanation:string;source:string;region:Region;displayName:string}

const JOINT_REGION:Record<GoniometryJoint,Region>={shoulder:'shoulder',elbow:'elbow',wrist:'elbow',hip:'hip',knee:'knee',ankle:'ankle',neck:'spine',trunk:'spine'};
const MMT_REGION:Record<MmtRegion,Region>={neck:'spine',scapula:'shoulder',shoulder:'shoulder',elbow:'elbow',hand:'elbow',hip:'hip',knee:'knee',ankle:'ankle'};
const JOINT_GROUPS:GoniometryJoint[][]=[['shoulder','elbow','wrist'],['hip','knee','ankle'],['neck','trunk']];
// Test regions whose muscles may act on the neighbour's movement (two-joint muscles).
const NEIGHBOURS:Record<MmtRegion,MmtRegion[]>={neck:['scapula'],scapula:['neck','shoulder'],shoulder:['scapula','elbow'],elbow:['shoulder','hand'],hand:['elbow'],hip:['knee'],knee:['hip','ankle'],ankle:['knee']};
const UPPER=new Set<MmtRegion>(['neck','scapula','shoulder','elbow','hand']);
/** Disputed against the protocol in an earlier review; left out until a physiotherapist confirms. */
const HELD=new Set(['gonio:shoulder-internal:expected']);

function rank(text:string){let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return h>>>0;}
function three<T>(ranked:readonly T[],text:(x:T)=>string,skip:(t:string)=>boolean){const out:T[]=[];for(const x of ranked){const t=text(x);if(skip(t)||out.some(o=>text(o)===t))continue;out.push(x);if(out.length===3)break;}return out;}
const muscleName=(key:string)=>MUSCLES.find(m=>m.key===key)?.name??key;
const near=(m:GoniometryMove)=>[...GONIOMETRY.filter(x=>x!==m&&x.joint===m.joint),...JOINT_GROUPS.find(g=>g.includes(m.joint))!.flatMap(j=>j===m.joint?[]:GONIOMETRY.filter(x=>x.joint===j)),...GONIOMETRY.filter(x=>!JOINT_GROUPS.find(g=>g.includes(m.joint))!.includes(x.joint))];
const gonioSource=(m:GoniometryMove)=>GONIOMETRY_SOURCES[m.sources[0]].url;

const PARTS={axis:'ekseni nereye yerleştirilir?',fixed:'sabit kolu nereye hizalanır?',moving:'hareketli kolu nereye hizalanır?'} as const;
const vertical=(t:string)=>/yere dik/i.test(t);
function placement(m:GoniometryMove,part:keyof typeof PARTS):MeasurementQuestion{
 const answer=m[part],wrong=three(near(m),x=>x[part],t=>t===answer||!!m.accept?.includes(t)||vertical(answer)&&vertical(t));
 return {id:`gonio:${m.id}:${part}`,prompt:`${m.title} ölçümünde gonyometrenin ${PARTS[part]}`,answer,options:[answer,...wrong.map(x=>x[part])],
  rationales:Object.fromEntries(wrong.map(x=>[x[part],`Bu konum ${x.title.toLocaleLowerCase('tr')} ölçümünde kullanılır.`])),
  explanation:`${m.title}: ${m.position} Eksen: ${m.axis}. Sabit kol: ${m.fixed}. Hareketli kol: ${m.moving}.`,source:gonioSource(m),region:JOINT_REGION[m.joint],displayName:m.title};
}
const EXPECTED_FROM={protocol:['AAOS değerlerine','Standart gonyometri protokolü (AAOS)'],table:['McGraw-Hill tablosuna','McGraw-Hill tablosu'],cfr:['38 CFR 4.71a’ya','38 CFR 4.71a']} as const;
function expected(m:GoniometryMove):MeasurementQuestion{
 const from=m.expectedFrom??'protocol',answer=m.expected+'°',numbers=(t:string)=>(t.match(/\d+(?:,\d+)?/g)??[]).map(n=>Math.round(Number(n.replace(',','.'))));
 // Values other sources give for this movement are never offered as wrong answers.
 const taken=new Set([m.expected,m.table,...(m.cdc??[]).flatMap(numbers),...(m.also??[]).flatMap(numbers)]);
 const values=[...new Set(GONIOMETRY.map(x=>x.expected))].filter(v=>!taken.has(v)).sort((a,b)=>Math.abs(a-m.expected)-Math.abs(b-m.expected)||a-b).slice(0,3);
 const owners=(v:number)=>GONIOMETRY.filter(x=>x.expected===v).slice(0,2).map(x=>x.title.toLocaleLowerCase('tr')).join(' ve ');
 const table=m.table!==undefined&&m.table!==m.expected?` McGraw-Hill tablosu ${m.table}° verir; kaynaklar arasında fark olabilir.`:'';
 const cdc=m.cdc?` CDC çalışmasında 20–44 yaş ortalaması kadınlarda ${m.cdc[0]}°, erkeklerde ${m.cdc[1]}°.`:'';
 return {id:`gonio:${m.id}:expected`,prompt:`${EXPECTED_FROM[from][0]} göre ${m.title.toLocaleLowerCase('tr')} için beklenen hareket açıklığı kaç dereceye kadardır?`,answer,options:[answer,...values.map(v=>v+'°')],
  rationales:Object.fromEntries(values.map(v=>[v+'°',`${v}° sitedeki kaynaklarda ${owners(v)} için verilen beklenen değerdir.`])),
  explanation:`${EXPECTED_FROM[from][1]}: ${m.title.toLocaleLowerCase('tr')} ${m.expected}°.${table}${cdc}`,source:GONIOMETRY_SOURCES[from].url,region:JOINT_REGION[m.joint],displayName:m.title};
}
function movement(m:GoniometryMove):MeasurementQuestion{
 const wrong=three(near(m),x=>x.title,t=>t===m.title);
 return {id:`gonio:${m.id}:movement`,prompt:`Gonyometrik ölçümde hasta şunu yapıyor: “${m.action}” Ölçülen hareket hangisi?`,answer:m.title,options:[m.title,...wrong.map(x=>x.title)],
  rationales:Object.fromEntries(wrong.map(x=>[x.title,`${x.title}: ${x.action}`])),explanation:`${m.title}: ${m.action}`,source:gonioSource(m),region:JOINT_REGION[m.joint],displayName:m.title};
}
/** One question per axis landmark; a landmark used at two joints would have two answers. */
function joint(m:GoniometryMove):MeasurementQuestion|undefined{
 const users=GONIOMETRY.filter(x=>x.axis===m.axis);if(users[0]!==m||new Set(users.map(x=>x.joint)).size>1)return;
 const group=JOINT_GROUPS.find(g=>g.includes(m.joint))!,order=[...group,...JOINT_GROUPS.flat().filter(j=>!group.includes(j))].filter(j=>j!==m.joint).slice(0,3);
 const axes=(j:GoniometryJoint)=>[...new Set(GONIOMETRY.filter(x=>x.joint===j).map(x=>x.axis))].join('; ');
 return {id:`gonio:${m.id}:joint`,prompt:`Gonyometrenin ekseni “${m.axis}” üzerine yerleştiriliyor. Hangi bölgenin hareketi ölçülüyor?`,answer:GONIOMETRY_JOINTS[m.joint],options:[GONIOMETRY_JOINTS[m.joint],...order.map(j=>GONIOMETRY_JOINTS[j])],
  rationales:Object.fromEntries(order.map(j=>[GONIOMETRY_JOINTS[j],`${GONIOMETRY_JOINTS[j]} ölçümlerinde eksen: ${axes(j)}.`])),
  explanation:`${users.map(x=>x.title).join(', ')}: eksen ${m.axis}.`,source:gonioSource(m),region:JOINT_REGION[m.joint],displayName:m.title};
}

const mmtSource=(t:MuscleTest)=>MMT_SOURCES[t.sources[0]].url;
const POSTURE_WORD:Record<Posture,RegExp>={sitting:/^Oturur/,supine:/^Sırtüstü/,prone:/^Yüzüstü/,side:/^Yan yatar/,standing:/^Ayakta/};
function posture(t:MuscleTest):MeasurementQuestion|undefined{
 if(t.postures.length>2)return;
 const answer=POSTURES[t.postures[0]],wrong=(Object.keys(POSTURES) as Posture[]).filter(p=>!t.postures.includes(p)).slice(0,3);
 const why=(p:Posture)=>!t.general?.includes('weak')&&POSTURE_WORD[p].test(t.weak)?`Bu pozisyon derece 2 içindir: ${t.weak}`:`Sitedeki kaynaklar bu testin derece 3–5 pozisyonu olarak ${POSTURES[p].toLocaleLowerCase('tr')} pozisyonunu vermez.`;
 const also=t.postures[1]?` Bağlantılı başka bir protokol ${POSTURES[t.postures[1]].toLocaleLowerCase('tr')} pozisyonunu da kullanır.`:'';
 return {id:`mmt:${t.id}:posture`,prompt:`${t.title} manuel kas testinde (derece 3–5) başlangıç pozisyonu hangisidir?`,answer,options:[answer,...wrong.map(p=>POSTURES[p])],
  rationales:Object.fromEntries(wrong.map(p=>[POSTURES[p],why(p)])),explanation:`${t.position}${also}`,source:mmtSource(t),region:MMT_REGION[t.region],displayName:t.title};
}
function resist(t:MuscleTest):MeasurementQuestion|undefined{
 if(t.general?.includes('resist'))return;
 const others=MUSCLE_TESTS.filter(x=>x!==t),ranked=[...others.filter(x=>x.region===t.region),...others.filter(x=>NEIGHBOURS[t.region].includes(x.region)),...others.filter(x=>x.region!==t.region&&!NEIGHBOURS[t.region].includes(x.region))];
 const wrong=three(ranked,x=>x.resist,s=>s===t.resist);
 return {id:`mmt:${t.id}:resist`,prompt:`${t.title} manuel kas testinde (derece 3–5) direnç nereye ve hangi yönde verilir?`,answer:t.resist,options:[t.resist,...wrong.map(x=>x.resist)],
  rationales:Object.fromEntries(wrong.map(x=>[x.resist,`Bu direnç ${x.title.toLocaleLowerCase('tr')} testinde verilir.`])),explanation:`${t.position} ${t.action} Direnç: ${t.resist}.`,source:mmtSource(t),region:MMT_REGION[t.region],displayName:t.title};
}
function muscle(t:MuscleTest):MeasurementQuestion|undefined{
 if(!t.muscles.length)return;
 // Muscles of the same or a neighbouring region may help the movement, so they are never wrong answers.
 const near=new Set(MUSCLE_TESTS.filter(x=>x.region===t.region||NEIGHBOURS[t.region].includes(x.region)).flatMap(x=>x.muscles));
 const pool=[...new Set(MUSCLE_TESTS.flatMap(x=>x.muscles))].filter(k=>!near.has(k)).sort((a,b)=>rank(t.id+a)-rank(t.id+b));
 const sameLimb=(k:string)=>MUSCLE_TESTS.some(x=>x.muscles.includes(k)&&UPPER.has(x.region)===UPPER.has(t.region));
 const wrong=[...pool.filter(sameLimb),...pool.filter(k=>!sameLimb(k))].slice(0,3),answer=muscleName(t.muscles[0]);
 const home=(k:string)=>MUSCLE_TESTS.find(x=>x.muscles.includes(k))!.title.toLocaleLowerCase('tr');
 return {id:`mmt:${t.id}:muscle`,prompt:`${t.title} manuel kas testinde (derece 3–5) değerlendirilen kas hangisidir?`,answer,options:[answer,...wrong.map(muscleName)],
  rationales:Object.fromEntries(wrong.map(k=>[muscleName(k),`${muscleName(k)} sitede ${home(k)} testinde değerlendirilir.`])),
  explanation:`Bu test ${[...t.muscles.map(muscleName),...t.others?[t.others]:[]].join(', ')} kaslarını değerlendirir.`,source:mmtSource(t),region:MMT_REGION[t.region],displayName:t.title};
}

export const MEASUREMENT_QUESTIONS:readonly MeasurementQuestion[]=[
 ...GONIOMETRY.flatMap(m=>[placement(m,'axis'),placement(m,'fixed'),placement(m,'moving'),expected(m),movement(m),joint(m)]),
 ...MUSCLE_TESTS.flatMap(t=>[posture(t),resist(t),muscle(t)]),
].filter((q):q is MeasurementQuestion=>!!q&&!HELD.has(q.id)&&new Set(q.options).size===4);
export const MEASUREMENT_QUESTION_IDS=MEASUREMENT_QUESTIONS.map(q=>q.id);
const BY_ID=new Map(MEASUREMENT_QUESTIONS.map(q=>[q.id,q]));
export const measurementQuestion=(id:string)=>BY_ID.get(id);

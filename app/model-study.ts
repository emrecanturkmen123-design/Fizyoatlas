import type {Atlas,Part,View} from './anatomy';
import type {Region} from './case-schema';
import {MUSCLES,muscleFor,muscleKeyMatches} from './education-data';
import {NERVES,nerveParts,targetParts,matchesMuscle,onSide,sideOf,type Nerve} from './innervation';
import {muscleRegion} from './study-map';
import {UNSIDED_MUSCLES} from './small-muscle-data';
import {MIDLINE_MUSCLES} from './trunk-muscle-data';

export type FindingGroup='muscles'|'nerves'|'connective';
export interface ModelFinding {
 id:string;structureKey:string;side:'right'|'left';region:Region;displayName:string;
 prompt:string;answer:string;options:string[];explanation:string;source:string;rationales:Record<string,string>;
 group:FindingGroup;task?:'muscle'|'nerve'|'target';muscleKey?:string;nerveId?:string;
}
export const studyMuscleName=(key:string)=>muscleFor(key)?.name??'M. '+key;
export const primaryNerveMuscle=(nerve:Nerve)=>nerve.muscles.find(key=>MUSCLES.some(m=>m.key===key))??nerve.muscles[0];
const nerveRegion=(n:Nerve):Region=>MUSCLES.some(m=>m.key===primaryNerveMuscle(n))?muscleRegion(primaryNerveMuscle(n)):'neuro';
const sides=['right','left'] as const;
const options=(names:string[])=>[...new Set([...names,'Kas veya kemik'])];
const rationale=(names:string[],answer:string,explanation:string)=>Object.fromEntries(names.map(name=>[name,name===answer?explanation:`Seçtiğin yapı ${name}. Konumunu ve bu soruda istenen anatomik bağlantıyı yeniden incele.`]));
export const MUSCLE_FINDINGS:ModelFinding[]=MUSCLES.flatMap(m=>(MIDLINE_MUSCLES.has(m.key)?['right'] as const:sides).map(side=>{
 const names=options(MUSCLES.map(x=>x.name)),explanation=`${m.name}. Görevi: ${m.action} Origo: ${m.origin} Insertio: ${m.insertion}`;
 return {id:`locate:muscle:${m.key}:${side}`,structureKey:'muscle:'+m.key,side,region:muscleRegion(m.key),displayName:m.name,group:'muscles',task:'muscle',muscleKey:m.key,
  prompt:`${MIDLINE_MUSCLES.has(m.key)?'':side==='right'?'Sağ tarafta ':'Sol tarafta '}${m.name} ${m.name.startsWith('Mm. ')&&m.key!=='multifidus'?'kaslarını':'kasını'} modelde bul.`,answer:m.name,options:names,explanation,source:m.source,rationales:rationale(names,m.name,explanation)};
}));
// Source-missing branches retain motor-target studies, without impossible
// nerve-finding tasks. Availability is independently checked against the atlas.
export const NERVE_FINDINGS:ModelFinding[]=NERVES.flatMap(n=>sides.flatMap(side=>{
 const key=primaryNerveMuscle(n),region=nerveRegion(n),names=['Seçili motor hedef kas','Seçili motor hedefler dışında','Sinir','Kas veya kemik'];
 const explanation=`${n.name} için kartın seçili motor hedefleri: ${n.muscles.map(studyMuscleName).join(', ')}. ${n.indirect?'Bu ilişki distal dalları üzerinden kurulur. ':''}${n.note??'Liste seçili motor hedefleri içerir; sinirin bütün hedeflerinin dökümü değildir.'}`;
 const target:ModelFinding={id:`locate:target:${n.id}:${side}`,structureKey:'nerve:'+n.id,side,region,displayName:n.name+' · motor hedef',group:'nerves',task:'target',muscleKey:key,nerveId:n.id,
  prompt:`${side==='right'?'Sağ':'Sol'} ${n.name} kartının seçili motor hedeflerinden birini modelde bul.`,answer:'Seçili motor hedef kas',options:names,explanation,source:n.source,rationales:rationale(names,'Seçili motor hedef kas',explanation)};
 if(n.modelSurface===false)return [target];
 const nerveNames=options(NERVES.map(x=>x.name)),nerveExplanation=`${n.name}: seçili motor hedefler ${n.muscles.map(studyMuscleName).join(', ')}. ${n.note??''}`;
 return [{id:`locate:nerve:${n.id}:${side}`,structureKey:'nerve:'+n.id,side,region,displayName:n.name,group:'nerves',task:'nerve',nerveId:n.id,
  prompt:`${side==='right'?'Sağ':'Sol'} tarafta ${n.name} sinirini modelde bul.`,answer:n.name,options:nerveNames,explanation:nerveExplanation,source:n.source,rationales:rationale(nerveNames,n.name,nerveExplanation)},target];
}));
export function modelMuscleView(key:string):View{
 // The atlas stands with palms forward, so forearm extensors face the back.
 return /rectus capitis posterior|obliquus capitis|abductor pollicis longus|trapezius|rhomboid|levator scapulae|iliocostalis|longissimus|spinalis|splenius|multifidus|quadratus lumborum|flexor digitorum longus|flexor hallucis longus|piriformis|obturator internus|gemellus|quadratus femoris|dorsal interossei|popliteus|plantaris|gluteus|hamstring|semitendinosus|semimembranosus|biceps femoris|gastrocnemius|soleus|tibialis posterior|triceps|anconeus|supinator|infraspinatus|supraspinatus|teres (?:major|minor)|latissimus|extensor (?:carpi|indicis|pollicis|digiti minimi|digitorum(?! longus| brevis))/.test(key)?'back':'front';
}
export function localStudyBones(atlas:Atlas,parts:Part[],side:'right'|'left'){
 if(!parts.length)return [];
 const lo=[0,1,2].map(i=>Math.min(...parts.map(p=>p.bounds[0][i]))-.03),hi=[0,1,2].map(i=>Math.max(...parts.map(p=>p.bounds[1][i]))+.03);
 return atlas.parts.filter(p=>p.system==='skeletal'&&(!/\b(left|right)\b/i.test(p.name)||new RegExp('\\b'+side+'\\b','i').test(p.name))&&[0,1,2].every(i=>p.bounds[1][i]>=lo[i]&&p.bounds[0][i]<=hi[i]));
}
/** Regions with dozens of small muscles are asked in two parts, so the numbered pins stay apart:
 * leg or foot, arm or hand, trunk or neck. The edge is a height in the atlas, in metres. */
const ZONE_EDGES:Partial<Record<Region,(bottom:number,top:number)=>boolean>>={ankle:(_,top)=>top<.1,elbow:(_,top)=>top<.9,spine:bottom=>bottom>=1.28};
const CROWD=22;
/** Neighbouring muscles, at most about CROWD parts together: the leg/foot style parts above, halved along
 * their longest axis while they stay too full. The groups are fixed, so a scene never hints at its answer. */
const muscleCache=new WeakMap<Atlas,Map<string,Part[]>>();
function musclePartsOf(atlas:Atlas,key:string){
 let cached=muscleCache.get(atlas);if(!cached){cached=new Map();muscleCache.set(atlas,cached);}
 let parts=cached.get(key);if(!parts){parts=atlas.parts.filter(p=>p.system==='muscular'&&matchesMuscle(p,key));cached.set(key,parts);}
 return parts;
}
type MuscleGroup={key:string;ids:string[];at:number[]}[];
const groupCache=new WeakMap<Atlas,Map<string,MuscleGroup[]>>();
function muscleGroups(atlas:Atlas,region:Region,side:'right'|'left',keys:string[]){
 let cached=groupCache.get(atlas);if(!cached){cached=new Map();groupCache.set(atlas,cached);}
 const id=region+':'+side+':'+keys;let groups=cached.get(id);
 if(!groups){groups=buildMuscleGroups(atlas,region,side,keys);cached.set(id,groups);}
 return groups;
}
function buildMuscleGroups(atlas:Atlas,region:Region,side:'right'|'left',keys:string[]):MuscleGroup[]{
 const items=keys.map(key=>{
  const all=musclePartsOf(atlas,key),own=all.filter(p=>onSide(p.name,side)),parts=own.length?own:all;
  const at=[0,1,2].map(i=>{const mid=(p:Part)=>(p.bounds[0][i]+p.bounds[1][i])/2;return parts.reduce((sum,p)=>sum+(i?mid(p):Math.abs(mid(p))),0)/parts.length;});
  return {key,ids:own.map(p=>p.id),at,far:!!ZONE_EDGES[region]?.(Math.min(...parts.map(p=>p.bounds[0][1])),Math.max(...parts.map(p=>p.bounds[1][1]))),exists:parts.length>0};
 }).filter(item=>item.exists);
 const size=(list:typeof items)=>new Set(list.flatMap(item=>item.ids)).size;
 const split=(list:typeof items):(typeof items)[]=>{
  if(size(list)<=CROWD||list.length<2)return [list];
  const spread=[0,1,2].map(i=>Math.max(...list.map(m=>m.at[i]))-Math.min(...list.map(m=>m.at[i]))),axis=spread.indexOf(Math.max(...spread));
  const sorted=[...list].sort((a,b)=>a.at[axis]-b.at[axis]||a.key.localeCompare(b.key)),half=size(list)/2;
  let cut=1;while(cut<sorted.length-1&&size(sorted.slice(0,cut))<half)cut++;
  return [...split(sorted.slice(0,cut)),...split(sorted.slice(cut))];
 };
 return [false,true].map(far=>items.filter(item=>item.far===far)).filter(list=>list.length).flatMap(split);
}
/** The muscles shown with a question. A nerve gets the groups its own muscles lie in, then the nearest
 * others until a random tap is no longer likely to be right. */
function shownMuscles(atlas:Atlas,q:ModelFinding,pool:string[]){
 const groups=muscleGroups(atlas,q.region,q.side,pool);
 if(q.task==='muscle')return (groups.find(group=>group.some(item=>item.key===q.muscleKey))??groups.flat()).map(item=>item.key);
 const targets=new Set(targetParts(atlas,NERVES.find(n=>n.id===q.nerveId)!,q.side).map(p=>p.id));
 const center=(list:{at:number[]}[])=>[0,1,2].map(i=>list.reduce((sum,item)=>sum+item.at[i],0)/list.length);
 const asked=groups.flat().filter(item=>item.ids.some(id=>targets.has(id)));if(!asked.length)return pool;
 const from=center(asked),far=(group:typeof asked)=>Math.hypot(...center(group).map((v,i)=>v-from[i]));
 const shown=groups.filter(group=>group.some(item=>asked.includes(item))),rest=groups.filter(group=>!shown.includes(group)).sort((a,b)=>far(a)-far(b));
 while(rest.length&&new Set(shown.flat().flatMap(item=>item.ids)).size<targets.size*2)shown.push(rest.shift()!);
 const unsided=new Set(atlas.parts.filter(p=>p.system==='muscular'&&!sideOf(p.name)).map(p=>p.id));
 const size=(list:typeof asked)=>new Set(list.flatMap(item=>item.ids).filter(id=>!unsided.has(id))).size;
 if(size(shown.flat())<=CROWD)return shown.flat().map(item=>item.key);
 // Any one target answers the question. A nerve with more than half a scene of muscles is asked with some
 // of them, from the group holding most; the rest of the scene is their nearest neighbours.
 const held=(group:typeof asked)=>group.filter(item=>asked.includes(item)),others=groups.flat().filter(item=>!asked.includes(item)),half=Math.min(CROWD/2,size(others));
 const main=size(asked)<=half?asked:held([...shown].sort((a,b)=>size(held(b))-size(held(a)))[0]);
 const take=(list:typeof asked,start:typeof asked,near:number[][],limit:number)=>{
  const gap=(item:{at:number[]})=>Math.min(...near.map(at=>Math.hypot(...item.at.map((v,i)=>v-at[i])))),picked=[...start];
  for(const item of [...list].sort((a,b)=>gap(a)-gap(b)||a.key.localeCompare(b.key)))if(!picked.length||size([...picked,item])<=limit)picked.push(item);
  return picked;
 };
 const right=take(main,[],[center(main)],half);
 return take(others,right,right.map(item=>item.at),CROWD).map(item=>item.key);
}
type StudyEnvelope={parts:Part[];candidateIds:string[];hidden:string[]};
const envelopeCache=new WeakMap<Atlas,Map<string,StudyEnvelope>>();
export function buildModelStudyScene(atlas:Atlas,q:ModelFinding){
 let envelopes=envelopeCache.get(atlas);if(!envelopes){envelopes=new Map();envelopeCache.set(atlas,envelopes);}
 // An unpaired muscle joins only its own question; other regional scenes stay as they are.
 // The three intercostal layers come together; one layer alone would give its answer away.
 const asked=q.task==='target'?NERVES.find(n=>n.id===q.nerveId)!.muscles:[q.muscleKey??''];
 const midline=asked.some(key=>UNSIDED_MUSCLES.includes(key))?UNSIDED_MUSCLES:asked.filter(key=>MIDLINE_MUSCLES.has(key));
 const regional=MUSCLES.filter(m=>muscleRegion(m.key)===q.region).map(m=>m.key);
 const pool=q.task==='target'?[...new Set([...regional,...NERVES.filter(n=>nerveRegion(n)===q.region).flatMap(n=>n.muscles)])]:regional;
 const keys=q.task==='nerve'?[]:shownMuscles(atlas,q,pool);
 const envelopeKey=q.task+':'+q.region+':'+keys+':'+q.side+(midline.length?':'+midline:'');
 let envelope=envelopes.get(envelopeKey);
 if(!envelope){
  const sameSide=new RegExp('\\b'+q.side+'\\b','i');
  const sided=new Set(keys.flatMap(key=>musclePartsOf(atlas,key)).filter(p=>sameSide.test(p.name))),unsided=new Set(midline.flatMap(key=>musclePartsOf(atlas,key)).filter(p=>!sideOf(p.name)));
  const candidates=q.task==='nerve'?NERVES.filter(n=>nerveRegion(n)===q.region).flatMap(n=>nerveParts(atlas,n,q.side)):atlas.parts.filter(p=>sided.has(p)||unsided.has(p));
  const candidateIds=[...new Set(candidates.map(p=>p.id))],context=localStudyBones(atlas,candidates,q.side),visible=new Set([...candidateIds,...context.map(p=>p.id)]);
  envelope={parts:atlas.parts.filter(p=>visible.has(p.id)),candidateIds,hidden:atlas.parts.filter(p=>!visible.has(p.id)).map(p=>p.id)};
  envelopes.set(envelopeKey,envelope);
 }
 const nerve=q.nerveId?NERVES.find(n=>n.id===q.nerveId):undefined;
 const targets=q.task==='nerve'?nerveParts(atlas,nerve!,q.side):q.task==='target'?targetParts(atlas,nerve!,q.side).filter(p=>envelope.candidateIds.includes(p.id)):envelope.parts.filter(p=>p.system==='muscular'&&matchesMuscle(p,q.muscleKey!));
 if(!targets.length)return undefined;
 const view=q.task==='nerve'?/gluteal|sciatic|tibial/.test(nerve!.id)?'back':'front':modelMuscleView(q.muscleKey!);
 return {question:q,...envelope,targetIds:targets.map(p=>p.id),view:view as View};
}
export function modelStudyChoice(atlas:Atlas,q:ModelFinding,part:Part){
 if(q.task==='nerve')return NERVES.find(n=>nerveParts(atlas,n,q.side).some(p=>p.id===part.id))?.name??'Kas veya kemik';
 if(q.task==='target')return part.system==='muscular'?(targetParts(atlas,NERVES.find(n=>n.id===q.nerveId)!,q.side).some(p=>p.id===part.id)?'Seçili motor hedef kas':'Seçili motor hedefler dışında'):'Kas veya kemik';
 if(part.system!=='muscular')return 'Kas veya kemik';
 const key=MUSCLES.find(m=>matchesMuscle(part,m.key))?.key??NERVES.flatMap(n=>n.muscles).find(key=>muscleKeyMatches(part.name,key));
 return key?studyMuscleName(key):'Kas veya kemik';
}

import {MUSCLES} from './education-data';
import {NERVES} from './innervation';
type Muscle=typeof MUSCLES[number];
type Kind='name'|'nerve'|'origin'|'insertion'|'action';
const dot=(text:string)=>/[.!?]$/.test(text)?text:text+'.';
const list=(names:string[])=>names.length>4?names.slice(0,4).join(', ')+' ve diğerleri':names.join(', ');
/** Every sentence is composed from the muscle and nerve cards; nothing is added here. */
export function sameNerveText(m:Muscle){
 return NERVES.filter(n=>!n.indirect&&n.muscles.includes(m.key)).flatMap(n=>{const others=MUSCLES.filter(x=>x.key!==m.key&&n.muscles.includes(x.key)).map(x=>x.name);return others.length?[`${n.name} ile ilişkili diğer kaslar: ${list(others)}.`]:[];}).join(' ');
}
export function muscleExplanation(m:Muscle,kind:Kind,answer:string){
 if(kind==='name')return `Origo: ${dot(m.origin)} Insertio: ${dot(m.insertion)} Görevi: ${dot(m.action)}`;
 if(kind==='origin')return `Kasın diğer ucu (insertio): ${dot(m.insertion)} İki uç arasındaki çekişin görevi: ${dot(m.action)}`;
 if(kind==='insertion')return `Kasın diğer ucu (origo): ${dot(m.origin)} İki uç arasındaki çekişin görevi: ${dot(m.action)}`;
 if(kind==='action')return `Hareketi tutunma yerlerinden çıkarabilirsin. Origo: ${dot(m.origin)} Insertio: ${dot(m.insertion)}${answer===m.action?'':' Ayrıntılı görevi: '+dot(m.action)}`;
 const detail=m.nerve.split(' · ').slice(1).join(' · '),same=sameNerveText(m);
 return [detail&&`${m.name}: ${dot(detail)}`,same,`Bu sinirle çalışan kasın görevi: ${dot(m.action)}`].filter(Boolean).join(' ');
}
/** Names the muscle each wrong option really belongs to; `owners` lists the muscles behind every option. */
export function muscleRationales(m:Muscle,kind:Kind,answer:string,options:readonly string[],ownersOf:ReadonlyMap<string,readonly Muscle[]>){
 return Object.fromEntries(options.filter(o=>o!==answer).flatMap(option=>{
  const owners=(ownersOf.get(option)??[]).filter(x=>x.key!==m.key);
  if(!owners.length)return [];
  if(kind==='name')return [[option,`Seçtiğin ${option} kasının görevi: ${dot(owners[0].action)}`]];
  return [[option,owners.length===1?`Bu seçenek ${owners[0].name} için doğrudur.`:`Bu seçenek şu kaslar için doğrudur: ${list(owners.map(x=>x.name))}.`]];
 }));
}

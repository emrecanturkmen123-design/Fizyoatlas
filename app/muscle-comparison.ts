import type {Atlas} from './anatomy';
import {MUSCLES,elementsFor,muscleFor} from './education-data';
import {MUSCLE_GROUPS} from './attachments';
import {muscleRegion} from './study-map';
import {onSide} from './innervation';
import {localStudyBones} from './model-study';
import type {SelectionMember} from './selection-palette';
export const MUSCLE_COMPARISON_ITEMS=[
 ...Object.entries(MUSCLE_GROUPS).map(([key,g])=>({key:'muscle:'+key,name:g.name,keys:g.keys})),
 ...MUSCLES.map(m=>({key:'muscle:'+m.key,name:m.name,keys:[m.key]})),
];
export const MUSCLE_COMPARISON_PAIRS=[
 {id:'thigh-groups',label:'Quadriceps / Hamstring',left:'quadriceps',right:'hamstrings'},
 {id:'calf',label:'Gastrocnemius / Soleus',left:'gastrocnemius',right:'soleus'},
 {id:'elbow-flexors',label:'Biceps / Brachialis',left:'biceps brachii',right:'brachialis'},
 {id:'shoulder-abductors',label:'Supraspinatus / Deltoid',left:'supraspinatus',right:'deltoid'},
 {id:'gluteal',label:'Gluteus medius / Minimus',left:'gluteus medius',right:'gluteus minimus'},
 {id:'tibial',label:'Tibialis anterior / Posterior',left:'tibialis anterior',right:'tibialis posterior'},
];
export function muscleComparisonItem(key:string){return MUSCLE_COMPARISON_ITEMS.find(item=>item.key===key);}
export function suggestedMuscleComparison(key:string){
 const plain=key.replace(/^muscle:/,''),pair=MUSCLE_COMPARISON_PAIRS.find(p=>p.left===plain||p.right===plain);
 if(pair)return 'muscle:'+(pair.left===plain?pair.right:pair.left);
 const item=muscleComparisonItem(key),region=muscleRegion(item?.keys[0]??plain);
 return MUSCLE_COMPARISON_ITEMS.find(x=>x.key!==key&&muscleRegion(x.keys[0])===region)?.key??'muscle:quadriceps';
}
export function muscleComparisonSelection(atlas:Atlas,key:string,side:'right'|'left'){
 const item=muscleComparisonItem(key),selected=elementsFor(atlas,item?.keys??[]).filter(id=>onSide(atlas.parts.find(p=>p.id===id)!.name,side));
 return {selected,context:localStudyBones(atlas,atlas.parts.filter(p=>selected.includes(p.id)),side).map(p=>p.id)};
}
/** Each side keeps its own hue; the muscles of a group are shades of it. */
export const COMPARISON_COLORS=[['#a3204a','#cf5f85','#84183c','#e190ac'],['#1a7f93','#4ea9bb','#136474','#8ac8d3']] as const;
export function muscleComparisonPalette(atlas:Atlas,left:readonly string[],right:readonly string[]){
 return [left,right].map((ids,index)=>{
  const members=new Map<string,SelectionMember>();
  for(const p of atlas.parts){
   if(p.system!=='muscular'||!ids.includes(p.id))continue;
   const muscle=muscleFor(p.name),key=muscle?.key??p.conceptId;
   const member=members.get(key)??{key,name:muscle?.name??p.name.replace(/^(left|right)\s+/i,''),color:'',ids:[]};
   member.ids.push(p.id);members.set(key,member);
  }
  const shades=COMPARISON_COLORS[index];
  return [...members.values()].sort((a,b)=>a.key.localeCompare(b.key)).map((m,i)=>({...m,color:shades[i%shades.length]}));
 }) as [SelectionMember[],SelectionMember[]];
}
/** Degrees from which a pair is seen best on the right side of the body; the left side mirrors it. */
const HOME:Record<string,number>={
 'muscle:quadriceps|muscle:hamstrings':80,'muscle:gastrocnemius|muscle:soleus':180,'muscle:biceps brachii|muscle:brachialis':25,
 'muscle:supraspinatus|muscle:deltoid':145,'muscle:gluteus medius|muscle:gluteus minimus':105,'muscle:tibialis anterior|muscle:tibialis posterior':40,
 'quadriceps tendon|patellar ligament':25,'calcaneal tendon|calcaneal tendon':145,'biceps long head tendon|biceps distal tendon':15,
 'infraspinatus tendon|subscapularis tendon insertion surface':95,'supraspinatus tendon insertion surface|teres minor tendon insertion surface':165,
};
export function comparisonHome(atlas:Atlas,left:string,right:string,a:{selected:string[];context:string[]},b:{selected:string[];context:string[]},side:'right'|'left'){
 const known=HOME[left+'|'+right]??HOME[right+'|'+left];
 if(known!==undefined)return side==='right'||known===180?known:-known;
 // Look from the side on which the structures lie on their bones.
 const middle=(ids:string[],bones:boolean)=>{const parts=atlas.parts.filter(p=>ids.includes(p.id)&&(!bones||p.system==='skeletal'));return [0,2].map(i=>parts.reduce((sum,p)=>sum+p.bounds[0][i]+p.bounds[1][i],0)/(2*(parts.length||1)));};
 const bones=[...a.context,...b.context],own=middle([...a.selected,...b.selected],false),base=middle(bones,true);
 if(!atlas.parts.some(p=>p.system==='skeletal'&&bones.includes(p.id)))return 0;
 const x=own[0]-base[0],z=own[1]-base[1];
 return Math.hypot(x,z)<.004?0:Math.round(Math.atan2(-x,z)*180/Math.PI);
}
export function muscleComparisonFacts(key:string,field:'action'|'nerve'|'origin'|'insertion'){
 const item=muscleComparisonItem(key);
 return MUSCLES.filter(m=>item?.keys.includes(m.key)).map(m=>({key:m.key,name:m.name,text:m[field],source:m.source,additionalSource:'additionalSource'in m?m.additionalSource:undefined}));
}

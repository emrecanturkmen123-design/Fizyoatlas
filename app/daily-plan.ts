import {QUESTION_IDS,questionDefinition,type LearningData} from './learning-data';
import {questionTopic} from './study-topics';
import {reviewSchedule} from './learning-review';

export const DAILY_COUNT=10;
const DAILY_KEY='fizyo-atlas-daily-v1';
export interface DailyPlan {date:string;ids:string[]}
export interface DailyStatus {due:number;done:number;total:number;started:boolean;complete:boolean}

export function localDay(now=Date.now()){const d=new Date(now);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
const startOfDay=(now:number)=>new Date(now).setHours(0,0,0,0);
// FNV-1a: a stable order for the day without touching Math.random.
function rank(text:string){let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);h^=h>>>15;h=Math.imul(h,2246822519);return (h^h>>>13)>>>0;}

/** Due reviews first, then unseen questions spread over topics, then the oldest answers.
 *  `usable` may be costly (3D scenes), so it only runs for questions about to be chosen. */
export function buildDailyPlan(data:LearningData,usable:(id:string)=>boolean,now=Date.now()):DailyPlan{
 const date=localDay(now),schedule=reviewSchedule(data,now),seen=new Set(data.answers.map(a=>a.questionId)),ids:string[]=[];
 const add=(id:string)=>{const ok=ids.length<DAILY_COUNT&&!ids.includes(id)&&usable(id);if(ok)ids.push(id);return ok;};
 for(const r of schedule)if(r.due)add(r.questionId);
 const groups=new Map<string,string[]>();
 for(const id of QUESTION_IDS){const q=seen.has(id)?undefined:questionDefinition(id);if(q){const topic=questionTopic(q.kind);const list=groups.get(topic);if(list)list.push(id);else groups.set(topic,[id]);}}
 const order=(a:string,b:string)=>rank(date+a)-rank(date+b),queues=[...groups].sort(([a],[b])=>order(a,b)).map(([,list])=>list.sort(order));
 while(ids.length<DAILY_COUNT&&queues.some(q=>q.length))for(const queue of queues)while(ids.length<DAILY_COUNT&&queue.length&&!add(queue.shift()!));
 for(const r of schedule)add(r.questionId);
 return {date,ids};
}
export function dailyStatus(plan:DailyPlan|undefined,data:LearningData,now=Date.now()):DailyStatus{
 const today=plan?.date===localDay(now)?plan:undefined,from=startOfDay(now);
 const answered=new Set((data.history??[]).filter(h=>h.answeredAt>=from).map(h=>h.questionId));
 const done=today?today.ids.filter(id=>answered.has(id)).length:0,total=today?.ids.length??DAILY_COUNT;
 return {due:Math.min(DAILY_COUNT,reviewSchedule(data,now).filter(r=>r.due).length),done,total,started:done>0,complete:!!today&&done===total};
}
export function parseDailyPlan(raw:string|null,now=Date.now()):DailyPlan|undefined{
 try{const value=JSON.parse(raw??'null');return value?.date===localDay(now)&&Array.isArray(value.ids)&&value.ids.length>0&&value.ids.length<=DAILY_COUNT&&value.ids.every((id:unknown)=>typeof id==='string')?{date:value.date,ids:[...new Set<string>(value.ids)]}:undefined;}catch{return;}
}
export function loadDailyPlan(){try{return parseDailyPlan(localStorage.getItem(DAILY_KEY));}catch{return;}}
export function saveDailyPlan(plan:DailyPlan){try{localStorage.setItem(DAILY_KEY,JSON.stringify(plan));}catch{/* The plan still works for this visit. */}}
export function dailyLabel(s:DailyStatus){
 if(s.complete)return 'Bugünkü çalışma tamam · sonuçları gör';
 if(s.started)return `${s.done} / ${s.total} çözüldü · kaldığın yerden devam et`;
 return s.due?`${s.due} tekrar${s.due<DAILY_COUNT?` · ${DAILY_COUNT-s.due} yeni soru`:''}`:'Farklı konulardan karışık sorular';
}

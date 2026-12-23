import {findingScene} from './model-finding';
import type {Atlas} from './anatomy';
import {nearbyDistractors} from './quiz-distractors';
import {MUSCLES,muscleKeyMatches} from './education-data';
import {onSide} from './innervation';
import {questionDefinition} from './learning-data';
import {questionIndex} from './question-index';
import {type Region} from './case-schema';
import {TOPICS,questionTopic,type Topic} from './study-topics';
export {TOPICS,type Topic} from './study-topics';
/** `exam` is the timed test: feedback at the end, one minute per question. */
export interface QuizConfig {topic:Topic;region:Region|'all';count:10|20|40;feedback:'each'|'end';findingGroup?:FindingGroup|'all';exam?:true}
export const EXAM_SECONDS_PER_QUESTION=60;
export const DEFAULT_QUIZ:QuizConfig={topic:'all',region:'all',count:20,feedback:'each'};
export type QuizQuestion={findingId?:string;findingGroup?:FindingGroup;id:string;prompt:string;answer:string;choices:string[];elements:string[];explanation:string;rationales?:Record<string,string>;source:string;topic:Exclude<Topic,'all'>;region:Region};
export {muscleRegion} from './study-map';
import {muscleRegion} from './study-map';
import type {FindingGroup} from './model-study';
function randomFor(seed:number){let value=seed>>>0||1;return()=>{value^=value<<13;value^=value>>>17;value^=value<<5;return (value>>>0)/4294967296;};}
function shuffle<T>(values:T[],random:()=>number){const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
// Four nearest candidates keep the options hard while still varying between sessions.
// When the answer would stand out as the longest text, a slightly wider pool usually
// supplies one option at least as long, so length alone does not give it away.
function wrongOptions(id:string,answer:string,options:string[],random:()=>number){
 const near=nearbyDistractors(id,answer,options),pool=near&&near.length>=3?near:options.filter(x=>x!==answer),picked=shuffle(near&&near.length>=3?pool.slice(0,4):pool,random).slice(0,3);
 if(picked.some(x=>x.length>=answer.length)||random()>=.75)return picked;
 const longer=pool.slice(0,9).find(x=>!picked.includes(x)&&x.length>=answer.length);
 return longer?[...picked.slice(0,2),longer]:picked;
}
const nameKeys=new Map(MUSCLES.map(m=>[m.key+'-name',m.key]));
const muscleParts=(atlas:Atlas,key:string,side:'right'|'left')=>atlas.parts.filter(p=>p.system==='muscular'&&onSide(p.name,side)&&muscleKeyMatches(p.name,key)).map(p=>p.id);
export function reviewQuestions(atlas:Atlas,ids:string[],seed=42,side:'right'|'left'='right'){const random=randomFor(seed);return [...new Set(ids)].flatMap((id):QuizQuestion[]=>{const q=questionDefinition(id);if(!q||q.kind==='card')return[];const finding=q.kind==='locate'?findingScene(atlas,id):undefined;if(q.kind==='locate'&&!finding)return[];const elements=finding?finding.candidateIds:'reference'in q||q.kind==='clinical'||q.kind==='tendon'?[]:muscleParts(atlas,q.m.key,side);if(q.kind==='name'&&!elements.length&&!('reference'in q))return[];const topic=questionTopic(q.kind);return [{id,findingId:finding?id:undefined,findingGroup:q.kind==='locate'?q.group:undefined,prompt:q.prompt,answer:q.answer,choices:shuffle([q.answer,...wrongOptions(id,q.answer,q.options,random)],random),elements,explanation:q.explanation,rationales:'rationales'in q?q.rationales:undefined,source:q.source,topic,region:('region'in q&&q.region?q.region:muscleRegion(q.m.key)) as Region}];});}
/** The questions that fit the settings, without preparing their options. Like `reviewQuestions`, it leaves
 * out what the model cannot show: a finding without a scene and a muscle to name without a part. */
export function quizPool(atlas:Atlas,config:Pick<QuizConfig,'topic'|'region'|'findingGroup'>=DEFAULT_QUIZ){return questionIndex().filter(q=>{
 if(config.topic!=='all'&&q.topic!==config.topic||config.region!=='all'&&q.region!==config.region)return false;
 if(q.topic==='locate'){const scene=findingScene(atlas,q.id);return !!scene&&(config.topic!=='locate'||!config.findingGroup||config.findingGroup==='all'||scene.question.group===config.findingGroup);}
 const muscle=nameKeys.get(q.id);return !muscle||muscleParts(atlas,muscle,'right').length>0;
});}
export function makeQuiz(atlas:Atlas,seed:number,config:QuizConfig=DEFAULT_QUIZ){const random=randomFor(seed),pool=quizPool(atlas,config);let ids:string[]=[];
 if(config.topic==='all'){const groups=(Object.keys(TOPICS) as Topic[]).filter(t=>t!=='all').map(t=>shuffle(pool.filter(q=>q.topic===t).map(q=>q.id),random));while(ids.length<config.count&&groups.some(g=>g.length))for(const group of groups){const id=group.pop();if(id&&ids.length<config.count)ids.push(id);}}else ids=shuffle(pool.map(q=>q.id),random).slice(0,config.count);
 return reviewQuestions(atlas,shuffle(ids,random),seed+1);
}
export interface QuizState {index:number;answers:(string|null)[]}
export function answerQuiz(state:QuizState,answer:string):QuizState{if(state.index>=state.answers.length||state.answers[state.index]!==null)return state;return {...state,answers:state.answers.map((a,i)=>i===state.index?answer:a)};}
export function quizScore(questions:QuizQuestion[],state:QuizState){return questions.filter((q,i)=>state.answers[i]===q.answer).length;}
export function quizBreakdown(questions:QuizQuestion[],state:QuizState){return Object.entries(TOPICS).filter(([k])=>k!=='all').map(([topic,label])=>({topic,label,total:questions.filter(q=>q.topic===topic).length,correct:questions.filter((q,i)=>q.topic===topic&&q.answer===state.answers[i]).length})).filter(x=>x.total);}

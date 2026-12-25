import {CASES_KEY,LEARNING_KEY,QUIZ_DRAFT_PREFIX} from './study-storage-keys';
import {parseLearning,type LearningData} from './learning-data';
import {parseCaseProgress,type CaseProgress} from './case-progress';
import {parseQuizSession,type QuizSession} from './quiz-session';

/** Remembers which guest records were already added (or refused), so the offer returns only for new ones. */
const DONE_KEY='fizyo-atlas-guest-import-v1';
export interface GuestRecords {learning:LearningData|null;cases:CaseProgress[];quizzes:QuizSession[];mark:string}
function parse<T>(raw:string|null,read:(value:unknown)=>T){try{return raw?read(JSON.parse(raw)):null;}catch{return null;}}

/** What a guest left in this browser and has not been asked about; null when there is nothing to offer. */
export function guestRecords():GuestRecords|null{
 try{
  const keys=[LEARNING_KEY,CASES_KEY,...Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)!).filter(k=>k.startsWith(QUIZ_DRAFT_PREFIX)).sort()];
  const raw=keys.map(k=>localStorage.getItem(k));
  let hash=2166136261;for(const c of JSON.stringify([keys,raw]))hash=Math.imul(hash^c.charCodeAt(0),16777619);
  const mark=(hash>>>0).toString(36);if(localStorage.getItem(DONE_KEY)===mark)return null;
  const learning=parse(raw[0],parseLearning),cases=(parse(raw[1],v=>Array.isArray(v)?v:[])??[]).map(parseCaseProgress).filter(p=>!!p);
  const quizzes=raw.slice(2).map(r=>parse(r,parseQuizSession)).filter(q=>!!q);
  const used=!!learning&&(learning.favorites.length||learning.answers.length||learning.history?.length);
  return used||cases.length||quizzes.length?{learning:used?learning:null,cases,quizzes,mark}:null;
 }catch{return null;}
}
export function settleGuestRecords(records:GuestRecords){try{localStorage.setItem(DONE_KEY,records.mark);}catch{}}
export function forgetGuestImport(){try{localStorage.removeItem(DONE_KEY);}catch{}}

/** Copies the records to the account; the browser copy stays. A record the account already has is not replaced.
 *  Safe to repeat after a failure. Returns how many cases and tests kept the account's version. */
export async function importGuestRecords({learning,cases,quizzes}:GuestRecords){
 let kept=0;
 const put=async(path:string,body:unknown)=>{
  const r=await fetch(path,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(r.status===409){kept++;return;}
  if(!r.ok)throw Error(r.status===401?'Oturum sona erdi. Yeniden giriş yapıp tekrar dene.':'Kayıtların tümü eklenemedi. Bu tarayıcıdaki kayıtların duruyor; yeniden deneyebilirsin.');
 };
 if(learning)await put('/api/learning/import',{favorites:learning.favorites,answers:learning.answers,history:learning.history});
 for(const p of cases)await put('/api/cases',{...p,revision:0});
 for(const q of quizzes)await put('/api/quiz-sessions',{...q,revision:0});
 return kept;
}

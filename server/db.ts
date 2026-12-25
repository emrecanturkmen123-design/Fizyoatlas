import type {LearningData} from '../app/learning-data';
export interface Statement {bind(...values:unknown[]):Statement;all<T>():Promise<{results:T[]}>;run():Promise<unknown>}
export interface Database {prepare(sql:string):Statement;batch(statements:Statement[]):Promise<unknown[]>}
export async function resetLearning(db:Database,user:string){
 await db.batch([
  db.prepare('DELETE FROM learning_answers WHERE user_id = ?').bind(user),
  db.prepare('DELETE FROM learning_attempts WHERE user_id = ?').bind(user),
  db.prepare('DELETE FROM quiz_sessions WHERE user_id = ?').bind(user),
 ]);
 return learningSnapshot(db,user);
}
/** Adds the records a guest kept in the browser. Running it again changes nothing; newer account answers stay. */
export async function importLearning(db:Database,user:string,{favorites,answers,history}:LearningData){
 const now=Date.now(),attempts=(history??[]).filter(h=>/^[a-zA-Z0-9_-]{8,80}$/.test(h.attemptId)).map(h=>({...h,answeredAt:Math.min(Math.trunc(h.answeredAt),now)}));
 // An answer without a dated attempt is older than the kept history, so it may never replace an account answer.
 const latest=new Map(answers.map(a=>[a.questionId,[a.questionId,a.correct?1:0,1]]));
 for(const h of attempts.sort((a,b)=>a.answeredAt-b.answeredAt))latest.set(h.questionId,[h.questionId,h.correct?1:0,h.answeredAt]);
 await db.batch([
  db.prepare('INSERT INTO learning_favorites (user_id, muscle_key) SELECT ?, value FROM json_each(?) WHERE true ON CONFLICT(user_id, muscle_key) DO NOTHING').bind(user,JSON.stringify(favorites)),
  db.prepare("INSERT INTO learning_attempts (user_id, attempt_id, question_id, correct, answered_at) SELECT ?, json_extract(value,'$[0]'), json_extract(value,'$[1]'), json_extract(value,'$[2]'), json_extract(value,'$[3]') FROM json_each(?) WHERE true ON CONFLICT(user_id, attempt_id) DO NOTHING").bind(user,JSON.stringify(attempts.map(h=>[h.attemptId,h.questionId,h.correct?1:0,h.answeredAt]))),
  db.prepare("INSERT INTO learning_answers (user_id, question_id, correct, updated_at) SELECT ?, json_extract(value,'$[0]'), json_extract(value,'$[1]'), json_extract(value,'$[2]') FROM json_each(?) WHERE true ON CONFLICT(user_id, question_id) DO UPDATE SET correct = excluded.correct, updated_at = excluded.updated_at WHERE excluded.updated_at > learning_answers.updated_at").bind(user,JSON.stringify([...latest.values()])),
 ]);
}
/** Every table that holds a student's records. scripts/validate-account-data.mjs compares this list with db/schema.ts. */
export const ACCOUNT_TABLES=['learning_favorites','learning_answers','learning_attempts','quiz_sessions','study_notebook','case_progress','course_progress'] as const;
export async function exportAccount(db:Database,user:string,sessions:boolean){
 const open=sessions?(await db.prepare('SELECT created_at, expires_at FROM auth_sessions WHERE user_id = ?').bind(user).all<{created_at:number;expires_at:number}>()).results:null;
 const tables=await Promise.all(ACCOUNT_TABLES.map(async table=>{
  const rows=await db.prepare(`SELECT * FROM ${table} WHERE user_id = ?`).bind(user).all<Record<string,unknown>>();
  // A damaged payload is still the student's: hand it over as stored.
  return [table,rows.results.map(({user_id:_,...row})=>{if(typeof row.payload==='string')try{row.payload=JSON.parse(row.payload);}catch{}return row;})] as const;
 }));
 return {format:'fizyo-atlas-account',version:1,exportedAt:new Date().toISOString(),...(open?{account:user,sessions:open}:{}),records:Object.fromEntries(tables)};
}
/** `sessions` also signs the account out on every device; Google sign-in is the only one that keeps sessions here. */
export async function deleteAccount(db:Database,user:string,sessions:boolean){
 await db.batch([...ACCOUNT_TABLES,...(sessions?['auth_sessions']:[])].map(table=>db.prepare(`DELETE FROM ${table} WHERE user_id = ?`).bind(user)));
}
export async function learningSnapshot(db:Database,user:string){
 const [favorites,answers,history]=await Promise.all([
 db.prepare('SELECT muscle_key FROM learning_favorites WHERE user_id = ? ORDER BY muscle_key').bind(user).all<{muscle_key:string}>(),
 db.prepare('SELECT question_id, correct FROM learning_answers WHERE user_id = ? ORDER BY updated_at DESC, question_id').bind(user).all<{question_id:string;correct:number}>(),
 db.prepare('SELECT attempt_id, question_id, correct, answered_at FROM learning_attempts WHERE user_id = ? ORDER BY answered_at DESC, attempt_id DESC LIMIT 1000').bind(user).all<{attempt_id:string;question_id:string;correct:number;answered_at:number}>()
 ]);return {authenticated:true,favorites:favorites.results.map(x=>x.muscle_key),answers:answers.results.map(x=>({questionId:x.question_id,correct:x.correct===1})),history:history.results.map(x=>({attemptId:x.attempt_id,questionId:x.question_id,correct:x.correct===1,answeredAt:x.answered_at}))};
}

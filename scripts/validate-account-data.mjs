import assert from 'node:assert/strict';import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';
import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import worker from '../server/worker.ts';import {ACCOUNT_TABLES} from '../server/db.ts';import LearningPanel from '../app/learning-panel.tsx';
const sqlite=new DatabaseSync(':memory:');for(const f of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sqlite.exec(fs.readFileSync('drizzle/'+f,'utf8'));
let failAt=-1;
const DB={prepare(sql){const s=sqlite.prepare(sql);let args=[];return {bind(...v){args=v;return this;},async all(){return {results:s.all(...args)};},async run(){return s.run(...args);}};},async batch(list){sqlite.exec('BEGIN');try{for(const [i,s] of list.entries()){if(i===failAt)throw Error('storage failure');await s.run();}sqlite.exec('COMMIT');return [];}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
const call=(path,{user='a',body,origin='https://atlas.test',env={DB},site}={})=>worker.fetch(new Request('https://atlas.test'+path,{method:body===undefined?'GET':'PUT',headers:{Origin:origin,'Content-Type':'application/json',...(site?{'Sec-Fetch-Site':site}:{}),...(user?{'oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@test.dev'}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);
// No table with a user_id may be missing from export and deletion. Sign-ins (auth_sessions): validate-google-auth.mjs.
const owned=sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t=>t.name).filter(t=>t!=='auth_sessions'&&sqlite.prepare(`PRAGMA table_info(${t})`).all().some(c=>c.name==='user_id'));
assert.deepEqual([...ACCOUNT_TABLES].sort(),owned.sort());
for(const u of ['a','b']){
 sqlite.prepare('INSERT INTO learning_favorites VALUES (?,?)').run(u,'deltoid');sqlite.prepare('INSERT INTO learning_answers VALUES (?,?,1,5)').run(u,'q-'+u);sqlite.prepare('INSERT INTO learning_attempts VALUES (?,?,?,1,5)').run(u,'try-'+u,'q-'+u);
 for(const [t,c] of [['quiz_sessions','session_key'],['course_progress','course_id'],['study_notebook','entry_id']])sqlite.prepare(`INSERT INTO ${t} (user_id,${c},payload,updated_at,revision) VALUES (?,?,?,1,1)`).run(u,'r-'+u,JSON.stringify({note:'only-'+u}));
 sqlite.prepare('INSERT INTO case_progress (user_id,case_id,mode,payload,updated_at,revision) VALUES (?,?,?,?,1,1)').run(u,'c-'+u,'learn','damaged-'+u);
}
const count=u=>ACCOUNT_TABLES.map(t=>sqlite.prepare(`SELECT COUNT(*) n FROM ${t} WHERE user_id = ?`).get(u).n);
// Export
assert.equal((await call('/api/account/export',{user:''})).status,401);assert.equal((await call('/api/account/export',{env:{DB,AUTH_PROVIDER:'cloudflare'}})).status,401,'forged identity headers on Cloudflare');
const out=await call('/api/account/export?user=b'),text=await out.clone().text(),data=await out.json();assert.equal(out.status,200);assert.equal(out.headers.get('Cache-Control'),'private, no-store');
assert.deepEqual(Object.keys(data.records).sort(),owned);for(const t of owned)assert.equal(data.records[t].length,1,t);assert.deepEqual(data.records.study_notebook[0].payload,{note:'only-a'});assert.equal(data.records.case_progress[0].payload,'damaged-a');assert(!/only-b|damaged-b|q-b|user_id/.test(text));
// Delete: sign-in, origin, confirmation, all or nothing, own rows only.
const del=o=>call('/api/account/delete',{body:{confirm:true},...o});
assert.equal((await del({user:''})).status,401);assert.equal((await del({env:{DB,AUTH_PROVIDER:'cloudflare'}})).status,401);assert.equal((await del({origin:'https://bad.test'})).status,403);assert.equal((await del({site:'cross-site'})).status,403);
for(const body of [{},{confirm:false},{confirm:'true'}])assert.equal((await del({body})).status,400);assert.equal((await call('/api/account/delete')).status,405);
const log=console.error;console.error=()=>{};failAt=3;assert.equal((await del()).status,503);failAt=-1;console.error=log;assert(count('a').every(n=>n===1),'failed deletion changes nothing');
const done=await del({body:{confirm:true,userId:'b',user:'b'}});assert.equal(done.status,200);assert.deepEqual(await done.json(),{deleted:true});assert(count('a').every(n=>n===0));assert(count('b').every(n=>n===1),'other account unaffected');assert.equal((await del()).status,200,'repeatable');
// Guests see no account controls.
const panel=authenticated=>render(React.createElement(LearningPanel,{learning:{data:{authenticated,favorites:[],answers:[],history:[]},loading:false,pending:false,error:'',canWork:true,retryPending:false,retry(){},refresh(){},reset(){}},onMuscle(){},onReview(){},onClose(){}}));
assert(!panel(false).includes('Verilerimi sil')&&panel(false).includes('Çalışma yedeği'));assert(panel(true).includes('Verilerimi sil')&&panel(true).includes('Verilerimi indir'));
sqlite.close();console.log('PASS: export and deletion cover every account table, own rows only, sign-in/origin/confirmation enforced, atomic; hidden for guests.');

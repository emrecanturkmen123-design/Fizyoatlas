import assert from 'node:assert/strict';import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';
import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import worker from '../server/worker.ts';import {guestRecords,importGuestRecords,settleGuestRecords,forgetGuestImport} from '../app/guest-import.ts';
import {freshProgress} from '../app/case-progress.ts';import {CASE_JOURNEYS} from '../app/case-journeys.ts';import {questionDefinition} from '../app/learning-data.ts';
import {LEARNING_KEY,CASES_KEY,QUIZ_DRAFT_PREFIX} from '../app/study-storage-keys.ts';
const store=()=>{const m=new Map();return {get length(){return m.size;},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>void m.set(k,String(v)),removeItem:k=>void m.delete(k)};};
globalThis.localStorage=store();globalThis.sessionStorage=store();
const {default:LearningPanel}=await import('../app/learning-panel.tsx'),{default:NotebookPanel}=await import('../app/notebook-panel.tsx'),{apiGet}=await import('../app/session-probe.ts');
const sqlite=new DatabaseSync(':memory:');for(const f of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sqlite.exec(fs.readFileSync('drizzle/'+f,'utf8'));
const DB={prepare(sql){const s=sqlite.prepare(sql);let args=[];return {bind(...v){args=v;return this;},async all(){return {results:s.all(...args)};},async run(){return s.run(...args);}};},async batch(list){for(const s of list)await s.run();return [];}};
let refuse='',session={authenticated:false};const user='u1';
globalThis.fetch=async(url,init={})=>{if(url==='/api/session')return Response.json(session);if(refuse&&url.startsWith(refuse))return Response.json({},{status:503});return worker.fetch(new Request('https://atlas.test'+url,{...init,headers:{...init.headers,Origin:'https://atlas.test','oai-authenticated-user-id':user,'oai-authenticated-user-email':'u@test.dev'}}),{DB});};
// Nothing to offer: empty, damaged or only unusable records.
assert.equal(guestRecords(),null);localStorage.setItem(LEARNING_KEY,'{bozuk');localStorage.setItem(CASES_KEY,'{"a":1}');assert.equal(guestRecords(),null);
// A guest with every kind of record.
const Q='deltoid-nerve',def=questionDefinition(Q),wrong=def.options.find(o=>o!==def.answer),[c1,c2]=CASE_JOURNEYS;
const learning={authenticated:false,favorites:['deltoid'],answers:[{questionId:Q,correct:true}],history:[{attemptId:'guest-try-1',questionId:Q,correct:true,answeredAt:Date.now()-5000}]};
const quiz={version:1,key:'general',id:'session-0001',seed:1,config:{topic:'all',region:'all',count:10,feedback:'each'},ids:[Q],choices:[[def.answer,wrong]],answers:[null],records:['unanswered'],picks:[null],index:0,reviewing:false};
localStorage.setItem(LEARNING_KEY,JSON.stringify(learning));localStorage.setItem(CASES_KEY,JSON.stringify([{...freshProgress(c1.id,'learn'),revision:7},{...freshProgress(c2.id,'learn')}]));localStorage.setItem(QUIZ_DRAFT_PREFIX+'general',JSON.stringify(quiz));localStorage.setItem('baska-kayit','x');
const before=JSON.stringify([LEARNING_KEY,CASES_KEY,QUIZ_DRAFT_PREFIX+'general'].map(k=>localStorage.getItem(k)));
const records=guestRecords();assert.equal(records.cases.length,2);assert.equal(records.quizzes.length,1);
// The account already has one of the cases: that one stays as it is.
const own={...freshProgress(c1.id,'learn'),index:1,answers:c1.steps.map((_,i)=>i?null:0),revision:0};assert.equal((await fetch('/api/cases',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(own)})).status,200);
// A failure half-way loses nothing and can be repeated.
refuse='/api/quiz-sessions';await assert.rejects(importGuestRecords(records),/yeniden deneyebilirsin/);refuse='';assert(guestRecords(),'still offered');
assert.equal(await importGuestRecords(records),2,'account case and the case added in the first try');
const count=t=>sqlite.prepare(`SELECT COUNT(*) n FROM ${t} WHERE user_id = ?`).get(user).n;for(const [t,n] of [['learning_favorites',1],['learning_answers',1],['learning_attempts',1],['case_progress',2],['quiz_sessions',1]])assert.equal(count(t),n,t);
assert.equal(JSON.parse(sqlite.prepare('SELECT payload FROM case_progress WHERE case_id = ?').get(c1.id).payload).index,1,'account case kept');
assert.equal(JSON.stringify([LEARNING_KEY,CASES_KEY,QUIZ_DRAFT_PREFIX+'general'].map(k=>localStorage.getItem(k))),before,'browser copy untouched');
// Settled records are not offered again until the guest studies more, or the account is deleted.
settleGuestRecords(records);assert.equal(guestRecords(),null);localStorage.setItem(LEARNING_KEY,JSON.stringify({...learning,favorites:[]}));assert(guestRecords());
settleGuestRecords(guestRecords());forgetGuestImport();assert(guestRecords());
// What is on the page: nothing about signing in until the server reports it.
const panel=(authenticated,favoritesOnly=false)=>render(React.createElement(LearningPanel,{learning:{data:{authenticated,favorites:[],answers:[],history:[]},loading:false,pending:false,error:'',canWork:true,retryPending:false,retry(){},refresh(){},reset(){}},favoritesOnly,onMuscle(){},onReview(){},onClose(){}}));
const book=()=>render(React.createElement(NotebookPanel,{book:{entries:[],authenticated:false,loading:false,pending:false,error:'',conflict:null},draft:null,onDraft(){},onClose(){}}));
await apiGet('/api/learning');for(const html of [panel(false),book()])assert(!/giriş yap|\/auth\/login|signin-with/i.test(html),'hidden without keys');assert(!panel(true).includes('Çıkış yap'));
session={authenticated:true,login:'google'};await (await import('../app/session-probe.ts')).apiGet('/api/learning').catch(()=>{});
await new Promise(r=>setTimeout(r,0));
const now=Date.now;Date.now=()=>now()+20000;await apiGet('/api/learning');Date.now=now;
assert.match(panel(false),/return_to=%2F%23calismalarim[^>]*>.*Google ile giriş yap/);assert(book().includes('Google ile giriş yap'));assert(!panel(false).includes('Çıkış yap'));
const signedIn=panel(true);assert(signedIn.includes('Çıkış yap')&&signedIn.includes('Hesabıma ekle')&&signedIn.includes('1 soru yanıtı')&&!signedIn.includes('Google ile giriş yap'));assert(!panel(true,true).includes('Hesabıma ekle'));
sqlite.close();console.log('PASS: guest records are added to the account only on request, never replace account records, survive failures and stay in the browser; sign-in links appear only when the server reports a working sign-in.');

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MEASUREMENT_QUESTIONS,MEASUREMENT_QUESTION_IDS} from '../app/measurement-questions.ts';
import {GONIOMETRY} from '../app/goniometry-data.ts';
import {MUSCLES} from '../app/education-data.ts';
import {MUSCLE_TESTS} from '../app/muscle-testing-data.ts';
import {FLASHCARDS,CARD_KNOWN,CARD_UNKNOWN} from '../app/flashcards.ts';
import {createElement} from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import FlashcardDeck from '../app/flashcard-deck.tsx';import {parseWorkspaceRoute,workspaceHash} from '../app/workspace-route.ts';
import {QUESTION_IDS,questionDefinition,parseLearning} from '../app/learning-data.ts';
import {reviewQuestions,makeQuiz,quizPool,DEFAULT_QUIZ} from '../app/quiz-data.ts';
import {reviewSchedule,learningTopics} from '../app/learning-review.ts';
import {buildDailyPlan,dailyStatus} from '../app/daily-plan.ts';
import {parseQuizSession} from '../app/quiz-session.ts';
import {TOPICS} from '../app/study-topics.ts';
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json')),day=86400000,now=new Date(2026,11,21,12).getTime();

// 1. Measurement questions: only the measurement files' own values.
const data=fs.readFileSync('app/goniometry-data.ts','utf8')+fs.readFileSync('app/muscle-testing-data.ts','utf8');
const names=new Set(MUSCLES.map(m=>m.name)),nameOf=k=>MUSCLES.find(m=>m.key===k).name;
const expectedValues=new Set(GONIOMETRY.map(m=>m.expected+'°'));
assert(MEASUREMENT_QUESTIONS.length>200,'measurement questions exist');
assert.equal(new Set(MEASUREMENT_QUESTION_IDS).size,MEASUREMENT_QUESTION_IDS.length);
for(const q of MEASUREMENT_QUESTIONS){
 assert.equal(new Set(q.options).size,4,q.id);assert.equal(q.options[0],q.answer,q.id);assert(q.source.startsWith('https://'),q.id);
 for(const o of q.options)assert(o.endsWith('°')?expectedValues.has(o):data.includes(o)||names.has(o)||['Oturarak','Sırtüstü','Yüzüstü','Yan yatarak','Ayakta'].includes(o),q.id+' option not from data: '+o);
 for(const o of q.options.slice(1))assert(q.rationales[o],q.id+' rationale for '+o);
 assert(QUESTION_IDS.includes(q.id),'in the question pool');const def=questionDefinition(q.id);assert.equal(def.kind,'measurement');assert.equal(def.answer,q.answer);
}
for(const m of GONIOMETRY){const q=MEASUREMENT_QUESTIONS.find(q=>q.id===`gonio:${m.id}:expected`);if(!q)continue;
 assert(!q.options.slice(1).includes(m.table+'°'),'another source\'s value for the same movement is never a wrong answer');
 for(const part of ['axis','fixed','moving']){const p=MEASUREMENT_QUESTIONS.find(q=>q.id===`gonio:${m.id}:${part}`);assert(p);for(const o of p.options.slice(1))assert(o!==m[part]&&!m.accept?.includes(o),p.id);}}
assert(!MEASUREMENT_QUESTION_IDS.includes('gonio:shoulder-internal:expected'),'disputed value stays out until reviewed');
for(const t of MUSCLE_TESTS){const p=MEASUREMENT_QUESTIONS.find(q=>q.id===`mmt:${t.id}:posture`);if(p)for(const o of p.options.slice(1))assert(!t.postures.some(x=>({sitting:'Oturarak',supine:'Sırtüstü',prone:'Yüzüstü',side:'Yan yatarak',standing:'Ayakta'})[x]===o),'accepted postures are never wrong');
 assert(!MEASUREMENT_QUESTION_IDS.includes(`mmt:${t.id}:resist`)||!t.general?.includes('resist'),'resistance written from general knowledge is not asked');
 const m=MEASUREMENT_QUESTIONS.find(q=>q.id===`mmt:${t.id}:muscle`);if(m)for(const o of m.options.slice(1))assert(!t.muscles.map(nameOf).includes(o),'a tested muscle is never a wrong answer');}
assert.equal(TOPICS.measurement,'Ölçüm ve kas testi');
const pool=reviewQuestions(atlas,quizPool(atlas,{...DEFAULT_QUIZ,topic:'measurement'}).map(q=>q.id));assert(pool.length>200&&pool.every(q=>q.topic==='measurement'&&q.elements.length===0));
for(const region of ['shoulder','elbow','hip','knee','ankle','spine'])assert(quizPool(atlas,{...DEFAULT_QUIZ,topic:'measurement',region}).length>=10,region);
const empty={favorites:[],answers:[],history:[],authenticated:false};
const plans=Array.from({length:6},(_,i)=>buildDailyPlan(empty,id=>reviewQuestions(atlas,[id]).length>0,now+i*day));
assert(plans.some(p=>p.ids.some(id=>id.startsWith('gonio:')||id.startsWith('mmt:'))),'measurement questions reach the daily test');

// 2. Timed exam: 40 questions, deadline kept, unanswered allowed only in a finished exam.
const exam=makeQuiz(atlas,7,{...DEFAULT_QUIZ,count:40,feedback:'end',exam:true});assert.equal(exam.length,40);assert.equal(new Set(exam.map(q=>q.id)).size,40);
const session=(over={})=>({version:1,key:'exam',id:'exam-session-1',seed:7,config:{...DEFAULT_QUIZ,count:40,feedback:'end',exam:true},ids:exam.map(q=>q.id),choices:exam.map(q=>q.choices),answers:exam.map(()=>null),records:exam.map(()=>'unanswered'),picks:exam.map(()=>null),index:0,reviewing:false,endsAt:now+40*60000,...over});
assert(parseQuizSession(session()),'exam session parses');assert.equal(parseQuizSession(session()).endsAt,now+40*60000);
assert.equal(parseQuizSession(session({endsAt:undefined})),null,'an exam needs its deadline');
assert.equal(parseQuizSession({...session(),config:{...DEFAULT_QUIZ,count:20},endsAt:now}),null,'only exams carry a deadline');
const finished=session({index:40,answers:exam.map((q,i)=>i<3?q.answer:null),records:exam.map((_,i)=>i<3?'saved':'unanswered')});
assert(parseQuizSession(finished),'a finished exam may leave questions empty');
assert.equal(parseQuizSession(session({index:5})),null,'empty questions are skipped only when the exam ends');
assert.equal(parseQuizSession({...finished,config:{...finished.config,exam:undefined,count:20},endsAt:undefined,ids:finished.ids.slice(0,20),choices:finished.choices.slice(0,20),answers:finished.answers.slice(0,20),records:finished.records.slice(0,20),picks:finished.picks.slice(0,20),index:20}),null,'ordinary tests still save every answer');
const panel=fs.readFileSync('app/quiz-panel.tsx','utf8');
assert(panel.includes("role=\"timer\"")&&panel.includes('Sınavı şimdi bitir')&&panel.includes('Zayıf konular'),'exam shows a timer, an early finish and weak topics');
assert(fs.readFileSync('app/practice-menu.tsx','utf8').includes("id:'exam',title:'Süreli sınav'"),'Kendini sına lists the exam');
assert(/QuizPanel exam=\{quizExam\}/.test(fs.readFileSync('app/page.tsx','utf8')),'page opens the panel as an exam');

// 3. Memory cards: same review plan, kept out of tests and question counts.
const decks={muscle:0,nerve:0,ligament:0};for(const c of FLASHCARDS){decks[c.deck]++;assert(c.fields.length&&c.fields.every(f=>f.text.trim()),c.id);assert(c.source.startsWith('https://'),c.id);const def=questionDefinition(c.id);assert.equal(def.kind,'card');assert.deepEqual(def.options,[CARD_KNOWN,CARD_UNKNOWN]);assert(!QUESTION_IDS.includes(c.id));}
assert(decks.muscle>=50&&decks.nerve>=20&&decks.ligament>=5,JSON.stringify(decks));
assert.deepEqual(FLASHCARDS.find(c=>c.id==='card:muscle:deltoid').fields.map(f=>f.label),['Origo','İnsertio','İnnervasyon','Aksiyon']);
assert.equal(reviewQuestions(atlas,['card:muscle:deltoid','deltoid-name']).length,1,'cards never become test questions');
const at=(questionId,correct,answeredAt,i=0)=>({questionId,correct,answeredAt,attemptId:questionId+answeredAt+i});
const history=[at('card:muscle:deltoid',true,now-2*day),at('card:muscle:deltoid',true,now-day),at('card:nerve:axillary',false,now-3600000),at('deltoid-name',false,now-day)];
const learning=parseLearning({...empty,answers:[{questionId:'card:muscle:deltoid',correct:true},{questionId:'card:nerve:axillary',correct:false},{questionId:'deltoid-name',correct:false}],history});
assert.equal(learning.answers.length,3,'card answers are kept in the same record');
const cards=reviewSchedule(learning,now,true),questions=reviewSchedule(learning,now);
assert.deepEqual(cards.map(r=>r.questionId).sort(),['card:muscle:deltoid','card:nerve:axillary']);assert.deepEqual(questions.map(r=>r.questionId),['deltoid-name']);
const deltoid=cards.find(r=>r.questionId==='card:muscle:deltoid');assert.equal(deltoid.streak,2);assert.equal(deltoid.days,3,'known twice: back in 3 days');assert.equal(deltoid.dueAt,now-day+3*day);
assert(cards.find(r=>r.questionId==='card:nerve:axillary').due,'unknown: due at once');
assert.equal(dailyStatus(undefined,learning,now).due,1,'card reviews do not inflate the daily test');
assert(!buildDailyPlan(learning,id=>reviewQuestions(atlas,[id]).length>0,now).ids.some(id=>id.startsWith('card:')),'cards never enter the daily test');
assert(learningTopics(learning,now).every(t=>!t.suggestions.some(id=>id.startsWith('card:'))));
// Bilgi kartları lives in Kendini sına only; Öğren no longer mentions it, and the old addresses still open it.
const page=fs.readFileSync('app/page.tsx','utf8');
assert(page.includes("panel==='flashcards'")&&page.includes('<FlashcardDeck learning={learning}/>'),'Kendini sına opens the cards');
assert(!/flashcards|kartlar/i.test(fs.readFileSync('app/course-catalog.tsx','utf8')),'Öğren has no note about the cards');
assert(fs.readFileSync('app/practice-menu.tsx','utf8').includes("onOpen('flashcards')"),'the Kendini sına menu opens the cards');
for(const hash of ['#bilgi-kartlari','#ezber-kartlari','#flashcards-title'])assert.equal(parseWorkspaceRoute(hash).lesson,'flashcards',hash);
assert.equal(workspaceHash({lesson:'flashcards'}),'#bilgi-kartlari');
const decksHtml=renderToStaticMarkup(createElement(FlashcardDeck,{learning:{data:learning,loading:false,pending:false,error:'',canWork:true}}));
for(const text of ['Bilgi kartları',decks.muscle+' kart',decks.nerve+' kart',decks.ligament+' kart','1, 3, 7, 14 ve 30 gün sonra','bugün 1 tekrar','Kartlar atlastaki kas, sinir ve bağ kartlarının metninden'])assert(decksHtml.includes(text),text);
assert(/prefers-reduced-motion:reduce\)\{[^@]*\.fc-leaving\{display:none\}/.test(fs.readFileSync('app/flashcards.css','utf8')),'cards do not fly or turn with reduced motion');
console.log(`PASS: ${MEASUREMENT_QUESTIONS.length} measurement questions from the data files only, 40-question timed exam with deadline, ${FLASHCARDS.length} memory cards (${decks.muscle} muscle, ${decks.nerve} nerve, ${decks.ligament} ligament) on the shared review plan.`);

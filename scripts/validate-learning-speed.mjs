// The study page once froze for 15 seconds and a test for longer: every question was built again and again.
// The limits are far above today's times (well under a second) and far below those (10 to 70 seconds).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EMPTY_LEARNING,QUESTION_IDS,QUESTION_KINDS,questionDefinition} from '../app/learning-data.ts';
import {learningTopics,recommendedTopic} from '../app/learning-review.ts';
import {quizPool,makeQuiz,reviewQuestions,DEFAULT_QUIZ,TOPICS} from '../app/quiz-data.ts';
import {questionTopic} from '../app/study-topics.ts';
import {buildDailyPlan} from '../app/daily-plan.ts';
import {STUDY_REGIONS} from '../app/study-map.ts';
import {MUSCLES} from '../app/education-data.ts';
import {quizAction} from '../app/action-distractors.ts';
import {ANATOMY_ALIASES,buildSearchIndex,normalizeSearch} from '../app/anatomy-search.ts';
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json')),times=[];
const within=(name,limit,run)=>{const start=performance.now(),result=run(),ms=performance.now()-start;times.push(`${name} ${Math.round(ms)} ms`);assert(ms<limit,`${name} took ${Math.round(ms)} ms, limit ${limit} ms`);return result;};
const topics=within('study page',3000,()=>{const list=learningTopics(EMPTY_LEARNING);recommendedTopic(EMPTY_LEARNING);return list;});
within('quiz start',10000,()=>makeQuiz(atlas,7));
within('daily plan',5000,()=>buildDailyPlan(EMPTY_LEARNING,id=>reviewQuestions(atlas,[id]).length>0));
within('settings change',1000,()=>{for(const topic of Object.keys(TOPICS))quizPool(atlas,{topic,region:'knee'});});
// Counted, not only timed: each alias used to be normalized again for every name, 846,000 times in all.
const lower=String.prototype.toLocaleLowerCase;let calls=0;String.prototype.toLocaleLowerCase=function(...a){calls++;return lower.apply(this,a);};
let index;try{index=within('search index',3000,()=>buildSearchIndex(atlas));}finally{String.prototype.toLocaleLowerCase=lower;}
assert(calls<60000,`search index normalized ${calls} texts`);
for(const e of index.filter((_,i)=>i%40===0))for(const [key,aliases] of Object.entries(ANATOMY_ALIASES))if(new RegExp('\\b'+normalizeSearch(key)+'\\b').test(normalizeSearch(e.concept.name)))for(const alias of aliases)assert(e.terms.includes(normalizeSearch(alias)),e.concept.name+': '+alias);
// The short cuts must choose exactly what building every question would choose.
for(const t of topics)assert.equal(t.available,QUESTION_IDS.filter(id=>questionTopic(questionDefinition(id).kind)===t.key).length,t.key);
const all=reviewQuestions(atlas,QUESTION_IDS),ids=list=>list.map(q=>q.id);
for(const topic of Object.keys(TOPICS))for(const region of Object.keys(STUDY_REGIONS))for(const findingGroup of topic==='locate'?[undefined,'all','muscles','nerves','connective']:[undefined])
 assert.deepEqual(ids(quizPool(atlas,{topic,region,findingGroup})),ids(all.filter(q=>(topic==='all'||q.topic===topic)&&(region==='all'||q.region===region)&&(topic!=='locate'||!findingGroup||findingGroup==='all'||q.findingGroup===findingGroup))),[topic,region,findingGroup].join());
// Options and the muscles named behind wrong options still come from the cards, one by one.
const label=(kind,m)=>kind==='nerve'?m.nerve.split(' · ')[0]:kind==='action'?quizAction(m.key):m[kind];
for(const m of MUSCLES.filter((_,i)=>i%6===0))for(const kind of QUESTION_KINDS){const q=questionDefinition(m.key+'-'+kind);
 if(kind!=='action')assert.deepEqual(q.options,[...new Set(MUSCLES.map(x=>label(kind,x)))]);
 for(const option of q.options.filter(o=>o!==q.answer)){const owners=MUSCLES.filter(x=>x.key!==m.key&&label(kind,x)===option);assert.equal(!!q.rationales[option],owners.length>0);if(owners.length===1&&kind!=='name')assert(q.rationales[option].includes(owners[0].name));}}
// A caller that changes its options must not change the next question.
questionDefinition('deltoid-nerve').options.length=0;assert(questionDefinition('deltoid-nerve').options.length>4);
console.log('PASS: '+times.join(', ')+'; same questions as before the short cuts.');

// Kendini sına: the spine questions are reachable, complete and give nothing away by their length.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SPINE_QUESTIONS} from '../app/spine-questions.ts';
import {questionDefinition,QUESTION_IDS} from '../app/learning-data.ts';
import {quizPool,reviewQuestions} from '../app/quiz-data.ts';
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json','utf8')),pool=new Set(quizPool(atlas,{topic:'all',region:'spine'}).map(q=>q.id));
let longest=0;
for(const q of SPINE_QUESTIONS){
 assert.ok(QUESTION_IDS.includes(q.id)&&pool.has(q.id),q.id+' in the spine pool');
 assert.equal(questionDefinition(q.id).answer,q.answer);
 assert.equal(new Set(q.options).size,4,q.id);
 assert.ok(q.options.every(o=>q.rationales[o]?.endsWith('.')),q.id+' every option is explained');
 const [asked]=reviewQuestions(atlas,[q.id]);assert.deepEqual([...asked.choices].sort(),[...q.options].sort());assert.equal(asked.rationales[q.options[1]],q.rationales[q.options[1]]);
 assert.ok(q.source.startsWith('https://'));
 if(q.options.slice(1).every(o=>o.length<q.answer.length))longest++;
}
assert.ok(longest<=SPINE_QUESTIONS.length*.4,longest+' answers are the longest option');
assert.equal(new Set(SPINE_QUESTIONS.map(q=>q.prompt)).size,SPINE_QUESTIONS.length);
assert.ok(!/fizyoterapist onaylı|kurs/i.test(fs.readFileSync('app/spine-questions.ts','utf8')));
console.log(`PASS: ${SPINE_QUESTIONS.length} spine questions in the pool, each option explained; the answer is the longest option in ${longest}.`);

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MUSCLES} from '../app/education-data.ts';
import {questionDefinition} from '../app/learning-data.ts';
import {reviewQuestions} from '../app/quiz-data.ts';
import {nearbyDistractors,nerveFamilies} from '../app/quiz-distractors.ts';
import {muscleRegion} from '../app/study-map.ts';
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json'));
const leg=key=>['hip','knee','ankle'].includes(muscleRegion(key)),byName=new Map(MUSCLES.map(m=>[m.name,m.key]));
let checked=0;
for(const m of MUSCLES)for(const kind of ['name','nerve','origin','insertion']){
 const id=m.key+'-'+kind,def=questionDefinition(id),near=nearbyDistractors(id,def.answer,def.options);
 assert(near.length>=3,id+' needs three options');assert(!near.includes(def.answer),id);
 for(const seed of [1,42,1797688123817]){
  const q=reviewQuestions(atlas,[id],seed)[0];if(!q)continue;checked++;
  assert.equal(new Set(q.choices).size,4,id);assert(q.choices.includes(def.answer),id);
  assert(q.choices.every(c=>def.options.includes(c)),id+' stays inside the saved-answer options');
  assert.deepEqual(q.choices,reviewQuestions(atlas,[id],seed)[0].choices);
  const wrong=q.choices.filter(c=>c!==def.answer);
  if(kind==='name')assert(wrong.every(c=>leg(byName.get(c))===leg(m.key)),id+' offers the other limb');
  if(kind==='nerve')assert(wrong.every(c=>!nerveFamilies(c).some(f=>nerveFamilies(def.answer).includes(f))),id+' offers a parent or branch: '+wrong);
 }
}
const soleus=nearbyDistractors('soleus-name','M. soleus',questionDefinition('soleus-name').options).slice(0,4);
assert.deepEqual(soleus,['gastrocnemius','tibialis posterior','popliteus','fibularis longus'].map(k=>MUSCLES.find(m=>m.key===k).name));
for(const [key,other] of [['iliacus','psoas major'],['soleus','gastrocnemius'],['gluteus medius','gluteus minimus']]){const d=questionDefinition(key+'-insertion');assert(!nearbyDistractors(key+'-insertion',d.answer,d.options).includes(MUSCLES.find(m=>m.key===other).insertion),key+' shares its insertion');}
assert.equal(nearbyDistractors('soleus-action','x',['x']),undefined);
console.log(`PASS: ${checked} muscle questions offer four unique, same-limb options; no parent/branch nerve pairs or shared attachments.`);

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MUSCLES,elementsFor} from '../app/education-data.ts';
import {AUTO_CONTEXT,focusDirection,muscleCamera,onFocusSide} from '../app/study-camera.ts';
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json')),byId=new Map(atlas.parts.map(p=>[p.id,p]));
const camera=key=>muscleCamera(elementsFor(atlas,[key]).map(id=>byId.get(id)));
for(const [key,view] of Object.entries({soleus:'back','gluteus maximus':'back',infraspinatus:'back',supraspinatus:'back','extensor digitorum':'back','extensor carpi ulnaris':'back','extensor pollicis longus':'back','triceps brachii':'back',deltoid:'side','fibularis longus':'side','biceps brachii':'front','abductor pollicis brevis':'front','tibialis anterior':'front','extensor hallucis longus':'front','rectus femoris':'front','flexor carpi ulnaris':'front'}))assert.equal(camera(key)?.view,view,key);
assert.equal(camera('soleus').contextOpacity,AUTO_CONTEXT);assert.equal(camera('deltoid').contextOpacity,1);
assert.equal(camera('abductor pollicis brevis').focusSide,'right');assert.equal(camera('trapezius').focusSide,undefined);
let framed=0;
for(const m of MUSCLES){const parts=elementsFor(atlas,[m.key]).map(id=>byId.get(id));if(!parts.length)continue;const c=muscleCamera(parts);assert(c,m.key);
 const kept=parts.filter(p=>onFocusSide(p.name,c.focusSide));assert(kept.length,m.key);
 if(c.focusSide){framed++;assert(kept.every(p=>(p.bounds[0][0]+p.bounds[1][0])/2<.02),m.key+' frames the right side');}}
const left=muscleCamera([{name:'Left soleus',system:'muscular'}]);assert.equal(left.focusSide,'left');
assert(focusDirection('side','right')[0]<0&&focusDirection('side','left')[0]>0);assert.deepEqual(focusDirection('side'),[1,.1,0]);assert.deepEqual(focusDirection('back'),[.2,.1,-1]);
assert.equal(muscleCamera([]),undefined);assert.equal(muscleCamera([{name:'Right femur',system:'skeletal'}]),undefined);
console.log(`PASS: study camera faces ${MUSCLES.length} muscles from a useful side; ${framed} paired muscles frame one limb.`);

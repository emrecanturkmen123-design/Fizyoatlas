import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MUSCLES} from '../app/education-data.ts';
import {MIDLINE_MUSCLES} from '../app/trunk-muscle-data.ts';
import {NERVES,nerveParts,targetParts,sideOf,onSide} from '../app/innervation.ts';
import {MODEL_FINDINGS,CONNECTIVE_FINDINGS,findingScene,findingChoice,findingIds,projectFinding,pickFinding} from '../app/model-finding.ts';
import {reviewQuestions,quizPool,DEFAULT_QUIZ} from '../app/quiz-data.ts';
import {questionDefinition} from '../app/learning-data.ts';
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json'));
assert.equal(MODEL_FINDINGS.length,CONNECTIVE_FINDINGS.length+MUSCLES.length*2-MIDLINE_MUSCLES.size+NERVES.length*2+NERVES.filter(n=>n.modelSurface!==false).length*2);
assert.equal(new Set(MODEL_FINDINGS.map(q=>q.id)).size,MODEL_FINDINGS.length);
for(const q of MODEL_FINDINGS){
 const scene=findingScene(atlas,q.id);assert(scene,q.id);assert(scene.targetIds.length&&scene.candidateIds.length);
 assert(scene.targetIds.every(id=>scene.candidateIds.includes(id)));assert(!scene.targetIds.some(id=>scene.hidden.includes(id)));
 for(const id of scene.candidateIds){const part=atlas.parts.find(p=>p.id===id);assert(part.midline||onSide(part.name,q.side),q.id+' '+id);assert.equal(findingChoice(atlas,q.id,id)===q.answer,scene.targetIds.includes(id),q.id+' '+id);}
 assert.equal(findingChoice(atlas,q.id,'missing-part'),undefined);const quiz=reviewQuestions(atlas,[q.id])[0];assert.equal(quiz.findingId,q.id);assert.equal(quiz.findingGroup,q.group);assert.equal(quiz.choices.length,4);
 assert(questionDefinition(q.id));
}
// A regional envelope can be shared, but the requested answer and target IDs
// must stay specific to each question, side, task and source Atlas.
const deltoid=findingScene(atlas,'locate:muscle:deltoid:right'),supra=findingScene(atlas,'locate:muscle:supraspinatus:right');
assert.equal(deltoid.parts,supra.parts);assert.equal(deltoid.candidateIds,supra.candidateIds);assert.equal(deltoid.hidden,supra.hidden);
assert.notEqual(deltoid.question,supra.question);assert.notDeepEqual(deltoid.targetIds,supra.targetIds);
assert.notEqual(deltoid.parts,findingScene(atlas,'locate:muscle:deltoid:left').parts);
assert.notEqual(deltoid.parts,findingScene(atlas,'locate:muscle:soleus:right').parts);
assert.notEqual(findingScene(atlas,'locate:nerve:axillary:right').parts,findingScene(atlas,'locate:target:axillary:right').parts);
const quad=findingScene(atlas,'locate:quadriceps tendon:right'),patella=findingScene(atlas,'locate:patellar ligament:right');
assert.equal(quad.candidateIds,patella.candidateIds);assert.notDeepEqual(quad.targetIds,patella.targetIds);
assert.notEqual(deltoid.parts,findingScene({...atlas,parts:[...atlas.parts]},deltoid.question.id).parts,'source Atlases do not share envelopes');
assert.equal(MODEL_FINDINGS.filter(q=>q.task==='nerve').length,46);
assert(!MODEL_FINDINGS.some(q=>q.id.startsWith('locate:nerve:inferior-gluteal:')));
for(const n of NERVES)for(const side of ['left','right']){
 assert.equal(n.modelSurface!==false,nerveParts(atlas,n,side).length>0,n.id+' source availability');
 if(n.modelSurface===false)assert(!MODEL_FINDINGS.some(q=>q.id===`locate:nerve:${n.id}:${side}`));
 const ids=findingIds('nerve:'+n.id,side),locate=ids.filter(id=>id.startsWith('locate:'));assert(locate.length>=1);
 if(nerveParts(atlas,n,side).length)assert(ids.some(id=>id===`locate:nerve:${n.id}:${side}`));
 const target=findingScene(atlas,`locate:target:${n.id}:${side}`);const all=targetParts(atlas,n,side).map(p=>p.id);
 // Every shown target counts as right; only crowded nerves leave some of theirs out.
 assert.deepEqual(new Set(target.targetIds),new Set(all.filter(id=>target.candidateIds.includes(id))));assert(target.targetIds.length===all.length||all.length>11&&target.candidateIds.length<=22&&target.targetIds.length>=7,n.id+' '+side);
 assert(ids.every(id=>!id.startsWith('locate:')||questionDefinition(id).side===side));
}
for(const group of ['muscles','nerves','connective']){
 const pool=reviewQuestions(atlas,quizPool(atlas,{...DEFAULT_QUIZ,topic:'locate',findingGroup:group}).map(q=>q.id));assert(pool.length);assert(pool.every(q=>q.findingGroup===group));
}
// Crowded regions are asked in two parts, so the numbered pins can be told apart on a phone.
for(const q of MODEL_FINDINGS)if(q.task==='muscle')assert(findingScene(atlas,q.id).candidateIds.length<=28&&(/intercostal|diaphragm|sphincter/.test(q.id)||findingScene(atlas,q.id).candidateIds.length<=22),q.id+' offers too many numbers');
assert(findingScene(atlas,'locate:muscle:tibialis anterior:right').candidateIds.length<=15);
assert.notEqual(findingScene(atlas,'locate:muscle:tibialis anterior:right').candidateIds,findingScene(atlas,'locate:muscle:abductor hallucis:right').candidateIds);
// Nerve targets are narrowed the same way, but never until a random tap is likely to be right.
for(const q of MODEL_FINDINGS)if(q.task==='target'&&q.region!=='neuro'){
 const s=findingScene(atlas,q.id);assert(s.candidateIds.length<=22,q.id+' '+s.candidateIds.length);
 assert(s.targetIds.length*2<=s.candidateIds.length,q.id+' leaves too few wrong choices');
}
// An unpaired muscle is asked once, without a side, and never enters another question's scene.
assert.equal(findingScene(atlas,'locate:muscle:diaphragm:left'),undefined);
assert(!/Sağ|Sol/.test(questionDefinition('locate:muscle:diaphragm:right').prompt));
for(const q of MODEL_FINDINGS)if(!/diaphragm|phrenic|intercostal|sphincter|pudendal/.test(q.id))assert(!findingScene(atlas,q.id).candidateIds.map(id=>atlas.parts.find(p=>p.id===id)).some(p=>!p.midline&&!sideOf(p.name)),q.id);
// One intercostal layer on the far side would point at itself, so all three layers are offered.
for(const q of MODEL_FINDINGS)if(/intercostal/.test(q.id))assert.equal(findingScene(atlas,q.id).candidateIds.filter(id=>/intercostal/i.test(atlas.parts.find(p=>p.id===id).name)).length,6,q.id);
// Actual source triangles, including small nerves, must remain selectable in
// an anonymous projection; no target identity is given to the picking code.
const cache=new Map(),mesh=p=>{if(!cache.has(p.chunk)){const b=fs.readFileSync('public'+atlas.chunks[p.chunk].url);cache.set(p.chunk,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));}const b=cache.get(p.chunk);return {part:p,positions:new Float32Array(b,p.positions,p.vertexCount*3),indices:new Uint32Array(b,p.indices,p.indexCount)};};
for(const id of ['locate:muscle:soleus:left','locate:muscle:extensor hallucis longus:right','locate:muscle:deltoid:right','locate:nerve:femoral:left','locate:nerve:oculomotor-superior:right','locate:target:axillary:right','locate:muscle:diaphragm:right','locate:muscle:rhomboid minor:left','locate:muscle:palmaris longus:right','locate:target:phrenic:left','locate:muscle:lumbricals:right','locate:muscle:plantar interosseous:left','locate:muscle:gemellus superior:right','locate:muscle:external intercostal:right','locate:target:intercostal:left','locate:target:ulnar-deep:right','locate:muscle:lateral pterygoid:right','locate:muscle:levator anguli oris:left','locate:muscle:corrugator supercilii:right','locate:muscle:medial pterygoid:left','locate:muscle:dorsal interosseous:right','locate:target:mandibular:left','locate:target:facial:right','locate:muscle:external anal sphincter:right','locate:muscle:coccygeus:left','locate:muscle:puborectalis:right','locate:muscle:buccinator:right','locate:muscle:psoas minor:left','locate:muscle:extensor hallucis brevis:left','locate:ligamenta flava:right','locate:posterior longitudinal ligament:right']){
 const scene=findingScene(atlas,id),meshes=scene.parts.map(mesh);let reachable=false;
 for(const view of ['front','back','side']){
  const triangles=projectFinding(meshes,view,600,420,scene.candidateIds);assert(triangles.length);assert(triangles.every(t=>t.p.flat().every(Number.isFinite)));
  for(const t of triangles.filter(t=>scene.targetIds.includes(t.partId)).filter((_,i)=>i%37===0)){
   if(reachable)break;
   const x=t.p.reduce((a,p)=>a+p[0],0)/3,y=t.p.reduce((a,p)=>a+p[1],0)/3,hit=pickFinding(triangles,x,y,scene.candidateIds);
   if(scene.targetIds.includes(hit))reachable=true;
  }
 }
 assert(reachable,id+' is reachable from actual source triangles');
}
console.log(`PASS: ${MODEL_FINDINGS.length} findings, ${MUSCLES.length} muscles, 23 bilateral nerve surfaces, all ${NERVES.length} target studies, valid multiple targets, filtered pools, and actual source-triangle selection. No GPU or browser pixels tested.`);

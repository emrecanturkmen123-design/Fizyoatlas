import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MODEL_FINDINGS,findingScene} from '../app/model-finding.ts';
import {decodeModelResponse} from '../app/model-download.ts';
import {renderFrame,renderAlone,paintFrame,placeLabels,pickAt,viewYaw} from '../app/finding-render.ts';
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json')),buffers=new Map();
for(const [i,c] of atlas.chunks.entries())buffers.set(i,await decodeModelResponse(new Response(fs.readFileSync('public'+(c.gzip??c.url))),c.bytes,!!c.gzip));
const mesh=part=>{const b=buffers.get(part.chunk);return {part,positions:new Float32Array(b,part.positions,part.vertexCount*3),normals:new Int16Array(b,part.normals,part.vertexCount*3),indices:new Uint32Array(b,part.indices,part.indexCount)};};
const W=325,H=284,scale=2,cross=(a,b)=>{const s=(p,q,r)=>Math.sign((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])),A=[a.x,a.y],B=[a.anchorX,a.anchorY],C=[b.x,b.y],D=[b.anchorX,b.anchorY];return s(A,B,C)*s(A,B,D)<0&&s(C,D,A)*s(C,D,B)<0;};
const scenes=new Map();for(const q of MODEL_FINDINGS){const s=findingScene(atlas,q.id);if(s)scenes.set(s.candidateIds.join(),s);}
let frames=0,numbers=0,unseen=[];
for(const s of scenes.values()){
 const meshes=s.parts.map(mesh),n=s.candidateIds.length,badge=Math.min(13,Math.max(8,(H-8)/Math.max(1,Math.ceil(n/2))/2-1)),seen=new Set();
 for(const view of ['front','back','side']){
  const camera={yaw:viewYaw(view,s.question.side),zoom:1,pan:0},frame=renderFrame(meshes,s.candidateIds,camera,W,H,scale,badge*2+14,false),labels=placeLabels(frame,badge);frames++;numbers+=labels.length;
  for(const l of labels){
   seen.add(l.id);
   assert(l.x>=badge&&l.x<=W-badge&&l.y>=badge&&l.y<=H-badge,`${s.question.id} ${view}: number inside the picture`);
   assert.equal(pickAt(frame,[],l.anchorX,l.anchorY,0,2),l.id,`${s.question.id} ${view}: leader ends on its own structure`);
   assert.equal(pickAt(frame,labels,l.x,l.y,badge+5,14),l.id,`${s.question.id} ${view}: touching a number picks it`);
  }
  const out=labels.filter(l=>!l.onBody);for(let i=0;i<out.length;i++)for(let j=i+1;j<out.length;j++){
   assert(!cross(out[i],out[j]),`${s.question.id} ${view}: leaders never cross`);
   assert(Math.hypot(out[i].x-out[j].x,out[i].y-out[j].y)>=badge*1.7,`${s.question.id} ${view}: numbers do not cover each other`);
  }
 }
 for(const id of s.candidateIds)if(!seen.has(id))unseen.push(atlas.parts.find(p=>p.id===id).name);
}
// Two questions from one region must look identical until the answer is revealed.
const pair=['anterior','posterior'].map(k=>findingScene(atlas,`locate:${k} cruciate ligament:right`)),paint=(s,options={})=>{const f=renderFrame(s.parts.map(mesh),s.candidateIds,{yaw:0,zoom:1,pan:0},W,H,1,40,true);return Buffer.from(paintFrame(f,options).buffer);};
assert(paint(pair[0]).equals(paint(pair[1])),'picture does not depend on the requested answer');
assert(!paint(pair[0]).equals(paint(pair[0],{answers:pair[0].targetIds})),'reveal marks the answer');
// A covered structure still shows when its number is focused.
const behind=renderFrame(pair[0].parts.map(mesh),pair[0].candidateIds,{yaw:0,zoom:1,pan:0},W,H,1,40,false);
for(const id of pair[0].candidateIds)assert(renderAlone(behind,[id],{yaw:0,zoom:1,pan:0},40).id.some(v=>v>=0));
console.log(`PASS: ${scenes.size} exam scenes, ${frames} views, ${numbers} numbers; leaders never cross and end on their own structure, answers are not visible before reveal. Structures covered in all three fixed views (number buttons and turning still reach them): ${unseen.length?[...new Set(unseen)].join(', '):'none'}.`);

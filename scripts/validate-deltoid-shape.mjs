import fs from 'node:fs';import assert from 'node:assert/strict';import * as T from 'three';
import {jointAnchors} from '../app/shoulder-motion.ts';
const {createShoulderRig,updateShoulderRig,disposeShoulderRig}=await import(process.argv[2]??'../app/shoulder-muscles.ts');
// The deltoid may not collapse or lose its bulk while the arm is raised. Small creases remain and are capped just above
// what was measured: under 1% of the edges in the front and middle part, under 2% in the back part (mostly at its origin).
// The turned-about-the-joint shape kept 45% of the bulk and folded 4.6%.
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json')),map=new Map(),chunks=new Map();
for(const p of atlas.parts.filter(p=>p.system==='skeletal'||/deltoid/i.test(p.name))){if(!chunks.has(p.chunk)){const b=fs.readFileSync('public'+atlas.chunks[p.chunk].url);chunks.set(p.chunk,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));}const b=chunks.get(p.chunk),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(b,p.positions,p.vertexCount*3),3));g.setIndex(new T.BufferAttribute(new Uint32Array(b,p.indices,p.indexCount),1));map.set(p.id,g);}
const at=(a,i)=>new T.Vector3().fromArray(a,i*3),faces=(a,ix)=>{const out=[];for(let i=0;i<ix.count;i+=3){const x=at(a,ix.getX(i)),y=at(a,ix.getX(i+1)),z=at(a,ix.getX(i+2));out.push({n:y.clone().sub(x).cross(z.clone().sub(x)),v:x.dot(y.clone().cross(z))/6});}return out;};
const volume=f=>Math.abs(f.reduce((s,t)=>s+t.v,0));
/** Pairs of neighbouring faces that lay flat at rest and are now bent over each other. */
function folds(before,after,pairs){let n=0;for(const [a,b] of pairs)if(before[a].n.dot(before[b].n)>0&&after[a].n.clone().normalize().dot(after[b].n.clone().normalize())<-.2)n++;return n/pairs.length;}
const stats={};let poses=0;
for(const side of ['left','right'])for(const id of ['flexion','abduction','extension','internal','external']){
 const s={id,side,plane:false,motion:true,anatomicalMuscles:true,antagonists:true,cuff:false,tendons:false,scapula:true,progress:0},rig=createShoulderRig(atlas,map,s),heads=rig.surfaces.filter(h=>/deltoid/i.test(h.part.name));assert(heads.length,'deltoid shown');
 for(const h of heads){const ix=h.mesh.geometry.index,seen=new Map(),pairs=[];for(let i=0;i<ix.count;i++){const a=ix.getX(i),b=ix.getX(i%3===2?i-2:i+1),key=Math.min(a,b)+':'+Math.max(a,b),f=Math.floor(i/3);if(seen.has(key))pairs.push([seen.get(key),f]);else seen.set(key,f);}
  const before=faces(h.rest,ix),full=volume(before);
  for(const progress of [25,50,75,100]){updateShoulderRig(rig,{...s,progress});poses++;const after=faces(h.mesh.geometry.attributes.position.array,ix),fold=folds(before,after,pairs),bulk=volume(after)/full,where=`${side} ${id} ${progress} ${h.part.name}`;
   stats.fold=Math.max(stats.fold??0,fold);stats.low=Math.min(stats.low??9,bulk);stats.high=Math.max(stats.high??0,bulk);
   const back=/spinal/i.test(h.part.name);assert(fold<(back?.02:.01),`${where}: folded (${(fold*100).toFixed(2)}%)`);assert(bulk>.75&&bulk<(back?1.5:1.35),`${where}: volume ${bulk.toFixed(2)}`);}
 }
 disposeShoulderRig(rig);
}
console.log('PASS:',poses,'deltoid poses within the crease and bulk limits.',JSON.stringify(stats));

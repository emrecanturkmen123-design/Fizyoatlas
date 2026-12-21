// The packed downloads must show the same anatomy as the source .bin files.
import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {gunzipSync,gzipSync} from 'node:zlib';
import {GRID,isPackedModel,unpackModel} from '../app/model-pack.ts';
import {decodeModelResponse} from '../app/model-download.ts';
import {smoothingRounds} from './surface-normals.mjs';
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json')),names=new Set();let decodeMs=0,worstAngle=0,worstSmoothed=0,vertices=0,triangles=0;
const exact=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
for(const [i,c] of atlas.chunks.entries()){
 const packed=fs.readFileSync('public'+c.gzip),source=exact(fs.readFileSync('public'+c.url)),file=c.gzip.split('/').pop();names.add(file);
 // Browsers keep these files for a year, so a changed model must have a changed address.
 assert.equal(file.split('.')[1],createHash('sha256').update(packed).digest('hex').slice(0,10),`${file}: name does not match its content; run scripts/compress-models.mjs`);
 assert.equal(packed.length,c.gzipBytes);const raw=exact(gunzipSync(packed));assert(isPackedModel(raw)&&!isPackedModel(source));
 const t=performance.now(),out=unpackModel(raw);decodeMs+=performance.now()-t;assert.equal(out.byteLength,c.bytes);
 for(const p of atlas.parts.filter(p=>p.chunk===i)){
  const view=b=>({p:new Float32Array(b,p.positions,p.vertexCount*3),n:new Int16Array(b,p.normals,p.vertexCount*3),x:new Uint32Array(b,p.indices,p.indexCount)}),a=view(source),b=view(out);
  const grid=v=>{const k=[];for(let j=0;j<v.p.length;j+=3)k.push([0,1,2].map(d=>Math.round(v.p[j+d]/GRID)).join());return k;},ka=grid(a),kb=grid(b);
  // Every vertex survives within half a grid step (plus float rounding).
  for(let j=0;j<b.p.length;j++)assert(Math.abs(b.p[j]-Math.round(b.p[j]/GRID)*GRID)<3e-7,p.name);
  assert.deepEqual([...kb].sort(),[...ka].sort(),`${p.name}: vertices differ`);
  // The same triangles with the same facing, in any order.
  const faces=(v,k)=>{const f=[];for(let j=0;j<v.x.length;j+=3){const s=[k[v.x[j]],k[v.x[j+1]],k[v.x[j+2]]];f.push([0,1,2].map(m=>s[m]+';'+s[(m+1)%3]+';'+s[(m+2)%3]).sort()[0]);}return f.sort();};
  const fa=faces(a,ka),fb=faces(b,kb);assert(fa.length===fb.length&&fa.every((f,j)=>f===fb[j]),`${p.name}: triangles differ`);
  // Normals are compared between vertices at the same point.
  const at=new Map();ka.forEach((k,j)=>{const l=at.get(k);if(l)l.push(j);else at.set(k,[j]);});
  kb.forEach((k,j)=>{let best=Infinity;const y=b.n.subarray(j*3,j*3+3);for(const m of at.get(k)){const x=a.n.subarray(m*3,m*3+3),l=Math.hypot(...x)*Math.hypot(...y);best=Math.min(best,l?Math.acos(Math.min(1,(x[0]*y[0]+x[1]*y[1]+x[2]*y[2])/l))*180/Math.PI:0);}if(!p.source&&smoothingRounds(p.system))worstSmoothed=Math.max(worstSmoothed,best);else worstAngle=Math.max(worstAngle,best);});
  if(p.tendonBoundary){assert.deepEqual(kb,ka,`${p.name}: numbered vertices moved`);}
  vertices+=p.vertexCount;triangles+=p.indexCount/3;
 }
}
assert(worstAngle<.35,`normals stay within 0.35 degrees (${worstAngle})`);assert(worstSmoothed<1.2,`smoothed normals stay within 1.2 degrees (${worstSmoothed})`);assert.equal(triangles,atlas.triangles);
assert.deepEqual(fs.readdirSync('public/models/packed').sort(),[...names].sort(),'no unused packed files');
const smallest=atlas.chunks.reduce((a,b)=>a.gzipBytes<b.gzipBytes?a:b),file=fs.readFileSync('public'+smallest.gzip),plain=fs.readFileSync('public'+smallest.url);
for(const [body,compressed] of [[file,true],[gunzipSync(file),true],[gzipSync(plain),true],[plain,false]])assert.equal((await decodeModelResponse(new Response(body),smallest.bytes,compressed)).byteLength,smallest.bytes);
await assert.rejects(decodeModelResponse(new Response('<!doctype html>'),smallest.bytes,true));
await assert.rejects(decodeModelResponse(new Response(gunzipSync(file).subarray(0,-5)),smallest.bytes,true));
// A wrong copy in the browser cache is replaced once; a second wrong answer is an error.
const realFetch=globalThis.fetch,wrong=()=>{const r=new Response('<!doctype html>');Object.defineProperty(r,'url',{value:'https://example.test/model.gz'});return r;};let calls=0;
globalThis.fetch=async(url,options)=>{calls++;assert.equal(options.cache,'reload');return new Response(file);};assert.equal((await decodeModelResponse(wrong(),smallest.bytes,true)).byteLength,smallest.bytes);
globalThis.fetch=async()=>{calls++;return wrong();};await assert.rejects(decodeModelResponse(wrong(),smallest.bytes,true));assert.equal(calls,2);globalThis.fetch=realFetch;
console.log(`PASS: ${atlas.chunks.length} packed files match their source: ${triangles.toLocaleString()} identical triangles, ${vertices.toLocaleString()} vertices within 0.005 mm, normals within ${worstAngle.toFixed(2)} degrees (smoothed ones ${worstSmoothed.toFixed(2)}); decoded in ${Math.round(decodeMs)} ms.`);

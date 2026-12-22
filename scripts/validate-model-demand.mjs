import fs from 'node:fs';import assert from 'node:assert/strict';
import {requiredChunks} from '../app/model-demand.ts';
import {connectiveSelection} from '../app/connective-study.ts';
import {DEFAULT_VISIBLE,LINEA_ALBA,layerShows} from '../app/anatomy.ts';
import {MUSCLES,muscleKeyMatches} from '../app/education-data.ts';
const a=JSON.parse(fs.readFileSync('public/models/atlas.json'));
const base={visible:['skeletal','muscular'],selected:[],explode:0,isolate:false,rotate:false,reset:0,view:'side'};
const bytes=ids=>ids.reduce((n,i)=>n+a.chunks[i].gzipBytes,0);
const whole=bytes(a.chunks.map((_,i)=>i)),start=requiredChunks(a,base),gait=requiredChunks(a,{...base,gait:{progress:0,playing:false,muscles:false,plane:false,speed:1}});
assert(bytes(start)<whole*.65,'initial atlas skips non-visible anatomical systems');
assert(bytes(gait)<whole*.15,'skeletal gait does not download muscles/organs');
for(const side of ['left','right'])for(const key of ['calcaneal tendon','patellar ligament']){
 const c=connectiveSelection(a,key,side),ids=requiredChunks(a,{...base,visible:['skeletal','connective'],selected:c.selected,hidden:c.hidden});
 for(const id of [...c.selected,...c.context])assert(ids.includes(a.parts.find(p=>p.id===id).chunk));
 assert(bytes(ids)<whole*.4,'local study remains region-limited');
}
for(const system of ['nervous','arterial','venous','respiratory'])for(const p of a.parts.filter(p=>p.system===system))assert(requiredChunks(a,{...base,visible:[system]}).includes(p.chunk));
// The linea alba comes with the muscles; the rest of the connective tissue still waits for its own layer.
const alba=a.parts.find(p=>p.id===LINEA_ALBA),shown=visible=>a.parts.filter(p=>p.system==='connective'&&layerShows(visible,p)).map(p=>p.id);
assert.equal(alba.name,'Linea alba');assert.equal(alba.system,'connective');assert(start.includes(alba.chunk));
assert.deepEqual(shown(DEFAULT_VISIBLE),[LINEA_ALBA]);assert.deepEqual(shown(['skeletal']),[]);assert(shown(['connective']).length>100);
assert(!requiredChunks(a,{...base,hidden:[LINEA_ALBA]}).includes(alba.chunk),'it can still be hidden');
assert(!requiredChunks(a,{...base,visible:['skeletal']}).includes(alba.chunk));assert(!MUSCLES.some(m=>muscleKeyMatches(alba.name,m.key)),'it is not a muscle');
// The nose comes whole with the skeleton: without its septum and upper cartilages the alar ones float in front of the face.
const nose=a.parts.filter(p=>/(alar|nasal) cartilage$/.test(p.name));assert.equal(nose.length,5);
for(const p of nose){assert.equal(p.system,'skeletal',p.name);assert(requiredChunks(a,{...base,visible:['skeletal']}).includes(p.chunk),p.name);}
const points=p=>new Float32Array(new Uint8Array(fs.readFileSync('public'+a.chunks[p.chunk].url)).buffer,p.positions,p.vertexCount*3),rectus=['Right','Left'].map(side=>points(a.parts.find(p=>p.name===side+' rectus abdominis'))),band=points(alba);
const reach=(v,y,pick)=>{let best;for(let i=0;i<v.length;i+=3)if(Math.abs(v[i+1]-y)<.012)best=best===undefined?v[i]:pick(best,v[i]);return best;};
for(let y=.9;y<1.25;y+=.02){const gap=reach(rectus[1],y,Math.min)-reach(rectus[0],y,Math.max),width=reach(band,y,Math.max)-reach(band,y,Math.min);assert(Math.abs(width-gap)<.004,`linea alba fills the gap at ${y.toFixed(2)} m without covering the muscles (${(gap*1000).toFixed(1)} / ${(width*1000).toFixed(1)} mm)`);}
console.log(`PASS: initial atlas ${(bytes(start)/1e6).toFixed(2)} MB, skeleton gait ${(bytes(gait)/1e6).toFixed(2)} MB, complete atlas ${(whole/1e6).toFixed(2)} MB; deferred layers and bilateral tendon context remain available.`);

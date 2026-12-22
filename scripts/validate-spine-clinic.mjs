// Klinik > Omurga: links, texts and models of every page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {dermatomeAt} from '../app/dermatome-surface.ts';
import {myotomeMuscles} from '../app/myotome-muscles.ts';
import {splitSkin} from '../app/skin-map.ts';
import {LEVEL_CARDS,LUMBAR} from '../app/spine-clinic-data.ts';
import {chosen,parseSpineVariant,spineVariant,SPINE_PAGES} from '../app/spine-clinic-route.ts';
import {parseWorkspaceRoute,workspaceHash} from '../app/workspace-route.ts';
import {workspaceSearch} from '../app/workspace-search.ts';

const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json','utf8'));
const mesh=part=>{const b=fs.readFileSync('public'+atlas.chunks[part.chunk].url),a=b.buffer.slice(b.byteOffset,b.byteOffset+b.length);return {part,positions:new Float32Array(a,part.positions,part.vertexCount*3),normals:new Int16Array(a,part.normals,part.vertexCount*3),indices:new Uint32Array(a,part.indices,part.indexCount)};};
const size=m=>{let sum=0;const p=m.positions;for(let i=0;i<m.indices.length;i+=3){const [a,b,c]=[0,1,2].map(k=>m.indices[i+k]*3),u=[0,1,2].map(k=>p[b+k]-p[a+k]),v=[0,1,2].map(k=>p[c+k]-p[a+k]);sum+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;}return sum;};

// Links.
for(const {id} of SPINE_PAGES){
 const route=parseWorkspaceRoute(workspaceHash({lesson:'spine-clinic',compare:spineVariant(id,'x')}));
 assert.deepEqual([route.lesson,parseSpineVariant(route.compare)],['spine-clinic',{page:id,rest:['x']}]);
}
assert.equal(parseSpineVariant(undefined).page,'seviye');assert.equal(chosen('yok',LUMBAR),'L1');
assert.equal(parseWorkspaceRoute('#omurga').lesson,'spine','the older spine page keeps its link');

// The painted skin is the whole skin, divided.
const skin=mesh(atlas.parts.find(p=>p.name==='Skin')),areas=splitSkin(skin,dermatomeAt),whole=size(skin),sum=[...areas.values()].reduce((a,m)=>a+size(m),0);
assert.ok(Math.abs(sum/whole-1)<1e-3,'no skin is lost');
for(const [name,m] of areas){assert.ok(m.part.vertexCount*3===m.positions.length&&Math.max(...m.indices.slice(0,900))<m.part.vertexCount,name);}

// Level cards.
for(const level of LUMBAR){
 const card=LEVEL_CARDS[level];assert.ok(size(areas.get(level))>.005,level+' area');
 assert.ok(card.where&&card.area&&card.reflex&&card.caution&&card.sources.length>=2,level);
 const own=myotomeMuscles(atlas,level,'right');assert.ok(own.length>0,level);assert.equal(own.some(m=>m.primary),level!=='L1',level+' key muscle');
}
const text=fs.readFileSync('app/spine-clinic-data.ts','utf8');
assert.ok(!/fizyoterapist onaylı|kurs/i.test(text));
for(const [,url] of text.matchAll(/'(https?:[^']+)'/g))assert.ok(url.startsWith('https://'),url);
assert.ok(workspaceSearch('L4 omuru',[]).some(r=>r.route?.lesson==='spine-clinic'));
console.log('PASS: spine clinic links, painted skin, five lumbar cards.');

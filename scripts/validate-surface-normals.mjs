// Light must follow the published triangles: stored normals equal the ones rebuilt from the geometry,
// and copies of a vertex at one position share a normal (a difference shows as a scratch).
import fs from 'node:fs';import assert from 'node:assert/strict';
import {rebuildSurfaceNormals,smoothingRounds} from './surface-normals.mjs';
const flat=new Float32Array([0,0,0,1,0,0,0,1,0,0,0,0,0,1,0,-1,0,0]),wrong=new Int16Array(18).fill(9);
for(const rounds of [0,2])assert.deepEqual([...rebuildSurfaceNormals(flat,new Uint32Array([0,1,2,3,4,5]),wrong,rounds)],Array.from({length:6},()=>[0,0,32767]).flat(),'a flat sheet with a seam is lit evenly');
assert.deepEqual([...rebuildSurfaceNormals(flat,new Uint32Array([0,0,0]),wrong)],[...wrong],'vertices without area keep their normal');
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json')),chunks=atlas.chunks.map(c=>{const b=fs.readFileSync('public'+c.url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);});let vertices=0,parts=0;
for(const p of atlas.parts){
 if(p.source)continue;const b=chunks[p.chunk],stored=new Int16Array(b,p.normals,p.vertexCount*3),want=rebuildSurfaceNormals(new Float32Array(b,p.positions,p.vertexCount*3),new Uint32Array(b,p.indices,p.indexCount),stored,smoothingRounds(p.system));
 assert(want.every((v,i)=>v===stored[i]),`${p.name}: normals do not match the surface; run scripts/rebuild-model-normals.mjs, then scripts/compress-models.mjs`);vertices+=p.vertexCount;parts++;
}
console.log(`PASS: normals of ${parts} simplified structures (${vertices.toLocaleString()} vertices) follow their published surface, with shared normals across seams.`);

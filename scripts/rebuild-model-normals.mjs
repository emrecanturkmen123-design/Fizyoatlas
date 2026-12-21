// Rewrites the vertex normals of every simplified structure in the published atlas; positions, triangles,
// colours and file sizes stay as they are. Separately imported structures (those with a `source`) have
// normals of their own and recorded hashes, and are skipped. Safe to run again.
// Run scripts/compress-models.mjs afterwards: it writes the downloads under new content-hashed names.
import fs from 'node:fs';
import {rebuildSurfaceNormals,smoothingRounds} from './surface-normals.mjs';
const base=new URL('../public/models/',import.meta.url),atlas=JSON.parse(fs.readFileSync(new URL('atlas.json',base)));let rebuilt=0,vertices=0;
atlas.chunks.forEach((chunk,i)=>{
 const parts=atlas.parts.filter(p=>p.chunk===i&&!p.source);if(!parts.length)return;
 const file=new URL(chunk.url.split('/').pop(),base),bytes=fs.readFileSync(file),buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 for(const p of parts){
  const normals=new Int16Array(buffer,p.normals,p.vertexCount*3);
  normals.set(rebuildSurfaceNormals(new Float32Array(buffer,p.positions,p.vertexCount*3),new Uint32Array(buffer,p.indices,p.indexCount),normals,smoothingRounds(p.system)));
  rebuilt++;vertices+=p.vertexCount;
 }
 fs.writeFileSync(file,Buffer.from(buffer));
});
console.log(`Rebuilt normals of ${rebuilt} structures (${vertices.toLocaleString()} vertices).`);

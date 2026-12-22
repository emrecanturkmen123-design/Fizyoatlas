import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {decodeVitrin} from '../app/vitrin.ts';
import manifest from '../app/vitrin-parts.ts';
import {unpackModel} from '../app/model-pack.ts';

// The showcase surfaces must stand for the same atlas parts, in the same place, on both sides of the body.
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json','utf8')),byId=new Map(atlas.parts.map(p=>[p.id,p]));
const files=fs.readdirSync('public/models/vitrin');assert.deepEqual(files,[manifest.url.split('/').pop()],'only the current showcase file is published');
const packed=fs.readFileSync('public'+manifest.url);assert.equal(packed.length,manifest.gzipBytes);
const raw=gunzipSync(packed),{buffer,fibre,tissue}=decodeVitrin(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));
const chunks=new Map(),chunk=i=>{if(!chunks.has(i)){const c=atlas.chunks[i],b=gunzipSync(fs.readFileSync('public'+(c.gzip??c.url)));const a=b.buffer.slice(b.byteOffset,b.byteOffset+b.length);chunks.set(i,a.byteLength===c.bytes?a:unpackModel(a));}return chunks.get(i);};
/** Distance from sampled points to the nearest vertex of the other surface, on a 6 mm grid. */
function distances(from,to){
 const grid=new Map(),cell=.006,key=(x,y,z)=>x*73856093^y*19349663^z*83492791;for(let i=0;i<to.length;i+=3){const k=key(...[0,1,2].map(d=>Math.floor(to[i+d]/cell)));grid.has(k)?grid.get(k).push(i):grid.set(k,[i]);}
 const out=[],step=Math.max(1,Math.floor(from.length/3/400))*3;
 for(let i=0;i<from.length;i+=step){let best=.03**2;const c=[0,1,2].map(d=>Math.floor(from[i+d]/cell));for(let r=0;r<=5&&best>((r-1)*cell)**2;r++)for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++)for(let z=-r;z<=r;z++){if(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))!==r)continue;for(const j of grid.get(key(c[0]+x,c[1]+y,c[2]+z))??[])best=Math.min(best,(from[i]-to[j])**2+(from[i+1]-to[j+1])**2+(from[i+2]-to[j+2])**2);}out.push(Math.sqrt(best)*1000);}
 return out.sort((a,b)=>a-b);
}
let base=0,triangles=0;const rows=[],seen=new Set();
for(const p of manifest.parts){
 const n=p.vertexCount,position=new Float32Array(buffer,p.positions,n*3),normal=new Int16Array(buffer,p.normals,n*3),index=new Uint32Array(buffer,p.indices,p.indexCount);
 assert(index.every(i=>i<n)&&position.every(Number.isFinite),p.left+' geometry');
 for(let i=0;i<n;i++)assert(Math.abs(Math.hypot(normal[i*3],normal[i*3+1],normal[i*3+2])/32767-1)<.02,p.left+' normals');
 let out=0,area=0;for(let t=0;t<index.length;t+=3){const [a,b,c]=[index[t]*3,index[t+1]*3,index[t+2]*3],u=[0,1,2].map(d=>position[b+d]-position[a+d]),v=[0,1,2].map(d=>position[c+d]-position[a+d]),x=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],size=Math.hypot(...x);area+=size;if([0,1,2].reduce((s,d)=>s+x[d]*(normal[a+d]+normal[b+d]+normal[c+d]),0)>0)out+=size;}
 assert(out/area>.985,`${p.left} faces look outwards (${out/area})`);
 for(let i=base;i<base+n;i++)for(let d=0;d<3;d++)assert(Math.abs(fibre[i*3+d])<25000,p.left+' fibre coordinate');
 for(const [id,sign] of [[p.left,1],[p.right,-1]]){
  if(!id)continue;const part=byId.get(id);assert(part&&!seen.has(id),id+' is one atlas part');seen.add(id);assert(id==='FJ1448'||part.system==='muscular');if(id!=='FJ1448')assert.match(part.name,sign>0?/\bleft\b/i:/\bright\b/i);
  const own=Float32Array.from(position,(v,i)=>i%3?v:v*sign),site=new Float32Array(chunk(part.chunk),part.positions,part.vertexCount*3),a=distances(own,site),b=distances(site,own);rows.push({name:part.name,own:a[a.length>>1],ownP90:a[Math.floor(a.length*.9)],site:b[b.length>>1],siteP90:b[Math.floor(b.length*.9)]});
 }
 base+=n;triangles+=p.indexCount/3;
}
assert.equal(base,manifest.vertices);assert.equal(triangles,manifest.triangles);assert.equal(tissue.length,base*2);
if(process.argv.includes('--table'))for(const r of rows.sort((a,b)=>b.siteP90-a.siteP90))console.log(r.name.padEnd(46),[r.own,r.ownP90,r.site,r.siteP90].map(v=>v.toFixed(1).padStart(5)).join(' '));
for(const r of rows)assert(r.own<6&&r.site<6,`${r.name} stays on the atlas muscle (${r.own.toFixed(1)}, ${r.site.toFixed(1)} mm)`);
console.log(`Showcase surfaces: ${seen.size} atlas parts, ${triangles} triangles on file, all in place.`);

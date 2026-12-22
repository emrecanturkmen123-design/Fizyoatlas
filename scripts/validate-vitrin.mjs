import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {decodeVitrin,vitrinFileOf,vitrinParts} from '../app/vitrin.ts';
import manifest from '../app/vitrin-parts.ts';
import {requiredParts} from '../app/model-demand.ts';
import {DEFAULT_VISIBLE} from '../app/anatomy.ts';
import {unpackModel} from '../app/model-pack.ts';

// The showcase surfaces must stand for the same atlas parts, in the same place, on both sides of the body.
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json','utf8')),byId=new Map(atlas.parts.map(p=>[p.id,p]));
assert.deepEqual(fs.readdirSync('public/models/vitrin').sort(),manifest.map(f=>f.url.split('/').pop()).sort(),'only the current showcase files are published');
const chunks=new Map(),chunk=i=>{if(!chunks.has(i)){const c=atlas.chunks[i],b=gunzipSync(fs.readFileSync('public'+(c.gzip??c.url)));const a=b.buffer.slice(b.byteOffset,b.byteOffset+b.length);chunks.set(i,a.byteLength===c.bytes?a:unpackModel(a));}return chunks.get(i);};
/** Distance from sampled points to the nearest vertex of the other surface, on a 6 mm grid. */
function distances(from,to){
 const grid=new Map(),cell=.006,key=(x,y,z)=>x*73856093^y*19349663^z*83492791;for(let i=0;i<to.length;i+=3){const k=key(...[0,1,2].map(d=>Math.floor(to[i+d]/cell)));grid.has(k)?grid.get(k).push(i):grid.set(k,[i]);}
 const out=[],step=Math.max(1,Math.floor(from.length/3/400))*3;
 for(let i=0;i<from.length;i+=step){let best=.03**2;const c=[0,1,2].map(d=>Math.floor(from[i+d]/cell));for(let r=0;r<=5&&best>((r-1)*cell)**2;r++)for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++)for(let z=-r;z<=r;z++){if(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))!==r)continue;for(const j of grid.get(key(c[0]+x,c[1]+y,c[2]+z))??[])best=Math.min(best,(from[i]-to[j])**2+(from[i+1]-to[j+1])**2+(from[i+2]-to[j+2])**2);}out.push(Math.sqrt(best)*1000);}
 return out.sort((a,b)=>a-b);
}
let total=0;const rows=[],faces=[],seen=new Set();
// In the atlas itself the names of this pair are on the wrong side of the body; the surfaces follow the place, not the name.
const swapped=new Set(['FJ1469','FJ1469M']);
for(const file of manifest){
const packed=fs.readFileSync('public'+file.url);assert.equal(packed.length,file.gzipBytes);
const raw=gunzipSync(packed),data=()=>raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),{buffer,fibre,tissue}=decodeVitrin(file,data());let base=0,triangles=0;
assert.throws(()=>decodeVitrin(file,new TextEncoder().encode('<!doctype html><title>x</title>').buffer),'a wrong answer from the server is refused, so that the atlas muscles take over');
for(const p of file.parts){
 const n=p.vertexCount,position=new Float32Array(buffer,p.positions,n*3),normal=new Int16Array(buffer,p.normals,n*3),index=new Uint32Array(buffer,p.indices,p.indexCount);
 assert(index.every(i=>i<n)&&position.every(Number.isFinite),p.left+' geometry');
 for(let i=0;i<n;i++)assert(Math.abs(Math.hypot(normal[i*3],normal[i*3+1],normal[i*3+2])/32767-1)<.02,p.left+' normals');
 let out=0,area=0;for(let t=0;t<index.length;t+=3){const [a,b,c]=[index[t]*3,index[t+1]*3,index[t+2]*3],u=[0,1,2].map(d=>position[b+d]-position[a+d]),v=[0,1,2].map(d=>position[c+d]-position[a+d]),x=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],size=Math.hypot(...x);area+=size;if([0,1,2].reduce((s,d)=>s+x[d]*(normal[a+d]+normal[b+d]+normal[c+d]),0)>0)out+=size;}
 faces.push([p.left[0],out/area]);assert(out/area>.95,`${p.left} faces look outwards (${out/area})`);
 for(let i=base;i<base+n;i++)for(let d=0;d<3;d++)assert(Math.abs(fibre[i*3+d])<25000,p.left+' fibre coordinate');
 for(const [ids,sign] of [[p.left,1],[p.right,-1]])for(const id of ids){
  const part=byId.get(id);assert(part&&!seen.has(id),id+' is one atlas part');seen.add(id);assert(id==='FJ1448'||part.system==='muscular');if(/\b(left|right)\b/i.test(part.name)&&p.right.length&&!swapped.has(id))assert.match(part.name,sign>0?/\bleft\b/i:/\bright\b/i);
  const own=Float32Array.from(position,(v,i)=>i%3?v:v*sign),site=new Float32Array(chunk(part.chunk),part.positions,part.vertexCount*3),a=distances(own,site),b=distances(site,own);rows.push({id,name:part.name,own:a[a.length>>1],ownP90:a[Math.floor(a.length*.9)],site:b[b.length>>1],siteP90:b[Math.floor(b.length*.9)]});
 }
 base+=n;triangles+=p.indexCount/3;
}
assert.equal(base,file.vertices);assert.equal(triangles,file.triangles);assert.equal(tissue.length,base*4);total+=triangles;
// The sheath in front of the rectus lies last in the index, where a tap can leave it out.
for(const [i,g] of await vitrinParts(atlas,file,data())){const at=g.index.array,mark=g.getAttribute('tissue'),flesh=g.userData.fleshCount;assert.equal(flesh!==undefined,!!file.parts.find(p=>p.left.includes(atlas.parts[i].id)||p.right.includes(atlas.parts[i].id)).sheath);if(flesh===undefined)continue;assert(flesh>0&&flesh<at.length);for(let t=0;t<at.length;t+=3)assert.equal(mark.getZ(at[t])+mark.getZ(at[t+1])+mark.getZ(at[t+2])>1.499,t>=flesh);}
}
assert.deepEqual([...seen].sort(),atlas.parts.filter(p=>p.system==='muscular'||p.id==='FJ1448').map(p=>p.id).sort(),'every muscle of the atlas has its surface');
// The first view asks for no atlas file that holds muscles only.
const first=requiredParts(atlas,{explode:0,visible:DEFAULT_VISIBLE,selected:[],isolate:false,view:'front',rotate:false,reset:0});assert(first.some(p=>p.system==='muscular'));
const old=new Set(first.filter(p=>!vitrinFileOf.has(p.id)).map(p=>p.chunk));for(const c of old)assert(atlas.parts.some(p=>p.chunk===c&&!vitrinFileOf.has(p.id)));
const saved=[...new Set(first.map(p=>p.chunk))].filter(c=>!old.has(c)).reduce((n,c)=>n+atlas.chunks[c].gzipBytes,0),added=manifest.reduce((n,f)=>n+f.gzipBytes,0);assert(added<saved,'the showcase files replace a larger download');

if(process.argv.includes('--table'))console.log('least outward faces',faces.sort((a,b)=>a[1]-b[1]).slice(0,8).map(([id,v])=>`${byId.get(id).name} ${v.toFixed(3)}`).join(', '));
if(process.argv.includes('--table'))for(const r of rows.sort((a,b)=>b.siteP90-a.siteP90))console.log(r.name.padEnd(46),[r.own,r.ownP90,r.site,r.siteP90].map(v=>v.toFixed(1).padStart(5)).join(' '));
for(const r of rows)assert(r.own<6&&r.site<6,`${r.name} stays on the atlas muscle (${r.own.toFixed(1)}, ${r.site.toFixed(1)} mm)`);
console.log(`Showcase surfaces: ${seen.size} atlas parts, ${total} triangles on file, all in place; ${(added/1e6).toFixed(2)} MB instead of ${(saved/1e6).toFixed(2)} MB.`);

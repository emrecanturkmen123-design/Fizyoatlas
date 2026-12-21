// Writes the download copy of every anatomy chunk. File names carry a content hash, so a changed
// model always gets a new address and public/_headers can let browsers keep the old one for good.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {constants,gzipSync} from 'node:zlib';
import {smoothingRounds} from './surface-normals.mjs';
import './register-typescript.mjs';
const {PACK_MAGIC,PACK_HEADER,PART_FIELDS,GRID,EdgeWalk,octahedral,surfaceNormals,zigzag}=await import('../app/model-pack.ts');

const snap=(v,step)=>Math.sign(v)*Math.round(Math.abs(v)/step)*step;
/** Encoder for the format described in app/model-pack.ts. */
function packModel(source,parts){
 const buffer=source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength),codes=[],residual=[[],[],[]],normalResidual=[[],[]],table=[],oct=new Int32Array(2),want=new Int32Array(2);let vertices=0;
 for(const p of parts){
  const P=new Float32Array(buffer,p.positions,p.vertexCount*3),N=new Int16Array(buffer,p.normals,p.vertexCount*3),X=new Uint32Array(buffer,p.indices,p.indexCount),grid=Int32Array.from(P,v=>Math.round(v/GRID)),min=[Infinity,Infinity,Infinity];
  for(let i=0;i<grid.length;i++)min[i%3]=Math.min(min[i%3],grid[i]);
  const n=p.vertexCount,byEdge=new Map(),used=new Uint8Array(X.length/3),fresh=new Int32Array(n).fill(-1),original=[],q=new Int32Array(n*3),index=new Uint32Array(X.length),walk=new EdgeWalk(n,X.length);
  for(let i=0;i<X.length;i+=3)for(let k=0;k<3;k++){const key=X[i+k]*n+X[i+(k+1)%3],list=byEdge.get(key);if(list)list.push(i+k);else byEdge.set(key,[i+k]);}
  const add=(v,guess)=>{const made=original.length;for(let k=0;k<3;k++){q[made*3+k]=grid[v*3+k];residual[k].push(zigzag(grid[v*3+k]-guess[k]));}fresh[v]=made;original.push(v);return made;};
  const follow=v=>{const m=original.length*3-3;return add(v,m<0?min:[q[m],q[m+1],q[m+2]]);};
  const reference=v=>{if(fresh[v]<0){codes.push(0);return follow(v);}codes.push(original.length-fresh[v]);return fresh[v];};
  let seed=0;
  for(let i=0;i<X.length;){
   let a,b,c;
   if(walk.pop()){
    b=walk.b;c=walk.c;const corner=byEdge.get(original[b]*n+original[c])?.find(e=>!used[Math.floor(e/3)]);
    if(corner===undefined){codes.push(1);continue;}
    const t=Math.floor(corner/3),v=X[t*3+(corner+2)%3];used[t]=1;
    if(fresh[v]<0){codes.push(0);const d=walk.opposite*3;a=add(v,[0,1,2].map(k=>q[b*3+k]+q[c*3+k]-q[d+k]));}else{a=fresh[v];codes.push(original.length-a+1);}
   }else{while(used[seed])seed++;used[seed]=1;a=reference(X[seed*3]);b=reference(X[seed*3+1]);c=reference(X[seed*3+2]);}
   index[i++]=a;index[i++]=b;index[i++]=c;walk.triangle(a,b,c);
  }
  for(let v=0;v<n;v++)if(fresh[v]<0)follow(v);
  // Smoothed normals differ more from the plain surface; coarser corrections (at most 1.2 degrees off, usually far less) keep them as small as before.
  const sums=surfaceNormals(q,index),step=!p.source&&smoothingRounds(p.system)?4:1;
  original.forEach((v,i)=>{octahedral(sums[i*3],sums[i*3+1],sums[i*3+2],oct);octahedral(N[v*3],N[v*3+1],N[v*3+2],want);for(let k=0;k<2;k++)normalResidual[k].push(zigzag(snap(want[k]-oct[k],step)));});
  if(p.tendonBoundary)for(const v of original)codes.push(v);
  table.push(p.positions,p.normals,p.indices,n,p.indexCount,p.tendonBoundary?1:0,...min);vertices+=n;
 }
 const header=Buffer.from(Int32Array.from([PACK_MAGIC,source.byteLength,parts.length,codes.length,vertices,...table]).buffer);
 if(header.length!==(PACK_HEADER+parts.length*PART_FIELDS)*4)throw new Error('Unexpected part table');
 const planes=(values,count)=>Array.from({length:count},(_,b)=>Buffer.from(values.map(v=>{if(v>=2**(count*8))throw new Error('Value does not fit the packed model');return v>>>b*8&255;})));
 return Buffer.concat([header,...planes(codes,3),...residual.flatMap(r=>planes(r,3)),...normalResidual.flatMap(r=>planes(r,2))]);
}

/** Smallest of a few equivalent gzip encodings. Lower memory levels start new blocks sooner, which suits the byte planes. */
const smallestGzip=data=>[4,5,6].flatMap(memLevel=>[constants.Z_DEFAULT_STRATEGY,constants.Z_FILTERED].map(strategy=>gzipSync(data,{level:9,memLevel,strategy}))).reduce((a,b)=>b.length<a.length?b:a);

const base=new URL('../public/models/',import.meta.url),path=new URL('atlas.json',base),atlas=JSON.parse(fs.readFileSync(path));
fs.rmSync(new URL('packed/',base),{recursive:true,force:true});fs.mkdirSync(new URL('packed/',base));let bytes=0;
atlas.chunks.forEach((c,i)=>{
 const name=c.url.split('/').pop(),packed=smallestGzip(packModel(fs.readFileSync(new URL(name,base)),atlas.parts.filter(p=>p.chunk===i))),hash=createHash('sha256').update(packed).digest('hex').slice(0,10);
 c.gzip=`/models/packed/${name.replace(/\.bin$/,'')}.${hash}.gz`;c.gzipBytes=packed.length;fs.writeFileSync(new URL(c.gzip.slice('/models/'.length),base),packed);fs.rmSync(new URL(name+'.gz',base),{force:true});bytes+=packed.length;
});
fs.writeFileSync(path,JSON.stringify(atlas));console.log(`atlas.json: ${(bytes/1e6).toFixed(1)} MB compressed download`);

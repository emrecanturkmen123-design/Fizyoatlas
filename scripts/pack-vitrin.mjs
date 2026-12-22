// Packs the showcase muscles made by scripts/vitrin/*.py: node scripts/pack-vitrin.mjs FOLDER
// FOLDER holds vitrin.bin (positions, normals, indices), extra.bin (Int16 per vertex: fibre x, y, z, tendon, shade, sheath) and parts.json.
// Output, inside one gzip per file: Uint32 length of the packed model, the packed model, then the extra values as byte planes of
// differences to the previous vertex. Only the left side is stored; app/vitrin.ts mirrors it, at x = `mirror` where that is not 0.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {packModel,smallestGzip} from './pack-model.mjs';
import './register-typescript.mjs';
const {zigzag}=await import('../app/model-pack.ts');
const folder=process.argv[2],read=n=>fs.readFileSync(path.join(folder,n)),parts=JSON.parse(read('parts.json')),all=read('vitrin.bin'),raw=read('extra.bin'),extra=new Int16Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)),K=6;
let first=0;for(const p of parts){p.first=first;first+=p.vertexCount;}
const out=new URL('../public/models/vitrin/',import.meta.url),files=[];fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
for(const name of ['govde','kol','bacak','yuz']){
 // Each file gets its own model buffer with its parts one after the other.
 const own=parts.filter(p=>p.file===name),pieces=[],orders=[];let bytes=0;
 const take=(start,length)=>{const at=bytes,b=Buffer.alloc(Math.ceil(length/4)*4);all.copy(b,0,start,start+length);pieces.push(b);bytes+=b.length;return at;};
 const table=own.map(p=>({...p,positions:take(p.positions,p.vertexCount*12),normals:take(p.normals,p.vertexCount*6),indices:take(p.indices,p.indexCount*4)}));
 const model=packModel(Buffer.concat(pieces),table.map(p=>({...p,source:undefined,system:'muscular'})),orders),columns=Array.from({length:K},()=>[]);
 own.forEach((p,i)=>{const last=new Array(K).fill(0);for(const v of orders[i])for(let k=0;k<K;k++){const x=extra[(p.first+v)*K+k];columns[k].push(zigzag(x-last[k]));last[k]=x;}});
 const plane=(values,shift)=>Buffer.from(values.map(v=>v>>>shift&255)),length=Buffer.alloc(4);length.writeUInt32LE(model.length);
 const packed=smallestGzip(Buffer.concat([length,model,...columns.flatMap((c,k)=>k<3?[plane(c,0),plane(c,8)]:[plane(c,0)])])),hash=createHash('sha256').update(packed).digest('hex').slice(0,10),url=`/models/vitrin/${name}.${hash}.gz`;
 fs.writeFileSync(new URL(`${name}.${hash}.gz`,out),packed);
 files.push({url,gzipBytes:packed.length,bytes,vertices:own.reduce((n,p)=>n+p.vertexCount,0),triangles:own.reduce((n,p)=>n+p.indexCount/3,0),parts:table.map(({left,right,mirror,sheath,positions,normals,indices,vertexCount,indexCount})=>({left,right,...(mirror?{mirror}:{}),...(sheath?{sheath}:{}),positions,normals,indices,vertexCount,indexCount}))});
 console.log(`${name}: ${packed.length} bytes, ${own.length} surfaces, ${files.at(-1).triangles} triangles`);
}
fs.writeFileSync(new URL('../app/vitrin-parts.ts',import.meta.url),'// Written by scripts/pack-vitrin.mjs.\nexport interface VitrinPart {left:string[];right:string[];mirror?:number;sheath?:boolean;positions:number;normals:number;indices:number;vertexCount:number;indexCount:number}\nexport interface VitrinFile {url:string;gzipBytes:number;bytes:number;vertices:number;triangles:number;parts:VitrinPart[]}\nconst files:VitrinFile[]=[\n'+files.map(f=>JSON.stringify(f)).join(',\n')+'\n];\nexport default files;\n');

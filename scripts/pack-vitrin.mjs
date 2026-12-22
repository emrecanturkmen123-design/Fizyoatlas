// Packs the showcase muscles made by scripts/vitrin/*.py: node scripts/pack-vitrin.mjs FOLDER
// FOLDER holds vitrin.bin (positions, normals, indices), extra.bin (Int16 per vertex: fibre x, y, z, tendon, shade) and parts.json.
// Output, inside one gzip: Uint32 length of the packed model, the packed model, then the extra values as byte planes of
// differences to the previous vertex. Only the left side is stored; app/vitrin.ts mirrors it.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {packModel,smallestGzip} from './pack-model.mjs';
import './register-typescript.mjs';
const {zigzag}=await import('../app/model-pack.ts');
const folder=process.argv[2],read=n=>fs.readFileSync(path.join(folder,n)),parts=JSON.parse(read('parts.json')),source=read('vitrin.bin'),raw=read('extra.bin'),extra=new Int16Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)),orders=[];
const model=packModel(source,parts.map(p=>({...p,system:'muscular'})),orders),columns=[[],[],[],[],[]];let base=0;
parts.forEach((p,i)=>{const last=[0,0,0,0,0];for(const v of orders[i])for(let k=0;k<5;k++){const x=extra[(base+v)*5+k];columns[k].push(zigzag(x-last[k]));last[k]=x;}base+=p.vertexCount;});
const plane=(values,shift)=>Buffer.from(values.map(v=>v>>>shift&255)),length=Buffer.alloc(4);length.writeUInt32LE(model.length);
const packed=smallestGzip(Buffer.concat([length,model,...columns.flatMap((c,k)=>k<3?[plane(c,0),plane(c,8)]:[plane(c,0)])])),hash=createHash('sha256').update(packed).digest('hex').slice(0,10),out=new URL('../public/models/vitrin/',import.meta.url);
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);fs.writeFileSync(new URL(`torso.${hash}.gz`,out),packed);
fs.writeFileSync(new URL('../app/vitrin-parts.ts',import.meta.url),'// Written by scripts/pack-vitrin.mjs.\nexport default '+JSON.stringify({url:`/models/vitrin/torso.${hash}.gz`,gzipBytes:packed.length,bytes:source.length,vertices:base,triangles:parts.reduce((n,p)=>n+p.indexCount/3,0),parts:parts.map(({left,right,positions,normals,indices,vertexCount,indexCount})=>({left,right,positions,normals,indices,vertexCount,indexCount}))})+';\n');
console.log(`vitrin: ${packed.length} bytes, ${base} vertices`);

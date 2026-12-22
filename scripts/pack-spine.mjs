// Packs the spine clinic's models made by scripts/spine/*.py: node scripts/pack-spine.mjs disk=FOLDER sinir=FOLDER
// Each FOLDER holds spine.bin (positions, normals, indices) and parts.json. The page loads these files only when it needs them.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {packModel,smallestGzip} from './pack-model.mjs';
const out=new URL('../public/models/omurga/',import.meta.url),target=new URL('../app/spine-parts.json',import.meta.url),table=fs.existsSync(target)?JSON.parse(fs.readFileSync(target,'utf8')):{};
fs.mkdirSync(out,{recursive:true});
for(const [name,folder] of process.argv.slice(2).map(a=>a.split('='))){
 const bin=fs.readFileSync(path.join(folder,'spine.bin')),{parts,levels}=JSON.parse(fs.readFileSync(path.join(folder,'parts.json'),'utf8'));
 const packed=smallestGzip(packModel(bin,parts.map(p=>({...p,system:'skeletal',source:'Z-Anatomy'})))),hash=createHash('sha256').update(packed).digest('hex').slice(0,10),file=`${name}.${hash}.gz`;
 for(const old of fs.readdirSync(out))if(old.startsWith(name+'.'))fs.rmSync(new URL(old,out));
 fs.writeFileSync(new URL(file,out),packed);
 table[name]={url:'/models/omurga/'+file,bytes:bin.length,gzipBytes:packed.length,...(levels?{levels}:{}),parts:parts.map(p=>({...p,bounds:p.bounds.map(b=>b.map(v=>Math.round(v*1e4)/1e4))}))};
 console.log(name,parts.length,'parts',bin.length,'->',packed.length,'bytes');
}
fs.writeFileSync(target,JSON.stringify(table)+'\n');

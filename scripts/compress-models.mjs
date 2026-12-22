// Writes the download copy of every anatomy chunk. File names carry a content hash, so a changed
// model always gets a new address and public/_headers can let browsers keep the old one for good.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {packModel,smallestGzip} from './pack-model.mjs';

const base=new URL('../public/models/',import.meta.url),path=new URL('atlas.json',base),atlas=JSON.parse(fs.readFileSync(path));
fs.rmSync(new URL('packed/',base),{recursive:true,force:true});fs.mkdirSync(new URL('packed/',base));let bytes=0;
atlas.chunks.forEach((c,i)=>{
 const name=c.url.split('/').pop(),packed=smallestGzip(packModel(fs.readFileSync(new URL(name,base)),atlas.parts.filter(p=>p.chunk===i))),hash=createHash('sha256').update(packed).digest('hex').slice(0,10);
 c.gzip=`/models/packed/${name.replace(/\.bin$/,'')}.${hash}.gz`;c.gzipBytes=packed.length;fs.writeFileSync(new URL(c.gzip.slice('/models/'.length),base),packed);fs.rmSync(new URL(name+'.gz',base),{force:true});bytes+=packed.length;
});
fs.writeFileSync(path,JSON.stringify(atlas));console.log(`atlas.json: ${(bytes/1e6).toFixed(1)} MB compressed download`);

// BodyParts3D holds the three parts of longus colli on the left only. The right ones are their mirror image, as for the limb muscles whose id ends in M.
import fs from 'node:fs';
const root='public',file=root+'/models/atlas.json',atlas=JSON.parse(fs.readFileSync(file)),url='/models/neck-mirror.bin';
if(atlas.parts.some(p=>p.id==='FJ1557M'))throw new Error('already mirrored');
const chunks=[];let size=0;const add=b=>{const pad=(4-size%4)%4;if(pad){chunks.push(Buffer.alloc(pad));size+=pad;}const at=size;chunks.push(b);size+=b.length;return at;};
for(const id of ['FJ1557','FJ1600','FJ1601']){
 const p=atlas.parts.find(p=>p.id===id),raw=fs.readFileSync(root+atlas.chunks[p.chunk].url),take=(at,n)=>Buffer.from(raw.subarray(at,at+n));
 const v=take(p.positions,p.vertexCount*12),n=take(p.normals,p.vertexCount*6),f=take(p.indices,p.indexCount*4);
 for(let i=0;i<p.vertexCount;i++){v.writeFloatLE(-v.readFloatLE(i*12),i*12);n.writeInt16LE(Math.max(-32767,-n.readInt16LE(i*6)),i*6);}
 for(let i=0;i<p.indexCount;i+=3){const b=f.readUInt32LE(i*4+4),c=f.readUInt32LE(i*4+8);f.writeUInt32LE(c,i*4+4);f.writeUInt32LE(b,i*4+8);}
 const [lo,hi]=p.bounds,part={...p,id:id+'M',name:p.name.replace('left','right'),conceptId:id+'M',chunk:atlas.chunks.length,positions:add(v),normals:add(n),indices:add(f),bounds:[[-hi[0],lo[1],lo[2]],[-lo[0],hi[1],hi[2]]]};
 atlas.parts.push(part);atlas.concepts.push({id:part.id,name:part.name,elements:[part.id]});atlas.triangles+=p.indexCount/3;
}
fs.writeFileSync(root+url,Buffer.concat(chunks));atlas.chunks.push({url,bytes:size});fs.writeFileSync(file,JSON.stringify(atlas));console.log('mirrored longus colli',size);

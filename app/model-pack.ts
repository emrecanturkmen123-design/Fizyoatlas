/** Compact download format for the anatomy chunks; scripts/compress-models.mjs writes it.
 *
 * unpackModel() rebuilds a buffer with exactly the layout of the source .bin, so the part offsets
 * in atlas.json apply to both. Positions are rounded to a shared 0.01 mm grid, normals to 10-bit
 * octahedral precision. Triangles are kept exactly, but triangles and vertices are stored in a
 * connected walk across the surface, which makes each value predictable from its neighbours.
 *
 * File: Int32 header [magic, output bytes, part count, code count, vertex count], then PART_FIELDS
 * Int32 values per part, then byte planes (low bytes first) of the unsigned streams:
 * codes (3 planes), x, y, z residuals (3 planes each), normal u, v residuals (2 planes each).
 */
export const PACK_MAGIC=0x315a4946,PACK_HEADER=5,PART_FIELDS=9,GRID=1e-5,NORMAL_STEPS=511;
export const zigzag=(v:number)=>(v<<1)^(v>>31);
const unzigzag=(v:number)=>(v>>>1)^-(v&1);

/** Edges of decoded triangles that still wait for the triangle on their other side. */
export class EdgeWalk{
 private head:Int32Array;private next:Int32Array;private to:Int32Array;private from:Int32Array;private across:Int32Array;private open:Uint8Array;private below:Int32Array;private count=0;private top=-1;
 b=0;c=0;opposite=0;
 constructor(vertices:number,indices:number){this.head=new Int32Array(vertices).fill(-1);this.next=new Int32Array(indices);this.to=new Int32Array(indices);this.from=new Int32Array(indices);this.across=new Int32Array(indices);this.open=new Uint8Array(indices);this.below=new Int32Array(indices);}
 /** Registers one directed edge, or closes the matching edge of a neighbouring triangle. */
 edge(a:number,b:number,opposite:number){
  for(let e=this.head[b];e>=0;e=this.next[e])if(this.to[e]===a&&this.open[e]){this.open[e]=0;return;}
  const e=this.count++;this.from[e]=a;this.to[e]=b;this.across[e]=opposite;this.open[e]=1;this.next[e]=this.head[a];this.head[a]=e;this.below[e]=this.top;this.top=e;
 }
 triangle(a:number,b:number,c:number){this.edge(a,b,c);this.edge(b,c,a);this.edge(c,a,b);}
 /** Takes the newest open edge, oriented the way the missing neighbour uses it. */
 pop(){
  while(this.top>=0&&!this.open[this.top])this.top=this.below[this.top];
  if(this.top<0)return false;
  const e=this.top;this.top=this.below[e];this.open[e]=0;this.b=this.to[e];this.c=this.from[e];this.opposite=this.across[e];return true;
 }
}

/** Sums the triangle normals around each vertex; the stored normals are small corrections to these. */
export function surfaceNormals(q:Int32Array,index:Uint32Array){
 const n=new Float64Array(q.length);
 for(let i=0;i<index.length;i+=3){
  const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3,ux=q[b]-q[a],uy=q[b+1]-q[a+1],uz=q[b+2]-q[a+2],vx=q[c]-q[a],vy=q[c+1]-q[a+1],vz=q[c+2]-q[a+2];
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  n[a]+=x;n[a+1]+=y;n[a+2]+=z;n[b]+=x;n[b+1]+=y;n[b+2]+=z;n[c]+=x;n[c+1]+=y;n[c+2]+=z;
 }
 return n;
}
/** Octahedral projection; returns u and v packed as two integers in `out`. */
export function octahedral(x:number,y:number,z:number,out:Int32Array){
 const s=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;let u=x/s,v=y/s;
 if(z<0){const t=u;u=(1-Math.abs(v))*(t>=0?1:-1);v=(1-Math.abs(t))*(v>=0?1:-1);}
 out[0]=Math.round(u*NORMAL_STEPS);out[1]=Math.round(v*NORMAL_STEPS);
}

export const isPackedModel=(data:ArrayBuffer)=>data.byteLength>=PACK_HEADER*4&&new DataView(data).getInt32(0,true)===PACK_MAGIC;

export function unpackModel(data:ArrayBuffer):ArrayBuffer{
 const head=new Int32Array(data,0,PACK_HEADER),[,bytes,partCount,codeCount,vertexTotal]=head,parts=new Int32Array(data,PACK_HEADER*4,partCount*PART_FIELDS),body=new Uint8Array(data,(PACK_HEADER+partCount*PART_FIELDS)*4);
 if(body.length!==codeCount*3+vertexTotal*13)throw new Error('An anatomy file was incomplete. Please reload the viewer.');
 const xs=codeCount*3,ys=xs+vertexTotal*3,zs=ys+vertexTotal*3,us=zs+vertexTotal*3,vs=us+vertexTotal*2;
 const wide=(start:number,length:number,i:number)=>body[start+i]|body[start+length+i]<<8|body[start+length*2+i]<<16;
 const output=new ArrayBuffer(bytes),oct=new Int32Array(2);let code=0,base=0;
 for(let p=0;p<partCount;p++){
  const [positions,normals,indices,vertexCount,indexCount,ordered,minX,minY,minZ]=parts.subarray(p*PART_FIELDS,(p+1)*PART_FIELDS);
  const q=new Int32Array(vertexCount*3),index=new Uint32Array(output,indices,indexCount),walk=new EdgeWalk(vertexCount,indexCount);let made=0;
  const read=()=>wide(0,codeCount,code++);
  const add=(x:number,y:number,z:number)=>{const i=base+made,o=made*3;q[o]=x+unzigzag(wide(xs,vertexTotal,i));q[o+1]=y+unzigzag(wide(ys,vertexTotal,i));q[o+2]=z+unzigzag(wide(zs,vertexTotal,i));return made++;};
  const follow=()=>{const o=made*3-3;return made?add(q[o],q[o+1],q[o+2]):add(minX,minY,minZ);};
  for(let i=0;i<indexCount;){
   let a:number,b:number,c:number;
   if(walk.pop()){
    const k=read();if(k===1)continue;
    b=walk.b;c=walk.c;const d=walk.opposite*3,e=b*3,f=c*3;
    a=k===0?add(q[e]+q[f]-q[d],q[e+1]+q[f+1]-q[d+1],q[e+2]+q[f+2]-q[d+2]):made-k+1;
   }else{let k=read();a=k?made-k:follow();k=read();b=k?made-k:follow();k=read();c=k?made-k:follow();}
   index[i++]=a;index[i++]=b;index[i++]=c;walk.triangle(a,b,c);
  }
  while(made<vertexCount)follow();
  const sums=surfaceNormals(q,index),position=new Float32Array(output,positions,vertexCount*3),normal=new Int16Array(output,normals,vertexCount*3);
  // Parts whose vertices are referenced by number elsewhere also store their original order.
  const order=ordered?Uint32Array.from({length:vertexCount},read):undefined;
  for(let i=0;i<vertexCount;i++){
   const s=i*3,t=(order?order[i]:i)*3,j=base+i;octahedral(sums[s],sums[s+1],sums[s+2],oct);
   let x=(oct[0]+unzigzag(body[us+j]|body[us+vertexTotal+j]<<8))/NORMAL_STEPS,y=(oct[1]+unzigzag(body[vs+j]|body[vs+vertexTotal+j]<<8))/NORMAL_STEPS;const z=1-Math.abs(x)-Math.abs(y);
   if(z<0){const h=x;x=(1-Math.abs(y))*(h>=0?1:-1);y=(1-Math.abs(h))*(y>=0?1:-1);}
   const l=32767/Math.sqrt(x*x+y*y+z*z);
   normal[t]=Math.round(x*l);normal[t+1]=Math.round(y*l);normal[t+2]=Math.round(z*l);
   position[t]=q[s]*GRID;position[t+1]=q[s+1]*GRID;position[t+2]=q[s+2]*GRID;
  }
  if(order)for(let i=0;i<indexCount;i++)index[i]=order[index[i]];
  base+=vertexCount;
 }
 return output;
}

import * as T from 'three';
import {GRID} from './model-pack';
import type {BoneArea} from './bone-areas';
export const AREA_SLOTS=12;
/** Unmarked bone wins where no area reaches this far (tenths of a millimetre); it closes hairline gaps between areas. */
const EDGE=-3;
const SCALE=4096;
export interface AreaSurface {position:Float32Array;normal:Float32Array;index:Uint32Array;/** Points by x, then y, then z: the order of the file. */order:number[]}
/** Halves the longest edge until none is longer than `step` mm, so that borders can run across long triangles.
 * scripts/bone_area_lib.py (split) does exactly the same; whole numbers make both sides find the same points. */
export function areaSurface(position:ArrayLike<number>,normal:ArrayLike<number>,index:ArrayLike<number>,step:number):AreaSurface{
 const X:number[]=[],Y:number[]=[],Z:number[]=[],N:number[]=[],ids=new Map<string,number>(),limit=(step*100*SCALE)**2;
 const point=(x:number,y:number,z:number,nx:number,ny:number,nz:number,add:boolean)=>{
  const key=x+','+y+','+z;let id=ids.get(key);
  if(id===undefined){ids.set(key,id=X.length);X.push(x);Y.push(y);Z.push(z);N.push(nx,ny,nz);}
  else if(add){N[id*3]!+=nx;N[id*3+1]!+=ny;N[id*3+2]!+=nz;}
  return id;
 };
 const whole=(v:number)=>Math.floor(v/GRID+.5)*SCALE,first=Array.from({length:position.length/3},(_,i)=>point(whole(position[i*3]!),whole(position[i*3+1]!),whole(position[i*3+2]!),normal[i*3]!,normal[i*3+1]!,normal[i*3+2]!,true));
 const unit=(i:number)=>{const l=Math.hypot(N[i*3]!,N[i*3+1]!,N[i*3+2]!)||1;N[i*3]!/=l;N[i*3+1]!/=l;N[i*3+2]!/=l;};
 for(let i=0;i<X.length;i++)unit(i);
 const stack:number[]=Array.from(index,i=>first[i]!),out:number[]=[];
 while(stack.length){
  const c=stack.pop()!,b=stack.pop()!,a=stack.pop()!,t=[a,b,c];let at=0,d=-1,mx=0,my=0,mz=0;
  for(let i=0;i<3;i++){
   const p=t[i]!,q=t[(i+1)%3]!,dx=X[p]!-X[q]!,dy=Y[p]!-Y[q]!,dz=Z[p]!-Z[q]!,e=dx*dx+dy*dy+dz*dz,x=(X[p]!+X[q]!)/2,y=(Y[p]!+Y[q]!)/2,z=(Z[p]!+Z[q]!)/2;
   if(e>d||e===d&&(x>mx||x===mx&&(y>my||y===my&&z>mz))){at=i;d=e;mx=x;my=y;mz=z;}
  }
  if(d<=limit){if(a!==b&&b!==c&&c!==a)out.push(a,b,c);continue;}
  const p=t[at]!,q=t[(at+1)%3]!,r=t[(at+2)%3]!,known=X.length,m=point(mx,my,mz,N[p*3]!+N[q*3]!,N[p*3+1]!+N[q*3+1]!,N[p*3+2]!+N[q*3+2]!,false);
  if(m===known)unit(m);
  stack.push(p,m,r,m,q,r);
 }
 return {position:Float32Array.from({length:X.length*3},(_,i)=>[X,Y,Z][i%3]![Math.floor(i/3)]!*GRID/SCALE),normal:Float32Array.from(N),index:Uint32Array.from(out),order:X.map((_,i)=>i).sort((a,b)=>X[a]!-X[b]!||Y[a]!-Y[b]!||Z[a]!-Z[b]!)};
}
/** Puts the values of the file, sorted by position, on the points of the surface. */
export function areaValues(order:readonly number[],data:Int8Array,used:number){
 if(data.length!==order.length*used)throw new Error('Bone areas do not belong to this model.');
 const values=new Int8Array(order.length*AREA_SLOTS).fill(-127);
 order.forEach((point,rank)=>values.set(data.subarray(rank*used,(rank+1)*used),point*AREA_SLOTS));
 return values;
}
/** The strongest area at a point of a triangle, or -1 on unmarked bone. */
export function areaIndex(values:Int8Array,corners:readonly number[],weights:readonly number[]){
 let best=EDGE,found=-1;
 for(let k=0;k<AREA_SLOTS;k++){const v=corners.reduce((sum,c,i)=>sum+values[c*AREA_SLOTS+k]!*weights[i]!,0);if(v>best){best=v;found=k;}}
 return found;
}
export interface AreaMesh {mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;setActive(key?:string):void;at(hit:T.Intersection):string|undefined;dispose():void}
export function createAreaMesh(source:T.BufferGeometry,data:Int8Array,areas:readonly BoneArea[],step:number):AreaMesh{
 const surface=areaSurface(source.getAttribute('position').array,source.getAttribute('normal').array,source.index!.array,step),values=areaValues(surface.order,data,areas.length),geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(surface.position,3));geometry.setAttribute('normal',new T.BufferAttribute(surface.normal,3));geometry.setIndex(new T.BufferAttribute(surface.index,1));
 geometry.boundingBox=source.boundingBox;geometry.boundingSphere=source.boundingSphere;
 const interleaved=new T.InterleavedBuffer(values,AREA_SLOTS);
 ['areaA','areaB','areaC'].forEach((name,i)=>geometry.setAttribute(name,new T.InterleavedBufferAttribute(interleaved,4,i*4)));
 const colors={value:Array.from({length:AREA_SLOTS},(_,i)=>new T.Color(areas[i]?.color??'#e6dcc8'))},active={value:-1};
 // A little own light keeps the shaded side close to the colour in the list.
 // Drawn over the same bone of the atlas, a hair nearer to the eye.
 const material=new T.MeshStandardMaterial({color:'#ece3d2',roughness:.62,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{areaColors:colors,areaActive:active});
  shader.vertexShader='attribute vec4 areaA;attribute vec4 areaB;attribute vec4 areaC;varying vec4 vAreaA;varying vec4 vAreaB;varying vec4 vAreaC;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAreaA=areaA;vAreaB=areaB;vAreaC=areaC;');
  shader.fragmentShader='uniform vec3 areaColors[12];uniform int areaActive;varying vec4 vAreaA;varying vec4 vAreaB;varying vec4 vAreaC;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{
 float v[12];v[0]=vAreaA.x;v[1]=vAreaA.y;v[2]=vAreaA.z;v[3]=vAreaA.w;v[4]=vAreaB.x;v[5]=vAreaB.y;v[6]=vAreaB.z;v[7]=vAreaB.w;v[8]=vAreaC.x;v[9]=vAreaC.y;v[10]=vAreaC.z;v[11]=vAreaC.w;
 float best=${EDGE.toFixed(1)},next=-1000.0;int found=-1;
 for(int k=0;k<12;k++){if(v[k]>best){next=best;best=v[k];found=k;}else next=max(next,v[k]);}
 vec3 bone=diffuseColor.rgb,paint=bone;
 for(int k=0;k<12;k++)if(k==found)paint=areaColors[k];
 if(areaActive>=0&&found!=areaActive)paint=mix(bone,paint,0.22);
 float gap=best-next,edge=1.0-smoothstep(0.6,1.8,gap/max(fwidth(gap),0.0001));
 diffuseColor.rgb=mix(paint,paint*(areaActive<0||found==areaActive?0.55:0.85),edge);
}`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*0.22;');
 };
 const mesh=new T.Mesh(geometry,material),point=new T.Vector3(),triangle=new T.Triangle(),weight=new T.Vector3();
 return {mesh,
  setActive(key){active.value=key===undefined?-1:areas.findIndex(a=>a.key===key);},
  at(hit){
   if(!hit.face)return;const {a,b,c}=hit.face,position=geometry.getAttribute('position');
   triangle.a.fromBufferAttribute(position,a);triangle.b.fromBufferAttribute(position,b);triangle.c.fromBufferAttribute(position,c);
   if(!triangle.getBarycoord(mesh.worldToLocal(point.copy(hit.point)),weight))return;
   return areas[areaIndex(values,[a,b,c],weight.toArray())]?.key;
  },
  dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();},
 };
}

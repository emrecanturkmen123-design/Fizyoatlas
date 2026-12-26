import * as T from 'three';
import {GRID} from './model-pack';
import type {BoneArea} from './bone-areas';
export const AREA_SLOTS=8;
/** Unmarked bone wins where no area reaches this far (tenths of a millimetre); it closes hairline gaps between areas. */
const EDGE=-3;
/** Puts the values of the file, sorted by position, back on the vertices of the downloaded bone. */
export function areaValues(position:ArrayLike<number>,data:Int8Array){
 const count=position.length/3;if(data.length!==count*AREA_SLOTS)throw new Error('Bone areas do not belong to this model.');
 const grid=Int32Array.from({length:count*3},(_,i)=>Math.round(position[i]!/GRID)),order=Array.from({length:count},(_,i)=>i).sort((a,b)=>grid[a*3]!-grid[b*3]!||grid[a*3+1]!-grid[b*3+1]!||grid[a*3+2]!-grid[b*3+2]!),values=new Int8Array(data.length);
 order.forEach((vertex,rank)=>values.set(data.subarray(rank*AREA_SLOTS,(rank+1)*AREA_SLOTS),vertex*AREA_SLOTS));
 return values;
}
/** The strongest area at a point of a triangle, or -1 on unmarked bone. */
export function areaIndex(values:Int8Array,corners:readonly number[],weights:readonly number[]){
 let best=EDGE,found=-1;
 for(let k=0;k<AREA_SLOTS;k++){const v=corners.reduce((sum,c,i)=>sum+values[c*AREA_SLOTS+k]!*weights[i]!,0);if(v>best){best=v;found=k;}}
 return found;
}
export interface AreaMesh {mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;setActive(key?:string):void;at(hit:T.Intersection):string|undefined;dispose():void}
export function createAreaMesh(source:T.BufferGeometry,data:Int8Array,areas:readonly BoneArea[]):AreaMesh{
 const geometry=new T.BufferGeometry(),values=areaValues(source.getAttribute('position').array,data);
 geometry.setAttribute('position',source.getAttribute('position'));geometry.setAttribute('normal',source.getAttribute('normal'));geometry.setIndex(source.index);
 geometry.boundingBox=source.boundingBox;geometry.boundingSphere=source.boundingSphere;
 const interleaved=new T.InterleavedBuffer(values,AREA_SLOTS);
 geometry.setAttribute('areaA',new T.InterleavedBufferAttribute(interleaved,4,0));geometry.setAttribute('areaB',new T.InterleavedBufferAttribute(interleaved,4,4));
 const colors={value:Array.from({length:AREA_SLOTS},(_,i)=>new T.Color(areas[i]?.color??'#e6dcc8'))},active={value:-1};
 // A little own light keeps the shaded side close to the colour in the list.
 // Drawn over the same bone of the atlas, a hair nearer to the eye.
 const material=new T.MeshStandardMaterial({color:'#ece3d2',roughness:.62,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{areaColors:colors,areaActive:active});
  shader.vertexShader='attribute vec4 areaA;attribute vec4 areaB;varying vec4 vAreaA;varying vec4 vAreaB;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAreaA=areaA;vAreaB=areaB;');
  shader.fragmentShader='uniform vec3 areaColors[8];uniform int areaActive;varying vec4 vAreaA;varying vec4 vAreaB;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{
 float v[8];v[0]=vAreaA.x;v[1]=vAreaA.y;v[2]=vAreaA.z;v[3]=vAreaA.w;v[4]=vAreaB.x;v[5]=vAreaB.y;v[6]=vAreaB.z;v[7]=vAreaB.w;
 float best=${EDGE.toFixed(1)},next=-1000.0;int found=-1;
 for(int k=0;k<8;k++){if(v[k]>best){next=best;best=v[k];found=k;}else next=max(next,v[k]);}
 vec3 bone=diffuseColor.rgb,paint=bone;
 for(int k=0;k<8;k++)if(k==found)paint=areaColors[k];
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
  // Position, normal and index belong to the atlas and stay on the graphics card.
  dispose(){mesh.removeFromParent();geometry.deleteAttribute('position');geometry.deleteAttribute('normal');geometry.setIndex(null);geometry.dispose();material.dispose();},
 };
}

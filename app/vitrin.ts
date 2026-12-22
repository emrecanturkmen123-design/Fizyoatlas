/** Showcase muscles of the whole body: smoothed surfaces with fibres, tendons and soft shade.
 *
 * They take the place of the atlas muscles in the study model and in the movement scenes. Part ids, selection,
 * separation and hiding stay with the atlas; the atlas files of the muscles are only fetched when these fail.
 * scripts/vitrin/ makes them from the unreduced Z-Anatomy surfaces; the fibre direction is measured on the grooves
 * of that source, never invented. The files hold the left side, and the right side is its mirror image.
 */
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {Atlas} from './anatomy';
import {gunzipModel} from './model-download';
import {unpackModel} from './model-pack';
import files,{type VitrinFile} from './vitrin-parts';

const unzigzag=(v:number)=>(v>>>1)^-(v&1);
/** `?vitrin=0` shows the plain atlas, for comparison. */
export const vitrinEnabled=()=>typeof location==='undefined'||new URLSearchParams(location.search).get('vitrin')!=='0';
export const vitrinFiles=files;
/** Atlas part id -> number of its showcase file. */
export const vitrinFileOf=new Map(files.flatMap((f,i)=>f.parts.flatMap(p=>[...p.left,...p.right].map(id=>[id,i] as const))));

/** Splits the unzipped file into the model buffer, [fibre x, y, z] and [tendon, shade, sheath, 0] per vertex. */
export function decodeVitrin(file:VitrinFile,data:ArrayBuffer){
 const length=new DataView(data).getUint32(0,true),n=file.vertices,body=new Uint8Array(data,4+length);
 if(body.length!==n*9)throw new Error('The showcase model was incomplete.');
 const buffer=unpackModel(data.slice(4,4+length)),fibre=new Int16Array(n*3),tissue=new Uint8Array(n*4);let base=0;
 for(const p of file.parts){
  const last=[0,0,0,0,0,0];
  for(let i=base;i<base+p.vertexCount;i++){
   for(let k=0;k<3;k++)fibre[i*3+k]=last[k]+=unzigzag(body[n*2*k+i]|body[n*(2*k+1)+i]<<8);
   for(let k=0;k<3;k++)tissue[i*4+k]=Math.round((last[3+k]+=unzigzag(body[n*(6+k)+i]))*255/63);
  }
  base+=p.vertexCount;
 }
 return {buffer,fibre,tissue};
}

/** Lets the page answer touches between two pieces of work. */
const breathe=()=>new Promise<void>(done=>setTimeout(done));

/** The surfaces of one unzipped file, per atlas part. */
export async function vitrinParts(atlas:Atlas,file:VitrinFile,data:ArrayBuffer){
 const {buffer,fibre,tissue}=decodeVitrin(file,data),index=new Map(atlas.parts.map((p,i)=>[p.id,i])),parts=new Map<number,T.BufferGeometry>();let base=0;
 for(const [at,p] of file.parts.entries()){
  const n=p.vertexCount;if(at%8===0)await breathe();
  for(const [ids,mirror] of [[p.left,false],[p.right,true]] as const)for(const id of ids){
   const i=index.get(id);if(i===undefined)continue;
   const position=new Float32Array(buffer,p.positions,n*3).slice(),normal=new Int16Array(buffer,p.normals,n*3).slice(),triangles=new Uint32Array(buffer,p.indices,p.indexCount).slice(),marks=tissue.subarray(base*4,(base+n)*4);
   if(mirror){for(let v=0;v<n;v++){position[v*3]=2*(p.mirror??0)-position[v*3];normal[v*3]*=-1;}for(let t=0;t<triangles.length;t+=3){const swap=triangles[t];triangles[t]=triangles[t+1];triangles[t+1]=swap;}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(position,3));g.setAttribute('normal',new T.BufferAttribute(normal,3,true));
   if(p.sheath){
    // The sheath goes last, so that a tap can leave it out while it is hidden.
    const covers=(t:number)=>marks[triangles[t]*4+2]+marks[triangles[t+1]*4+2]+marks[triangles[t+2]*4+2]>382,order:number[]=[],sheath:number[]=[];
    for(let t=0;t<triangles.length;t+=3)(covers(t)?sheath:order).push(triangles[t],triangles[t+1],triangles[t+2]);
    triangles.set(order);triangles.set(sheath,order.length);g.userData.fleshCount=order.length;
   }
   g.setIndex(new T.BufferAttribute(triangles,1));
   g.setAttribute('partIndex',new T.BufferAttribute(new Float32Array(n).fill(i),1));g.setAttribute('fibre',new T.BufferAttribute(fibre.subarray(base*3,(base+n)*3),3));g.setAttribute('tissue',new T.BufferAttribute(marks,4,true));
   g.computeBoundingBox();g.computeBoundingSphere();parts.set(i,g);
  }
  base+=n;
 }
 return parts;
}

/** One mesh for drawing, and the same surfaces per atlas part for picking and for the movement scenes. */
export async function loadVitrin(atlas:Atlas,file:VitrinFile,signal:AbortSignal){
 const response=await fetch(file.url,{signal});if(!response.ok)throw new Error('The showcase model could not be loaded.');
 const data=await gunzipModel(await response.arrayBuffer());await breathe();
 const parts=await vitrinParts(atlas,file,data);await breathe();
 // Outer muscles first, so that the covered ones behind them are mostly skipped by the depth test.
 const light=(g:T.BufferGeometry)=>{const a=g.getAttribute('tissue');let sum=0;for(let i=0;i<a.count;i++)sum+=a.getY(i);return sum/a.count;},order=[...parts.values()].map(g=>({g,light:light(g)})).sort((a,b)=>b.light-a.light).map(x=>x.g);
 const merged=mergeGeometries(order,false);if(!merged)throw new Error('Could not assemble the showcase model.');
 await breathe();return {merged,parts};
}

/** Smooth tiling noise, shared by every scene. Read through a coordinate that is constant along the fibres, it turns into fibres. */
let noise:T.Data3DTexture|undefined;
export function fibreTexture(){
 if(noise)return noise;
 const size=64,cells=16,step=size/cells,data=new Uint8Array(size**3);let seed=7;
 const lattice=Float32Array.from({length:cells**3},()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32;}),at=(x:number,y:number,z:number)=>lattice[((z%cells)*cells+y%cells)*cells+x%cells],ease=Array.from({length:step},(_,i)=>{const t=i/step;return t*t*(3-2*t);}),mix=(a:number,b:number,t:number)=>a+(b-a)*t;
 for(let z=0,o=0;z<size;z++)for(let y=0;y<size;y++)for(let x=0;x<size;x++,o++){
  const i=x/step|0,j=y/step|0,k=z/step|0,u=ease[x%step],v=ease[y%step],w=ease[z%step];
  data[o]=255*mix(mix(mix(at(i,j,k),at(i+1,j,k),u),mix(at(i,j+1,k),at(i+1,j+1,k),u),v),mix(mix(at(i,j,k+1),at(i+1,j,k+1),u),mix(at(i,j+1,k+1),at(i+1,j+1,k+1),u),v),w);
 }
 const texture=new T.Data3DTexture(data,size,size,size);texture.format=T.RedFormat;texture.wrapS=texture.wrapT=texture.wrapR=T.RepeatWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.unpackAlignment=1;texture.needsUpdate=true;return noise=texture;
}

/** Frees the graphics memory; the next scene uploads the texture again. */
export const releaseFibres=()=>noise?.dispose();

/** Adds fibres, tendon colour and the shade of touching neighbours to the atlas muscle material. Call after the atlas patches are in. */
export function vitrinShader(shader:{uniforms:Record<string,{value:unknown}>;vertexShader:string;fragmentShader:string},{neighbours,sheath}:{neighbours:{value:number};sheath:{value:number}}){
 shader.uniforms.fibreMap={value:fibreTexture()};shader.uniforms.neighbours=neighbours;shader.uniforms.sheath=sheath;
 shader.vertexShader='attribute vec3 fibre;attribute vec4 tissue;varying vec3 vFibre;varying vec3 vTissue;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFibre=fibre*1e-4;vTissue=tissue.xyz;');
 shader.fragmentShader='precision highp sampler3D;uniform sampler3D fibreMap;uniform float neighbours;uniform float sheath;varying vec3 vFibre;varying vec3 vTissue;\n'+shader.fragmentShader
  .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(sheath<.5&&vTissue.z>.5)discard;')
  .replace('#include <color_fragment>',`#include <color_fragment>
 float bundle=texture(fibreMap,vFibre*17.).r,strand=texture(fibreMap,vFibre*52.+.31).r;
 float tendon=smoothstep(.06,.94,vTissue.x+(bundle-.5)*.35*vTissue.x*(1.-vTissue.x)*4.),shade=vTissue.y;
 float grain=(bundle-.5)*1.15+(strand-.5)*.95;
 vec3 flesh=diffuseColor.rgb*(1.+grain*.62);flesh.gb*=1.+grain*.22;
 vec3 sinew=vec3(.84,.66,.54)*(1.+grain*.11);
 diffuseColor.rgb=mix(flesh,sinew,tendon);`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor-grain*.10,.42,tendon);')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float height=(bundle*.00075+strand*.00022)*mix(1.,.45,tendon);vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1)*faceDirection;
 normal=normalize(abs(det)*normal-sign(det)*(dFdx(height)*r1+dFdy(height)*r2));}`)
  .replace('#include <aomap_fragment>',`float open=mix(1.,mix(.16,1.,smoothstep(.0,.92,shade)),neighbours);
 reflectedLight.indirectDiffuse*=open;reflectedLight.indirectSpecular*=open*open;reflectedLight.directDiffuse*=mix(.42,1.,open);reflectedLight.directSpecular*=open;`);
}

const alone={neighbours:{value:0},sheath:{value:1}};
/** Gives a movement muscle its fibres and tendons. The material keeps its own colour, which carries the role. */
export function fibreMaterial<M extends T.Material>(material:M,geometry:T.BufferGeometry){
 if(!geometry.getAttribute('tissue'))return material;
 material.onBeforeCompile=shader=>vitrinShader(shader,alone);material.customProgramCacheKey=()=>'vitrin-motion';return material;
}

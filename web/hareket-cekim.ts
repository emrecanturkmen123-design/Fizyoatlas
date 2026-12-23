/** Contact sheets of the movement muscles for checking them by eye: every pose from the front, the side and the back.
 *  Uses the same rigs as the app. Not part of the build. `window.cek(joint,moves,options)` returns a data URL. */
import * as T from 'three';
import type {Atlas,SceneState} from '../app/anatomy';
import {loadVitrin,vitrinFiles} from '../app/vitrin';
import {createShoulderRig,updateShoulderRig,disposeShoulderRig} from '../app/shoulder-muscles';
import {createMuscleRig,updateMuscleRig,disposeMuscleRig} from '../app/anatomical-muscles';
import {createLimbRig,updateLimbRig,disposeLimbRig} from '../app/limb-muscles';
import {createHandRig,updateHandRig,disposeHandRig} from '../app/hand-rig';
import {createGaitRig,updateGaitRig,disposeGaitRig} from '../app/gait-rig';
import {createKneeTendonRig,updateKneeTendonRig,disposeKneeTendonRig,patellaMatrix} from '../app/knee-tendon';
import {lowerMatrices,lowerSegment,lowerAnchor} from '../app/lower-motion';
import {kneeMatrices,kneeSegment,kneeAnchor} from '../app/knee-motion';
import {elbowMatrices,elbowSegment} from '../app/elbow-motion';
import {jointAnchors,motionSegment,poseMatrices} from '../app/shoulder-motion';
import {handBone} from '../app/hand-motion';
import {decodeModelResponse} from '../app/model-download';

const atlas:Atlas=await fetch('/models/atlas.json').then(r=>r.json()),geo=new Map<string,T.BufferGeometry>();
await Promise.all(vitrinFiles.map(async f=>{const {parts}=await loadVitrin(atlas,f,new AbortController().signal);parts.forEach((g,i)=>geo.set(atlas.parts[i].id,g));}));
await Promise.all(atlas.chunks.map(async(c,ci)=>{const r=await fetch(c.gzip??c.url),b=await decodeModelResponse(r,c.bytes,!!c.gzip);for(const p of atlas.parts){if(p.chunk!==ci||geo.has(p.id))continue;const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(b,p.positions,p.vertexCount*3),3));g.setAttribute('normal',new T.BufferAttribute(new Int16Array(b,p.normals,p.vertexCount*3),3,true));g.setIndex(new T.BufferAttribute(new Uint32Array(b,p.indices,p.indexCount),1));geo.set(p.id,g);}}));
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});document.body.appendChild(renderer.domElement as unknown as Node);renderer.outputColorSpace=T.SRGBColorSpace;
const bone=new T.MeshStandardMaterial({color:0xe5d6b1,roughness:.65,side:T.DoubleSide});
export interface Options {side?:'left'|'right';steps?:number[];views?:string[];tile?:number;size?:number;center?:number[];extra?:Record<string,unknown>;hide?:string;perStep?:boolean}
function build(joint:string,id:string,o:Options){
 const side=o.side??'right',base={id,side,playing:false,motion:true,anatomicalMuscles:true,antagonists:true,tendons:true,plane:false,progress:0,...o.extra};
 const scene=new T.Scene();scene.background=new T.Color(0xf4efec);scene.add(new T.HemisphereLight(0xffffff,0xb9a9a0,2.1));
 const bones=atlas.parts.filter(p=>p.system==='skeletal'&&geo.has(p.id)&&joint!=='gait').map(p=>{const mesh=new T.Mesh(geo.get(p.id)!,bone);mesh.matrixAutoUpdate=false;scene.add(mesh);return {p,mesh};});
 const pose=(f:(p:typeof atlas.parts[number])=>T.Matrix4|undefined)=>bones.forEach(({p,mesh})=>{const m=f(p);mesh.matrix.copy(m??new T.Matrix4());mesh.matrixWorldNeedsUpdate=true;});
 let update:(n:number)=>void,done=()=>{},center:T.Vector3,size:number,group:T.Object3D;
 if(joint==='shoulder'){const s={...base,cuff:true,scapula:true} as never,rig=createShoulderRig(atlas,geo,s);group=rig.group;center=jointAnchors(atlas,side).shoulder.clone().add(new T.Vector3(side==='right'?.02:-.02,-.05,0));size=.24;
  update=n=>{const q={...(s as object),progress:n} as never;updateShoulderRig(rig,q);const m=poseMatrices(atlas,q);pose(p=>{const g=motionSegment(p,q) as number;return g===1?m.upper:g===2?m.lower:g?m.scapula:undefined;});};done=()=>disposeShoulderRig(rig);}
 else if(joint==='elbow'&&/flexion|extension/.test(id)){const rig=createMuscleRig(atlas,geo,side,true);group=rig.group;center=jointAnchors(atlas,side).elbow.clone().add(new T.Vector3(0,.06,.04));size=.24;
  update=n=>{const q={...base,progress:n} as never;updateMuscleRig(rig,q);const m=elbowMatrices(atlas,q);pose(p=>{const g=elbowSegment(p,q) as number;return g===1?m.upper:g===2?m.lower:undefined;});};done=()=>disposeMuscleRig(rig);}
 else if(joint==='hand'){const s={...base,digit:'all'} as never,rig=createHandRig(atlas,geo,s);group=rig.group;bones.filter(b=>handBone(b.p,side)).forEach(b=>{b.mesh.visible=false;});const box=new T.Box3();bones.filter(b=>handBone(b.p,side)).forEach(b=>box.expandByObject(b.mesh));center=box.getCenter(new T.Vector3()).add(new T.Vector3(0,.03,.02));size=.15;
  update=n=>updateHandRig(rig,{...(s as object),progress:n} as never);done=()=>disposeHandRig(rig);}
 else if(joint==='gait'){const rig=createGaitRig(atlas,geo);group=rig.group;center=new T.Vector3(0,.5,.4);size=.56;update=n=>{updateGaitRig(rig,{progress:n,playing:false,speed:1,muscles:true,plane:false} as never);center.z=rig.pose.root.elements[14];};done=()=>disposeGaitRig(rig);}
 else{
  const key=joint==='knee'?'knee':joint==='elbow'?'elbow':'lower',state=(n:number)=>({[key]:{...base,...(key==='lower'?{joint}:{}),progress:n}}) as unknown as SceneState,rig=createLimbRig(atlas,geo,state(0));group=rig.group;
  center=joint==='knee'?kneeAnchor(atlas,side).clone().add(new T.Vector3(0,0,-.03)):joint==='elbow'?jointAnchors(atlas,side).elbow.clone().add(new T.Vector3(0,.02,.1)):lowerAnchor(atlas,{joint,side} as never).clone().add(new T.Vector3(0,joint==='hip'?-.08:.12,0));size=joint==='hip'?.34:joint==='knee'?.3:.22;
  const cap=joint==='knee'?createKneeTendonRig(atlas,geo,state(0).knee!):undefined;if(cap)scene.add(cap.mesh);
  update=n=>{const s=state(n);updateLimbRig(rig,s);if(cap)updateKneeTendonRig(cap,s.knee!);const m=joint==='knee'?kneeMatrices(atlas,s.knee!):joint==='elbow'?elbowMatrices(atlas,s.elbow!):lowerMatrices(atlas,s.lower!);
   pose(p=>{if(joint==='knee'&&p.name.toLowerCase()===side+' patella')return patellaMatrix(atlas,s.knee!);const g=(joint==='knee'?kneeSegment(p,s.knee!):joint==='elbow'?elbowSegment(p,s.elbow!):lowerSegment(p,s.lower!)) as number;return g===1?m.upper:g===2?m.lower:undefined;});};done=()=>{disposeLimbRig(rig);if(cap)disposeKneeTendonRig(cap);};
 }
 scene.add(group);return {scene,update,done,group,center:o.center?new T.Vector3(...o.center):center,size:o.size??size,side};
}
const views:Record<string,(side:string)=>number[]>={on:()=>[0,.02,1],yan:s=>[s==='right'?-1:1,.02,0],arka:()=>[0,.02,-1],ic:s=>[s==='right'?1:-1,.02,0],ust:()=>[0,1,.02],alt:()=>[0,-1,.02]};
/** One row per movement with all views for each step; with `perStep`, one row per step instead. */
function cek(joint:string,moves:string[],o:Options={}){
 const steps=o.steps??[0,50,100],angles=o.views??['on','yan','arka'],tile=o.tile??170,fold=!!o.perStep,columns=(fold?1:steps.length)*angles.length,rows=moves.length*(fold?steps.length:1);renderer.setPixelRatio(1);renderer.setSize(columns*tile,rows*tile);renderer.setScissorTest(true);
 moves.forEach((id,row)=>{const b=build(joint,id,o),light=new T.DirectionalLight(0xffffff,2.2);b.scene.add(light,light.target);
  if(o.hide){const r=new RegExp(o.hide,'i');b.group.traverse(m=>{if(m instanceof T.Mesh&&r.test(atlas.parts.find(p=>p.id===m.userData.partId)?.name??''))m.visible=false;});}
  steps.forEach((n,i)=>{b.update(n);b.scene.updateMatrixWorld(true);angles.forEach((v,j)=>{const d=new T.Vector3(...views[v](b.side)).normalize(),c=new T.OrthographicCamera(-b.size,b.size,b.size,-b.size,.01,6);c.position.copy(b.center).addScaledVector(d,3);if(v==='ust'||v==='alt')c.up.set(0,0,-1);c.lookAt(b.center);light.position.copy(c.position).add(new T.Vector3(.8,1.4,0));light.target.position.copy(b.center);light.target.updateMatrixWorld();
   const x=((fold?0:i*angles.length)+j)*tile,y=(rows-1-(fold?row*steps.length+i:row))*tile;renderer.setViewport(x,y,tile-2,tile-2);renderer.setScissor(x,y,tile-2,tile-2);renderer.render(b.scene,c);});});b.done();});
 return renderer.domElement.toDataURL('image/jpeg',.86);
}
/** Per muscle at one step: share of edges stretched over 2×, worst edge, surface area against rest. */
function olc(joint:string,id:string,step:number,o:Options={}){
 const b=build(joint,id,o);b.update(step);const rows:string[]=[];
 b.group.traverse(m=>{if(!(m instanceof T.Mesh)||!m.userData.partId)return;const part=atlas.parts.find(p=>p.id===m.userData.partId)!;if(part.system==='skeletal'||!m.visible)return;
  const v=m.geometry.attributes.position.array as ArrayLike<number>,rest=geo.get(part.id)!.attributes.position.array as ArrayLike<number>,ix=m.geometry.index;if(!ix||rest.length!==v.length)return;let long=0,worst=0,n=0,a0=0,a1=0;
  const len=(q:ArrayLike<number>,a:number,c:number)=>Math.hypot(q[a*3]-q[c*3],q[a*3+1]-q[c*3+1],q[a*3+2]-q[c*3+2]),area=(q:ArrayLike<number>,x:number,y:number,z:number)=>{const e=len(q,x,y),f=len(q,y,z),g=len(q,z,x),s=(e+f+g)/2;return Math.sqrt(Math.max(0,s*(s-e)*(s-f)*(s-g)));};
  for(let i=0;i<ix.count;i+=3){const x=ix.getX(i),y=ix.getX(i+1),z=ix.getX(i+2);a0+=area(rest,x,y,z);a1+=area(v,x,y,z);for(const [p,q] of [[x,y],[y,z],[z,x]]){const r=len(rest,p,q);if(r<.0004)continue;const k=len(v,p,q)/r;n++;if(k>2)long++;worst=Math.max(worst,k);}}
  rows.push(`${part.name}|${(long/n*100).toFixed(1)}|${worst.toFixed(1)}|${(a1/a0).toFixed(2)}`);});
 b.done();return rows;
}
Object.assign(window,{cek,olc,hazir:true});

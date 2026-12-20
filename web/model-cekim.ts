/** Development only: photographs the 3D atlas from the right side for the measurement drawings.
 * The arm is a separate layer. In a strict side view (orthographic) sagittal movement is a plain
 * 2D rotation, so the page can turn this layer to any angle. Not part of the production build. */
import * as T from 'three';
import type {Atlas,Part} from '../app/anatomy';
import {decodeModelResponse} from '../app/model-download';
import {armSegment,around} from '../app/shoulder-motion';

const atlas:Atlas=await fetch('/models/atlas.json').then(r=>r.json());
const buffers=new Map<number,Promise<ArrayBuffer>>();
const chunk=(i:number)=>{if(!buffers.has(i)){const c=atlas.chunks[i];buffers.set(i,fetch(c.gzip??c.url).then(r=>decodeModelResponse(r,c.bytes,!!c.gzip)));}return buffers.get(i)!;};
async function geometry(p:Part){const b=await chunk(p.chunk),g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(b.slice(p.positions,p.positions+p.vertexCount*12)),3));
 g.setIndex(new T.BufferAttribute(new Uint32Array(b.slice(p.indices,p.indices+p.indexCount*4)),1));g.computeVertexNormals();return g;}
const named=(name:string)=>atlas.parts.find(p=>p.name===name)!;
const extreme=(g:T.BufferGeometry,axis:'x'|'y'|'z',sign:number,keep=(_:T.Vector3)=>true)=>{const a=g.getAttribute('position'),v=new T.Vector3();let best:T.Vector3|undefined;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a as T.BufferAttribute,i);if(keep(v)&&(!best||sign*v[axis]>sign*best[axis]))best=v.clone();}return best!;};

// Landmarks, read from the bones.
const humerus=await geometry(named('Right humerus')),scapula=await geometry(named('Right scapula')),femur=await geometry(named('Right femur')),radius=await geometry(named('Right radius')),ulna=await geometry(named('Right ulna'));
/** Middle of the lateral face of the acromion: the bone within 8 mm of its outermost point. */
const acromion=(()=>{const tip=extreme(scapula,'x',-1),a=scapula.getAttribute('position'),v=new T.Vector3(),sum=new T.Vector3();let n=0;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a as T.BufferAttribute,i);if(v.x<tip.x+.008&&v.y>1.39){sum.add(v);n++;}}return sum.divideScalar(n);})();
const epicondyle=extreme(humerus,'x',-1,v=>v.y<1.15),trochanter=extreme(femur,'x',-1,v=>v.y>.8);
const head=new T.Vector3(-.1587,1.3883,-.0148);
const up=new T.Vector3(0,1,0),side=new T.Vector3(1,0,0),front=new T.Vector3(0,0,1);

// Neutral start: arm beside the trunk (no abduction), palm towards the body.
const adduct=around(head,front,Math.atan2(head.x-(epicondyle.x+.028),head.y-epicondyle.y));
const radial=extreme(radius,'y',1),ulnar=extreme(ulna,'y',-1),forearmAxis=radial.clone().sub(ulnar).normalize();
const twist=(t:number)=>around(ulnar,forearmAxis,T.MathUtils.degToRad(85)*t);
/** The model stands with a slightly bent elbow; the measurement needs a straight one. */
const elbow=new T.Vector3(0,1.125,-.032),straighten=(t:number)=>around(elbow,side,T.MathUtils.degToRad(19)*t),bendAt=(v:T.Vector3)=>T.MathUtils.smoothstep(elbow.y+.035-v.y,0,.07);
const trunkTilt=Math.atan2(trochanter.z-acromion.z,acromion.y-trochanter.y);
const level=around(acromion,side,-trunkTilt*-1);

// Skin: right of this line is the arm.
const cut=(y:number)=>{const points=[[.6,-.2],[.82,-.194],[.94,-.187],[1.02,-.169],[1.14,-.157],[1.3,-.15],[1.36,-.142],[1.46,-.128]];for(let i=1;i<points.length;i++)if(y<points[i][0]||i===points.length-1){const [a,x]=points[i-1],[b,z]=points[i];return x+(z-x)*Math.max(0,Math.min(1,(y-a)/(b-a)));}return 0;};
function split(g:T.BufferGeometry,keep:(v:T.Vector3)=>boolean){const a=g.getAttribute('position') as T.BufferAttribute,n=g.index!.array,out:number[]=[],v=new T.Vector3(),flag=Array.from({length:a.count},(_,i)=>keep(v.fromBufferAttribute(a,i)));for(let i=0;i<n.length;i+=3)if([0,1,2].filter(k=>flag[n[i+k]]).length>=2)out.push(n[i],n[i+1],n[i+2]);const r=g.clone();r.setIndex(out);return r;}
const isArm=(v:T.Vector3)=>v.y>.6&&v.y<1.46&&v.x<cut(v.y),isLeft=(v:T.Vector3)=>v.y>.6&&v.y<1.46&&-v.x<cut(v.y);
/** Closes the opening the arm leaves, so the chest wall stays whole. */
function close(g:T.BufferGeometry){const n=g.index!.array,edges=new Map<string,[number,number]>(),a=g.getAttribute('position') as T.BufferAttribute;
 for(let i=0;i<n.length;i+=3)for(let k=0;k<3;k++){const p=n[i+k],q=n[i+(k+1)%3],back=q+'_'+p;if(edges.has(back))edges.delete(back);else edges.set(p+'_'+q,[p,q]);}
 const next=new Map([...edges.values()]),extra:number[]=[],index=[...n],base=a.count;let made=0;
 while(next.size){const start=next.keys().next().value!,loop=[start];let at=next.get(start)!;next.delete(start);while(at!==start&&next.has(at)){loop.push(at);const to=next.get(at)!;next.delete(at);at=to;}
  if(loop.length<20)continue;const ring=loop.map(i=>new T.Vector3().fromBufferAttribute(a,i));if(Math.abs(ring[0].x)<.08||ring[0].y<1)continue;
  for(let n=0;n<25;n++){const old=ring.map(p=>p.clone());ring.forEach((p,i)=>p.copy(old[(i+old.length-1)%old.length]).add(old[(i+1)%old.length]).multiplyScalar(.5));}
  ring.forEach((p,i)=>a.setXYZ(loop[i],p.x,p.y,p.z));
  const c=new T.Vector3(),v=new T.Vector3();loop.forEach(i=>c.add(v.fromBufferAttribute(a,i)));c.divideScalar(loop.length);if(Math.abs(c.x)<.1||c.y<1.1)continue;
  c.x+=Math.sign(c.x)*.012;extra.push(c.x,c.y,c.z);loop.forEach((p,i)=>index.push(loop[(i+1)%loop.length],p,base+made));made++;}
 const r=new T.BufferGeometry();r.setAttribute('position',new T.BufferAttribute(new Float32Array([...(a.array as Float32Array),...extra]),3));r.setIndex(index);r.computeVertexNormals();return r;}
const bend=(g:T.BufferGeometry,m:(v:T.Vector3)=>T.Matrix4)=>{const a=g.getAttribute('position') as T.BufferAttribute,v=new T.Vector3();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);v.applyMatrix4(m(v)).applyMatrix4(adduct);a.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return g;};
const along=(v:T.Vector3)=>T.MathUtils.clamp((radial.y-.02-v.y)/(radial.y-ulnar.y-.02),0,1);

const bone=new T.MeshStandardMaterial({color:'#efe6cf',roughness:.62}),hairMaterial=new T.MeshStandardMaterial({color:'#6d5444',roughness:.85,transparent:true,opacity:.82}),accent=new T.MeshStandardMaterial({color:'#e3c894',roughness:.55});
const skinMaterial=(min:number,max:number,fade=false)=>{const m=new T.MeshStandardMaterial({color:'#efb89c',roughness:.6,transparent:true,side:T.DoubleSide});m.customProgramCacheKey=()=>[min,max,fade].join();m.onBeforeCompile=s=>{
 if(fade){s.vertexShader='varying vec2 vArm;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvArm=vec2(${head.y.toFixed(4)}-position.y,position.z-(${head.z.toFixed(4)}));`);
  s.fragmentShader='varying vec2 vArm;\n'+s.fragmentShader;}
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float rim=1.-abs(normalize(vNormal).z);diffuseColor.a=mix(${min.toFixed(2)},${max.toFixed(2)},pow(rim,1.6));${fade?'float lo=mix(.056,.082,smoothstep(0.,.12,vArm.x)),hi=mix(.05,.028,smoothstep(0.,.1,vArm.x))-.05*max(0.,vArm.x-.1);float cap=vArm.x<.0?length(vArm*vec2(1.15,vArm.y<0.?.9:1.))-.05:max(vArm.y-hi,-vArm.y-lo);if(vArm.x<.26)diffuseColor.a*=1.-smoothstep(0.,vArm.x>.06?.005:.014,cap);':''}\n#include <opaque_fragment>`);};return m;};
const ghost=(g:T.BufferGeometry,min:number,max:number,fade=false)=>{const depth=new T.Mesh(g,new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide}));depth.renderOrder=1;const skin=new T.Mesh(g,skinMaterial(min,max,fade));skin.renderOrder=2;return [depth,skin];};

const skin=await geometry(named('Skin'));
{const a=skin.getAttribute('position') as T.BufferAttribute;for(let i=0;i<a.count;i++){const y=a.getY(i);if(Math.abs(a.getX(i))<.07&&y>.7&&y<.95)a.setZ(i,Math.min(a.getZ(i),T.MathUtils.mapLinear(y,.7,.95,.045,.075)));}skin.computeVertexNormals();}
const trunkGroup=new T.Group(),armGroup=new T.Group(),scapulaGroup=new T.Group(),solidTrunk=new T.Group(),solidArm=new T.Group();
const trunkSkin=close(split(skin,v=>!isArm(v)&&!isLeft(v))),armSkin=bend(split(skin,isArm),v=>straighten(bendAt(v)).multiply(twist(along(v))));
trunkGroup.add(...ghost(trunkSkin,.26,.96));armGroup.add(...ghost(armSkin,.28,.96,true));
solidTrunk.add(new T.Mesh(trunkSkin,new T.MeshBasicMaterial({color:'#000',side:T.DoubleSide})));solidArm.add(new T.Mesh(armSkin,new T.MeshBasicMaterial({color:'#000',side:T.DoubleSide})));
const solidHair=new T.Group(),plainSkin=new T.Group(),clay=new T.MeshStandardMaterial({color:'#efb89c',roughness:.7,side:T.DoubleSide});solidHair.add(new T.Mesh(await geometry(named('Hair of head')),new T.MeshBasicMaterial({color:'#000'})));plainSkin.add(new T.Mesh(trunkSkin,clay),new T.Mesh(armSkin,clay));
trunkGroup.add(new T.Mesh(await geometry(named('Hair of head')),hairMaterial),new T.Mesh(await geometry(named('Eyebrow')),hairMaterial));
for(const p of atlas.parts){
 const cartilage=p.system==='connective'&&/costal cartilage|intervertebral dis[ck]/i.test(p.name);
 if(p.system!=='skeletal'&&!cartilage||armSegment(p,'left')||/gingiva/i.test(p.name))continue;
 const g=await geometry(p),segment=armSegment(p,'right');
 if(p.name==='Right scapula')scapulaGroup.add(new T.Mesh(g,accent));
 else if(segment)armGroup.add(new T.Mesh(bend(g,v=>segment===1?new T.Matrix4():p.name==='Right ulna'?straighten(1):straighten(1).multiply(twist(1))),bone));
 else trunkGroup.add(new T.Mesh(g,bone));
}
const scene=new T.Scene(),groups={trunk:trunkGroup,arm:armGroup,scapula:scapulaGroup,trunkMask:solidTrunk,armMask:solidArm,hairMask:solidHair,plain:plainSkin};
scene.add(new T.HemisphereLight('#ffffff','#9fb0b6',1.7));const key=new T.DirectionalLight('#fff6ea',2.3);key.position.set(-1.1,.5,1.6);scene.add(key);
Object.values(groups).forEach(g=>{g.matrixAutoUpdate=false;g.matrix.copy(level);scene.add(g);});
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);document.body.appendChild(renderer.domElement);

const flat=(v:T.Vector3)=>{const p=v.clone().applyMatrix4(level);return [acromion.y-p.y,p.z-acromion.z];};
const sidePivot=new T.Vector3(-(.166464-.012),1.4279712-.022,(-.10508275+.002856)/2);
Object.assign(window,{
 /** Metres from the acromion: [towards the feet, towards the front]. */
 landmarks:()=>({acromion:flat(acromion),head:flat(head),epicondyle:flat(epicondyle.clone().applyMatrix4(adduct)),trochanter:flat(trochanter),scapulaPivot:flat(sidePivot),tilt:T.MathUtils.radToDeg(trunkTilt),fingertip:flat(extreme(armSkin,'y',-1,v=>v.y>.6&&v.x<-.13))}),
 /** box: metres from the acromion [left,right,bottom,top]; px: pixels per metre. */
 shot:(show:(keyof typeof groups)[],box:number[],px:number,scapulaAngle=0,type='image/png')=>{
  const [l,r,b,t]=box;renderer.setSize(Math.round((r-l)*px),Math.round((t-b)*px));
  const camera=new T.OrthographicCamera(l,r,t,b,.1,10);camera.up.set(0,0,1);camera.position.set(-4,acromion.y,acromion.z);camera.lookAt(0,acromion.y,acromion.z);
  Object.entries(groups).forEach(([k,g])=>g.visible=show.includes(k as keyof typeof groups));
  scapulaGroup.matrix.copy(level).multiply(around(sidePivot,front,-T.MathUtils.degToRad(scapulaAngle)));
  scene.updateMatrixWorld(true);renderer.render(scene,camera);return renderer.domElement.toDataURL(type,.86);},
 /** Outline of a mask as a closed SVG path, in drawing units from the acromion (y down). */
 outline:(name:'trunkMask'|'armMask'|'hairMask',box:number[],scale:number,tolerance:number)=>{
  const px=1000;(window as any).shot([name],box,px);const w=renderer.domElement.width,h=renderer.domElement.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d')!;x.drawImage(renderer.domElement,0,0);
  const d=x.getImageData(0,0,w,h).data,on=(i:number,j:number)=>i>=0&&j>=0&&i<w&&j<h&&d[(j*w+i)*4+3]>127;
  // Square tracing along pixel edges; the longest loop is the body.
  const next=new Map<string,string[]>(),add=(a:string,b:string)=>next.set(a,[...(next.get(a)??[]),b]);
  for(let j=-1;j<=h;j++)for(let i=-1;i<=w;i++)if(on(i,j)){if(!on(i,j-1))add(i+','+j,(i+1)+','+j);if(!on(i+1,j))add((i+1)+','+j,(i+1)+','+(j+1));if(!on(i,j+1))add((i+1)+','+(j+1),i+','+(j+1));if(!on(i-1,j))add(i+','+(j+1),i+','+j);}
  let best:number[][]=[];while(next.size){const start=next.keys().next().value!,loop:number[][]=[];let at=start;do{loop.push(at.split(',').map(Number));const to=next.get(at)!,n=to.pop()!;if(!to.length)next.delete(at);at=n;}while(at!==start&&next.has(at));if(loop.length>best.length)best=loop;}
  const soft=best.map((_,i)=>[0,1].map(k=>{let t=0;for(let n=-5;n<=5;n++)t+=best[(i+n+best.length)%best.length][k];return t/11;}));
  const rdp=(p:number[][]):number[][]=>{if(p.length<3)return p;const [a,b]=[p[0],p[p.length-1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);let m=0,k=0;p.forEach((q,i)=>{const e=l?Math.abs((b[0]-a[0])*(a[1]-q[1])-(a[0]-q[0])*(b[1]-a[1]))/l:Math.hypot(q[0]-a[0],q[1]-a[1]);if(e>m){m=e;k=i;}});return m>tolerance*px/scale?[...rdp(p.slice(0,k+1)).slice(0,-1),...rdp(p.slice(k))]:[a,b];};
  const half=soft.length>>1,pts=[...rdp(soft.slice(0,half+1)).slice(0,-1),...rdp([...soft.slice(half),soft[0]]).slice(0,-1)].map(([i,j])=>[(box[0]+i/px)*scale,(j/px-box[3])*scale]);
  const f=(n:number)=>n.toFixed(1),n=pts.length,at=(i:number)=>pts[(i+n)%n];
  return 'M'+at(0).map(f).join(' ')+pts.map((_,i)=>{const [a,b,c,e]=[at(i-1),at(i),at(i+1),at(i+2)],L=Math.hypot(c[0]-b[0],c[1]-b[1]),t=(p:number[],q:number[])=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return [(q[0]-p[0])/l*L/3,(q[1]-p[1])/l*L/3];},u=t(a,c),v=t(b,e);return 'C'+[b[0]+u[0],b[1]+u[1],c[0]-v[0],c[1]-v[1],c[0],c[1]].map(f).join(' ');}).join('')+'Z';},
 ready:true,
});

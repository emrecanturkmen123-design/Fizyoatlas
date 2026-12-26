/** Development only: turns the 3D atlas into the layers of the goniometer figures.
 * Each scene poses the body once, looks at it square to the plane of the movement, and exports
 * the outline of the skin, bone pictures (the model under it) and joint positions; sceneMesh() hands the skin layers to web/figur-render.py.
 * app/goniometer-rig.tsx and app/spine-measure-drawing.tsx bend these layers to any angle. Not part of the production build. */
import * as T from 'three';
import type {Atlas,Part} from '../app/anatomy';
import {decodeModelResponse} from '../app/model-download';

type V=T.Vector3;const V3=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const atlas:Atlas=await fetch('/models/atlas.json').then(r=>r.json());
const buffers=new Map<number,Promise<ArrayBuffer>>();
const chunk=(i:number)=>{if(!buffers.has(i)){const c=atlas.chunks[i];buffers.set(i,fetch(c.gzip??c.url).then(r=>decodeModelResponse(r,c.bytes,!!c.gzip)));}return buffers.get(i)!;};
async function geometry(p:Part){const b=await chunk(p.chunk),g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(b.slice(p.positions,p.positions+p.vertexCount*12)),3));
 g.setIndex(new T.BufferAttribute(new Uint32Array(b.slice(p.indices,p.indices+p.indexCount*4)),1));return g;}
const each=(g:T.BufferGeometry,f:(v:V,i:number)=>void)=>{const a=g.getAttribute('position') as T.BufferAttribute,v=V3(0,0,0);for(let i=0;i<a.count;i++)f(v.fromBufferAttribute(a,i),i);};
const named=(name:string)=>atlas.parts.find(p=>p.name===name)!;
const isBone=(p:Part)=>(p.system==='skeletal'||p.system==='connective'&&/costal cartilage|intervertebral dis[ck]/i.test(p.name))&&!/gingiva|cricoid|arytenoid|corniculate|cuneiform cartilage|thyroid cartilage|alar cartilage/i.test(p.name);
const bones=new Map<string,{part:Part;g:T.BufferGeometry}>();{let n=0;for(const p of atlas.parts)if(isBone(p))bones.set(p.name+'#'+n++,{part:p,g:await geometry(p)});}
const bone=(name:string)=>[...bones.values()].find(b=>b.part.name===name)!.g;
const extreme=(g:T.BufferGeometry,d:V,keep=(_:V)=>true)=>{let best:V|undefined;each(g,v=>{if(keep(v)&&(!best||v.dot(d)>best.dot(d)))best=v.clone();});return best!;};
const mean=(g:T.BufferGeometry,keep=(_:V)=>true)=>{const s=V3(0,0,0);let n=0;each(g,v=>{if(keep(v)){s.add(v);n++;}});return s.divideScalar(n);};
const X=V3(1,0,0),Y=V3(0,1,0),Z=V3(0,0,1),neg=(v:V)=>v.clone().negate();

// Landmarks and joint centres of the right side, read from the bones.
const femur=bone('Right femur'),tibia=bone('Right tibia'),fibula=bone('Right fibula'),humerus=bone('Right humerus'),radius=bone('Right radius'),ulna=bone('Right ulna'),scapula=bone('Right scapula'),hipBone=bone('Right hip bone');
const tip=extreme(scapula,neg(X));
export const L={
 acromion:mean(scapula,v=>v.x<tip.x+.008&&v.y>1.39),humeralHead:V3(-.1587,1.3883,-.0148),
 epicondyle:extreme(humerus,neg(X),v=>v.y<1.15),elbow:V3(-.222,1.125,-.032),olecranon:extreme(ulna,neg(Z),v=>v.y>1.08),
 radialHead:extreme(radius,Y),ulnarStyloid:extreme(ulna,neg(Y)),radialStyloid:extreme(radius,neg(Y)),
 capitate:mean(bone('Right capitate')),triquetrum:mean(bone('Right triquetral')),mc5:extreme(bone('Right fifth metacarpal bone'),neg(Y)),mc3:extreme(bone('Right third metacarpal bone'),neg(Y)),
 femoralHead:mean(femur,v=>v.y>.865&&v.x>-.1),trochanter:extreme(femur,neg(X),v=>v.y>.8),condyle:extreme(femur,neg(X),v=>v.y<.52),knee:mean(femur,v=>v.y<.485),patella:mean(bone('Right patella')),
 malleolus:extreme(fibula,neg(X),v=>v.y<.09),malleolusTip:extreme(fibula,neg(Y)),fibularHead:mean(fibula,v=>v.y>.415),tibiaFoot:mean(tibia,v=>v.y<.085),talus:mean(bone('Right talus')),mt5:mean(bone('Right fifth metatarsal bone')),
 asis:extreme(hipBone,V3(0,.35,1).normalize(),v=>v.y>.93),
 occiput:extreme(bone('Occipital bone'),neg(Z)).setX(0),sacrum1:extreme(bone('Sacrum'),neg(Z),v=>v.y>.96),
 rib:V3(-.135,1.1,-.01),ear:V3(-.073,1.585,-.018),nose:V3(0,1.556,.093),noseTip:V3(0,1.57,.115),
};
const spinous=(n:string)=>extreme(bone(n),neg(Z)).setX(0);
Object.assign(L,{c7:spinous('Seventh cervical vertebra'),t1:spinous('First thoracic vertebra'),t2:spinous('Second thoracic vertebra')});
const disc=(a:string,b:string)=>{const p=mean(bone(a),v=>v.z>-.035),q=mean(bone(b),v=>v.z>-.035);return p.add(q).multiplyScalar(.5);};
const CERVICAL=['First thoracic vertebra','Seventh cervical vertebra','Sixth cervical vertebra','Fifth cervical vertebra','Fourth cervical vertebra','Third cervical vertebra','Axis','Atlas'];
const LUMBAR=['Sacrum','Fifth lumbar vertebra','Fourth lumbar vertebra','Third lumbar vertebra','Second lumbar vertebra','First lumbar vertebra','Twelfth thoracic vertebra','Eleventh thoracic vertebra','Tenth thoracic vertebra','Ninth thoracic vertebra','Eighth thoracic vertebra','Seventh thoracic vertebra'];

// Skin regions, at rest.
const cut=(y:number)=>{const points=[[.6,-.2],[.82,-.194],[.94,-.187],[1.02,-.169],[1.14,-.157],[1.3,-.15],[1.36,-.142],[1.46,-.128]];for(let i=1;i<points.length;i++)if(y<points[i][0]||i===points.length-1){const [a,x]=points[i-1],[b,z]=points[i];return x+(z-x)*Math.max(0,Math.min(1,(y-a)/(b-a)));}return 0;};
const inArm=(v:V,s=1)=>v.y>.6&&v.y<1.46&&v.x*s<cut(v.y),inLeg=(v:V,s=1)=>v.x*s<.002&&v.y<.93&&!inArm(v,s);
const SIDE=(s:number)=>s===1?'Right':'Left',side=(name:string,s:number)=>new RegExp(`\\b${SIDE(s)}\\b`,'i').test(name);
const HAND=/metacarpal|capitate|hamate|lunate|pisiform|scaphoid|trapezium|trapezoid|triquetral|phalanx.*(finger|thumb)/i,FOOT=/metatarsal|calcaneus|cuboid|cuneiform bone|navicular|talus|of (right|left) foot|phalanx.*toe/i;

/** One bend of the static pose: skin turns by the weight, a bone turns fully or not at all. */
interface Bend {at:V;axis:V;deg:number;skin:(v:V)=>number;bone:(name:string)=>boolean}
const ease=(d:number,r:number)=>T.MathUtils.smoothstep(d,-r,r);
const flip=(v:V,s:number)=>V3(v.x*s,v.y,v.z);
const elbowIn=(v:V,s:number)=>inArm(v,s)?ease(L.elbow.y-v.y,.04):0;
const pose={
 /** Positive: forward. */
 shoulder:(deg:number,s=1,axis:V=X):Bend=>({at:flip(L.humeralHead,s),axis,deg,skin:v=>inArm(v,s)?ease(flip(v,s).sub(L.humeralHead).dot(V3(-.75,-.66,0)),.05):0,bone:n=>side(n,s)&&(/humerus|radius|ulna/i.test(n)||HAND.test(n))}),
 humerus:(deg:number,s=1):Bend=>({at:flip(L.humeralHead,s),axis:flip(L.elbow,s).sub(flip(L.humeralHead,s)).normalize(),deg:deg*s,skin:v=>inArm(v,s)?T.MathUtils.clamp((L.humeralHead.y-v.y)/.2,0,1):0,bone:n=>side(n,s)&&(/humerus|radius|ulna/i.test(n)||HAND.test(n))}),
 elbow:(deg:number,s=1):Bend=>({at:flip(L.elbow,s),axis:X,deg:-deg,skin:v=>elbowIn(v,s),bone:n=>side(n,s)&&(/radius|ulna/i.test(n)||HAND.test(n))}),
 /** Positive: pronation from the palm-forward position. */
 pronate:(deg:number,s=1):Bend=>({at:flip(L.ulnarStyloid,s),axis:flip(L.radialHead,s).sub(flip(L.ulnarStyloid,s)).normalize(),deg:deg*s,skin:v=>inArm(v,s)?T.MathUtils.clamp((L.radialHead.y-.02-v.y)/(L.radialHead.y-L.ulnarStyloid.y-.02),0,1):0,bone:n=>side(n,s)&&(/radius/i.test(n)||HAND.test(n))}),
 wrist:(deg:number,axis:V,s=1):Bend=>({at:flip(L.capitate,s),axis,deg,skin:v=>inArm(v,s)?ease(L.capitate.y+.008-v.y,.022):0,bone:n=>side(n,s)&&HAND.test(n)}),
 hip:(deg:number,s=1,axis:V=neg(X)):Bend=>({at:flip(L.femoralHead,s),axis,deg,skin:v=>v.x*s<.002&&!inArm(v,s)?ease(flip(v,s).sub(L.femoralHead).dot(axis.z?V3(-.5,-.87,0):V3(0,-.8,.6)),.07):0,bone:n=>side(n,s)&&(/femur|patella|tibia|fibula/i.test(n)||FOOT.test(n))}),
 knee:(deg:number,s=1):Bend=>({at:flip(L.knee,s),axis:X,deg,skin:v=>v.x*s<.002?ease(L.knee.y-v.y,.05):0,bone:n=>side(n,s)&&(/tibia|fibula/i.test(n)||FOOT.test(n))}),
 head:(deg:number):Bend=>({at:V3(0,1.545,-.02),axis:X,deg,skin:v=>ease(v.clone().sub(V3(0,1.545,-.02)).dot(V3(0,.8,.6)),.04),bone:n=>isHead(n)}),
};
const isHead=(n:string)=>/mandible|occipital|parietal|temporal|frontal|sphenoid|ethmoid|maxilla|nasal|zygomatic|palatine|vomer|lacrimal|concha|tooth|malleus|incus|stapes/i.test(n)&&!/intervertebral/i.test(n);
/** The arms start beside the trunk. */
const adduct=(s=1)=>pose.shoulder(T.MathUtils.radToDeg(Math.atan2(L.humeralHead.x-(L.epicondyle.x+.028),L.humeralHead.y-L.epicondyle.y))*s,s,Z);
const both=(f:(s:number)=>Bend[])=>[...f(1),...f(-1)];
const matrix=(b:Bend,w:number,at=b.at)=>new T.Matrix4().makeTranslation(at.x,at.y,at.z).multiply(new T.Matrix4().makeRotationAxis(b.axis,T.MathUtils.degToRad(b.deg*w))).multiply(new T.Matrix4().makeTranslation(-at.x,-at.y,-at.z));
const placeSkin=(v:V,bends:Bend[])=>{const rest=v.clone();for(let i=bends.length-1;i>=0;i--){const w=bends[i].skin(rest);if(w)v.applyMatrix4(matrix(bends[i],w));}return v;};
const placeBone=(v:V,name:string,bends:Bend[])=>{for(let i=bends.length-1;i>=0;i--)if(bends[i].bone(name))v.applyMatrix4(matrix(bends[i],1));return v;};

const skinPart=await geometry(named('Skin'));{const a=skinPart.getAttribute('position') as T.BufferAttribute;for(let i=0;i<a.count;i++){const y=a.getY(i);if(Math.abs(a.getX(i))<.07&&y>.7&&y<.95)a.setZ(i,Math.min(a.getZ(i),T.MathUtils.mapLinear(y,.7,.95,.0,.07)));}}
const extras={hair:await geometry(named('Hair of head')),brow:await geometry(named('Eyebrow')),lip:await geometry(named('Lip')),eyes:[] as T.BufferGeometry[],iris:[] as T.BufferGeometry[]};
for(const s of ['Right','Left']){extras.eyes.push(await geometry(named(s+' sclera')));extras.iris.push(await geometry(named(s+' iris')));}
const subset=(g:T.BufferGeometry,keep:(v:V)=>number)=>{const inside:number[]=[],old=g.getAttribute('keep');each(g,(v,i)=>inside[i]=Math.min(keep(v),old?old.getX(i):1));const n=g.index!.array,out:number[]=[];for(let i=0;i<n.length;i+=3)if([0,1,2].some(k=>inside[n[i+k]]>0))out.push(n[i],n[i+1],n[i+2]);const r=g.clone();r.setIndex(out);r.setAttribute('keep',new T.BufferAttribute(new Float32Array(inside),1));return r;};
/** Cuts the mesh along keep = 0, inside the triangles. */
const trim=<M extends T.Material>(m:M)=>{m.customProgramCacheKey=()=>'trim'+m.type;m.onBeforeCompile=s=>{s.vertexShader='attribute float keep;varying float vKeep;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvKeep=keep;');s.fragmentShader='varying float vKeep;\n'+s.fragmentShader.replace('void main() {','void main() {if(vKeep<0.)discard;');};return m;};
/** Moves every point; triangles torn open between two body parts are left out. */
const posed=(g:T.BufferGeometry,place:(v:V)=>V)=>{const r=g.clone(),a=r.getAttribute('position') as T.BufferAttribute,before=g.getAttribute('position') as T.BufferAttribute;each(g,(v,i)=>{place(v);a.setXYZ(i,v.x,v.y,v.z);});
 const n=g.index!.array,kept:number[]=[],p=V3(0,0,0),q=V3(0,0,0),size=(b:T.BufferAttribute,i:number,j:number)=>p.fromBufferAttribute(b,i).distanceTo(q.fromBufferAttribute(b,j));
 for(let i=0;i<n.length;i+=3)if(![0,1,2].some(k=>{const u=n[i+k],v=n[i+(k+1)%3],now=size(a,u,v);return now>.03&&now>3*size(before,u,v);}))kept.push(n[i],n[i+1],n[i+2]);r.setIndex(kept);r.setAttribute('rest',before);r.computeVertexNormals();return r;};
/** Signed distance to a cut, in metres; positive is kept. */
const armCut=(v:V,s=1)=>Math.min(v.y-.6,1.46-v.y,cut(v.y)-v.x*s),legCut=(v:V,s=1)=>Math.min(.002-v.x*s,.93-v.y,-armCut(v,s));
const clothCut=(v:V)=>Math.min(-armCut(v),-armCut(v,-1),1.0+.02*Math.cos(v.x*9)-v.y,v.y-.66);

/** joints: bend planes used by the page, in scene metres. `dir` points to the moving side. */
interface Plane {at:V;dir:[number,number];r:number;of?:string/* pose a bone-fixed point */}
interface Layer {skin:(v:V)=>number;/** Pose of this layer when it differs from the scene. */bends?:Bend[];/** Circles [x,y,r] in drawing units where the outline stays open. */open?:number[][];/** Fills the gap a cut-away arm leaves in the trunk; contour lines inside this circle are dropped. */solid?:number[]}
interface Scene {bends:Bend[];right:V;up:V;origin:[V,string];at:[number,number];scale:number;box?:[number,number,number,number];layers:Layer[];
 /** Bone pictures from back to front. */pieces:((name:string)=>boolean)[];points:Record<string,[V,string]>}
const R={humerus:'Right humerus',radius:'Right radius',ulna:'Right ulna',hand:'Right capitate',femur:'Right femur',tibia:'Right tibia',foot:'Right talus',trunk:'Sacrum',head:'Frontal bone',scapula:'Right scapula'};
const arm=(n:string,s=1)=>side(n,s)&&(/humerus|radius|ulna/i.test(n)||HAND.test(n)),fore=(n:string,s=1)=>side(n,s)&&(/radius|ulna/i.test(n)||HAND.test(n)),leg=(n:string,s=1)=>side(n,s)&&(/femur|patella|tibia|fibula/i.test(n)||FOOT.test(n)),shank=(n:string,s=1)=>side(n,s)&&(/tibia|fibula/i.test(n)||FOOT.test(n));
/** Hands behind the head, the palms on the back of the head and the forearms beside it: shoulder, upper arm, elbow, forearm. */
const HEAD=[110,102,111.5,66];
const HIPS=[-50,15,-80,70,60];
const CHEST=[-72,74,40],PRONE=[-150,-60,95,60];
const supine={right:neg(Y),up:Z,closed:true},prone={right:Y,up:neg(Z),closed:true},frontal={right:X,up:Y},behind={right:neg(X),up:Y},lateral={right:Z,up:Y},above={right:neg(X),up:Z};
const onChest=both(s=>[adduct(s),pose.shoulder(-12,s),pose.humerus(CHEST[0],s),pose.elbow(CHEST[1],s),pose.pronate(CHEST[2],s)]);
const seated=both(s=>[pose.hip(90,s),pose.knee(90,s)]);
const atSide=(p=85)=>both(s=>[adduct(s),pose.elbow(-19,s),pose.pronate(p,s)]);
const order=(names:string[],n:string)=>names.indexOf(n);
/** Discs travel with the vertebra below them. */
const vertebra=(names:string[],i:number)=>(n:string)=>{if(n===names[i])return true;const m=/^Intervertebral disk of (.*)$/.exec(n);return !!m&&names[i].toLowerCase().startsWith(m[1]==='axis'?'axis':m[1])&&!!m;};
/** Rearmost or foremost skin of the trunk at a height, read where the mesh crosses it. */
const skinAt=(y:number,d:1|-1=-1)=>{const a=skinPart.getAttribute('position') as T.BufferAttribute,n=skinPart.index!.array,p=V3(0,0,0),q=V3(0,0,0);let best:number|undefined;for(let i=0;i<n.length;i+=3)for(let k=0;k<3;k++){p.fromBufferAttribute(a,n[i+k]);q.fromBufferAttribute(a,n[i+(k+1)%3]);if((p.y-y)*(q.y-y)>0||p.y===q.y||inArm(p)||inArm(p,-1))continue;const z=p.z+(q.z-p.z)*(y-p.y)/(q.y-p.y);if(best===undefined||z*d>best*d)best=z;}return V3(0,y,best!);};
const psis=extreme(hipBone,neg(Z),v=>v.y>.93).setX(0);
/** Lets arm and trunk overlap at the shoulder, so no gap opens when the arm turns. */
/** The arm with a strip of the trunk on which it runs out. */
const over=(v:V,s=1)=>armCut(v,s)+.045*T.MathUtils.smoothstep(v.y,1.19,1.29);
const capped=(v:V,s=1)=>armCut(v,s)+.03*T.MathUtils.smoothstep(v.y,1.27,1.34);
/** The whole arm turns stiffly at the shoulder; used where the arm is a layer of its own. */
const stiff=(b:Bend,s:number,share=(_:V)=>1):Bend=>({...b,skin:v=>v.x*s<0?share(v):0});
const twist=(v:V)=>T.MathUtils.clamp((L.humeralHead.y-.02-v.y)/.2,0,1);
const onHips=()=>both(s=>[stiff(pose.shoulder(HIPS[0]*s,s,Z),s),stiff(pose.shoulder(HIPS[1],s),s),stiff(pose.humerus(HIPS[2],s),s,twist),pose.elbow(HIPS[3],s),pose.pronate(HIPS[4],s)]);
const spineMarks=():Record<string,[V,string]>=>({hip:[L.femoralHead,'Sacrum'],shoulder:[L.humeralHead,'Sacrum'],s1:[skinAt(L.sacrum1.y),'Sacrum'],t12:[skinAt(spinous('Twelfth thoracic vertebra').y),'Sacrum'],
 ...Object.fromEntries(Array.from({length:7},(_,i)=>['b'+i,[skinAt(psis.y+i*.025),'Sacrum'] as [V,string]])),...Object.fromEntries(LUMBAR.slice(1,9).map((c,i)=>['j'+i,[disc(LUMBAR[i],c),'Sacrum'] as [V,string]]))});
const sideBack=(bends:Bend[]):Scene=>({...lateral,bends,origin:[L.femoralHead,'Sacrum'],at:[118,188],scale:225,box:[-60,-30,480,330],layers:[{skin:v=>Math.min(-armCut(v),-armCut(v,-1)),solid:[4,-92,40],bends:[]},{skin:v=>armCut(v),open:[[2,-112,19]]}],
  pieces:[n=>leg(n)||leg(n,-1),n=>/hip bone|sacrum|coccyx/i.test(n),...LUMBAR.slice(1,9).map((_,i)=>vertebra(LUMBAR,i+1)),n=>!leg(n)&&!leg(n,-1)&&!/hip bone|sacrum|coccyx/i.test(n)&&!LUMBAR.slice(1,9).some((_,i)=>vertebra(LUMBAR,i+1)(n))&&!arm(n)&&!arm(n,-1),n=>arm(n)],points:spineMarks()});
/** Forearm laid level: along the ulna seen from its side, along the forearm seen from above. */
const flatArm=[pose.elbow(-19),pose.pronate(170)];
const forearmLine=(a:V,b:V,n:V,end='Right ulna')=>placeBone(b.clone(),end,flatArm).sub(placeBone(a.clone(),'Right ulna',flatArm)).projectOnPlane(n).normalize();
/** Middle of the body of a vertebra: its front three centimetres near the midline. */
const body=(name:string)=>{const front=extreme(bone(name),Z).z;return mean(bone(name),v=>v.z>front-.03&&Math.abs(v.x)<.02);};
const scenes:Record<string,()=>Scene>={
 // For app/posture-figure.tsx, which bends this picture along its own curve of the spine.
 'posture':()=>({...lateral,bends:atSide(60),origin:[L.femoralHead,'Sacrum'],at:[150,152],scale:151,box:[60,0,180,304],layers:[{skin:v=>Math.min(-armCut(v),-armCut(v,-1)),open:[[0,-70,20]]},{skin:v=>armCut(v),open:[[0,-74,16]]}],
  pieces:[],points:{ankle:[L.talus,R.tibia],knee:[L.knee,R.femur],hip:[L.femoralHead,'Sacrum'],shoulder:[L.humeralHead,'Sacrum'],ear:[L.ear.clone(),R.head],s1:[L.sacrum1,'Sacrum'],...Object.fromEntries([...LUMBAR.slice(1),...CERVICAL].map((c,i)=>['v'+i,[body(c),'Sacrum'] as [V,string]]))}}),
 // Only the skin of this one is used: its bone pictures are those of web/model-cekim.ts, taken along the line from the acromion to the greater trochanter.
 'shoulder-flexion':()=>{const right=V3(0,L.trochanter.y-L.acromion.y,L.trochanter.z-L.acromion.z).normalize();return {right,up:right.clone().cross(X),bends:both(s=>[adduct(s),pose.elbow(-19,s),pose.pronate(85,s)]),origin:[L.acromion,R.scapula],at:[152,168],scale:180,box:[-20,60,440,180],
  layers:[{skin:v=>Math.min(-armCut(v),-armCut(v,-1)),open:[[6,-5,24]]},{skin:v=>armCut(v),open:[[6,-5,22]]}],pieces:[],points:{}};},
 'shoulder-extension':()=>({...prone,bends:atSide(),origin:[L.acromion,R.scapula],at:[208,158],scale:180,box:[-30,-30,420,310],layers:[{skin:v=>-armCut(v)},{skin:v=>armCut(v),open:[[0,0,26]]}],
  pieces:[n=>!arm(n)&&!arm(n,-1)&&n!==R.scapula,n=>arm(n),n=>n===R.scapula],points:{head:[L.humeralHead,R.humerus],mark:[L.epicondyle,R.humerus]}}),
 'shoulder-abduction':()=>({...frontal,bends:[...both(s=>[pose.elbow(-12,s)]),...seated],origin:[L.acromion,R.scapula],at:[172,137],scale:192,layers:[{skin:v=>-armCut(v),open:[[6,4,26]]},{skin:v=>over(v),open:[[4,6,30]]}],
  pieces:[n=>n===R.scapula,n=>!arm(n)&&n!==R.scapula&&n!=='Right clavicle',n=>n==='Right clavicle',n=>arm(n)],points:{head:[L.humeralHead,R.humerus],mark:[V3(-.222,1.115,-.02),R.humerus],spin:[L.acromion.clone().lerp(mean(scapula),.65),R.scapula],collar:[extreme(bone('Right clavicle'),X),'Right clavicle']}}),
 'shoulder-rotation':()=>({...supine,bends:[pose.shoulder(-90+12,1,Z),pose.elbow(90-8),pose.pronate(85),...both(s=>s===1?[]:[adduct(s)])],origin:[L.olecranon,R.ulna],at:[176,166],scale:230,box:[-120,-60,620,350],layers:[{skin:v=>Math.max(-armCut(v),v.y-1.2)},{skin:v=>Math.min(armCut(v),1.23-v.y),open:[[0,-4,34]]}],
  pieces:[n=>!arm(n)&&!arm(n,-1),n=>n===R.humerus,n=>fore(n)],points:{elbow:[L.elbow,R.ulna],mark:[L.ulnarStyloid,R.ulna]}}),
 'elbow':()=>({...supine,bends:both(s=>[adduct(s),pose.elbow(-19,s),pose.pronate(10,s)]),origin:[L.epicondyle,R.humerus],at:[164,172],scale:250,box:[-40,-40,440,310],layers:[{skin:v=>-armCut(v)},{skin:v=>armCut(v),open:[[-70,0,36]]}],
  pieces:[n=>!arm(n)&&!arm(n,-1),n=>n===R.humerus,n=>fore(n)],points:{elbow:[L.elbow,R.humerus],mark:[L.radialStyloid,R.radius],shoulder:[L.acromion,R.scapula]}}),
 'forearm':()=>({...frontal,bends:[...both(s=>[adduct(s),pose.elbow(90-19,s),pose.pronate(85,s)]),...seated],origin:[L.ulnarStyloid,R.ulna],at:[150,172],scale:520,/* The elbow belongs to the body: the forearm points at the viewer and turns in front of it. */layers:[{skin:v=>Math.max(-armCut(v),v.y-L.elbow.y+.07)},{skin:v=>Math.min(armCut(v),L.elbow.y-.03-v.y),open:[[4,-15,45]]}],
  pieces:[n=>!fore(n),n=>n===R.ulna,n=>fore(n)&&n!==R.ulna],points:{spin:[L.ulnarStyloid.clone().add(V3(0,.006,0)),R.ulna]}}),
 'wrist-side':()=>({right:forearmLine(L.olecranon,L.ulnarStyloid,X),up:neg(X).cross(forearmLine(L.olecranon,L.ulnarStyloid,X)),bends:flatArm,origin:[L.triquetrum,R.hand],at:[168,128],scale:560,box:[-60,-40,480,330],layers:[{skin:v=>armCut(v)}],pieces:[n=>/Right (radius|ulna|humerus)/.test(n),n=>side(n,1)&&HAND.test(n)],points:{spin:[L.capitate,R.hand],mark:[L.mc5,R.hand],ulna:[L.olecranon,R.ulna]}}),
 'wrist-top':()=>({right:forearmLine(L.elbow,L.capitate,Z,R.hand).cross(Z),up:forearmLine(L.elbow,L.capitate,Z,R.hand),bends:flatArm,origin:[L.capitate,R.hand],at:[180,152],scale:560,box:[-40,-40,440,330],layers:[{skin:v=>armCut(v)}],pieces:[n=>/Right (radius|ulna|humerus)/.test(n),n=>side(n,1)&&HAND.test(n)],points:{spin:[L.capitate,R.hand],mark:[L.mc3,R.hand]}}),
 'hip-flexion':()=>({...supine,bends:onChest,origin:[L.trochanter,R.femur],at:[172,176],scale:172,box:[-60,-40,480,320],layers:[{skin:v=>legCut(v,-1),open:[[-12,0,24]]},{skin:v=>-legCut(v,-1)}],
  pieces:[n=>leg(n,-1),n=>!leg(n)&&!leg(n,-1),n=>leg(n)&&!shank(n),n=>shank(n)],points:{hip:[L.femoralHead,R.femur],knee:[L.knee,R.femur],mark:[L.condyle,R.femur],patella:[L.patella,R.femur]}}),
 'hip-extension':()=>({...prone,bends:both(s=>[pose.shoulder(PRONE[0],s),pose.humerus(PRONE[1],s),pose.elbow(PRONE[2],s),pose.pronate(PRONE[3],s)]),origin:[L.trochanter,R.femur],at:[178,166],scale:172,box:[-60,-40,480,320],layers:[{skin:v=>legCut(v,-1),open:[[12,0,24]],bends:[]},{skin:v=>Math.min(-legCut(v,-1),-armCut(v),Math.max(-armCut(v,-1),v.y-1.2)),bends:[]},{skin:v=>over(v),open:[[98,22,40]]}],
  pieces:[n=>leg(n,-1),n=>!leg(n)&&!leg(n,-1),n=>leg(n)],points:{hip:[L.femoralHead,R.femur],mark:[L.condyle,R.femur]}}),
 'knee':()=>({...supine,bends:onChest,origin:[L.condyle,R.femur],at:[190,160],scale:215,box:[-120,-60,620,340],layers:[{skin:v=>legCut(v,-1),open:[[-98,0,28]]},{skin:v=>-legCut(v,-1)}],
  pieces:[n=>leg(n,-1),n=>!leg(n)&&!leg(n,-1),n=>leg(n)&&!shank(n),n=>shank(n)],points:{hip:[L.femoralHead,R.femur],knee:[L.knee,R.femur],mark:[L.malleolus,R.tibia],trochanter:[L.trochanter,R.femur],heel:[V3(-.07,.02,-.07),R.foot]}}),
 'hip-abduction':()=>({...frontal,bends:onChest,origin:[L.asis,'Right hip bone'],at:[170,32],scale:212,layers:[{skin:()=>1}],
  pieces:[n=>!leg(n),n=>leg(n)],points:{hip:[L.femoralHead,R.femur],mark:[L.patella,R.femur],other:[flip(L.asis,-1),'Left hip bone']}}),
 'hip-adduction':()=>({...frontal,bends:[...onChest,pose.hip(26,-1,Z)],origin:[L.asis,'Right hip bone'],at:[140,32],scale:212,layers:[{skin:()=>1}],
  pieces:[n=>!leg(n),n=>leg(n)],points:{hip:[L.femoralHead,R.femur],mark:[L.patella,R.femur],other:[flip(L.asis,-1),'Left hip bone']}}),
 'hip-rotation':()=>({...frontal,bends:[...onChest,...seated],origin:[L.patella,R.femur],at:[166,94],scale:268,layers:[{skin:v=>Math.max(v.x-.002,v.y-.42)},{skin:v=>Math.min(.002-v.x,.5-v.y),open:[[0,-6,26]]}],
  pieces:[n=>!leg(n),n=>leg(n,-1),n=>leg(n)&&!shank(n),n=>shank(n)],points:{spin:[L.knee,R.femur],mark:[L.tibiaFoot,R.tibia]}}),
 'ankle':()=>({...lateral,bends:[],origin:[L.malleolus,R.tibia],at:[138,146],scale:440,box:[-30,-50,420,350],layers:[{skin:v=>Math.min(.002-v.x,.62-v.y)}],
  pieces:[n=>shank(n)&&!FOOT.test(n),n=>leg(n)&&!shank(n),n=>side(n,1)&&FOOT.test(n)],points:{spin:[L.talus,R.foot],mark:[L.mt5,R.foot],fibula:[L.fibularHead,R.tibia]}}),
 'neck-side':()=>({...lateral,bends:[...atSide(),pose.head(-8)],origin:[L.ear,R.head],at:[176,100],scale:400,box:[-30,-40,420,340],layers:[{skin:()=>1}],
  pieces:[n=>!isHead(n)&&!CERVICAL.slice(1).some((_,i)=>vertebra(CERVICAL,i+1)(n))&&!arm(n),...CERVICAL.slice(1).map((_,i)=>vertebra(CERVICAL,i+1)),isHead,n=>arm(n)],points:{nose:[L.nose,R.head],...Object.fromEntries(CERVICAL.slice(1).map((c,i)=>['j'+i,[disc(CERVICAL[i],c),'Sacrum'] as [V,string]])),j7:[V3(0,1.558,-.02),'Sacrum']}}),
 'neck-back':()=>({...behind,bends:atSide(),origin:[spinous('Seventh cervical vertebra'),'Sacrum'],at:[180,158],scale:400,box:[-30,-40,420,340],layers:[{skin:()=>1}],
  pieces:[isHead,...CERVICAL.slice(1).map((_,i)=>vertebra(CERVICAL,CERVICAL.length-1-i)),n=>!isHead(n)&&!CERVICAL.slice(1).some((_,i)=>vertebra(CERVICAL,i+1)(n))],points:{occiput:[L.occiput,R.head],...Object.fromEntries(CERVICAL.slice(1).map((c,i)=>['j'+i,[disc(CERVICAL[i],c),'Sacrum'] as [V,string]])),j7:[V3(0,1.558,-.02),'Sacrum']}}),
 'neck-top':()=>({...above,bends:[...atSide(),...seated],origin:[V3(0,1.71,-.02),R.head],at:[180,150],scale:480,layers:[{skin:v=>1.5-v.y},{skin:v=>v.y-1.5}],
  pieces:[n=>!isHead(n)&&!leg(n)&&!leg(n,-1)&&!/sacrum|coccyx|hip bone|lumbar/i.test(n),isHead],points:{nose:[L.noseTip,R.head],right:[L.acromion,R.scapula],left:[flip(L.acromion,-1),'Left scapula']}}),
 'trunk-side':()=>({...lateral,bends:atSide(60),origin:[L.rib,'Sacrum'],at:[150,104],scale:132,box:[-20,-20,400,290],layers:[{skin:v=>-armCut(v)},{skin:v=>armCut(v),open:[[0,-38,11]]}],
  pieces:[n=>leg(n)||leg(n,-1),n=>/hip bone|sacrum|coccyx/i.test(n),...LUMBAR.slice(1,9).map((_,i)=>vertebra(LUMBAR,i+1)),n=>!leg(n)&&!leg(n,-1)&&!/hip bone|sacrum|coccyx/i.test(n)&&!LUMBAR.slice(1,9).some((_,i)=>vertebra(LUMBAR,i+1)(n))&&!arm(n)&&!arm(n,-1),n=>arm(n)],
  points:{hip:[L.femoralHead,'Sacrum'],shoulder:[L.humeralHead,'Sacrum'],axilla:[V3(-.14,1.3,-.015),'Sacrum'],...Object.fromEntries(LUMBAR.slice(1,9).map((c,i)=>['j'+i,[disc(LUMBAR[i],c),'Sacrum'] as [V,string]]))}}),
 'trunk-back':()=>({...behind,bends:atSide(60),origin:[L.sacrum1,'Sacrum'],at:[170,172],scale:196,box:[-40,-40,440,330],layers:[{skin:v=>Math.min(-armCut(v),-armCut(v,-1)),open:[[-30,-80,17],[30,-80,17]]},{skin:v=>over(v,-1),open:[[-28,-80,26]]},{skin:v=>over(v),open:[[28,-80,26]]}],
  pieces:[n=>leg(n)||leg(n,-1),n=>arm(n,-1),n=>arm(n),n=>/hip bone|sacrum|coccyx/i.test(n),...LUMBAR.slice(1).map((_,i)=>vertebra(LUMBAR,i+1)),n=>!leg(n)&&!leg(n,-1)&&!/hip bone|sacrum|coccyx/i.test(n)&&!LUMBAR.slice(1).some((_,i)=>vertebra(LUMBAR,i+1)(n))&&!arm(n)&&!arm(n,-1)],
  points:{c7:[spinous('Seventh cervical vertebra'),'Sacrum'],right:[L.humeralHead,'Sacrum'],left:[flip(L.humeralHead,-1),'Sacrum'],...Object.fromEntries(LUMBAR.slice(1).map((c,i)=>['j'+i,[disc(LUMBAR[i],c),'Sacrum'] as [V,string]]))}}),
 'trunk-top':()=>({...above,bends:[...both(s=>[adduct(s),pose.shoulder(-62,s),pose.humerus(-74,s),pose.elbow(106,s),pose.pronate(60,s)]),...seated],origin:[spinous('First thoracic vertebra').add(spinous('Second thoracic vertebra')).multiplyScalar(.5),'Sacrum'],at:[180,172],scale:290,box:[-30,-50,420,340],
  layers:[{skin:v=>Math.min(1-v.y,-armCut(v),-armCut(v,-1))},{skin:v=>Math.max(Math.min(v.y-.96,1.5-v.y),armCut(v),armCut(v,-1))},{skin:v=>v.y-1.5}],
  pieces:[n=>leg(n)||leg(n,-1)||/hip bone|sacrum|coccyx|lumbar/i.test(n),n=>!leg(n)&&!leg(n,-1)&&!isHead(n)&&!/hip bone|sacrum|coccyx|lumbar|cervical|atlas|axis/i.test(n),isHead],points:{right:[L.acromion,R.scapula],left:[flip(L.acromion,-1),'Left scapula'],knee:[V3(0,.46,-.02),R.femur]}}),
 // Spine measurements with a tape, a wall or inclinometers.
 'back':()=>sideBack(atSide(60)),
 'back-hips':()=>sideBack(onHips()),
 'wall':()=>({...lateral,bends:both(s=>[adduct(s),pose.shoulder(-9*s,s,Z),pose.elbow(-19,s),pose.pronate(60,s)]),origin:[L.ear,R.head],at:[196,58],scale:285,box:[-30,-40,420,340],layers:[{skin:()=>1}],
  pieces:[n=>!isHead(n)&&!CERVICAL.slice(1).some((_,i)=>vertebra(CERVICAL,i+1)(n))&&!arm(n),...CERVICAL.slice(1).map((_,i)=>vertebra(CERVICAL,i+1)),isHead,n=>arm(n)],
  points:{tragus:[L.ear.clone().add(V3(0,0,.012)),R.head],occiput:[extreme(skinPart,neg(Z),v=>v.y>1.6),R.head],back:[extreme(skinPart,neg(Z),v=>v.y>1.1&&v.y<1.45&&Math.abs(v.x)<.12),'Sacrum'],buttock:[extreme(skinPart,neg(Z),v=>v.y>.8&&v.y<1&&Math.abs(v.x)<.15),'Sacrum'],...Object.fromEntries(CERVICAL.slice(1).map((c,i)=>['j'+i,[disc(CERVICAL[i],c),'Sacrum'] as [V,string]])),j7:[V3(0,1.558,-.02),'Sacrum']}}),
 'reach':()=>({...frontal,bends:atSide(60),origin:[V3(0,0,0),'Sacrum'],at:[180,240],scale:132,box:[60,-10,240,262],layers:[{skin:v=>Math.min(-armCut(v),-armCut(v,-1)),open:[[-21,-184,12],[21,-184,12]]},{skin:v=>over(v),open:[-190,-184,-178,-172,-166,-160].map(y=>[-13,y,7])},{skin:v=>over(v,-1),open:[-190,-184,-178,-172,-166,-160].map(y=>[13,y,7])}],
  pieces:[n=>leg(n)||leg(n,-1),...LUMBAR.slice(1).map((_,i)=>vertebra(LUMBAR,i+1)),n=>/hip bone|sacrum|coccyx/i.test(n),n=>!leg(n)&&!leg(n,-1)&&!/hip bone|sacrum|coccyx/i.test(n)&&!LUMBAR.slice(1).some((_,i)=>vertebra(LUMBAR,i+1)(n))&&!arm(n)&&!arm(n,-1),n=>arm(n),n=>arm(n,-1)],
  points:{right:[L.humeralHead,'Sacrum'],left:[flip(L.humeralHead,-1),'Sacrum'],tip:[extreme(skinPart,neg(Y),v=>v.y>.65&&v.y<.8&&v.x<-.23),R.hand],...Object.fromEntries(LUMBAR.slice(1).map((c,i)=>['j'+i,[disc(LUMBAR[i],c),'Sacrum'] as [V,string]]))}}),
 // Its skin in app/goniometer-scenes.ts is the outline of the rendered picture, public/measurements/aci/chest_0.webp.
 'chest':()=>({...frontal,bends:both(s=>[stiff(pose.shoulder(-HEAD[0]*s,s,Z),s),stiff(pose.humerus(HEAD[1],s),s,twist),pose.elbow(HEAD[2],s),pose.pronate(HEAD[3],s)]),origin:[V3(0,1.29,0),'Sacrum'],at:[180,150],scale:330,layers:[{skin:v=>Math.max(capped(v),capped(v,-1))},{skin:v=>Math.min(-armCut(v),-armCut(v,-1))+.034*T.MathUtils.smoothstep(v.y,1.3,1.37),bends:[],open:[[-52,-30,28],[52,-30,28]]}],
  pieces:[n=>arm(n)||arm(n,-1),n=>/vertebra|sacrum|coccyx|atlas|axis|hip bone/i.test(n),n=>/ rib$|costal cartilage|sternum|manubrium|xiphoid/i.test(n),n=>/scapula|clavicle/i.test(n),isHead],points:{space:[mean(bone('Right fourth costal cartilage')).lerp(mean(bone('Right fifth costal cartilage')),.5).setX(0),'Sacrum']}}),
};

const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);document.body.appendChild(renderer.domElement);
renderer.outputColorSpace=T.LinearSRGBColorSpace;
const boneMaterial=new T.MeshStandardMaterial({color:'#efe6cf',roughness:.62}),scapulaMaterial=new T.MeshStandardMaterial({color:'#e3c894',roughness:.55});
/** Square-on camera in drawing units. */
function view(s:{right:V;up:V;at:[number,number];scale:number;box?:[number,number,number,number]},o:V){
 const [ox,oy]=s.at,to=(v:V)=>{const d=v.clone().sub(o);return [ox+d.dot(s.right)*s.scale,oy-d.dot(s.up)*s.scale];};
 const box=s.box??[-20,-20,400,290],toward=s.right.clone().cross(s.up);
 const shoot=(objects:T.Object3D[],[x,y,w,h]:number[],px:number)=>{const scene=new T.Scene(),cam=new T.OrthographicCamera((x-ox)/s.scale,(x+w-ox)/s.scale,(oy-y)/s.scale,(oy-y-h)/s.scale,.01,12);
  cam.up.copy(s.up);cam.position.copy(o).addScaledVector(toward,5);cam.lookAt(o);scene.add(new T.HemisphereLight('#fff','#8a949a',1.5));(scene.children[0] as T.Light).position.copy(s.up);const key=new T.DirectionalLight('#fff',2.3);key.position.copy(toward).multiplyScalar(1.5).addScaledVector(s.up,1.1).addScaledVector(s.right,-.8);scene.add(key);
  scene.add(...objects);renderer.setSize(Math.round(w*px),Math.round(h*px));renderer.render(scene,cam);return renderer.domElement;};
 return {to,box,shoot};
}
const setup=(name:string)=>{const s=scenes[name]();return {s,...view(s,placeBone(s.origin[0].clone(),s.origin[1],s.bends))};};
const pixels=(c:HTMLCanvasElement)=>{const k=document.createElement('canvas');k.width=c.width;k.height=c.height;const x=k.getContext('2d',{willReadFrequently:true})!;x.drawImage(c,0,0);return x.getImageData(0,0,c.width,c.height).data;};
function blur(a:Float32Array,w:number,h:number,r:number){for(let pass=0;pass<2;pass++)for(const [n,m,step,next] of [[h,w,1,w],[w,h,w,1]]){const line=new Float32Array(m);for(let j=0;j<n;j++){let t=0;const at=(i:number)=>a[j*next+Math.max(0,Math.min(m-1,i))*step];for(let i=-r;i<=r;i++)t+=at(i);for(let i=0;i<m;i++){line[i]=t/(2*r+1);t+=at(i+r+1)-at(i-r);}for(let i=0;i<m;i++)a[j*next+i*step]=line[i];}}return a;}
/** Closed outlines of a pixel mask in drawing units; holes run the other way round. */
function trace(on:(i:number,j:number)=>boolean,w:number,h:number,box:number[],px:number,tolerance:number,least:number,soft=4){
 const next=new Map<number,number[]>(),W=w+3,key=(i:number,j:number)=>(j+1)*W+i+1,add=(a:number,b:number)=>{const l=next.get(a);if(l)l.push(b);else next.set(a,[b]);};
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(on(i,j)){if(j===0||!on(i,j-1))add(key(i,j),key(i+1,j));if(i===w-1||!on(i+1,j))add(key(i+1,j),key(i+1,j+1));if(j===h-1||!on(i,j+1))add(key(i+1,j+1),key(i,j+1));if(i===0||!on(i-1,j))add(key(i,j+1),key(i,j));}
 const loops:number[][][]=[];
 for(const start of [...next.keys()])while(next.get(start)?.length){const loop:number[][]=[];let at=start;do{loop.push([at%W-1,Math.floor(at/W)-1]);at=next.get(at)!.pop()!;}while(at!==start&&next.get(at)?.length);
  let area=0;loop.forEach((p,i)=>{const q=loop[(i+1)%loop.length];area+=p[0]*q[1]-q[0]*p[1];});if(Math.abs(area)/2/px/px<least)continue;
  const n=loop.length,smooth=loop.map((_,i)=>[0,1].map(k=>{let t=0;for(let d=-soft;d<=soft;d++)t+=loop[(i+d+n)%n][k];return t/(2*soft+1);}));
  const rdp=(p:number[][]):number[][]=>{if(p.length<3)return p;const a=p[0],b=p[p.length-1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);let m=0,k=0;p.forEach((q,i)=>{const e=l?Math.abs((b[0]-a[0])*(a[1]-q[1])-(a[0]-q[0])*(b[1]-a[1]))/l:Math.hypot(q[0]-a[0],q[1]-a[1]);if(e>m){m=e;k=i;}});return m>tolerance*px?[...rdp(p.slice(0,k+1)).slice(0,-1),...rdp(p.slice(k))]:[a,b];};
  const half=n>>1,pts=[...rdp(smooth.slice(0,half+1)).slice(0,-1),...rdp([...smooth.slice(half),smooth[0]]).slice(0,-1)];if(pts.length>2)loops.push(pts.map(p=>[box[0]+p[0]/px,box[1]+p[1]/px]));}
 return loops;
}
const pack=(loops:number[][][])=>loops.map(l=>{let x=0,y=0;return l.map(p=>{const a=Math.round(p[0]*10),b=Math.round(p[1]*10),r=`${a-x} ${b-y}`;x=a;y=b;return r;}).join(' ');}).join('|');
const paint=(hex:string)=>new T.MeshBasicMaterial({color:new T.Color().setStyle(hex,T.LinearSRGBColorSpace),side:T.DoubleSide});

/** Traces posed skin into the shapes of one drawn layer. `hidden` covers the layer without being drawn itself. */
type Shot=ReturnType<typeof view>['shoot'];
function sketch(s:{at:[number,number];scale:number;box:number[];shoot:Shot},body:T.BufferGeometry[],cloth:T.BufferGeometry[],extra:(g:T.BufferGeometry,c:string)=>T.Mesh[],layer:{open?:number[][];solid?:number[]}={},hidden:T.BufferGeometry[]=[]){
 const {box,shoot}=s,px=4,hide=()=>hidden.map(g=>{const m=new T.Mesh(g,trim(new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})));m.renderOrder=-1;return m;});
 const lit=pixels(shoot([...hide(),...body.map(g=>new T.Mesh(g,trim(new T.MeshLambertMaterial({color:'#999',side:T.DoubleSide}))))],box,px)),w=Math.round(box[2]*px),h=Math.round(box[3]*px);
 const mask=(i:number,j:number)=>lit[(j*w+i)*4+3]>127,lum=new Float32Array(w*h),weight=new Float32Array(w*h);for(let i=0;i<w*h;i++)if(lit[i*4+3]>127){lum[i]=lit[i*4];weight[i]=1;}
 blur(lum,w,h,4);blur(weight,w,h,4);const tone=(i:number,j:number)=>{const k=j*w+i;return lum[k]/Math.max(weight[k],.01);};
 // Parts with their own colour, hidden where the skin lies in front of them.
 const colour=pixels(shoot([...hide(),...body.map(g=>new T.Mesh(g,trim(paint('#000')))),...cloth.map(g=>{const m=new T.Mesh(g,trim(paint('#f00')));(m.material as T.Material).polygonOffset=true;(m.material as any).polygonOffsetFactor=-2;(m.material as any).polygonOffsetUnits=-2;return m;}),...extra(extras.hair,'#0f0'),...extra(extras.brow,'#0f0'),...extra(extras.lip,'#00f'),...extras.eyes.flatMap(g=>extra(g,'#fff')),...extras.iris.flatMap(g=>extra(g,'#0ff'))],box,px));
 const is=(r:number,g:number,b:number)=>(i:number,j:number)=>{const k=(j*w+i)*4;return colour[k+3]>127&&(colour[k]>127?1:0)===r&&(colour[k+1]>127?1:0)===g&&(colour[k+2]>127?1:0)===b;};
 const px2m=1/(px*s.scale),deep=pixels(shoot([...hide(),...body.map(g=>new T.Mesh(g,trim(new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'#include <common>\nvarying float vZ;\nvoid main() {\n#include <begin_vertex>\nvec4 p=modelViewMatrix*vec4(position,1.);vZ=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'varying float vZ;\nvoid main() {float z=clamp((vZ-3.5)/3.,0.,1.)*255.;gl_FragColor=vec4(floor(z)/255.,fract(z),0.,1.);}'}))))],box,px));
 const z=new Float32Array(w*h);for(let i=0;i<w*h;i++)z[i]=deep[i*4+3]>127?3*(deep[i*4]+deep[i*4+1]/255)/255:-1;
 const crease=(i:number,j:number)=>{if(i<2||j<2||i>w-3||j>h-3)return false;const k=j*w+i,c=z[k];if(c<0)return false;const least=Math.max(.005,px2m*9);let found=false;for(const d of [-2,2,-2*w,2*w]){const q=z[k+d];if(q<0)return false;if(c-q>least)found=true;}return found;};
 const area=(l:number[][])=>l.reduce((n,p,i)=>{const q=l[(i+1)%l.length];return n+p[0]*q[1]-q[0]*p[1];},0),outline=trace(mask,w,h,box,px,.16,6,4).filter(l=>!layer.solid||area(l)>0),edge=outline.flatMap(l=>{const keepPoint=(p:number[])=>!(layer.open??[]).some(([x,y,r])=>Math.hypot(p[0]-s.at[0]-x,p[1]-s.at[1]-y)<r);const runs:number[][][]=[];let run:number[][]=[];const from=Math.max(0,l.findIndex(p=>!keepPoint(p)));for(let i=0;i<=l.length;i++){const p=l[(i+from)%l.length];if(keepPoint(p))run.push(p);else{if(run.length>1)runs.push(run);run=[];}}if(run.length>1)runs.push(run);return runs;});
 const shade=(t:number,below:boolean,tol:number,least:number)=>trace((i,j)=>mask(i,j)&&(below?tone(i,j)<t:tone(i,j)>t),w,h,box,px,tol,least,6);
 const sorted=Float32Array.from(Array.from({length:w*h},(_,i)=>i).filter(i=>lit[i*4+3]>127&&i%7===0).map(i=>lum[i]/Math.max(weight[i],.01))).sort(),q=(f:number)=>sorted[Math.floor(f*(sorted.length-1))];
 const cut1=q(.42),cut2=q(.17),cut3=q(.05),high=q(.82);
 return {base:pack(outline),...(layer.open?{edge:pack(edge)}:{}),s1:pack(shade(cut1,true,.4,8)),s2:pack(shade(cut2,true,.35,4)),s3:pack(shade(cut3,true,.25,1.5)),hi:pack(shade(high,false,.4,8)),line:pack(trace(crease,w,h,box,px,.2,1.3,2).filter(l=>!layer.solid||l.every(p=>Math.hypot(p[0]-s.at[0]-layer.solid![0],p[1]-s.at[1]-layer.solid![1])>layer.solid![2]))),
  cloth:pack(trace(is(1,0,0),w,h,box,px,.2,20)),hair:pack(trace(is(0,1,0),w,h,box,px,.2,1)),lip:pack(trace(is(0,0,1),w,h,box,px,.12,.4,2)),eye:pack(trace(is(1,1,1),w,h,box,px,.1,.2,2)),iris:pack(trace(is(0,1,1),w,h,box,px,.1,.15,2))};
}

Object.assign(window,{
 sceneNames:Object.keys(scenes),scenePoints:(name:string)=>{const {s,to}=setup(name);return Object.fromEntries(Object.entries(s.points).map(([k,[v,n]])=>[k,to(placeBone(v.clone(),n,s.bends)).map(n=>+n.toFixed(1))]));},landmarks:()=>Object.fromEntries(Object.entries(L).map(([k,v])=>[k,v.toArray().map(n=>+n.toFixed(4))])),
 /** Plain lit view of a pose, to judge it before tracing. */
 preview:(name:string,px=2)=>{const {s,box,shoot}=setup(name),m=new T.MeshStandardMaterial({color:'#efb89c',roughness:.8,side:T.DoubleSide,transparent:true,opacity:.55});trim(m);
  const g=s.layers.map(l=>new T.Mesh(posed(subset(skinPart,l.skin),v=>placeSkin(v,s.bends)),m)),b=[...bones.values()].filter(b=>s.pieces.some(f=>f(b.part.name))).map(b=>new T.Mesh(posed(b.g,v=>placeBone(v,b.part.name,s.bends)),boneMaterial));
  return shoot([...b,...g],box,px).toDataURL('image/png');},
 async build(name:string){
  const {s,to,box,shoot}=setup(name),skins=[];
  for(const layer of s.layers){
   const keep=subset(skinPart,layer.skin),place=(v:V)=>placeSkin(v,layer.bends??s.bends),body=posed(keep,place),cloth=posed(subset(keep,clothCut),place),hasHead=layer.skin(V3(0,1.65,.05))>0;
   const {base,edge}=sketch({...s,box,shoot},[body],[cloth],(g,c)=>hasHead?[new T.Mesh(posed(g,place),paint(c))]:[],layer) as {base:string;edge?:string};skins.push(edge?{base,edge}:{base});
  }
  // Bone pictures, packed on one sheet.
  const scale=3,shots:{canvas:HTMLCanvasElement;box:number[]}[]=[];
  for(const f of s.pieces){const list=[...bones.values()].filter(b=>f(b.part.name)).map(b=>new T.Mesh(posed(b.g,v=>placeBone(v,b.part.name,s.bends)),/scapula/.test(b.part.name)?scapulaMaterial:boneMaterial));
   let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;list.forEach(m=>each(m.geometry,v=>{const [x,y]=to(v);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}));
   x0=Math.max(box[0],Math.floor(x0-1));y0=Math.max(box[1],Math.floor(y0-1));x1=Math.min(box[0]+box[2],Math.ceil(x1+1));y1=Math.min(box[1]+box[3],Math.ceil(y1+1));
   if(!list.length||x1<=x0||y1<=y0){shots.push({canvas:document.createElement('canvas'),box:[0,0,0,0]});continue;}
   const b=[x0,y0,x1-x0,y1-y0],from=shoot(list,b,scale*2),c=document.createElement('canvas');c.width=b[2]*scale;c.height=b[3]*scale;const cx=c.getContext('2d')!;cx.imageSmoothingQuality='high';cx.drawImage(from,0,0,c.width,c.height);shots.push({canvas:c,box:b});}
  const sheet=document.createElement('canvas'),W=Math.max(1200,...shots.map(a=>a.canvas.width)),places:number[][]=shots.map(()=>[0,0]);let x=0,y=0,row=0;
  [...shots.keys()].sort((a,b)=>shots[b].canvas.height-shots[a].canvas.height).forEach(i=>{const c=shots[i].canvas;if(!shots[i].box[2])return;if(x+c.width>W){x=0;y+=row+6;row=0;}places[i]=[x,y];x+=c.width+6;row=Math.max(row,c.height);});
  sheet.width=W;sheet.height=y+row;const g=sheet.getContext('2d')!;shots.forEach((a,i)=>{if(a.box[2])g.drawImage(a.canvas,places[i][0],places[i][1]);});
  const points=Object.fromEntries(Object.entries(s.points).map(([k,[v,n]])=>[k,to(placeBone(v.clone(),n,s.bends)).map(n=>+n.toFixed(2))]));
  return {data:{at:s.at,scale:s.scale,points,skins,sheet:[sheet.width/scale,sheet.height/scale],pieces:shots.map((a,i)=>[...a.box,...places[i].map(n=>n/scale)])},image:sheet.toDataURL('image/webp',.86)};
 },ready:true});
export {setup,matrix,CERVICAL,LUMBAR,vertebra,disc,isHead,T,FOOT,legCut,bone,bones,named,geometry,each,extreme,mean,skinPart,extras,subset,trim,posed,placeSkin,placeBone,pose,both,adduct,stiff,twist,ease,flip,inArm,armCut,capped,cut,clothCut,HAND,side,view,sketch,paint,boneMaterial,scapulaMaterial,trace as contour,X,Y,Z,V3};
export type {Bend,V};

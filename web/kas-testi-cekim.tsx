/** Development only: makes the pictures of the manual muscle tests from the 3D atlas.
 * The patient is posed once; the examiner's hands are the atlas hand, curled and laid on the patient's skin.
 * Every test gives a drawing of the patient, a drawing of the hands and a picture of the bones with the tested muscles. */
import {renderToStaticMarkup} from 'react-dom/server';
import {Ghost,RIGS,trace} from '../app/goniometer-rig';
import {armPose} from '../app/goniometer-figures';
import {measurePose} from '../app/spine-measure-drawing';
import type {Chain} from '../app/atlas-skin';
import {Skin,type SkinLayer} from './duz-cizim';
import {face,handOver,type Piece} from './figur-aktar';
import {setup,CERVICAL,vertebra,disc,isHead,T,FOOT,legCut,bone,bones,named,geometry,each,extreme,mean,skinPart,extras,subset,trim,posed,placeSkin,placeBone,matrix,pose,both,adduct,stiff,twist,ease,flip,armCut,cut,clothCut,HAND,side,view,sketch,paint,boneMaterial,scapulaMaterial,X,Y,Z,V3,L,type Bend,type V} from './olcum-cekim';

// The examiner's hand. Bends run from the wrist to the fingertips.
const FINGERS=['index','middle','ring','little'] as const,WHO=(s:number)=>s===1?'right':'left';
const shaft=(name:string,d:V)=>{const g=bone(name),ends=[...Array(2)].map(()=>V3(0,0,0));let lo=1e9,hi=-1e9;each(g,v=>{const t=v.dot(d);lo=Math.min(lo,t);hi=Math.max(hi,t);});const n=[0,0];each(g,v=>{const t=(v.dot(d)-lo)/(hi-lo),i=t<.18?0:t>.82?1:-1;if(i>=0){ends[i].add(v);n[i]++;}});return ends.map((e,i)=>e.divideScalar(n[i]));};
function handParts(s:number){
 const who=WHO(s),WH=s===1?'Right':'Left',wrist=mean(bone(WH+' capitate')),mc3=shaft(WH+' third metacarpal bone',V3(0,-1,0)),f=mc3[1].clone().sub(wrist).normalize();
 const across=mean(bone(WH+' second metacarpal bone')).sub(mean(bone(WH+' fifth metacarpal bone'))),n=f.clone().cross(across).normalize();if(n.z<0)n.negate();
 const chain=(parts:string[])=>{const joints:{at:V;dir:V}[]=[];let d=f.clone();for(const p of parts){const [a,b]=shaft(p,d);d=b.clone().sub(a).normalize();const back=joints.length?undefined:a;joints.push({at:back??a,dir:d.clone()});}return joints;};
 const fingers=FINGERS.map((name,i)=>({names:[`Proximal phalanx of ${who} ${name} finger`,`Middle phalanx of ${who} ${name} finger`,`Distal phalanx of ${who} ${name} finger`],root:`${WH} ${['second','third','fourth','fifth'][i]} metacarpal bone`}));
 const thumb={names:[`Proximal phalanx of ${who} thumb`,`Distal phalanx of ${who} thumb`],root:`${WH} first metacarpal bone`};
 return {s,wrist,f,n,across:across.normalize(),fingers:[...fingers.map(x=>({...x,joints:chain(x.names)})),{...thumb,joints:chain([thumb.root,...thumb.names])}]};
}
type Hand=ReturnType<typeof handParts>;const hands:Record<number,Hand>={1:handParts(1),[-1]:handParts(-1)};
const key=(v:V)=>`${v.x.toFixed(5)} ${v.y.toFixed(5)} ${v.z.toFixed(5)}`;
/** Skin of the hands and lower forearms, told apart from the thigh by the joined surface, not by a straight cut. */
const armSkin=new Set<string>(),LOW=.95,exact=new Set<Bend>();
{const up=new Map<string,string>(),find=(k:string)=>{let a=k;while(up.get(a)!==a)a=up.get(a)!;let c=k;while(c!==a){const n=up.get(c)!;up.set(c,a);c=n;}return a;},n=skinPart.index!.array,low:(string|undefined)[]=[];
 each(skinPart,(v,i)=>{if(v.y<LOW){low[i]=key(v);up.set(low[i]!,low[i]!);}});
 for(let i=0;i<n.length;i+=3)for(const [p,q] of [[0,1],[1,2]]){const x=low[n[i+p]],y=low[n[i+q]];if(x&&y)up.set(find(x),find(y));}
 const near:V[]=[];for(const [,b] of bones)if(/radius|ulna/i.test(b.part.name)||HAND.test(b.part.name))each(b.g,(v,k)=>{if(k%12===0)near.push(v.clone());});
 const groups=new Map<string,{n:number;d:number;all:string[]}>();for(const k of up.keys()){const g=find(k),[x,y,z]=k.split(' ').map(Number),e=groups.get(g)??{n:0,d:0,all:[]};e.all.push(k);if(e.n<400&&e.all.length%3===0){const q=V3(x,y,z);let d=1e9;for(const p of near)d=Math.min(d,p.distanceToSquared(q));e.n++;e.d+=Math.sqrt(d);}groups.set(g,e);}
 for(const g of groups.values())if(g.n&&g.d/g.n<.022)g.all.forEach(k=>armSkin.add(k));
 Object.assign(window,{groups:[...groups.values()].map(g=>[g.all.length,+(g.d/g.n*1000).toFixed(1)]).sort((x,y)=>y[0]-x[0])});}
/** Signed distance into one arm, as armCut, but exact beside the thigh. */
const armPart=(v:V,s=1)=>v.y<LOW?(armSkin.has(key(v))&&v.x*s<0?.02:-.02):armCut(v,s);
/** Moves a point to the right side of the straight cut before the bends of olcum-cekim.ts look at it. */
const calm=(bends:Bend[])=>bends.map(b=>exact.has(b)?b:{...b,skin:(v:V)=>{if(v.y>=LOW)return b.skin(v);const s=v.x<0?1:-1,x=cut(v.y);return b.skin(armSkin.has(key(v))?V3(Math.min(v.x*s,x-.004)*s,v.y,v.z):V3(Math.max(v.x*s,x+.004)*s,v.y,v.z));}});
/** Which finger (0–3, thumb 4, palm −1) every skin point of the hand belongs to: the nearest bone decides. */
const owner=new Map<string,number>();
for(const s of [1,-1]){const h=hands[s],samples:{v:V;i:number}[]=[];h.fingers.forEach((x,i)=>[x.root,...x.names].forEach(n=>each(bone(n),(v,k)=>{if(k%5===0)samples.push({v:v.clone(),i});})));
 for(const [,b] of bones)if(side(b.part.name,s)&&/capitate|hamate|lunate|pisiform|scaphoid|trapezium|trapezoid|triquetral|radius|ulna/i.test(b.part.name))each(b.g,(v,k)=>{if(k%9===0)samples.push({v:v.clone(),i:-1});});
 each(skinPart,v=>{if(armPart(v,s)<0||v.y>LOW)return;let best=1e9,i=-1;for(const q of samples){const d=q.v.distanceToSquared(v);if(d<best){best=d;i=q.i;}}owner.set(key(v),best<.0165**2?i:-1);});}
/** In the atlas the inner arm is grown together with the chest far below the armpit. Below AXILLA the two are cut apart along
 * the line halfway between the upper arm bone and the rib cage, and each side gets its own closing surface.
 * Above it the movement is spread evenly over the skin. */
const AXILLA=1.3;
interface Half {index:number[];keep:Float32Array;share:Map<string,number>;patch:T.BufferGeometry;patchShare:Map<string,number>;at:number[];points:V[];edge:Set<number>}
const openArm:Record<number,{trunk:Half;arm:Half}>={};
let shares:Map<string,number>[]=[];
function splitArm(s:number){
 if(openArm[s])return openArm[s];
 const grab=(f:(n:string)=>boolean)=>{const o:V[]=[];for(const [,b] of bones)if(f(b.part.name))each(b.g,(v,i)=>{if(i%6===0)o.push(v.clone());});return o;};
 const hum=grab(n=>side(n,s)&&/humerus|radius|ulna/i.test(n)),rib=grab(n=>side(n,s)&&/ rib$|clavicle|scapula/i.test(n)||/costal cart|sternum/i.test(n)&&!side(n,-s)),far=(v:V,l:V[])=>{let m=9;for(const p of l)m=Math.min(m,p.distanceToSquared(v));return Math.sqrt(m);};
 const index=new Map<string,number>(),at:number[]=[],points:V[]=[],keys:string[]=[];each(skinPart,(v,i)=>{const k=key(v);let n=index.get(k);if(n===undefined){n=keys.length;index.set(k,n);keys.push(k);points.push(v.clone());}at[i]=n;});
 const f=points.map(v=>v.x*s>=-.05?-1:v.x*s>-.12?-1:v.y<1.1?(armPart(v,s)>0?1:-1):v.y>1.5?-1:(far(v,rib)-far(v,hum))*.7),n=skinPart.index!.array,near:Set<number>[]=keys.map(()=>new Set()),isMixed=(t:number[])=>{const a=t.map(i=>f[i]>0);return a.some(x=>x!==a[0])&&Math.min(...t.map(i=>points[i].y))<AXILLA;};
 for(let i=0;i<n.length;i+=3){const t=[at[n[i]],at[n[i+1]],at[n[i+2]]];for(const [p,q] of [[0,1],[1,2],[2,0]]){const [a,b]=[t[p],t[q]];if(f[a]>0!==f[b]>0&&Math.min(points[a].y,points[b].y)<AXILLA)continue;near[a].add(b);near[b].add(a);}}
 const w=new Float32Array(keys.length),open:number[]=[];points.forEach((v,i)=>{const down=flip(v,s).sub(L.humeralHead).dot(V3(-.23,-.973,0));if(f[i]>0&&down>.1)w[i]=1;else if(f[i]<=0&&(v.x*s>-.07||v.y<1.22||v.y>1.5))w[i]=0;else if(near[i].size){w[i]=f[i]>0?.7:.3;open.push(i);}});
 const lists=open.map(i=>[...near[i]]);for(let k=0;k<1500;k++)open.forEach((i,j)=>{let t=0;for(const b of lists[j])t+=w[b];w[i]+=1.7*(t/lists[j].length-w[i]);});
 const half=(arm:boolean):Half=>{const out:number[]=[],own=(i:number)=>f[i]>0===arm,share=new Map<string,number>(),keep=new Float32Array(at.length).fill(1),border=new Map<number,number[]>();
  for(let i=0;i<n.length;i+=3){const t=[at[n[i]],at[n[i+1]],at[n[i+2]]],mixed=isMixed(t);if(mixed){t.forEach(a=>{if(!own(a))border.set(a,[...(border.get(a)??[]),...t.filter(own)]);});}else if(t.filter(a=>f[a]>0).length>=2!==arm)continue;out.push(n[i],n[i+1],n[i+2]);if(mixed)for(let k=0;k<3;k++)keep[n[i+k]]=(arm?f[t[k]]+.0015:1);}
  keys.forEach((k,i)=>{const o=border.get(i),x=o&&points[i].y<AXILLA?o.reduce((m,j)=>m+w[j],0)/o.length:w[i];if(x>0)share.set(k,Math.min(1,x));});
  // Closing surface between the front and the back of the cut.
  const seam:V[]=[];for(let i=0;i<n.length;i+=3)for(const [p,q] of [[0,1],[1,2],[2,0]]){const a=at[n[i+p]],b=at[n[i+q]];if(f[a]>0===f[b]>0||points[a].y>1.36||points[a].y<1.1)continue;seam.push(points[a].clone().lerp(points[b],f[a]/(f[a]-f[b])));}
  const low=Math.min(...seam.map(v=>v.y)),middle=seam.reduce((m,v)=>m+v.z,0)/seam.length,line=(y:number,front:boolean)=>{const o=V3(0,0,0);let t=0;for(const v of seam)if(v.z>middle===front){const g=Math.exp(-(((v.y-y)/.012)**2));o.addScaledVector(v,g);t+=g;}return o.divideScalar(t||1);};
  const g=new T.BufferGeometry(),xyz:number[]=[],idx:number[]=[],patchShare=new Map<string,number>(),U=16,W=18;
  for(let j=0;j<=W;j++){const y=low-(arm?.004:.03)+(1.335-low+(arm?.004:.03))*j/W,A=line(Math.max(y,low),true).setY(y),B=line(Math.max(y,low),false).setY(y),r=A.distanceTo(B);for(let i=0;i<=U;i++){const u=arm?-.06+1.12*i/U:-.35+1.7*i/U,p=A.clone().lerp(B,u);p.x+=(arm?s:-s)*Math.sin(Math.PI*T.MathUtils.clamp(u,0,1))*r*(arm?.3:.08)+(arm?-s:s)*.002;xyz.push(p.x,p.y,p.z);const up=T.MathUtils.smoothstep(y,1.25,1.335)*.5;patchShare.set(key(V3(Math.fround(p.x),Math.fround(p.y),Math.fround(p.z))),arm?1-up:up);if(i&&j){const q=j*(U+1)+i;idx.push(q,q-1,q-U-2,q,q-U-2,q-U-1);}}}
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(xyz),3));g.setIndex(idx);g.setAttribute('keep',new T.BufferAttribute(new Float32Array(xyz.length/3).fill(1),1));
  return {index:out,keep,share,patch:g,patchShare,at,points,edge:new Set(border.keys())};};
 return openArm[s]={trunk:half(false),arm:half(true)};
}
/** Lays the side of the chest on the rib cage where the arm was grown to it. */
const ribs:V[]=[];for(const [,b] of bones)if(/ rib$/i.test(b.part.name))each(b.g,(v,i)=>{if(i%5===0&&v.y>1&&v.y<1.45)ribs.push(v.clone());});
const CORE=V3(.04,0,-.015),SIDE_THICK=.021;
/** Radius of the smooth side of the chest around CORE, at an angle from straight sideways. */
const chestRadius=(angle:number,y:number,s:number)=>{let t=0,m=0;const c=Math.cos(angle),d=Math.sin(angle);for(const p of ribs){const px=-p.x*s-CORE.x,pz=p.z-CORE.z;if(px<=0)continue;const pr=Math.hypot(px,pz),dy=(p.y-y)/.035,da=(px*d-pz*c)/pr/.2,g=Math.exp(-dy*dy-da*da+pr*60);t+=g;m+=g*pr;}return t?m/t+SIDE_THICK:0;};
const sideGrids:Record<number,T.BufferGeometry>={};
/** The side of the chest under the arm; hidden inside the skin wherever the skin is whole. */
function chestSide(s:number){
 if(sideGrids[s])return sideGrids[s];const xyz:number[]=[],idx:number[]=[],U=40,W=30;
 for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){const y=1.06+.3*j/W,a=-1.25+2.4*i/U,r=chestRadius(a,y,s)-.03*Math.max(T.MathUtils.smoothstep(Math.abs(a),.75,1.2),1-T.MathUtils.smoothstep(y,1.07,1.15));xyz.push(-(Math.cos(a)*r+CORE.x)*s,y,Math.sin(a)*r+CORE.z);if(i&&j){const q=j*(U+1)+i;idx.push(q,q-1,q-U-2,q,q-U-2,q-U-1);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(xyz),3));g.setIndex(idx);g.setAttribute('keep',new T.BufferAttribute(new Float32Array(xyz.length/3).fill(1),1));return sideGrids[s]=g;
}
/** Trunk skin beside the cut: its edge lies on the side of the chest, the skin around it is stretched smoothly in between. */
function heal(s:number,place:(q:V)=>V){
 const h=splitArm(s).trunk,{at,points,edge}=h,ids=[...new Set(h.index.map(i=>at[i]))],near=new Map<number,Set<number>>(),p=new Map(ids.map(i=>[i,place(points[i].clone())]));
 for(let i=0;i<h.index.length;i+=3){const t=[0,1,2].map(k=>at[h.index[i+k]]);for(const x of t)for(const y of t)if(x!==y)near.set(x,(near.get(x)??new Set()).add(y));}
 const onChest=(q:V,least:boolean,out=.001)=>{const x=-q.x*s-CORE.x,z=q.z-CORE.z,r=Math.hypot(x,z);if(x<.01||q.y>1.335||q.y<1.06)return q;const k=(chestRadius(Math.atan2(z,x),q.y,s)+out)/r;if(least&&k<=1)return q;q.x=-(x*k+CORE.x)*s;q.z=z*k+CORE.z;return q;};
 const rim=ids.filter(i=>edge.has(i)&&points[i].y<AXILLA),fixed=new Set(rim);for(let k=0;k<12;k++)for(const i of rim){const l=[...near.get(i)!].filter(j=>fixed.has(j));if(l.length>1)p.get(i)!.lerp(l.reduce((m,j)=>m.add(p.get(j)!),V3(0,0,0)).divideScalar(l.length),.6);}
 for(const i of rim){const q=p.get(i)!,w=1-T.MathUtils.smoothstep(points[i].y,1.22,AXILLA);q.lerp(onChest(q.clone(),false,-.004),w);}
 const free=ids.filter(i=>{if(fixed.has(i))return false;const v=points[i];if(v.y<1.04||v.y>1.36||v.x*s>-.09)return false;let d=1;for(const j of rim)d=Math.min(d,points[j].distanceToSquared(v));return d<.058**2;}),lists=free.map(i=>[...near.get(i)!].map(j=>p.get(j)!)),mine=free.map(i=>p.get(i)!),m=V3(0,0,0);
 for(let k=0;k<400;k++)for(let i=0;i<mine.length;i++){m.set(0,0,0);for(const q of lists[i])m.add(q);mine[i].lerp(m.divideScalar(lists[i].length),1.5);if(k%20===19)onChest(mine[i],true);}
 const moved=new Map([...free,...rim].map(i=>[key(points[i]),p.get(i)!]));return (q:V)=>{const x=moved.get(key(q));return x?q.copy(x):place(q);};
}
/** A shoulder movement shared smoothly between arm and trunk. */
const softSides=new WeakMap<Bend,number>();
const soft=(b:Bend,s=1,share=(_:V)=>1):Bend=>{const c={...b,skin:(v:V)=>{if(v.x*s>=0)return 0;for(const m of shares){const x=m.get(key(v));if(x!==undefined)return x*share(v);}return 0;}};exact.add(c);softSides.set(c,s);return c;};
interface Grip {/** Wrist extension, sideways bend (degrees) and elbow flexion. */wrist?:number;tilt?:number;elbow?:number;pronate?:number;/** MCP, PIP, DIP flexion. */curl?:number[];/** Thumb: towards the palm, CMC, MCP and IP flexion. */thumb?:number[];spread?:number;/** One finger (0 index – 3 little) held differently. */digits?:Record<number,{curl?:number[];spread?:number}>}
function handBends(s:number,g:Grip):Bend[]{
 const h=hands[s],[mcp=20,pip=25,dip=15]=g.curl??[],[over=20,cmc=10,tmcp=10,ip=10]=g.thumb??[],out:Bend[]=[];
 const fore=(v:V)=>v.clone().sub(h.wrist).dot(h.f);
 if(g.elbow!==undefined)out.push(...calm([pose.elbow(g.elbow,s)]));
 if(g.pronate)out.push(...calm([pose.pronate(g.pronate,s)]));
 const wristSkin=(v:V)=>armPart(v,s)>0?ease(fore(v)+.008,.022):0,inHand=(n:string)=>side(n,s)&&HAND.test(n),sideways=h.n.clone().cross(h.f).normalize();
 if(g.wrist)out.push({at:h.wrist,axis:h.f.clone().cross(h.n),deg:-g.wrist,skin:wristSkin,bone:inHand});
 if(g.tilt)out.push({at:h.wrist,axis:h.n,deg:g.tilt*s,skin:wristSkin,bone:inHand});void sideways;
 h.fingers.slice(0,4).forEach((x,i)=>(g.digits?.[i]?.curl??[mcp,pip,dip].map(d=>d*(1+.06*i))).forEach((deg,j)=>{const {at,dir}=x.joints[j],axis=dir.clone().cross(h.n).normalize(),apart=g.digits?.[i]?.spread??(g.spread??0)*(i-1.2);
  if(j===0&&apart)out.push({at,axis:h.n,deg:apart*s,skin:v=>v.x*s<0&&owner.get(key(v))===i?ease(v.clone().sub(at).dot(dir),.012):0,bone:n=>x.names.includes(n)});
  out.push({at,axis,deg,skin:v=>v.x*s<0&&owner.get(key(v))===i?ease(v.clone().sub(at).dot(dir),j?.007:.012):0,bone:n=>x.names.indexOf(n)>=j});}));
 const t=h.fingers[4],[m,p,d]=t.joints,mine=(at:V,dir:V,r:number)=>(v:V)=>v.x*s<0&&owner.get(key(v))===4?ease(v.clone().sub(at).dot(dir),r):0,fold=m.dir.clone().cross(h.across.clone().negate()).normalize();
 out.push({at:m.at,axis:h.f,deg:-over*s,skin:mine(m.at,m.dir,.02),bone:n=>n===t.root||t.names.includes(n)},{at:m.at,axis:fold,deg:cmc,skin:mine(m.at,m.dir,.02),bone:n=>n===t.root||t.names.includes(n)},
  {at:p.at,axis:p.dir.clone().cross(h.across.clone().negate()).normalize(),deg:tmcp,skin:mine(p.at,p.dir,.008),bone:n=>t.names.includes(n)},{at:d.at,axis:d.dir.clone().cross(h.across.clone().negate()).normalize(),deg:ip,skin:mine(d.at,d.dir,.007),bone:n=>n===t.names[1]});
 out.forEach(b=>exact.add(b));return out;
}

interface Hold extends Grip {role:'resist'|'hold';side:1|-1;/** Bone-fixed place under the palm, in rest coordinates. */on:[V,string];/** The way the palm pushes, and the way the fingers point. */push:V;fingers:V;/** Palm above the skin, metres. */lift?:number;/** Moves the palm along the fingers. */slide?:number;/** Presses with a fingertip (0 index – 3 little, 4 thumb) instead of the palm, dipped by `pitch` degrees. */tip?:number;pitch?:number;/** Distance of the drawn mark from the skin, and its shift, metres. */gap?:number;shift?:V;/** Direction of the drawn arrow when it differs from the push; false for none. */arrow?:V|false;/** Turning resistance: an arc around `axis`, in posed space, starting at `start`. */arc?:{on:[V,string];axis:V;start:V;deg:number;r:number};/** Takes the sleeve out of the way. */fade?:[number,number]}
/** A box of the treatment table: least and greatest corner, in body space. */type Box=[number,number,number,number,number,number];
interface Test {/** Only the lifted arm, without the trunk it was grown to. */armOnly?:boolean;/** Parts cut away on purpose, as partsOf names them. */cut?:string[];/** Widens the head sideways, for views from behind or in front. */head?:number;bends:Bend[];right:V;up:V;at:[number,number];origin:[V,string];scale:number;box?:[number,number,number,number];muscles:string[];/** Skin-like weights for the muscles when the skin weights do not suit them. */flesh?:Bend[];hands:Hold[];arm?:Bend[];/** Part of the patient that is shown; the rest is left out. */only?:(v:V)=>number;bones?:(name:string)=>boolean;table?:Box[];/** Arrows that belong to no hand. */arrows?:[V,V][];/** Muscles follow the skin weights instead of the nearest bones. */skinned?:boolean;}
const v=(x:number,y:number,z:number)=>V3(x,y,z).normalize(),R={humerus:'Right humerus',femur:'Right femur',tibia:'Right tibia',foot:'Right talus',scapula:'Right scapula',mt1:'Right first metatarsal bone'};
const lateral={right:Z,up:Y};
const sit=(knee:number)=>[pose.hip(90),pose.knee(knee),pose.hip(90,-1),pose.knee(90,-1)];
const restArm=(s:number)=>[adduct(s),pose.shoulder(-8,s),pose.elbow(38,s),pose.pronate(80,s)];
const foot=(axis:V,deg:number):Bend=>({at:L.talus,axis,deg,skin:q=>legCut(q)>-.01?ease(.085-q.y,.035):0,bone:n=>side(n,1)&&FOOT.test(n)});
/** Straight arm beside the body, fingers closed round the edge of the table. */
const holdsTable=(s:number)=>[adduct(s),pose.shoulder(-3*s,s,Z),pose.shoulder(14,s),pose.elbow(-8,s),pose.pronate(75,s),...handBends(s,{curl:[45,55,30],thumb:[35,15,20,15]})];
/** Camera from a direction: `toward` points from the patient to the viewer, `up` to the top of the picture. */
const from=(x:number,y:number,z:number,up:V)=>{const d=v(x,y,z),right=up.clone().cross(d).normalize();return {right,up:d.clone().cross(right).normalize()};};
const UP={sit:Y,prone:Z.clone().negate(),supine:Z,left:X.clone().negate(),right:X};
const isArm=(n:string,s:number)=>side(n,s)&&(/humerus|radius|ulna/i.test(n)||HAND.test(n)),girdleBone=(n:string,s:number)=>side(n,s)&&/scapula|clavicle/i.test(n);
/** Shoulder girdle with the arm, turning at the sternoclavicular joint. */
const girdle=(axis:V,deg:number,s=1):Bend=>({at:V3(-.022*s,1.425,.03),axis,deg,skin:q=>q.x*s>0?0:armPart(q,s)>-.02?1:T.MathUtils.smoothstep(-q.x*s,.035,.14)*T.MathUtils.smoothstep(q.y,1.16,1.36),bone:n=>girdleBone(n,s)||isArm(n,s)});
/** The scapula alone, turning at the socket of the shoulder. */
const scapula=(axis:V,deg:number,s=1):Bend=>({at:flip(L.humeralHead,s),axis,deg,skin:()=>0,bone:n=>side(n,s)&&/scapula/i.test(n)});
/** Positive: chin towards the chest; shared by the joints of the neck. */
const neck=(deg:number):Bend[]=>{const all=CERVICAL.slice(1);return [...all.map((c,i)=>({at:disc(CERVICAL[i],c),axis:X,deg:deg/8,bone:(n:string)=>isHead(n)||all.slice(i).some((_,k)=>vertebra(CERVICAL,i+k+1)(n))||/hyoid/i.test(n)&&i<3})),{at:V3(0,1.558,-.02),axis:X,deg:deg/8,bone:(n:string)=>isHead(n)}].map(b=>({...b,skin:(q:V)=>ease(q.clone().sub(b.at).dot(V3(0,.94,-.34)),.022)*(q.y>1.4?1:0)}));};
/** Turns the thigh about its own long axis; positive: outwards. */
const thigh=(deg:number,s=1):Bend=>({at:flip(L.femoralHead,s),axis:flip(L.femoralHead,s).sub(flip(L.knee,s)).normalize(),deg:-deg*s,skin:q=>q.x*s<.002&&armPart(q,s)<0?T.MathUtils.smoothstep(L.femoralHead.y-q.y,-.02,.34):0,bone:n=>side(n,s)&&(/femur|patella|tibia|fibula/i.test(n)||FOOT.test(n))});
const footOf=(axis:V,deg:number,s=1):Bend=>({at:flip(L.talus,s),axis,deg,skin:q=>q.x*s<0&&armPart(q,s)<0?ease(.085-q.y,.035):0,bone:n=>side(n,s)&&FOOT.test(n)});
const abducted=(deg:number,s=1)=>soft(pose.shoulder(-(deg-11)*s,s,Z),s),hipAbd=(deg:number,s=1)=>pose.hip(-deg*s,s,Z),/** Beside the thigh, not in it: the hand only touches. */
atSide=(s:number,p=85,out=9)=>[adduct(s),pose.shoulder(-out*s,s,Z),pose.elbow(-17,s),pose.pronate(p,s)];
/** Treatment tables in body space: seat, prone, supine, side lying. */
const seat=(z=.3,w=.42):Box[]=>[[-w,.735,-.5,w,.785,z],[-w+.05,.1,z-.11,-w+.1,.735,z-.06],[w-.1,.1,z-.11,w-.05,.735,z-.06]],prone=(x0=-.36,y0=.1,z=.118):Box[]=>[[x0,y0,z,.36,1.85,z+.06]],supine=(x0=-.36,y0=-.15,z=-.135):Box[]=>[[x0,y0,z-.06,.36,1.85,z]];
const LS='Left scapula',bladeL=V3(.09,1.3,-.09),bladeR=V3(-.09,1.3,-.09),armBackLow=V3(-.215,1.18,-.05),NX=v(-1,0,0),PX=v(1,0,0),NY=v(0,-1,0),PZ=v(0,0,1),NZ=v(0,0,-1);
const TRAP=['Descending','Transverse','Ascending'].map(n=>n+' part of right trapezius'),DELTOID=['Clavicular','Acromial','Spinal'].map(n=>n+' part of right deltoid');
const scapulaTop=extreme(bone('Right scapula'),Y,q=>q.x<-.13);
const upper:Record<string,()=>Test>={
 serratus:()=>{const a=[soft(pose.shoulder(-128),1),pose.elbow(-17),pose.pronate(60)];return {...from(-1,.12,.1,Y),at:[140,128],scale:195,origin:[V3(-.15,1.35,0),'Sacrum'],bends:[...a,scapula(v(.5,0,-.86),38),...restArm(-1),...sit(90)],table:seat(),
  muscles:['Right serratus anterior'],hands:[{role:'resist',side:1,on:[V3(-.22,1.17,-.02),R.humerus],push:v(0,-.75,-.66),fingers:v(.9,.2,-.4),wrist:30,elbow:20,curl:[25,35,20]},{role:'hold',side:-1,on:[V3(-.12,1.22,-.09),'Sacrum'],push:v(.5,0,.85),fingers:v(-.4,.3,.4),wrist:30,elbow:15,curl:[15,15,10]}]};},
 'scapular-elevation':()=>({head:1.3,...from(0,.18,-1,Y),at:[180,118],scale:290,origin:[V3(0,1.4,0),'Sacrum'],bends:[...both(s=>[girdle(Z,-13*s,s),pose.shoulder(13*s,s,Z),...atSide(s,70)]),...sit(90)],table:seat(),
  muscles:[...TRAP.slice(0,1),'Right levator scapulae'],hands:[1,-1].map(s=>({role:'resist' as const,side:s as 1|-1,on:[V3(-.135*s,1.42,-.02),s===1?R.scapula:LS] as [V,string],push:NY,fingers:v(.35*s,0,.9),wrist:40,elbow:15,curl:[25,30,15]}))}),
 'middle-trapezius':()=>{const a=[soft(pose.shoulder(-14,1,Y),1),abducted(90),pose.elbow(74),pose.pronate(60)];return {...from(-.5,.45,-.75,UP.prone),at:[150,120],scale:260,origin:[V3(-.1,1.3,0),'Sacrum'],bends:[girdle(Y,-8),...a,...atSide(-1)],table:prone(-.25),
  muscles:[...TRAP.slice(1,2),'Right rhomboid major'],hands:[{role:'resist',side:1,on:[V3(-.2,1.22,-.05),R.humerus],push:PZ,fingers:v(0,-1,0),wrist:40,elbow:15,curl:[25,35,20]},{role:'hold',side:-1,on:[bladeL,LS],push:PZ,fingers:v(.6,-.8,0),wrist:40,elbow:15,curl:[10,15,10]}]};},
 'lower-trapezius':()=>{const a=[soft(pose.shoulder(13,1,v(-.82,-.57,0)),1),soft(pose.shoulder(-134,1,Z),1),soft(pose.humerus(-70),1,twist),pose.elbow(-15),pose.pronate(-15)];return {...from(-.75,.1,-.65,UP.prone),at:[120,128],scale:215,origin:[V3(-.1,1.3,0),'Sacrum'],bends:[scapula(Z,-35),...a,...atSide(-1)],table:prone(-.3),
  muscles:TRAP.slice(2),hands:[{role:'resist',side:1,on:[armBackLow,R.humerus],push:PZ,fingers:v(.8,.6,0),wrist:55,elbow:15,curl:[25,35,20]},{role:'hold',side:-1,on:[bladeL,LS],push:PZ,fingers:v(.6,-.8,0),wrist:40,elbow:15,curl:[10,15,10]}]};},
 rhomboids:()=>{const a=[soft(pose.shoulder(40),1),soft(pose.shoulder(-16,1,Z),1),soft(pose.humerus(-100),1,twist),pose.elbow(76),pose.pronate(60)];return {...from(-.6,.15,-.8,UP.prone),at:[165,120],scale:270,origin:[V3(-.05,1.22,0),'Sacrum'],bends:[...a,...atSide(-1)],table:prone(),
  muscles:['Right rhomboid major','Right rhomboid minor'],hands:[{role:'resist',side:1,on:[V3(-.215,1.17,-.05),R.humerus],push:v(-.45,0,.9),fingers:v(.5,.8,.2),wrist:45,elbow:15,curl:[25,35,20]},{role:'hold',side:-1,on:[bladeL,LS],push:PZ,fingers:v(.5,-.85,0),wrist:40,elbow:15,curl:[10,15,10]}]};},
 'shoulder-extension':()=>{const a=[soft(pose.shoulder(28),1),soft(adduct()),pose.elbow(-17),pose.pronate(165),pose.wrist(30,X)];return {...from(-1,.1,-.3,UP.prone),at:[235,140],scale:230,origin:[L.humeralHead,'Sacrum'],bends:[...a,...atSide(-1)],table:prone(),
  muscles:['Right latissimus dorsi','Right teres major',DELTOID[2]],hands:[{role:'resist',side:1,on:[V3(-.215,1.17,-.05),R.humerus],push:v(0,-.42,.9),fingers:v(.5,.8,.35),wrist:40,elbow:15,curl:[25,35,20]},{role:'hold',side:-1,on:[bladeR,R.scapula],push:PZ,fingers:v(.7,-.7,0),wrist:40,elbow:15,curl:[10,15,10]}]};},
 'shoulder-abduction':()=>{const a=[abducted(90),pose.elbow(0),pose.pronate(80)];return {...from(-.1,.1,1,Y),at:[215,118],scale:235,origin:[V3(0,1.4,0),'Sacrum'],bends:[scapula(Z,-25),...a,...restArm(-1),...sit(90)],table:seat(),
  muscles:[DELTOID[1],'Right supraspinatus'],hands:[{role:'resist',side:1,on:[V3(-.225,1.17,-.03),R.humerus],push:NY,fingers:v(.9,0,-.4),wrist:50,elbow:15,curl:[25,35,20]},{role:'hold',side:-1,on:[V3(.135,1.42,-.02),LS],push:NY,fingers:v(-.9,0,-.4),wrist:50,elbow:15,curl:[25,30,20]}]};},
 'shoulder-horizontal-abduction':()=>{const a=[soft(pose.shoulder(-24,1,Y),1),abducted(90),pose.elbow(74),pose.pronate(60)];return {...from(-.35,.7,-.6,UP.prone),at:[165,131],scale:270,origin:[V3(-.14,1.36,0),'Sacrum'],bends:[...a,...atSide(-1)],table:prone(-.25),
  muscles:[DELTOID[2]],hands:[{role:'resist',side:1,on:[V3(-.22,1.16,-.05),R.humerus],push:v(-.2,0,1),fingers:v(0,-1,0),wrist:40,elbow:15,curl:[25,35,20]},{role:'hold',side:-1,on:[bladeR,R.scapula],push:PZ,fingers:v(-.3,-.95,0),wrist:40,elbow:15,curl:[10,15,10]}]};},
 'shoulder-horizontal-adduction':()=>{const a=[soft(pose.shoulder(38,1,Y),1),abducted(90),pose.elbow(74),pose.pronate(60)];return {...from(-.85,-.15,.5,UP.supine),at:[150,160],scale:270,origin:[V3(-.1,1.3,0),'Sacrum'],bends:[...a,...atSide(-1)],table:supine(),
  muscles:['Clavicular part of right pectoralis major','Sternocostal part of right pectoralis major','Abdominal part of right pectoralis major'],hands:[{role:'resist',side:1,on:[V3(-.26,.93,.0),'Right radius'],push:v(-.92,0,.3),fingers:v(0,-.4,-.9),wrist:20,elbow:15,curl:[35,45,30]}]};},
 'shoulder-external':()=>{const a=[abducted(90),soft(pose.humerus(62),1,twist),pose.elbow(74),pose.pronate(70)];return {...from(-.75,.25,-.6,UP.prone),at:[190,130],scale:270,origin:[V3(-.2,1.36,0),'Sacrum'],bends:[...a,...atSide(-1)],table:prone(-.36),
  muscles:['Right infraspinatus muscle','Right teres minor'],hands:[{role:'resist',side:1,on:[V3(-.25,.93,-.02),'Right radius'],push:v(0,-.47,.88),fingers:v(.6,-.7,-.37),wrist:30,elbow:15,curl:[35,45,30]},{role:'hold',side:-1,on:[V3(-.22,1.15,.0),R.humerus],push:NZ,fingers:v(.4,.9,0),wrist:20,elbow:15,curl:[30,35,20]}]};},
 'shoulder-internal':()=>{const a=[abducted(90),soft(pose.humerus(-62),1,twist),pose.elbow(74),pose.pronate(70)];return {...from(-.75,.25,-.6,UP.prone),at:[195,130],scale:270,origin:[V3(-.2,1.36,0),'Sacrum'],bends:[...a,...atSide(-1)],table:prone(-.36),
  muscles:['Right subscapularis','Clavicular part of right pectoralis major','Sternocostal part of right pectoralis major','Right latissimus dorsi','Right teres major'],hands:[{role:'resist',side:1,on:[V3(-.25,.93,.02),'Right radius'],push:v(0,.47,.88),fingers:v(.5,.76,-.41),wrist:30,elbow:15,curl:[35,45,30]},{role:'hold',side:-1,on:[V3(-.22,1.15,.0),R.humerus],push:NZ,fingers:v(.4,-.9,0),wrist:20,elbow:15,curl:[30,35,20]}]};},
 'elbow-flexion':()=>({...from(-1,.1,.25,Y),at:[140,104],scale:255,origin:[L.humeralHead,R.scapula],bends:[adduct(),pose.elbow(85),pose.pronate(5),...restArm(-1),...sit(90)],table:seat(),
  muscles:['Long head of right biceps brachii','Short head of right biceps brachii','Right brachialis','Right brachioradialis'],hands:[{role:'resist',side:1,on:[V3(-.26,.93,.02),'Right radius'],push:v(0,-1,.1),fingers:v(.66,0,-.75),wrist:35,elbow:20,curl:[25,35,20]},{role:'hold',side:-1,on:[V3(-.165,1.38,.03),R.scapula],push:NZ,fingers:v(.2,-.95,0),wrist:68,elbow:15,curl:[15,20,10]}]}),
 'elbow-extension':()=>{const a=[abducted(90),pose.elbow(8),pose.pronate(60)];return {...from(-.32,.6,-.75,UP.prone),at:[215,140],scale:260,origin:[V3(-.14,1.36,0),'Sacrum'],bends:[...a,...atSide(-1)],table:prone(-.28),
  muscles:['Long head of right triceps brachii','Lateral head of right triceps brachii','Medial head of right triceps brachii','Right anconeus'],hands:[{role:'resist',side:1,on:[V3(-.25,.96,-.03),'Right radius'],push:PZ,fingers:v(-1,0,0),wrist:40,elbow:15,curl:[25,35,20]},{role:'hold',side:-1,on:[V3(-.22,1.17,.0),R.humerus],push:NZ,fingers:v(.2,-1,0),wrist:20,elbow:15,curl:[30,35,20]}]};},
 'forearm-supination':()=>({...from(-.6,.35,.75,Y),at:[150,120],scale:420,origin:[L.elbow,R.humerus],bends:[adduct(),pose.elbow(71),pose.pronate(5),...restArm(-1),...sit(90)],table:seat(),
  muscles:['Right supinator','Long head of right biceps brachii','Short head of right biceps brachii'],hands:[{role:'resist',side:1,on:[V3(-.26,.94,.02),'Right radius'],push:NY,fingers:v(1,0,-.2),wrist:20,elbow:15,curl:[45,50,30],arc:{on:[V3(-.26,.94,0),'Right radius'],axis:Z,start:v(-1,.1,0),deg:-120,r:.075}},{role:'hold',side:-1,on:[L.elbow,R.humerus],push:PX,fingers:v(0,-.3,1),wrist:20,elbow:15,curl:[20,25,15]}]}),
 'forearm-pronation':()=>({...from(-.6,.35,.75,Y),at:[150,120],scale:420,origin:[L.elbow,R.humerus],bends:[adduct(),pose.elbow(71),pose.pronate(150),...restArm(-1),...sit(90)],table:seat(),
  muscles:['Humeral head of right pronator teres','Ulnar head of right pronator teres','Right pronator quadratus'],hands:[{role:'resist',side:1,on:[V3(-.26,.94,-.02),'Right radius'],push:NY,fingers:v(-1,0,-.2),wrist:20,elbow:15,curl:[45,50,30],arc:{on:[V3(-.26,.94,0),'Right radius'],axis:Z,start:v(1,.1,0),deg:120,r:.075}},{role:'hold',side:-1,on:[L.elbow,R.humerus],push:PX,fingers:v(0,-.3,1),wrist:20,elbow:15,curl:[20,25,15]}]}),
};
/** Forearm held out horizontally, shown alone; `p` is 0 with the palm up. */
const forearm=(p:number,g:Grip)=>[adduct(),pose.elbow(71),pose.pronate(p),...handBends(1,{thumb:[8,0,5,5],...g})],armOnly=(q:V)=>Math.min(armPart(q),L.elbow.y-.03-q.y),armBones=(n:string)=>side(n,1)&&(/humerus|radius|ulna/i.test(n)||HAND.test(n)),bench:Box[]=[[-.5,1.005,-.3,.2,1.035,.45]];
const PRESS={curl:[14,14,8],wrist:10,thumb:[25,15,15,10],digits:{1:{curl:[55,70,40]},2:{curl:[65,80,45]},3:{curl:[70,85,45]}}} satisfies Grip,TIPS={curl:[25,35,20],wrist:20,thumb:[25,15,15,10]} satisfies Grip;
const finger=(part:string,name:string):[V,string]=>{const n=`${part} phalanx of right ${name}`;return [mean(bone(n)),n];};
const onHand=(at:[number,number],scale:number,origin='Right capitate')=>({at,scale,origin:[mean(bone(origin)),origin] as [V,string],only:armOnly,bones:armBones,table:bench});
const armsAside=()=>[...atSide(1),...atSide(-1)],toePart=(n:string)=>/right big toe/i.test(n),MTP=mean(bone('Right first metatarsal bone')).lerp(mean(bone('Proximal phalanx of right big toe')),.62);
/** Toes lifted against the foot, about the line through the balls of the foot. */
const BALL1=V3(MTP.x,.012,MTP.z),BALL5=V3(L.mt5.x,.012,L.mt5.z+.028),toes=(deg:number):Bend=>{const axis=BALL1.clone().sub(BALL5).normalize(),ahead=V3(-axis.z,0,axis.x);if(ahead.z<0)ahead.negate();return {at:BALL1,axis,deg:-deg,skin:q=>q.x<0&&q.y<.07?ease(q.clone().sub(BALL1).dot(ahead),.016):0,bone:n=>/phalanx.*right.*toe/i.test(n)};};
const bigToe=(deg:number):Bend=>({at:MTP,axis:X,deg:-deg,skin:q=>q.x<0&&q.y<.06&&q.z>MTP.z-.04?ease(q.z-MTP.z,.014)*(1-T.MathUtils.smoothstep(-q.x-.25*Math.max(0,q.z-.1),.1185,.1245)):0,bone:toePart});
const shankOnly={only:(q:V)=>Math.min(legCut(q),.47-q.y),bones:(n:string)=>side(n,1)&&(/tibia|fibula/i.test(n)||FOOT.test(n))};
const lower:Record<string,()=>Test>={
 'neck-flexion':()=>({...from(-1,0,.38,UP.supine),at:[130,138],scale:255,origin:[V3(0,1.4,0),'Sacrum'],bends:[...neck(48),...armsAside()],table:supine(),
  muscles:['Right sternocleidomastoid','Right scalenus anterior','Right scalenus medius'],hands:[{role:'resist',side:1,on:[V3(0,1.66,.075),'Frontal bone'],push:v(0,.7,-.7),fingers:v(0,.7,.7),shift:V3(0,.075,.0),fade:[.15,.6],wrist:70,elbow:15,curl:[20,25,15]},{role:'hold',side:-1,on:[L.occiput,'Occipital bone'],push:v(0,-.15,1),fingers:v(.5,-1,0),lift:.02,wrist:5,elbow:5,curl:[20,25,15]}]}),
 'neck-extension':()=>({...from(-1,0,-.15,UP.prone),at:[190,150],scale:270,origin:[V3(0,1.4,0),'Sacrum'],bends:[...neck(-38),...armsAside()],table:[[-.36,.1,.118,.36,1.42,.178]],
  muscles:['Right semispinalis capitis','Right splenius capitis','Right longissimus capitis','Right longissimus cervicis','Right iliocostalis cervicis'],hands:[{role:'resist',side:1,on:[L.occiput,'Occipital bone'],push:v(0,.57,.82),fingers:v(.5,-.7,.5),wrist:35,elbow:15,curl:[20,25,15]},{role:'hold',side:-1,on:[V3(0,1.49,.09),'Mandible'],push:v(0,-.3,-.95),fingers:v(.4,-.9,.3),lift:.025,wrist:20,elbow:15,curl:[20,25,15]}]}),
 'wrist-flexion':()=>({...from(-1,.35,.15,Y),...onHand([172,150],900),bends:forearm(0,{wrist:-48,curl:[20,25,15]}),table:[],
  muscles:['Right flexor carpi radialis','Humeral head of right flexor carpi ulnaris','Ulnar head of right flexor carpi ulnaris'],hands:[{role:'resist',gap:.03,side:1,on:[mean(bone('Right third metacarpal bone')),'Right third metacarpal bone'],push:v(0,-.67,.74),fingers:v(0,-.74,-.67),wrist:20,elbow:15,curl:[25,30,20]},{role:'hold',side:-1,on:[V3(-.255,.95,0),'Right radius'],push:Y.clone(),fingers:v(0,0,1),wrist:30,elbow:15,curl:[35,40,25]}]}),
 'wrist-extension':()=>({...from(-1,.35,.15,Y),...onHand([172,150],900),bends:forearm(165,{wrist:60,curl:[45,45,30]}),table:[],
  muscles:['Right extensor carpi radialis longus','Right extensor carpi radialis brevis','Right extensor carpi ulnaris'],hands:[{role:'resist',gap:.03,side:1,on:[mean(bone('Right third metacarpal bone')),'Right third metacarpal bone'],push:v(0,-.7,.71),fingers:v(0,-.71,-.7),wrist:20,elbow:15,curl:[25,30,20]},{role:'hold',side:-1,on:[V3(-.255,.95,0),'Right radius'],push:Y.clone(),fingers:v(0,0,1),wrist:30,elbow:15,curl:[35,40,25]}]}),
 'finger-extension':()=>({...from(-1,.45,.2,Y),...onHand([170,160],850),bends:forearm(165,{wrist:18,curl:[-25,12,8]}),
  muscles:['Right extensor digitorum','Right extensor digitorum tendon','Right extensor indicis','Right extensor digiti minimi'],hands:[{role:'resist',side:1,on:finger('Proximal','middle finger'),push:v(0,-.9,.42),fingers:v(0,-.42,-.9),tip:1,pitch:72,...TIPS},{role:'hold',side:-1,on:[V3(-.255,.93,0),'Right radius'],push:NY,fingers:v(-1,0,0),wrist:35,elbow:15,curl:[35,40,25]}]}),
 'finger-pip-flexion':()=>({...from(-1,.5,.15,Y),...onHand([130,170],900),bends:forearm(0,{curl:[2,5,5],digits:{1:{curl:[8,82,8]}}}),
  muscles:['Right flexor digitorum superficialis','Right flexor digitorum superficialis tendon'],hands:[{role:'resist',side:1,on:finger('Middle','middle finger'),push:v(0,-.1,1),fingers:v(-.35,-1,0),tip:0,pitch:0,...PRESS},{role:'hold',shift:V3(0,.045,-.03),side:-1,on:finger('Proximal','middle finger'),push:NY,fingers:v(-.25,0,1),tip:0,pitch:68,...PRESS}]}),
 'finger-dip-flexion':()=>({...from(-1,.5,.15,Y),...onHand([130,170],900),bends:forearm(0,{curl:[2,5,5],digits:{1:{curl:[4,6,52]}}}),
  muscles:['Right flexor digitorum profundus','Right flexor digitorum profundus tendon'],hands:[{role:'resist',side:1,on:finger('Distal','middle finger'),push:v(0,-.6,.8),fingers:v(-.2,-.8,-.6),tip:0,pitch:0,...PRESS},{role:'hold',shift:V3(0,.04,-.08),side:-1,on:finger('Middle','middle finger'),push:NY,fingers:v(-.25,0,1),tip:0,pitch:68,...PRESS}]}),
 'little-finger-abduction':()=>({...from(-.35,1,0,X),...onHand([150,120],900),bends:forearm(172,{wrist:26,curl:[4,6,5],digits:{3:{curl:[4,6,5],spread:30}}}),
  muscles:['Abductor digiti minimi of right hand'],hands:[{role:'resist',side:1,on:finger('Distal','little finger'),push:PX,fingers:v(0,-.5,-.85),tip:0,pitch:15,...PRESS},{role:'hold',side:-1,on:[L.capitate,'Right capitate'],push:NY,fingers:v(-1,0,0),wrist:30,elbow:15,curl:[25,35,20]}]}),
 'thumb-flexion':()=>({...from(-.75,.7,.1,Y),...onHand([140,140],950),bends:forearm(0,{curl:[8,12,8],thumb:[8,0,0,55]}),
  muscles:['Right flexor pollicis longus','Right flexor pollicis longus tendon'],hands:[{role:'resist',side:1,on:finger('Distal','thumb'),push:v(-.64,0,.77),fingers:v(-.77,-.3,-.64),tip:0,pitch:5,...PRESS},{role:'hold',side:-1,on:[mean(bone('Right first metacarpal bone')),'Right first metacarpal bone'],push:v(.95,-.3,0),fingers:v(.35,0,1),tip:0,pitch:10,...PRESS}]}),
 'thumb-opposition':()=>({...from(-.45,1,0,X),...onHand([130,120],950),bends:forearm(0,{curl:[8,12,8],thumb:[38,32,32,28],digits:{3:{curl:[62,45,25]}}}),
  muscles:['Right opponens pollicis','Opponens digiti minimi of right hand'],hands:[{role:'resist',shift:V3(-.085,0,0),side:1,on:[mean(bone('Right first metacarpal bone')),'Right first metacarpal bone'],push:v(-.75,-.65,0),fingers:v(.35,-.35,.87),tip:0,pitch:5,...PRESS},{role:'resist',shift:V3(.075,0,0),side:-1,on:[mean(bone('Right fifth metacarpal bone')),'Right fifth metacarpal bone'],push:v(.65,-.75,0),fingers:v(-.35,-.35,.87),tip:0,pitch:5,...PRESS}]}),
 'hip-flexion':()=>({...lateral,at:[120,163],scale:182,origin:[L.femoralHead,'Sacrum'],bends:[...both(holdsTable),pose.hip(114),pose.knee(102),pose.hip(90,-1),pose.knee(90,-1)],table:seat(),
  muscles:['Right psoas major','Right iliacus'],hands:[{role:'resist',side:1,on:[V3(-.1,.57,0),R.femur],push:v(0,-.92,.39),fingers:v(.75,0,-.66),wrist:35,elbow:20,curl:[25,30,15]},{role:'hold',side:-1,on:[V3(-.15,1.36,-.08),R.scapula],push:PZ,fingers:v(.5,.85,0),wrist:40,elbow:15,curl:[20,25,15]}]}),
 'hip-sartorius':()=>({...from(-.45,.25,.85,Y),at:[175,152],scale:165,origin:[L.femoralHead,'Sacrum'],bends:[...both(holdsTable),pose.hip(-28,1,Y),pose.hip(106),thigh(38),pose.knee(92),pose.hip(90,-1),pose.knee(90,-1)],table:seat(),
  muscles:['Right sartorius'],hands:[{role:'resist',side:1,on:[V3(-.09,.5,0),R.femur],push:v(.7,-.7,0),fingers:v(.2,.3,-.9),wrist:55,elbow:15,curl:[25,30,20]},{role:'resist',side:-1,on:[V3(-.05,.2,-.02),R.tibia],push:v(-.8,.5,0),fingers:v(0,.3,-1),wrist:30,elbow:15,curl:[35,40,25]}]}),
 'hip-extension':()=>({...from(-1,.1,-.35,UP.prone),at:[250,140],scale:225,origin:[L.femoralHead,'Sacrum'],bends:[...armsAside(),pose.hip(-16)],table:prone(-.36,.04),
  muscles:['Right gluteus maximus','Right semitendinosus','Right semimembranosus','Long head of right biceps femoris','Short head of right biceps femoris'],hands:[{role:'resist',side:1,on:[V3(-.095,.17,-.08),R.tibia],push:v(0,-.26,.97),fingers:v(.7,.7,0),wrist:40,elbow:15,curl:[30,35,20]},{role:'hold',side:-1,on:[V3(-.06,1,-.1),'Sacrum'],push:PZ,fingers:v(.6,-.8,0),wrist:40,elbow:15,curl:[10,20,10]}]}),
 'hip-gluteus-maximus':()=>({...from(-1,.1,-.4,UP.prone),at:[240,150],scale:235,origin:[L.femoralHead,'Sacrum'],bends:[...armsAside(),pose.hip(-14),hipAbd(8),thigh(12),pose.knee(90)],table:prone(-.36,.04),
  muscles:['Right gluteus maximus'],hands:[{role:'resist',side:1,on:[V3(-.1,.58,-.08),R.femur],push:v(0,-.2,.97),fingers:v(.7,-.7,0),wrist:40,elbow:15,curl:[30,35,20]},{role:'hold',side:-1,on:[V3(-.06,1,-.1),'Sacrum'],push:PZ,fingers:v(.6,-.8,0),wrist:40,elbow:15,curl:[10,20,10]}]}),
 'hip-abduction':()=>({...from(-.25,0,-1,UP.left),at:[92,150],scale:215,origin:[L.femoralHead,'Sacrum'],bends:[soft(pose.shoulder(-25)),pose.elbow(40),pose.pronate(70),soft(pose.shoulder(-85,-1),-1),pose.elbow(115,-1),hipAbd(28),pose.hip(40,-1),pose.knee(60,-1)],table:[[.16,-.1,-.3,.22,1.85,.45]],
  muscles:['Right gluteus medius','Right gluteus minimus'],hands:[{role:'resist',side:1,on:[V3(-.12,.17,-.03),R.tibia],push:v(.88,-.47,0),fingers:v(.35,.65,.67),wrist:40,elbow:15,curl:[30,35,20]},{role:'hold',side:-1,on:[V3(-.145,1.03,.03),'Sacrum'],push:PX,fingers:v(0,-.75,.6),wrist:40,elbow:15,curl:[25,30,20]}]}),
 'hip-tfl':()=>({...from(-.5,.05,1,UP.left),at:[260,150],scale:225,origin:[L.femoralHead,'Sacrum'],bends:[soft(pose.shoulder(-25)),pose.elbow(40),pose.pronate(70),soft(pose.shoulder(-165,-1),-1),pose.elbow(50,-1),hipAbd(28),pose.hip(40),pose.hip(20,-1),pose.knee(50,-1)],table:[[.16,-.1,-.3,.22,1.85,.45]],
  muscles:['Right tensor fasciae latae'],hands:[{role:'resist',side:1,on:[V3(-.15,.56,0),R.femur],push:v(.88,-.47,0),fingers:v(.3,.6,-.75),wrist:40,elbow:15,curl:[30,35,20]},{role:'hold',side:-1,on:[V3(-.14,1.04,0),'Sacrum'],push:PX,fingers:v(0,-.6,-.8),wrist:40,elbow:15,curl:[25,30,20]}]}),
 'hip-adduction':()=>({...from(.2,.05,1,UP.right),at:[57,162],scale:242,origin:[L.femoralHead,'Sacrum'],bends:[...both(s=>[adduct(s),soft(pose.shoulder(-45,s),s),pose.elbow(70,s),pose.pronate(70,s)]),hipAbd(-11),hipAbd(27,-1)],table:[[-.22,-.1,-.3,-.16,1.85,.4]],
  muscles:['Right adductor longus','Right adductor brevis','Right adductor magnus','Right pectineus','Right gracilis'],hands:[{role:'resist',side:1,on:[V3(-.05,.56,0),R.femur],push:NX,fingers:v(0,.5,-.85),wrist:35,elbow:15,curl:[30,35,20]},{role:'hold',side:-1,on:[V3(.05,.33,-.02),'Left tibia'],push:v(.9,.45,0),fingers:v(-.3,.6,-.75),wrist:50,elbow:15,curl:[40,45,25]}]}),
 'hip-external':()=>({...from(-.3,.2,1,Y),at:[170,106],scale:255,origin:[L.femoralHead,'Sacrum'],bends:[...both(holdsTable),pose.hip(90),thigh(30),pose.knee(90),pose.hip(22,-1,Y),pose.hip(90,-1),pose.knee(90,-1)],table:seat(),
  muscles:['Right obturator internus','Right obturator externus','Right gemellus superior','Right gemellus inferior','Right quadratus femoris','Right piriformis'],hands:[{role:'resist',side:1,on:[V3(-.055,.15,-.03),R.tibia],push:v(-.9,.3,0),fingers:v(0,.2,-1),wrist:50,elbow:15,curl:[35,45,25]},{role:'hold',side:-1,on:[V3(-.15,.57,0),R.femur],push:v(.95,-.3,0),fingers:v(0,.2,-1),wrist:55,elbow:15,curl:[30,35,20]}]}),
 'hip-internal':()=>({...from(-.3,.2,1,Y),at:[200,104],scale:255,origin:[L.femoralHead,'Sacrum'],bends:[...both(holdsTable),pose.hip(90),thigh(-32),pose.knee(90),pose.hip(90,-1),pose.knee(90,-1)],table:seat(),
  muscles:['Right gluteus medius','Right gluteus minimus','Right tensor fasciae latae'],hands:[{role:'resist',side:-1,on:[V3(-.11,.15,-.04),R.tibia],push:v(.9,.3,0),fingers:v(0,.2,-1),wrist:55,elbow:15,curl:[35,45,25]},{role:'hold',side:1,on:[V3(-.05,.55,.02),R.femur],push:v(-.8,-.6,0),fingers:v(0,.2,-1),wrist:45,elbow:15,curl:[30,35,20]}]}),
 'knee-flexion':()=>({...from(-1,.1,-.35,UP.prone),at:[265,175],scale:250,origin:[L.femoralHead,'Sacrum'],bends:[...armsAside(),pose.knee(47)],table:prone(-.36,.1),
  muscles:['Long head of right biceps femoris','Short head of right biceps femoris','Right semitendinosus','Right semimembranosus'],hands:[{role:'resist',side:1,on:[V3(-.095,.17,-.08),R.tibia],push:v(0,-.68,.73),fingers:v(.6,.5,.5),wrist:40,elbow:15,curl:[30,35,20]},{role:'hold',side:-1,on:[V3(-.1,.66,-.1),R.femur],push:PZ,fingers:v(.6,-.8,0),wrist:40,elbow:15,curl:[25,30,20]}]}),
 'ankle-plantarflexion':()=>{const bends=[...armsAside(),footOf(X,34),toes(34),pose.hip(12,-1),pose.knee(80,-1)],floor=placeBone(V3(BALL1.x,.0,BALL1.z),R.foot,bends).y-.004;return {cut:['el'],...from(-1,.08,.12,Y),at:[165,200],scale:250,origin:[L.talus,R.tibia],bends,table:[[-.4,floor-.04,-.35,.4,floor,.45]],only:q=>Math.min(-armPart(q),-armPart(q,-1),1.02-q.y),bones:n=>/femur|patella|tibia|fibula|ilium|hip bone|sacrum|pelvi/i.test(n)||FOOT.test(n),
  muscles:['Lateral head of right gastrocnemius','Medial head of right gastrocnemius','Right soleus'],hands:[],arrows:[[V3(-.1,.8,-.02),V3(-.1,.6,-.02)]]};},
 'ankle-inversion':()=>({...from(.25,.5,1,Y),at:[175,165],scale:520,origin:[L.talus,R.tibia],bends:[...sit(90),footOf(X,14),footOf(v(-.3,0,1),26)],...shankOnly,
  muscles:['Right tibialis posterior','Right tibialis posterior tendon'],hands:[{role:'resist',gap:.03,side:1,on:[mean(bone(R.mt1)),R.foot],push:v(-.85,.45,0),fingers:v(0,.3,-1),wrist:30,elbow:15,curl:[35,40,25]},{role:'hold',shift:V3(-.035,0,0),side:-1,on:[V3(-.1,.21,-.06),R.tibia],push:PZ,fingers:v(1,0,0),wrist:20,elbow:15,curl:[45,45,30]}]}),
 'ankle-eversion':()=>({...from(-.55,.5,1,Y),at:[185,165],scale:520,origin:[L.talus,R.tibia],bends:[...sit(90),footOf(X,8),footOf(v(-.3,0,1),-27)],...shankOnly,
  muscles:['Right fibularis longus','Right fibularis brevis','Right fibularis longus tendon','Right fibularis brevis tendon'],hands:[{role:'resist',gap:.03,side:-1,on:[mean(bone('Right fifth metatarsal bone')),R.foot],push:v(.85,.4,0),fingers:v(0,.3,-1),wrist:30,elbow:15,curl:[35,40,25]},{role:'hold',side:1,on:[V3(-.1,.24,-.06),R.tibia],push:PZ,fingers:v(-1,0,0),wrist:20,elbow:15,curl:[45,45,30]}]}),
 'great-toe-extension':()=>({...from(1,.35,.3,Y),at:[165,150],scale:760,origin:[MTP,R.foot],bends:[...sit(90),bigToe(42)],...shankOnly,
  muscles:['Right extensor hallucis longus'],hands:[{role:'resist',side:1,on:[mean(bone('Distal phalanx of right big toe')),'Distal phalanx of right big toe'],push:v(0,-.75,.66),fingers:v(0,-.66,-.75),tip:0,pitch:20,...PRESS},{role:'hold',side:-1,on:[mean(bone('Navicular bone of right foot')),R.foot],push:v(-.6,-.8,0),fingers:v(-.6,.4,.5),wrist:30,elbow:15,curl:[35,40,25]}]}),
};
export const TESTS:Record<string,()=>Test>={...upper,...lower,
 'shoulder-flexion':()=>({skinned:true,...lateral,at:[140,104],scale:205,box:[0,0,360,250],origin:[L.humeralHead,R.scapula],
  bends:[stiff(pose.shoulder(-90),1),stiff(pose.elbow(-6),1,q=>ease(L.elbow.y-q.y,.04)),pose.pronate(80),...restArm(-1),...sit(90)],arm:[pose.shoulder(-90),pose.elbow(-6),pose.pronate(80)],
  muscles:['Clavicular part of right deltoid','Acromial part of right deltoid','Spinal part of right deltoid','Right coracobrachialis'],
  hands:[{role:'resist',side:1,on:[V3(-.21,1.17,-.02),R.humerus],push:V3(0,-1,0),fingers:v(.75,0,-.66),wrist:35,elbow:20,curl:[18,30,15]},
   {role:'hold',side:-1,on:[scapulaTop,R.scapula],push:V3(0,-1,0),fingers:v(.6,0,.8),wrist:35,elbow:20,curl:[25,25,15]}]}),
 'knee-extension':()=>({skinned:true,...lateral,at:[110,155],scale:175,box:[0,0,360,250],origin:[L.femoralHead,'Sacrum'],bends:[...both(holdsTable),...sit(18)],
  muscles:['Right rectus femoris','Right vastus lateralis','Right vastus medialis','Right vastus intermedius'],
  hands:[{role:'resist',side:1,on:[V3(-.1,.14,-.02),R.tibia],push:v(0,-.951,-.309),fingers:v(.75,0,-.66),wrist:35,elbow:20,curl:[25,30,15]},
   {role:'hold',side:-1,on:[V3(-.1,.58,0),R.femur],push:V3(0,-1,0),fingers:v(.75,0,.66),wrist:35,elbow:20,curl:[25,30,15]}]}),
 'ankle-dorsiflexion':()=>({skinned:true,right:v(.48,0,-.88),up:Y,at:[206,196],scale:520,origin:[L.talus,'Right tibia'],bends:[...sit(90),foot(X,-20),foot(v(-.3,0,1),18)],only:q=>Math.min(legCut(q),.47-q.y),bones:n=>side(n,1)&&(/tibia|fibula/i.test(n)||FOOT.test(n)),
  muscles:['Right tibialis anterior','Right tibialis anterior tendon'],
  hands:[{role:'resist',side:1,on:[mean(bone(R.mt1)),R.foot],push:v(-.38,-.92,0),fingers:v(.8,0,-.6),wrist:45,elbow:15,curl:[30,40,20]},
   {role:'hold',side:-1,on:[V3(-.1,.235,-.02),R.tibia],push:v(0,0,-1),fingers:v(-1,-.45,0),wrist:5,elbow:15,curl:[45,45,30]}]}),
};

const muscleGeometry=new Map<string,T.BufferGeometry>();for(const n of new Set(Object.values(TESTS).flatMap(t=>t().muscles)))muscleGeometry.set(n,await geometry(named(n)));
const armBack=(q:V)=>Math.min(armPart(q),q.y-1.2),flat=(q:V)=>{q.x=cut(q.y)+.016;return q;};
const armBends=(b:Bend)=>b.bone('Right radius')&&!b.bone('Right femur');
/** The posed patient: when an arm is lifted away, its layer turns stiffly and the side of the chest is closed behind it. */
function patient(t:Test){
 /** The skin model's head is narrower than its skull; seen from behind or in front it is widened over the skull. */
 const wide=(q:V)=>t.head?V3(q.x*(1+(t.head-1)*T.MathUtils.smoothstep(q.y,1.5,1.6)),q.y,q.z):q;
 const sides=[1,-1].filter(s=>t.bends.some(b=>softSides.get(b)===s));
 if(sides.length){const halves=sides.map(splitArm),place=(q:V)=>placeSkin(wide(q),t.bends),only=t.only??(()=>1),part=(h:Pick<Half,'index'|'keep'>)=>{const g=skinPart.clone();g.setIndex(h.index);g.setAttribute('keep',new T.BufferAttribute(h.keep,1));return subset(g,only);},skin:T.BufferGeometry[]=[];
  for(const h of halves){shares=[h.arm.share];skin.push(posed(part(h.arm),place));shares=[h.arm.patchShare];skin.push(posed(subset(h.arm.patch,only),place));}
  if(t.armOnly)return {body:place,skin,cloth:[]};
  // With both arms opened, the trunk is what neither cut gives to an arm.
  const trunks=halves.map(h=>h.trunk),rest=trunks.slice(1).reduce<Pick<Half,'index'|'keep'>>((a,b)=>{const has=new Set<string>();for(let i=0;i<b.index.length;i+=3)has.add(b.index.slice(i,i+3).join());return {index:a.index.filter((_,i)=>{const j=i-i%3;return has.has(a.index.slice(j,j+3).join());}),keep:a.keep.map((x,i)=>Math.min(x,b.keep[i]))};},trunks[0]);
  shares=trunks.map(h=>h.share);const trunk=part(rest),healed=sides.reduce<(q:V)=>V>((f,s)=>heal(s,f),place);skin.unshift(posed(trunk,healed));for(const s of sides)skin.push(posed(subset(chestSide(s),only),q=>q));return {body:place,skin,cloth:[posed(subset(trunk,clothCut),healed)]};}
 const place=(q:V)=>placeSkin(wide(q),t.bends),shown=subset(skinPart,t.only??(()=>1));if(!t.arm)return {body:place,skin:[posed(shown,place)],cloth:[posed(subset(shown,clothCut),place)]};
 const others=t.bends.filter(b=>!armBends(b)),body=(q:V)=>placeSkin(wide(q),others);
 return {body,skin:[posed(subset(skinPart,q=>-armPart(q)),body),posed(subset(skinPart,armBack),q=>body(flat(q))),posed(subset(skinPart,q=>armPart(q)+.03*T.MathUtils.smoothstep(q.y,1.27,1.34)),place)],cloth:[posed(subset(skinPart,clothCut),body)]};
}
/** Rigid move that lays the palm on the skin. */
function laid(h:Hold,t:Test,skin:T.BufferGeometry[]){
 const bends=handBends(h.side,h),hand=hands[h.side],digit=h.tip===undefined?undefined:hand.fingers[h.tip],last=digit?.joints[digit.joints.length-1],on=digit?digit.names[digit.names.length-1]:(h.side===1?'Right':'Left')+' capitate',along0=last?.dir??hand.f,palmar=(h.tip===4?hand.across.clone().negate():hand.n.clone()).projectOnPlane(along0).normalize(),frame=(q:V)=>placeBone(q.clone(),on,bends),root=(q:V)=>placeBone(q.clone(),(h.side===1?'Right':'Left')+' capitate',bends),mc=digit?mean(bone(on)):mean(bone((h.side===1?'Right':'Left')+' third metacarpal bone')).addScaledVector(hand.f,.012);
 const o=frame(hand.wrist),f=frame(hand.wrist.clone().add(along0)).sub(o).normalize(),n=frame(hand.wrist.clone().add(palmar)).sub(o).normalize();
 let palm=0;each(skinPart,q=>{if(owner.has(key(q))&&q.x*h.side<0&&(h.tip===undefined||owner.get(key(q))===h.tip)){const d=q.clone().sub(mc),along=d.dot(palmar);if(d.addScaledVector(palmar,-along).length()<(digit?.006:.014))palm=Math.max(palm,along);}});
 const push=h.push.clone().normalize(),fingers=h.fingers.clone().projectOnPlane(push).normalize(),target=placeBone(h.on[0].clone(),h.on[1],t.bends);
 const ray=new T.Raycaster(target.clone().addScaledVector(push,-.35),push,0,.7);let hit:V|undefined,near=1e9;for(const g of skin){const m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));for(const x of ray.intersectObject(m))if(x.distance<near&&x.point.distanceTo(target)<.12){near=x.distance;hit=x.point;}}
 const spot=(hit??target).clone(),contact=frame(mc.clone().addScaledVector(palmar,palm)),from=new T.Matrix4().makeBasis(f,n,f.clone().cross(n)),dip=T.MathUtils.degToRad(h.pitch??0),f2=fingers.clone().multiplyScalar(Math.cos(dip)).addScaledVector(push,Math.sin(dip)),n2=push.clone().multiplyScalar(Math.cos(dip)).addScaledVector(fingers,-Math.sin(dip)),to=new T.Matrix4().makeBasis(f2,n2,f2.clone().cross(n2));
 const rot=to.multiply(from.invert()),m=new T.Matrix4().makeTranslation(spot.x,spot.y,spot.z).multiply(new T.Matrix4().makeTranslation(0,0,0).setPosition(push.clone().multiplyScalar(-(h.lift??0)).addScaledVector(fingers,h.slide??0))).multiply(rot).multiply(new T.Matrix4().makeTranslation(-contact.x,-contact.y,-contact.z));
 const mine=(q:V)=>Math.min(armPart(q,h.side),1.16-q.y),place=(q:V)=>placeSkin(q,bends).applyMatrix4(m),sleeve=(q:V)=>Math.min(mine(q),q.y-.955);
 return {h,end:root(flip(L.elbow,h.side)).applyMatrix4(m),wrist:root(hand.wrist).applyMatrix4(m),skin:posed(subset(skinPart,mine),place),cloth:posed(subset(skinPart,sleeve),place),spot,push,found:!!hit};
}
/** Trousers told from the hands by the joined surface. */
const trousers=(v:V)=>Math.min(...[1,-1].map(s=>v.y<LOW&&armPart(v,s)<0?1:-armPart(v,s)),1+.02*Math.cos(v.x*9)-v.y,v.y-.66);
const muscleMaterial=new T.MeshStandardMaterial({color:'#c0473f',roughness:.6});
/** Muscles behind a bone show through it faintly. */
const throughMaterial=new T.MeshBasicMaterial({color:'#c0473f',transparent:true,opacity:.38,depthFunc:T.GreaterDepth,depthWrite:false});
const tableBox=([a,b,c,d,e,f]:Box)=>{const g=new T.BoxGeometry(d-a,e-b,f-c);g.translate((a+d)/2,(b+e)/2,(c+f)/2);g.setAttribute('keep',new T.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(1),1));return g;};
/** Every muscle point follows the bones it lies next to; muscles of the arm ignore the ribs they only rest on. */
const nearBones=new Map<string,Float32Array[]>(),boneNames=[...bones.values()].map(b=>b.part.name),boneSamples=[...bones.values()].map(b=>{const out:V[]=[],n=b.g.getAttribute('position').count,step=Math.max(1,Math.floor(n/140));each(b.g,(v,i)=>{if(i%step===0)out.push(v.clone());});return out;}),boneBalls=boneSamples.map(l=>{const c=l.reduce((s,v)=>s.add(v),V3(0,0,0)).divideScalar(l.length);return {c,r:Math.max(...l.map(v=>v.distanceTo(c)))};});
function fleshed(name:string,bends:Bend[]){
 const g=muscleGeometry.get(name)!;let near=nearBones.get(name);
 if(!near){near=[];const list=near,ofArm=/triceps|biceps brachii|brachialis|deltoid/i.test(name);each(g,(v,i)=>{list[i]=Float32Array.from(boneSamples,(l,k)=>{if(ofArm&&/rib$|sternum|vertebra/i.test(boneNames[k])||v.distanceTo(boneBalls[k].c)-boneBalls[k].r>.16)return 1;let d=1;for(const p of l)d=Math.min(d,p.distanceToSquared(v));return d===1?1:Math.sqrt(d);});});nearBones.set(name,near);}
 const moved=bends.map(b=>boneNames.map(n=>b.bone(n))),weights=near.map(d=>moved.map(m=>{let a=1,f=1;for(let k=0;k<d.length;k++)if(m[k])a=Math.min(a,d[k]);else f=Math.min(f,d[k]);return T.MathUtils.smoothstep(f/(a+f),.12,.88);}));
 const r=g.clone(),pos=r.getAttribute('position') as T.BufferAttribute;each(g,(v,i)=>{for(let k=bends.length-1;k>=0;k--){const w=weights[i][k];if(w)v.sub(bends[k].at).applyAxisAngle(bends[k].axis,T.MathUtils.degToRad(bends[k].deg*w)).add(bends[k].at);}pos.setXYZ(i,v.x,v.y,v.z);});r.computeVertexNormals();return r;
}
function stage(t:Test){
 const box=t.box??[0,0,360,250],v=view({...t,box:box as [number,number,number,number]},placeBone(t.origin[0].clone(),t.origin[1],t.bends)),body=patient(t),held=t.hands.map(h=>({...laid(h,t,body.skin),role:h.role}));
 const boneList=[...bones.values()].filter(b=>!t.bones||t.bones(b.part.name)).map(b=>new T.Mesh(posed(b.g,q=>placeBone(q,b.part.name,t.bends)),/scapula/.test(b.part.name)?scapulaMaterial:boneMaterial)),muscles=t.muscles.map(n=>new T.Mesh(t.skinned?posed(muscleGeometry.get(n)!,q=>placeSkin(q,t.flesh??t.bends)):fleshed(n,t.bends),muscleMaterial)),table=(t.table??[]).map(tableBox);
 return {t,table,box,v,body,held,boneList,muscles};
}
type Stage=ReturnType<typeof stage>;
/** Arrows and points of the page, in drawing units. */
function marksOf({t,v:cam,held}:Stage){
 const at=(p:V)=>cam.to(p).map(n=>+n.toFixed(1)),out:{role:string;found:boolean;free?:boolean;line?:number[][];hand?:number[]}[]=[];
 for(const {h,found,spot,push} of held){
  if(h.arc){const {on,axis,start,deg,r}=h.arc,o=placeBone(on[0].clone(),on[1],t.bends),u=start.clone().projectOnPlane(axis).normalize().multiplyScalar(r),line=[];for(let i=0;i<=14;i++)line.push(at(u.clone().applyAxisAngle(axis,T.MathUtils.degToRad(deg*i/14)).add(o)));out.push({role:h.role,found,line});continue;}
  if(h.role==='hold'){out.push({role:'hold',found,hand:at(spot.clone().addScaledVector(push,-(h.gap??(h.tip===undefined?.022+(h.lift??0):.008))).add(h.shift??V3(0,0,0)))});continue;}
  if(h.arrow===false)continue;
  const d=h.arrow?h.arrow.clone().normalize():push,skin=at(spot),mark=spot.clone().addScaledVector(d,-(h.gap??(h.tip===undefined?.055:.02))),near=at(mark),to=at(mark.clone().add(h.shift??V3(0,0,0))),l=Math.max(1,Math.hypot(near[0]-skin[0],near[1]-skin[1]));out.push({role:'resist',found,line:[to.map((n,i)=>+(n+(near[i]-skin[i])/l*32).toFixed(1)),to]});
 }
 for(const [a,b] of t.arrows??[])out.push({role:'resist',found:true,free:true,line:[at(a),at(b)]});
 return out;
}
/** Visible faces of the table as drawing paths, with 0 for the top, 1 and 2 for darker sides; far boxes first. */
function furniture({t,v:cam}:Stage){
 const toward=t.right.clone().cross(t.up),faces:{d:string;tone:number;far:number}[]=[];
 for(const [a,b,c,d,e,f] of t.table??[]){const lo=[a,b,c],hi=[d,e,f],mid=V3((a+d)/2,(b+e)/2,(c+f)/2).dot(toward);
  for(let k=0;k<3;k++)for(const s of [-1,1]){const n=V3(0,0,0).setComponent(k,s);if(n.dot(toward)<.02)continue;const [i,j]=[(k+1)%3,(k+2)%3],at=s>0?hi[k]:lo[k],corner=(x:number,y:number)=>{const p=V3(0,0,0).setComponent(k,at).setComponent(i,x).setComponent(j,y);return cam.to(p).map(q=>+q.toFixed(1)).join(' ');},up=n.dot(t.up);
   faces.push({d:'M'+[corner(lo[i],lo[j]),corner(hi[i],lo[j]),corner(hi[i],hi[j]),corner(lo[i],hi[j])].join(' L')+'Z',tone:up>.3?0:Math.abs(n.dot(t.right))>.5?2:1,far:mid});}}
 return faces.sort((x,y)=>x.far-y.far).map(x=>[x.d,x.tone]);
}
/** Head, hands and feet in drawing units, each with the skin around its bones; a part the drawing cuts away on purpose is left out. */
const PARTS:[string,RegExp,number][]=[['baş',/skull|cranium|mandible|frontal bone|parietal|occipital|temporal bone|maxilla|zygomatic|nasal bone/i,.03],['el',/hand|finger|thumb|carpal|scaphoid|lunate|triquetr|pisiform|trapezi|capitate|hamate/i,.012],['ayak',/foot|toe|metatarsal|talus|calcane|navicular|cuboid|cuneiform/i,.015]];
function partsOf({t,v:cam}:Stage){
 const out:{part:string;box:number[]}[]=[];
 for(const [label,test,pad] of PARTS)for(const side of label==='baş'?['']:['right','left']){
  const list=[...bones.values()].filter(b=>test.test(b.part.name)&&(!side||new RegExp(side,'i').test(b.part.name)));if(!list.length)continue;
  const box=[Infinity,Infinity,-Infinity,-Infinity];let kept=0;
  for(const b of list)each(b.g,v=>{if(t.only&&t.only(v)<=0)return;kept++;const q=placeBone(v.clone(),b.part.name,t.bends),[x,y]=cam.to(q),r=pad*t.scale;box[0]=Math.min(box[0],x-r);box[1]=Math.min(box[1],y-r);box[2]=Math.max(box[2],x+r);box[3]=Math.max(box[3],y+r);});
  const name=label+(side?side==='right'?' sağ':' sol':'');if(kept&&!t.cut?.some(c=>name.startsWith(c)))out.push({part:name,box:box.map(n=>+n.toFixed(1))});}
 return out;
}
const outline=(layer:SkinLayer)=>trace(layer.base,[]);
const toImage=(svg:string)=>new Promise<HTMLImageElement>((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);});
/** The three steps of "Dereceler ve ilkeler": forearm on the table, wrist lifted, resistance on the back of the hand. */
const principle=(wrist:number,hands:Hold[]):Test=>{const top=1.068;return {...from(-1,.22,.12,Y),at:[98,140],scale:560,origin:[L.elbow,'Right ulna'],bends:[adduct(),pose.elbow(88),pose.pronate(165),...handBends(1,{wrist,curl:[22,25,15],thumb:[8,0,5,5]})],
 only:q=>Math.min(armPart(q),-.18-q.x),bones:armBones,muscles:[],table:[[-.5,top-.035,-.4,.12,top,.165],[-.16,.4,.09,-.11,top-.035,.14]],hands};};
const STEPS:Record<string,()=>Test>={'mmt-1':()=>principle(-28,[]),'mmt-2':()=>principle(45,[]),
 'mmt-3':()=>principle(45,[{role:'resist',side:1,on:[mean(bone('Right third metacarpal bone')),'Right third metacarpal bone'],push:v(0,-.7,.71),fingers:v(0,-.5,-.85),shift:V3(0,.03,.075),wrist:60,elbow:15,curl:[25,30,20]},{role:'hold',side:-1,on:[V3(-.255,.98,0),'Right radius'],push:NY,fingers:v(-1,0,.4),wrist:65,elbow:15,curl:[35,40,25]}])};
/** Seats that the scenes themselves do not hold: left, top and width on the drawing, then the legs. */
const SEATS:Record<string,[number,number,number,number[]]>={'shoulder-flexion':[-10,228,210,[50]],'knee-extension':[-10,173,176,[40,140]]};
const seatOf=(name:string,t:Test,zero:V)=>{const s=SEATS[name];if(!s)return [];const [x,y,w,legs]=s,z=(u:number)=>zero.z+(u-t.at[0])/t.scale,h=(v:number)=>zero.y-(v-t.at[1])/t.scale;return ([[-.27,h(y+10),z(x),.27,h(y),z(x+w)],...legs.flatMap(l=>[-.2,.2].map(d=>[d-.02,h(262),z(l-3),d+.02,h(y+10),z(l+3)]))] as Box[]).map(tableBox);};
const names=Object.keys(TESTS);Object.assign(TESTS,STEPS);
Object.assign(window,{
 testNames:names,
 /** Posed places of bones, to judge a pose in numbers. */
 places:(name:string,names:string[],change:(t:Test)=>void=()=>{})=>{const t=TESTS[name]();change(t);t.bends=calm(t.bends);return names.map(n=>placeBone(mean(bone(n)),n,t.bends).toArray().map(x=>+x.toFixed(3)));},
 /** Lit trial view. `turn` looks from another side to judge contact. */
 look:(name:string,change:(t:Test)=>void=()=>{},bare=false,turn=0,px=3)=>{const t=TESTS[name]();change(t);t.bends=calm(t.bends);const turned=t.right.clone().applyAxisAngle(Y,turn*Math.PI/180),s=stage({...t});const v2=turn?view({...t,right:turned,box:s.box as any},placeBone(t.origin[0].clone(),t.origin[1],t.bends)):s.v;
  const lit=(c:string,o=1)=>trim(new T.MeshStandardMaterial({color:c,roughness:.8,side:T.DoubleSide,transparent:o<1,opacity:o}));
  return v2.shoot([...(bare?[...s.boneList,...s.muscles]:[]),...s.table.map(g=>new T.Mesh(g,new T.MeshStandardMaterial({color:'#aac1ca'}))),...s.body.skin.map(g=>new T.Mesh(subset(g,()=>1),lit('#efb89c',bare?.3:1))),...s.held.flatMap(h=>[new T.Mesh(h.skin,lit('#b98a6a')),(()=>{const m=new T.Mesh(h.cloth,lit('#7fb5c4'));(m.material as any).polygonOffset=true;(m.material as any).polygonOffsetFactor=-2;return m;})()])],s.box,px).toDataURL('image/png');},
 /** The posed test for web/figur-render.py. */
 mesh3d:(name:string)=>{const t=TESTS[name]();t.bends=calm(t.bends);const s=stage(t),zero=placeBone(t.origin[0].clone(),t.origin[1],t.bends),head=!t.only||t.only(V3(0,1.65,.05))>0,pieces:Piece[]=[...s.body.skin.map(g=>({kind:'skin' as const,g})),...(head?face(s.body.body):[]),...s.held.map((h,i)=>({kind:'hand' as const,name:String(i),g:h.skin,arm:[h.wrist,h.end] as [V,V]})),...[...s.table,...seatOf(name,t,zero)].map(g=>({kind:'box' as const,name:'back',g}))];
  return handOver({...t,box:s.box},zero,pieces,trousers);},
 /** One layer of a goniometer scene, in the pose from which the page bends it. */
 sceneMesh:(name:string,i:number)=>{const {s,box}=setup(name),l=s.layers[i];if(!l)return null;const place=(q:V)=>placeSkin(q,l.bends??s.bends),pieces:Piece[]=[{kind:'skin',g:posed(subset(skinPart,l.skin),place)},...(l.skin(V3(0,1.65,.05))>0?face(place):[])];
  return handOver({...s,box,/** A limb runs out softly over the body; what lies under it is closed where it was cut off. */open:i||name==='chest'?l.open:undefined,cap:!(i&&l.open)||name==='chest'},placeBone(s.origin[0].clone(),s.origin[1],s.bends),pieces,trousers);},
 /** A goniometer scene at one angle, or a phase of a spine measurement, posed in 3D by the very chain of joints with which the page moves the bones. */
 moveMesh:(move:string,angle:number)=>{const spine:Record<string,string>={stand:'inclinometer',reach:'lateral-fingertip',chest:'chest'},m=spine[move]?measurePose(spine[move],angle):move==='shoulder-flexion'?{scene:move,skins:[armPose(angle).chain],up:0}:{scene:RIGS[move].scene,skins:RIGS[move].pose(angle).skins,up:0},{s,to}=setup(m.scene),zero=placeBone(s.origin[0].clone(),s.origin[1],s.bends),toward=s.right.clone().cross(s.up);
  type J=Chain[number];const softly=(b:Bend,s=1,share?:(v:V)=>number)=>softSides.has(b)?b:soft(b,s,share);
  /** The joint of the drawing as a turn around the line of sight; `like` says which skin follows it. */
  const turned=(like:Bend,j:J):Bend=>{const b={...like,axis:toward,deg:-j.deg,at:zero.clone().addScaledVector(s.right,(j.at[0]-s.at[0])/s.scale).addScaledVector(s.up,-(j.at[1]-s.at[1])/s.scale)},side=softSides.get(like);if(side){exact.add(b);softSides.set(b,side);}return b;};
  const shoulders=[soft(pose.shoulder(0)),soft(pose.shoulder(0,-1),-1)],inArm=(v:V)=>Math.max(...[1,-1].map(q=>v.y>1.5?0:T.MathUtils.smoothstep(armPart(v,q),-.02,.03))),/* The limb that moves; a layer in front of it may stay. */ chain=[...m.skins].reverse().find(c=>c.length)??m.skins.at(-1)!;
  const thigh=(v:V)=>v.x<.002&&armPart(v,1)<0?T.MathUtils.clamp((L.femoralHead.y-.06-v.y)/(L.femoralHead.y-.06-L.knee.y),0,1):0;
  /** The arms are posed on the upright trunk; then the spine carries all of it. How much a joint turns a point: by its place before the spine moved and at rest. */
  let later:{b:Bend;share:(now:V,rest:V)=>number}[]=[],nearer:(rest:V)=>number=()=>0,moves:Bend[]=[],bends=s.bends,only:((v:V)=>number)|undefined;
  const arms=(n:number,k:number)=>both(q=>s.bends.slice(q>0?0:n,q>0?n:2*n).map((b,i)=>i<k?softly(b,q):i===k?softly(b,q,twist):b)).concat(s.bends.slice(2*n));
  if(m.scene==='trunk-top'){const j=m.skins[1][0];later=[{b:turned(pose.head(0),j),share:(_,v)=>Math.max(inArm(v),T.MathUtils.smoothstep(v.y,.98,1.24))*(1-T.MathUtils.smoothstep(v.y,1.47,1.56))}];bends=both(q=>s.bends.slice(q>0?0:5,q>0?5:10).map((b,i)=>i===1?softly(b,q):i===2?softly(b,q,twist):b)).concat(s.bends.slice(10));}
  else if(/^(back|trunk|reach)/.test(m.scene)){
   const right=m.scene==='trunk-back'?2:1,hang=(i:number,q:number)=>turned(shoulders[q>0?0:1],m.skins[i].at(-1)!);moves=[hang(right,1),hang(m.skins.length>2?3-right:1,-1)];if(m.scene==='back-hips')bends=arms(5,2);
   later=m.skins[0].map(j=>{const a=(j.toward??0)*Math.PI/180;return {b:turned(pose.head(0),j),share:(now,v)=>{const [x,y]=to(now),w=ease(((x-j.at[0])*Math.cos(a)+(y-j.at[1])*Math.sin(a))/s.scale,(j.soft??1)/s.scale);return w+(1-w)*inArm(v);}};});
   // Along the line of sight, so nothing moves on the drawing: the hands lie on the trousers, not in them.
   const out=/^(back|trunk-side)/.test(m.scene)?.05:.13;nearer=v=>out*inArm(v)*(1-T.MathUtils.smoothstep(v.y,.95,1.35));}
  else if(m.scene==='chest')bends=arms(4,1);
  // One thigh rises: the belly above the groin stays, or the waist would tear open.
  else{const bent=pose.hip(0),groin={...bent,skin:(v:V)=>bent.skin(v)*(1-T.MathUtils.smoothstep(v.y,L.femoralHead.y+.03,L.femoralHead.y+.09))},like=/^shoulder-(ab|fl|exten)/.test(move)?[shoulders[0],shoulders[0]]:/^shoulder/.test(move)?[soft(pose.humerus(0),1,twist)]:move==='elbow-flexion'?[pose.elbow(0)]:move.startsWith('forearm')?[pose.pronate(0)]:m.scene==='hip-rotation'?[{...pose.knee(0),skin:thigh}]:/^hip-(ab|ad)/.test(move)?[pose.hip(0,1,Z)]:[/^hip-extension|flexion$/.test(move)?groin:pose.hip(0),pose.knee(0)];
   moves=chain.map((j,i)=>turned(like[i],j));if(/^shoulder-(in|ex)ternal/.test(move))bends=s.bends.map((b,i)=>i?b:softly(b));if(m.scene==='hip-rotation')nearer=v=>.14*thigh(v);if(move==='shoulder-extension')nearer=v=>.09*inArm(v)*(1-T.MathUtils.smoothstep(v.y,.95,1.35));
   // The other leg is a picture of its own and stays where it lies.
   if(/^(knee|hip)-flexion|^hip-extension/.test(move))only=v=>-legCut(v,-1);}
  const t={...s,only,bends:calm([...moves,...bends])} as unknown as Test,body=patient(t),pieces:Piece[]=[...body.skin.map(g=>({kind:'skin' as const,g})),...face(body.body)];
  for(const {g} of pieces){const p=g.getAttribute('position') as T.BufferAttribute,rest=(g.getAttribute('rest')??p) as T.BufferAttribute;
   for(let i=0;i<p.count;i++){const v=V3(p.getX(i),p.getY(i),p.getZ(i)),r=V3(rest.getX(i),rest.getY(i),rest.getZ(i)),now=v.clone(),w=later.map(l=>l.share(now,r));for(let k=later.length-1;k>=0;k--)if(w[k])v.applyMatrix4(matrix(later[k].b,w[k]));v.addScaledVector(toward,nearer(r));p.setXYZ(i,v.x,v.y,v.z);}}
  const posedText=handOver({...s,box:[0,0,360,250+m.up]},zero,pieces,trousers);
  // Hands behind the head: web/figur-govde.py makes the arms anew from the resting skin, by the same turns.
  return m.scene==='chest'?{...(posedText as object),arms:{shoulder:L.humeralHead.toArray(),elbow:L.elbow.toArray(),radius:L.radialHead.toArray(),ulna:L.ulnarStyloid.toArray(),turns:s.bends.slice(0,4).map(b=>({at:b.at.toArray(),axis:b.axis.toArray(),deg:b.deg}))}}:posedText;},
 parts:(name:string,change:(t:Test)=>void=()=>{})=>{const t=TESTS[name]();change(t);t.bends=calm(t.bends);return partsOf(stage(t));},
 marks:(name:string,change:(t:Test)=>void=()=>{})=>{const t=TESTS[name]();change(t);t.bends=calm(t.bends);return marksOf(stage(t));},
 async build(name:string){
  const s=stage((t=>({...t,bends:calm(t.bends)}))(TESTS[name]())),{t,box,v:cam,body,held}=s,at=(p:V)=>cam.to(p).map(n=>+n.toFixed(1)),shot={at:t.at,scale:t.scale,box,shoot:cam.shoot},head=!t.only||t.only(V3(0,1.65,.05))>0;
  const solid=head?{solid:[...at(placeBone(V3(-.16,1.28,-.02),'Sacrum',t.bends)).map((n,i)=>n-t.at[i]),.16*t.scale]}:{};
  const man=sketch(shot,body.skin,body.cloth,(g,c)=>head?[new T.Mesh(posed(g,body.body),paint(c))]:[],solid,s.table);
  const own=held.map(h=>sketch(shot,[h.skin],[h.cloth],()=>[],{},[...body.skin,...s.table]));
  const frame=(inner:React.ReactNode)=>renderToStaticMarkup(<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 250" width="1080" height="750">{inner}</svg>);
  const drawing=frame(<Skin id="k" layer={man} chain={[]}/>);
  const hands=frame(<><clipPath id="k"><path d={outline(man)}/></clipPath>{held.map((h,i)=>{const [a,b]=[at(h.wrist),at(h.end)];return <g key={i}><linearGradient id={'f'+i} gradientUnits="userSpaceOnUse" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}><stop offset={h.h.fade?.[0]??.3} stopColor="#fff"/><stop offset={h.h.fade?.[1]??.72} stopColor="#000"/></linearGradient><mask id={'m'+i} maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="250"><rect width="360" height="250" fill={`url(#f${i})`}/></mask><g mask={`url(#m${i})`}><Skin id={'h'+i} layer={own[i]} chain={[]} over="k" tone={{skin:'#d9a27e',line:'#6f4331',cloth:'#eef3f5'}}/></g></g>;})}</>);
  const w=1080,h=750,k=document.createElement('canvas');k.width=w;k.height=h;const x=k.getContext('2d')!;x.imageSmoothingQuality='high';x.drawImage(cam.shoot([...s.boneList,...s.muscles,...(t.skinned?[]:s.muscles.map(m=>{const x=new T.Mesh(m.geometry,throughMaterial);x.renderOrder=5;return x;})),...s.table.map(g=>{const m=new T.Mesh(g,new T.MeshBasicMaterial({colorWrite:false}));m.renderOrder=-1;return m;})],box,6),0,0,w,h);x.drawImage(await toImage(frame(<Ghost id="g" layer={man} chain={[]}/>)),0,0,w,h);
  return {drawing,hands,model:k.toDataURL('image/webp',.86),marks:marksOf(s),table:furniture(s),parts:partsOf(s)};
 },ready2:true});
export {patient,trousers,furniture,partsOf,tableBox,armPart,neck,from,sit,restArm,holdsTable,seat,prone,supine,footOf,thigh,hipAbd,abducted,atSide,armsAside,forearm,onHand,finger,scapulaTop,UP,soft,calm,handBends,TIPS,PRESS};
export type {Test,Hold};

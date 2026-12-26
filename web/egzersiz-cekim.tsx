/** Development only: makes the pictures of the case exercises, the timed tests and the Berg scale from the 3D atlas.
 * A whole body stands on a real floor: the legs are solved so that the feet stay where they are, the arms so that the hands reach their place.
 * The pictures themselves are rendered in Blender: `mesh3d(id,t)` hands over a moment of the movement (web/figur-render.py, 17 moments per exercise), web/figur-paket.py puts them on a sheet.
 * `buildPicture(id)` gives `keys`, `marks`, `back`, `front` and `things` for app/atlas-figure-scenes.ts.
 * The angles are representative and are not measurements. */
import {renderToStaticMarkup} from 'react-dom/server';
import {unpack} from '../app/goniometer-rig';
import {Skin,type SkinLayer} from './duz-cizim';
import {face,handOver,type Piece} from './figur-aktar';
import {patient,trousers,furniture,partsOf,tableBox,armPart,neck,from,footOf,hipAbd,calm,handBends,soft,type Test} from './kas-testi-cekim';
import {CERVICAL,LUMBAR,FOOT,HAND,L,T,V3,X,Y,Z,adduct,bone,disc,ease,flip,isHead,legCut,mean,paint,placeBone,pose,posed,side,sketch,stiff,twist,vertebra,view,type Bend,type V} from './olcum-cekim';

type Box=[number,number,number,number,number,number];
const mix=(a:number,b:number,t:number)=>a+(b-a)*t,D=T.MathUtils.degToRad,G=T.MathUtils.radToDeg,NX=X.clone().negate();
/** Smooth value between numbered stops. */
const along=(t:number,...stops:[number,number][])=>{for(let i=1;i<stops.length;i++)if(t<=stops[i][0]){const [a,p]=stops[i-1],[b,q]=stops[i],u=(t-a)/(b-a);return mix(p,q,u*u*(3-2*u));}return stops[stops.length-1][1];};
/** Moves the whole body: a turn around a point so far away that it does not show. */
const everything=(n:string)=>n!=='world',FAR=5000;
const shift=(d:V):Bend[]=>[[V3(0,d.y,d.z),X],[V3(d.x,0,0),Z]].flatMap(([u,axis])=>{const m=(u as V).length();if(m<1e-7)return [];const dir=(u as V).clone().divideScalar(m);return [{at:dir.clone().cross(axis as V).multiplyScalar(-FAR),axis:axis as V,deg:G(m/FAR),skin:()=>1,bone:everything}];});
const root=(axis:V,deg:number,at:V):Bend=>({at,axis,deg,skin:()=>1,bone:everything});

const F=L.femoralHead,K=L.knee,A=L.talus,MTP=mean(bone('Right first metatarsal bone')).lerp(mean(bone('Proximal phalanx of right big toe')),.62),BALL=V3(A.x,.006,MTP.z-.004);
const turnYZ=(y:number,z:number,deg:number)=>{const c=Math.cos(D(deg)),s=Math.sin(D(deg));return [y*c-z*s,y*s+z*c];};
const thighYZ=[K.y-F.y,K.z-F.z],shankYZ=[A.y-K.y,A.z-K.z];
const span=(knee:number)=>{const [y,z]=turnYZ(shankYZ[0],shankYZ[1],knee);return [thighYZ[0]+y,thighYZ[1]+z];};
export const REACH=Math.hypot(...span(2) as [number,number]);
const toes=(deg:number,s:number):Bend=>({at:flip(BALL,s),axis:X,deg,skin:q=>q.x*s<0&&q.y<.12&&armPart(q,s)<0?ease(q.z-BALL.z-.3*Math.min(0,.0-(-q.x*s-.075)),.014):0,bone:n=>side(n,s)&&/phalanx.*toe/i.test(n)});
/** Where a foot stands: ankle forward of its resting place, height of the ball above the floor, turn of the foot (toes down). */
interface Foot {z?:number;up?:number;pitch?:number;/** Toes stay level while the heel is up. */roll?:boolean;/** Towards the other foot, metres. */inward?:number}
const ankleOf=({z=0,up=0,pitch=0}:Foot)=>{const [y,w]=turnYZ(A.y-BALL.y,A.z-BALL.z,pitch);return [BALL.y+y+up,BALL.z+w+z];};
/** Bends of one leg that bring the ankle to its place under a hip joint at [y,z], with the trunk leaning by `lean`. */
function leg(s:number,hip:number[],lean:number,foot:Foot):Bend[]{
 const [ay,az]=ankleOf(foot),dy=ay-hip[0],dz=az-hip[1],d=Math.min(Math.hypot(dy,dz),REACH);let a=0,b=160;for(let i=0;i<50;i++){const m=(a+b)/2;if(Math.hypot(...span(m) as [number,number])>d)a=m;else b=m;}
 const knee=(a+b)/2,[y,z]=span(knee),thigh=G(Math.atan2(dz,dy)-Math.atan2(z,y)),turn=((thigh+540)%360)-180,pitch=foot.pitch??0;
 return [...(foot.inward?[hipAbd(-G(Math.atan(foot.inward/.82)),s)]:[]),pose.hip(lean-turn,s),pose.knee(knee,s),footOf(X,pitch-turn-knee,s),...(foot.roll&&pitch>0?[toes(-pitch,s)]:[])];
}
/** Hip height that lets both feet reach their place. */
const hipOver=(z:number,...feet:Foot[])=>Math.min(...feet.map(f=>{const [y,w]=ankleOf(f);return y+Math.sqrt(Math.max(.01,REACH**2-(w-z)**2));}));
const RIGHT=(n:string)=>side(n,1)&&(/femur|patella|tibia|fibula/i.test(n)||FOOT.test(n)),LEFT=(n:string)=>side(n,-1)&&(/femur|patella|tibia|fibula/i.test(n)||FOOT.test(n)),anyLeg=(n:string)=>RIGHT(n)||LEFT(n);
/** Spine bent or turned above the pelvis; arms and head follow. */
const spine=(axis:V,deg:number):Bend[]=>{const all=LUMBAR.slice(1);return deg?all.map((c,i)=>{const at=disc(LUMBAR[i],c),low=all.slice(0,i);return {at,axis,deg:deg/all.length,skin:(q:V)=>Math.max(armPart(q),armPart(q,-1))>0?1:ease(q.y-at.y,.03),bone:(n:string)=>n!=='world'&&!anyLeg(n)&&!/hip bone|sacrum|coccyx/i.test(n)&&!low.some((_,k)=>vertebra(LUMBAR,k+1)(n))};}):[];};
const neckTurn=(deg:number):Bend[]=>{const all=CERVICAL.slice(1);return all.map((c,i)=>({at:disc(CERVICAL[i],c),axis:Y,deg:deg/7,bone:(n:string)=>isHead(n)||all.slice(i).some((_,k)=>vertebra(CERVICAL,i+k+1)(n)),skin:(q:V)=>ease(q.clone().sub(disc(CERVICAL[i],c)).dot(V3(0,.94,-.34)),.022)*(q.y>1.4?1:0)}));};

/** One arm: forward lift, sideways lift, turn of the upper arm (inwards negative), elbow, forearm (0 palm forward, 85 palm to the thigh, 170 palm back), hand. */
interface Arm {lift?:number;out?:number;turn?:number;elbow?:number;palm?:number;hand?:Parameters<typeof handBends>[1];/** The whole layer of the arm turns stiffly; for arms lifted off the chest. */soft?:boolean;
 /** Brings the wrist to a place of the room by changing the two or three named angles. */to?:V;by?:('lift'|'out'|'turn'|'elbow')[]}
/** The hand hangs beside the thigh and only touches it. */
const REST:Arm={lift:-4,out:12,elbow:12,palm:80,hand:{curl:[22,28,16],thumb:[12,4,6,6]}};
let free=0;
const armBends=(s:number,arm:Arm):Bend[]=>{const a={...arm,soft:s===free};return [adduct(s),...(a.out?[a.soft?soft(pose.shoulder(-a.out*s,s,Z),s):pose.shoulder(-a.out*s,s,Z)]:[]),a.soft?soft(pose.shoulder(-(a.lift??0),s),s):pose.shoulder(-(a.lift??0),s),...(a.turn?[a.soft?soft(pose.humerus(a.turn,s),s,q=>twist(q)):pose.humerus(a.turn,s)]:[]),pose.elbow((a.elbow??0)-17,s),pose.pronate(a.palm??80,s),...(a.hand?handBends(s,a.hand):[])];};
const wristAt=(s:number,bends:Bend[])=>placeBone(flip(L.capitate,s),(s===1?'Right':'Left')+' capitate',bends);
/** Damped least squares on the free angles. */
function reachFor(s:number,before:Bend[],a:Arm):Arm{
 if(!a.to)return a;const keys=a.by??['lift','elbow'],q:Arm={lift:0,out:0,turn:0,elbow:30,...a,...(a.out===REST.out?{out:0}:{})},limit:{[k:string]:[number,number]}={lift:[-50,170],out:[-35,120],turn:[-100,80],elbow:[0,148]};
 const miss=(p:Arm)=>wristAt(s,[...before,...armBends(s,{...p,hand:undefined})]).sub(a.to!);
 for(let k=0;k<60;k++){const e=miss(q);if(e.length()<.001)break;const J=keys.map(n=>miss({...q,[n]:(q[n] as number)+1}).sub(e)),n=keys.length,M=Array.from({length:n},(_,i)=>[...J.map(j=>J[i].dot(j)),-J[i].dot(e)]);for(let i=0;i<n;i++)M[i][i]+=1e-6;
  for(let i=0;i<n;i++){for(let r=i+1;r<n;r++){const f=M[r][i]/M[i][i];for(let c=i;c<=n;c++)M[r][c]-=f*M[i][c];}}const d=Array(n).fill(0);for(let i=n-1;i>=0;i--)d[i]=(M[i][n]-M[i].slice(i+1,n).reduce((t,m,j)=>t+m*d[i+1+j],0))/M[i][i];
  keys.forEach((name,i)=>{q[name]=T.MathUtils.clamp((q[name] as number)+T.MathUtils.clamp(d[i],-12,12),...limit[name]);});}
 missed=Math.max(missed,miss(q).length());return q;
}
let missed=0;
/** An arm, or one mixed from solved arms. */
type ArmOf=Arm|((solve:(a:Arm)=>Arm)=>Arm);
interface Stand {/** Hip joint: height (feet decide when left out) and place in front of the ankles' resting line. */hip?:[number|undefined,number];lean?:number;bend?:number;feet?:[Foot,Foot];arms?:[ArmOf,ArmOf];/** Chin towards the chest. */nod?:number;more?:Bend[];/** Bends between trunk and arms. */trunk?:Bend[]}
function person({hip=[undefined,F.z],lean=0,bend=0,feet=[{},{}],arms=[REST,REST],nod=0,more=[],trunk=[]}:Stand):Bend[]{
 const at=[hip[0]??hipOver(hip[1],...feet),hip[1]],body=[...shift(V3(0,at[0]-F.y,at[1]-F.z)),...(lean?[root(X,lean,V3(0,F.y,F.z))]:[]),...more],upper=[...body,...spine(X,bend),...trunk];
 return [...upper,...(nod?neck(nod):[]),...arms.flatMap((a,i)=>{const s=i?-1:1,solve=(x:Arm)=>reachFor(s,upper,x);return armBends(s,typeof a==='function'?a(solve):solve(a));}),...leg(1,at,lean,feet[0]),...leg(-1,at,lean,feet[1])];
}

// Furniture. `front` boxes stand between the viewer and the body and are drawn over it.
const SEAT=.43,SIT=SEAT+.095,CZ=F.z-.36;
const chair=(z=CZ,seat=SEAT):Box[]=>[[-.21,seat-.035,z-.17,.21,seat,z+.23],[-.21,seat-.035,z-.2,.21,seat+.42,z-.17],[-.21,0,z-.2,-.18,seat-.035,z-.17],[.18,0,z-.2,.21,seat-.035,z-.17],[-.21,0,z+.2,-.18,seat-.035,z+.23],[.18,0,z+.2,.21,seat-.035,z+.23]];
const REST_Y=SEAT+.21,armrest=(s:1|-1,z=CZ):Box[]=>{const [a,b]=s===1?[-.29,-.25]:[.25,.29];return [[a,REST_Y-.025,z-.19,b,REST_Y,z+.2],[a,0,z+.16,b,REST_Y-.025,z+.19]];};
const floor=(z0=-1.15,z1=1.5):Box=>[-.45,-.02,z0,.45,0,z1];

interface Picture {right:V;up:V;at:[number,number];/** Room point that lies at `at`. */zero:V;scale:number;box?:[number,number,number,number];only?:(q:V)=>number;head?:number;
 /** Moments of the movement; 0–1 along the exercise. */keys:number[];pose:(t:number)=>Bend[];back?:Box[];front?:Box[];/** Things with a colour of their own, by name; `over` things are drawn over the body. */things?:Record<string,Box[]>;over?:Record<string,Box[]>;/** Closes the trousers between spread legs. */gusset?:boolean;/** Named places that the page draws on, bone-fixed or in the room. */marks?:Record<string,[V,string]>;/** Closed eyes. */closed?:boolean;/** Rounds off the ankles of feet seen from above. */caps?:boolean;/** Arm that leaves the chest: its armpit is opened and closed again at every moment. */free?:1|-1|0}
const SIDE=()=>({...from(-1,.07,.1,Y),free:1 as const}),even=(n:number)=>Array.from({length:n+1},(_,i)=>i/n);
const HANDR:[V,string]=[mean(bone('Right third metacarpal bone')).add(V3(0,-.02,.0)),'Right third metacarpal bone'],HANDL:[V,string]=[flip(HANDR[0],-1),'Left third metacarpal bone'];

const blend=(a:Arm,b:Arm,t:number):Arm=>({...b,...Object.fromEntries((['lift','out','turn','elbow','palm'] as const).map(k=>[k,mix(a[k]??0,b[k]??0,t)]))});
/** Sitting (0) to standing (1): the trunk leans forward first, then the hips rise over the feet. */
export const PRESS:Partial<Arm>={palm:12,hand:{wrist:48,curl:[8,14,10],thumb:[14,4,6,6]}};
/** `press`: the hand of a still picture, palm down on the armrest behind the body. */
export function rise(t:number,hands:'thighs'|'rests'|'crossed'='thighs',press?:Partial<Arm>):Bend[]{
 const hip:[number,number]=[along(t,[0,SIT],[.27,SIT],[.6,SIT+.19],[1,hipOver(F.z,{},{})]),along(t,[0,CZ],[.3,CZ+.03],[.6,F.z-.12],[1,F.z])],lean=along(t,[0,2],[.32,36],[.6,34],[1,0]);
 const feet:[Foot,Foot]=[{},{z:-.05}];
 if(hands==='crossed')return person({hip,lean,feet,nod:-lean*.35,arms:crossed()});
 const off=along(t,[0,0],[hands==='rests'?.5:.35,0],[1,1]),arm=(s:number):ArmOf=>solve=>{
  const own=solve({...REST,to:hands==='rests'?V3(-.27*s,REST_Y+.045,CZ+.13):V3(-.1*s,hip[0]+.055,hip[1]+.27),by:hands==='rests'?['lift','out','elbow']:['lift','elbow'],palm:hands==='rests'?120:150,...press});
  const open=press?.hand,shut=REST.hand!,hand=open?{wrist:mix(open.wrist??0,0,off),curl:open.curl!.map((c,i)=>mix(c,shut.curl![i],off)),thumb:open.thumb!.map((c,i)=>mix(c,shut.thumb![i],off))} as Arm['hand']:shut;
  return blend(own,{...REST,hand,lift:along(t,[0,10],[.6,16],[1,-4]),elbow:along(t,[0,20],[1,12])},off);};
 return person({hip,lean,feet,nod:-lean*.35,arms:[arm(1),arm(-1)]});
}
/** Arms folded over the chest, each hand at the other upper arm; solved once, in the resting body. */
let folded:[Arm,Arm]|undefined;
const crossed=():[Arm,Arm]=>folded??=[1,-1].map(s=>{const {to:_,...a}=reachFor(s,[],{lift:45,out:-5,turn:-70,elbow:100,palm:110,hand:{curl:[12,14,8],thumb:[12,4,6,6]},to:V3(.055*s,s===1?1.235:1.265,s===1?.165:.125),by:['lift','out','turn','elbow']});return a;}) as [Arm,Arm];

/** One step: the near foot passes and lands, then the far foot joins it. */
function step(p:number,length:number,clear:number,rail=false):Bend[]{
 const swing=(from:number,to:number)=>{const u=Math.min(1,Math.max(0,(p-from)/(to-from)));return [u*u*(3-2*u)*length,Math.sin(Math.PI*u)*clear,u] as const;};
 const [near,up,u]=swing(.05,.7),[far,lift,w]=swing(.66,1),pushing=w>0?0:along(p,[0,0],[.4,0],[.68,24]);
 // The heel of the back foot leaves the floor before the foot does; the front foot lands with the heel.
 const feet:[Foot,Foot]=[{z:near,up,pitch:u>0&&u<1?Math.sin(Math.PI*u)*6*(1-u)-14*Math.max(0,u-.55)*2*(1-Math.max(0,u-.85)/.15):0},{z:far-.04,up:lift*.7,pitch:w>0&&w<1?24*(1-w)**2:pushing,roll:true}];
 const z=F.z+mix(near,far,.45),swingArm=(near-far)/length,hip=hipOver(z,...feet)-.004;
 const right:Arm=rail?{...REST,to:V3(RAILX,RAILY+.045,F.z+.24),by:['lift','out','elbow'],palm:120,hand:{curl:[40,50,30],thumb:[30,12,14,14]}}:{...REST,lift:-4-16*swingArm,elbow:14-4*swingArm};
 return person({hip:[hip,z],lean:2,feet,arms:[right,{...REST,lift:-4+18*swingArm,elbow:14+12*swingArm}]});
}
const RAILX=-.31,RAILY=.88;
const heels=(t:number):Bend[]=>{const f:Foot={pitch:36*t,roll:true},g:Foot={...f,z:-.02},[,az]=ankleOf(f),z=F.z+(az-A.z);return person({hip:[hipOver(z,f,g)-.002,z],feet:[f,g],arms:[1,-1].map(s=>({...REST,to:V3(-.17*s,BAR+.05,z+.36),by:['lift','out','elbow'],palm:150,hand:GRASP})) as [Arm,Arm]});};
const BAR=.98,GRASP={curl:[45,55,35],thumb:[30,12,14,14]},bar=(z:number,y=BAR):Box[]=>[[-.34,y-.03,z-.015,.34,y,z+.015],[-.34,0,z-.015,-.31,y-.03,z+.015],[.31,0,z-.015,.34,y-.03,z+.015]];
/** Arm bent 90° at the side with the upper arm turned; positive: outwards. */
const turned=(s:number,deg:number,hand=REST.hand):Arm=>({lift:4,out:3,turn:deg,elbow:88,palm:85,hand});
const cutArm=(q:V)=>Math.min(armPart(q),L.elbow.y+.03-q.y);
const DESK=.72,FIST={curl:[70,80,45],thumb:[35,15,25,25]};
const palmDown=[adduct(),pose.elbow(73),pose.pronate(165)],wristPlace=placeBone(L.capitate.clone(),'Right capitate',palmDown);

const tug=(make:()=>Bend[],near=false):Picture=>({...SIDE(),at:[70,236],zero:V3(0,0,CZ+.12),scale:120,keys:[0],pose:make,back:[floor(-.95,1.95),...chair(),...armrest(-1),...(near?[]:armrest(1))],front:near?armrest(1):[],things:{mark:[[-.4,0,1.5,.4,.004,1.54]]}});
/** The widest moment of a step, both feet on the floor. */
const stride=(z:number):Bend[]=>{const feet:[Foot,Foot]=[{z:.27,pitch:-12},{z:-.24,pitch:26,roll:true}],b=person({hip:[hipOver(F.z+.03,...feet)-.004,F.z+.03],lean:3,feet,arms:[{...REST,lift:-22,elbow:12},{...REST,lift:18,elbow:26}]});return [...shift(V3(0,0,z)),...b];};
const sts=(t:number):Picture=>({...SIDE(),at:[130,236],zero:V3(0,0,CZ+.12),scale:128,keys:[0],pose:()=>rise(t,'crossed'),back:[floor(),...chair()]});
const upright=(x:Stand):Picture=>({...SIDE(),at:[165,236],zero:V3(0,0,0),scale:128,keys:[0],pose:()=>person(x),back:[floor(-1.05,1.05)]});
/** The second seat of the transfer, a quarter turn from the first and without armrests. */
const sideChair=(x:number,z:number):Box[]=>[[x-.23,SEAT-.035,z-.21,x+.17,SEAT,z+.21],[x+.17,SEAT-.035,z-.21,x+.2,SEAT+.42,z+.21],...[[x-.23,z-.21],[x-.23,z+.18],[x+.17,z-.21],[x+.17,z+.18]].map(([a,c])=>[a,0,c,a+.03,SEAT-.035,c+.03] as Box)];
/** One leg moved aside, with the foot turned straight ahead. */
const besides=(s:number,x:number,z:number):Bend[]=>[...shift(V3(x,0,z)),{at:flip(A,s),axis:Y,deg:20*s} as Bend].map(b=>({...b,bone:s===1?RIGHT:LEFT,skin:(q:V)=>q.x*s<0?1:0}));
/** The feet from above: side by side, or one in front of the other. */
const feetFrom=(tandem:number):Picture=>({right:Z,up:X,at:[180,125],zero:V3(0,0,.05),scale:420,keys:[0],only:q=>.115-q.y,caps:true,pose:()=>tandem?[...besides(1,.085,.13),...besides(-1,-.085,-.13)]:[...besides(1,.042,0),...besides(-1,-.042,0)],back:[]});

/** Reaching forwards with level arms; the lean is the one that brings the finger tips 25 cm further. */
const TIP:[V,string]=[mean(bone('Distal phalanx of right middle finger')).add(V3(0,-.012,0)),'Distal phalanx of right middle finger'];
const reaching=(lean:number):Stand=>({hip:[undefined,F.z-.0014*lean],lean,arms:[1,-1].map(()=>({lift:94+lean,elbow:0,palm:160,hand:{curl:[0,0,0],thumb:[12,4,6,6]}})) as [Arm,Arm],nod:-lean*.58}),tipOf=(lean:number)=>placeBone(TIP[0].clone(),TIP[1],person(reaching(lean)));
const reached=()=>{const from=tipOf(0).z;let a=0,b=70;for(let i=0;i<24;i++){const m=(a+b)/2;if(tipOf(m).z-from<.25)a=m;else b=m;}return a;};

const PICTURES:Record<string,()=>Picture>={
 sitstand:()=>({...SIDE(),at:[150,236],zero:V3(0,0,CZ+.12),scale:128,keys:even(10),pose:t=>rise(t),back:[floor(),...chair()]}),
 'sitstand-arms':()=>({...SIDE(),at:[150,236],zero:V3(0,0,CZ+.12),scale:128,keys:even(10),pose:t=>rise(t,'rests',PRESS),back:[floor(),...chair(),...armrest(-1)],front:armrest(1)}),
 walk:()=>({...SIDE(),at:[180,236],zero:V3(0,0,.2),scale:128,keys:even(14),pose:t=>step(t,.46,.07),back:[floor()]}),
 'walk-cue':()=>({...SIDE(),at:[180,236],zero:V3(0,0,.2),scale:128,keys:even(14),pose:t=>step(t,.5,.08),back:[floor()],things:{cue:[0,1,2].map(i=>[-.3,0,.2+i*.5-.022,.3,.004,.2+i*.5+.022] as Box)}}),
 'walk-rail':()=>({...SIDE(),at:[180,236],zero:V3(0,0,.2),scale:128,keys:even(14),pose:t=>step(t,.44,.13,true),back:[floor()],front:[[RAILX-.02,RAILY-.03,-.55,RAILX+.02,RAILY,1.25],[RAILX-.02,0,-.5,RAILX+.02,RAILY-.03,-.46],[RAILX-.02,0,1.16,RAILX+.02,RAILY-.03,1.2]]}),
 heel:()=>({...SIDE(),at:[96,236],zero:V3(0,0,0),scale:128,keys:even(6),pose:heels,back:[floor(-.8,.9),...bar(F.z+.42)]}),
 'heel-near':()=>({...SIDE(),at:[70,190],zero:V3(0,0,-.09),scale:430,keys:even(6),pose:heels,only:q=>Math.min(legCut(q),.4-q.y),back:[],marks:{ankle:[L.malleolus,'Right tibia']}}),
 knee:()=>({...SIDE(),at:[150,236],zero:V3(0,0,0),scale:128,keys:even(8),back:[floor(-.95,1.1),...bar(F.z+.42)],marks:{knee:[L.condyle,'Right femur'],heel:[V3(-.08,.03,-.06),'Right talus']},
  pose:t=>{const b=person({feet:[{},{}],arms:[1,-1].map(s=>({...REST,to:V3(-.17*s,BAR+.05,F.z+.36),by:['lift','out','elbow'],palm:150,hand:GRASP})) as [Arm,Arm]});return [...b.slice(0,-6),...b.slice(-3),pose.hip(0),pose.knee(2+84*t),footOf(X,10*t)];}}),
 hip:()=>({...from(0,.05,1,Y),free:-1,gusset:true,at:[168,236],zero:V3(0,0,0),scale:128,keys:even(6),back:[[-.75,-.02,-.4,.8,0,.35],[.42,0,-.02,.46,.92,.02],[.3,.92,-.03,.58,.95,.03]],marks:{right:[V3(-.12,1.02,.08),'Sacrum'],left:[V3(.12,1.02,.08),'Sacrum'],foot:[V3(-.09,.03,.05),'Right talus']},
  pose:t=>{const b=person({arms:[REST,{...REST,to:V3(.4,1,.06),by:['lift','out','elbow'],palm:120,hand:GRASP}]});return [...b.slice(0,-6),...b.slice(-3),hipAbd(32*t),...b.slice(-6,-3)];}}),
 elbow:()=>({...SIDE(),at:[165,236],zero:V3(0,0,0),scale:128,keys:even(10),back:[floor(-.95,1.1)],marks:{hand:HANDR,elbow:[L.elbow,'Right humerus']},pose:t=>person({arms:[{lift:2,out:12,elbow:mix(6,132,t),palm:10,hand:{curl:[70,80,45],thumb:[35,15,25,25]}},REST]})}),
 external:()=>({right:X.clone().negate(),up:Z,at:[176,150],zero:V3(0,0,0),scale:300,keys:even(8),marks:{hand:HANDR,elbow:[L.olecranon,'Right ulna']},pose:t=>person({arms:[turned(1,mix(-38,42,t),{curl:[70,80,45],thumb:[35,15,25,25]}),REST]})}),
 assisted:()=>({right:X.clone().negate(),up:Z,at:[176,150],zero:V3(0,0,0),scale:300,keys:even(8),marks:{hand:HANDR,other:HANDL,elbow:[L.olecranon,'Right ulna']},pose:t=>{const r=turned(1,mix(-16,30,t),FIST),w=wristAt(1,armBends(1,r));return person({hip:[F.y,F.z],arms:[r,{...turned(-1,-20,FIST),to:w.add(V3(.27,0,-.015)),by:['lift','out','turn','elbow']}]});}}),
 wrist:()=>({...from(-1,.16,.12,Y),at:[222,152],zero:wristPlace,scale:500,keys:even(8),/** The arm alone, without the edge of the chest and the back. */only:q=>armPart(q)-(q.y<1.2?0:.035*T.MathUtils.smoothstep(1.44-q.y,0,.1)),back:[[-.42,wristPlace.y-.075,wristPlace.z-.8,-.02,wristPlace.y-.035,wristPlace.z-.035]],marks:{hand:HANDR,wrist:[L.capitate,'Right radius']},pose:t=>[...palmDown,...handBends(1,{wrist:mix(-48,42,t),...FIST})]}),
 glide:()=>({...from(-1,-.05,.12,Y.clone().negate()),at:[190,178],zero:placeBone(L.capitate.clone(),'Right capitate',[adduct(),pose.elbow(-17)]),scale:720,keys:even(18),only:cutArm,marks:{wrist:[L.capitate,'Right radius'],mcp:[mean(bone('Right second metacarpal bone')).lerp(mean(bone('Proximal phalanx of right index finger')),.62),'Right second metacarpal bone'],pip:[mean(bone('Proximal phalanx of right index finger')).lerp(mean(bone('Middle phalanx of right index finger')),.58),'Proximal phalanx of right index finger'],dip:[mean(bone('Middle phalanx of right index finger')).lerp(mean(bone('Distal phalanx of right index finger')),.58),'Middle phalanx of right index finger']},pose:t=>[adduct(),pose.elbow(-17),pose.pronate(0),...handBends(1,{curl:[-6,mix(-14,92,t),mix(-8,66,t)],thumb:[4,-6,0,0]})]}),
 typing:()=>({...SIDE(),at:[130,236],zero:V3(0,0,CZ+.12),scale:128,keys:even(10),back:[floor(-1,1.4),...chair(),[-.55,DESK-.035,CZ+.34,.55,DESK,CZ+1.02],[.5,0,CZ+.94,.55,DESK-.035,CZ+.99]],things:{keys:[[-.24,DESK,CZ+.36,.24,DESK+.022,CZ+.52]],screen:[[-.1,DESK,CZ+.76,.1,DESK+.012,CZ+.9],[-.02,DESK+.012,CZ+.84,.02,DESK+.12,CZ+.87],[-.26,DESK+.1,CZ+.81,.26,DESK+.42,CZ+.835]]},front:[[-.55,0,CZ+.94,-.5,DESK-.035,CZ+.99]],
  // The hands come back over the lap, rise in front of the edge and only then go over the desk.
  pose:t=>person({hip:[SIT,CZ],feet:[{},{z:-.03}],arms:[1,-1].map(s=>({...REST,to:V3(-.1*s,along(t,[0,SIT+.06],[.25,SIT+.09],[.65,DESK+.1],[1,DESK+.075]),CZ+along(t,[0,.2],[.35,.15],[.6,.17],[1,.35])),by:['lift','turn','elbow'],lift:10,elbow:70,palm:mix(150,160,t)})) as [Arm,Arm]})}),
 // Timed Up and Go, and five times sit to stand.
 'tug-sit':()=>tug(()=>rise(0,'rests',PRESS),true),'tug-rise':()=>tug(()=>rise(.55,'rests',PRESS),true),
 'tug-walk':()=>tug(()=>stride(CZ+.95)),'tug-back':()=>({...tug(()=>[root(Y,180,V3(0,0,CZ+1.05)),...stride(CZ+1.05)]),free:-1}),
 'sts-sit':()=>sts(0),'sts-lean':()=>sts(.42),'sts-lift':()=>sts(.6),'sts-stand':()=>sts(1),
 // Berg balance scale.
 'berg-stand-up':()=>({...SIDE(),at:[140,236],zero:V3(0,0,CZ+.12),scale:128,keys:[0],pose:()=>rise(.6),back:[floor(),...chair(),...armrest(-1)],front:armrest(1)}),
 'berg-stand':()=>upright({}),
 'berg-sit':()=>({...SIDE(),at:[165,236],zero:V3(0,0,CZ+.12),scale:128,keys:[0],pose:()=>person({hip:[SIT,CZ+.04],lean:0,feet:[{},{z:-.03}],arms:crossed()}),back:[floor(-1.1,1.1),...chair()]}),
 'berg-sit-down':()=>({...SIDE(),at:[140,236],zero:V3(0,0,CZ+.12),scale:128,keys:[0],pose:()=>rise(.72,'rests',PRESS),back:[floor(),...chair(),...armrest(-1)],front:armrest(1)}),
 'berg-transfer':()=>({...from(-.75,.42,.62,Y),free:1,at:[205,196],zero:V3(0,0,.1),scale:112,keys:[0],pose:()=>rise(.62,'thighs'),back:[[-.6,-.02,-.85,1.05,0,.75],...chair(),...armrest(-1),...armrest(1),...sideChair(.62,.2)]}),
 'berg-eyes-closed':()=>({...upright({}),...from(0,.05,1,Y),free:0,closed:true,at:[120,236],back:[[-.75,-.02,-.4,.75,0,.35]]}),
 'berg-face':()=>({...from(-.35,.02,1,Y),at:[180,125],zero:V3(0,1.585,.0),scale:900,keys:[0],closed:true,pose:()=>[],only:q=>q.y-1.38,back:[]}),
 'berg-feet-together':()=>({...from(0,.05,1,Y),at:[120,236],zero:V3(0,0,0),scale:128,keys:[0],pose:()=>person({feet:[{inward:.042},{inward:.042}]}),back:[[-.75,-.02,-.4,.75,0,.35]]}),
 'berg-reach':()=>{const lean=reached();console.log('reach',lean);return {...upright(reaching(lean)),at:[120,236],marks:{tip:TIP,start:[tipOf(0),'world']}};},
 'berg-pick-up':()=>({...upright({hip:[.7,F.z-.2],lean:80,bend:26,feet:[{},{z:-.05}],nod:-26,arms:[{lift:115,elbow:12,palm:85,to:V3(-.14,.17,A.z+.34),by:['lift','out','elbow'],hand:{curl:[30,35,25],thumb:[20,8,10,10]}},{...REST,lift:100,palm:150,to:V3(.14,.44,A.z+.2),by:['lift','out','elbow']}]}),at:[150,236]}),
 'berg-look-behind':()=>({...from(0,.05,1,Y),free:0,at:[180,236],zero:V3(0,0,0),scale:128,keys:[0],pose:()=>person({trunk:spine(Y,38),more:[root(Y,8,V3(0,0,0))]}).concat(neckTurn(58)),back:[[-.75,-.02,-.4,.75,0,.35]]}),
 'berg-turn':()=>({...from(-.45,.2,1,Y),free:0,at:[180,226],zero:V3(0,0,0),scale:122,keys:[0],pose:()=>person({feet:[{},{up:.05,pitch:14,z:.03}],arms:[{...REST,lift:-8},{...REST,elbow:18}]}),back:[[-.62,-.02,-.55,.62,0,.62]]}),
 'berg-step':()=>({...upright({hip:[undefined,F.z],feet:[{z:.36,up:.2},{}],lean:2}),at:[150,236],back:[floor(-.95,1.2),[-.3,0,.2,.3,.2,.62]]}),
 'berg-tandem':()=>({...upright({hip:[undefined,F.z+.12],feet:[{z:.25,inward:.085},{z:-.01,inward:.085}],arms:[{...REST,lift:4,elbow:16},{...REST,lift:-10}]}),at:[100,236]}),
 'berg-one-leg':()=>upright({feet:[{z:.0,up:.24,pitch:28},{}],arms:[{...REST,lift:14,elbow:24},{...REST,lift:-16,elbow:14}]}),
 'feet-together':()=>feetFrom(0),'feet-tandem':()=>feetFrom(1),
};

type Body=ReturnType<typeof patient>;
const rigid=(b:Bend)=>b.bone('Right femur')&&b.bone('Sacrum')&&!b.bone('world');
/** The body is made in its place and then moved as a whole, so that the opened armpit is closed on the real rib cage. */
function bodyOf(p:Picture,t:Test):Body{
 const whole=t.bends.filter(rigid),own=t.bends.filter(b=>!rigid(b)),b=patient({...t,bends:own}),m=new T.Matrix4();for(const w of whole)m.multiply(new T.Matrix4().makeTranslation(w.at.x,w.at.y,w.at.z).multiply(new T.Matrix4().makeRotationAxis(w.axis,D(w.deg))).multiply(new T.Matrix4().makeTranslation(-w.at.x,-w.at.y,-w.at.z)));
 if(p.gusset){const xyz:number[]=[],idx:number[]=[],n=10;for(let j=0;j<=n;j++)for(const s of [-1,1]){const q=b.body(V3(.02*s,mix(.665,.86,j/n),.05));xyz.push(q.x,q.y,q.z);if(j){const k=j*2+(s+1)/2;if(s>0)idx.push(k,k-1,k-2,k-1,k-2,k-3);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(xyz),3));g.setAttribute('keep',new T.BufferAttribute(new Float32Array(xyz.length/3).fill(1),1));g.setIndex(idx);g.computeVertexNormals();b.skin.push(g);b.cloth.push(g.clone());}
 if(p.caps)for(const s of [1,-1]){const g=new T.SphereGeometry(1,24,16),a=g.getAttribute('position') as T.BufferAttribute,c=flip(V3(A.x,.108,A.z-.012),s);for(let i=0;i<a.count;i++){const q=b.body(V3(a.getX(i)*.034+c.x,a.getY(i)*.026+c.y,a.getZ(i)*.042+c.z));a.setXYZ(i,q.x,q.y,q.z);}g.setAttribute('keep',new T.BufferAttribute(new Float32Array(a.count).fill(1),1));g.computeVertexNormals();b.skin.push(g);}
 const move=(g:T.BufferGeometry)=>{g.applyMatrix4(m);return g;};return {body:q=>b.body(q).applyMatrix4(m),skin:b.skin.map(move),cloth:b.cloth.map(move)};
}
const solids=(p:Picture)=>[...(p.back??[]),...Object.values(p.things??{}).flat()];
const shotOf=(p:Picture)=>{const box=p.box??[0,0,360,250] as [number,number,number,number];return {box,cam:view({...p,box},p.zero)};};
const posing=(p:Picture,t:number)=>{free=p.free??0;return calm(p.pose(t));};
const testOf=(p:Picture,t:number):Test=>({...p,origin:[p.zero,'world'],bends:posing(p,t),muscles:[],hands:[],table:p.back??[]}) as unknown as Test;
/** Where a lifted thigh folds the trousers against the belly, the crossing lines are left out. */
function unfold(layer:SkinLayer,p:Picture,test:Test):SkinLayer{
 const {cam}=shotOf(p),b=(test as unknown as {bends:Bend[]}).bends,folds=[1,-1].map(s=>cam.to(placeBone(V3(-.07*s,.93,.075),'Sacrum',b))),R=.085*p.scale,most=(text:string)=>unpack(text).map(l=>l.filter(([x,y])=>folds.some(([u,v])=>Math.hypot(x-u,y-v)<R)).length>l.length*.45);
 const keep=(text:string)=>{if(!text)return text;const drop=most(text);return text.split('|').filter((_,i)=>!drop[i]).join('|');};
 return {...layer,line:keep(layer.line)};
}
function draw(p:Picture,test:Test,body:Body):SkinLayer{
 const {box,cam}=shotOf(p),head=!p.only||p.only(V3(0,1.65,.05))>0;
 const raw=sketch({at:p.at,scale:p.scale,box,shoot:cam.shoot},body.skin,body.cloth,(g,c)=>head?[new T.Mesh(posed(g,body.body),paint(c))]:[],{},solids(p).map(tableBox)) as SkinLayer,layer=p.only||p.up.y<.5?raw:unfold(raw,p,test);if(!p.closed)return layer;
 // Closed lids: the lower rim of each eye becomes the lash line.
 const wide=(l:readonly (readonly number[])[])=>[Math.min(...l.map(q=>q[0])),Math.max(...l.map(q=>q[0])),Math.min(...l.map(q=>q[1])),Math.max(...l.map(q=>q[1]))],m=p.scale*.006,eyes=[...unpack(layer.eye),...unpack(layer.iris)].map(wide).sort((a,b)=>a[0]-b[0]).reduce<number[][]>((all,e)=>{const o=all[all.length-1];if(o&&e[0]<o[1]+m){o[1]=Math.max(o[1],e[1]);o[2]=Math.min(o[2],e[2]);o[3]=Math.max(o[3],e[3]);}else all.push([...e]);return all;},[]),rim=(l:readonly (readonly number[])[])=>{const [a,b,c,d]=wide(l);return eyes.some(([x0,x1,y0,y1])=>a>x0-m&&b<x1+m&&c>y0-m&&d<y1+m);},without=(text:string)=>text.split('|').filter((_,i)=>!rim(unpack(text)[i]??[[0,0]])).join('|');
 const lids=eyes.filter(([a,b])=>b-a>p.scale*.008).map(([x0,x1,,low])=>{const w=p.scale*.0017,arc=(t:number,o:number)=>[x0+(x1-x0)*t,low+(x1-x0)*(.02+.16*(1-(2*t-1)**2))-(x1-x0)*.1+o];
  const pts=[...Array.from({length:9},(_,i)=>arc(i/8,-w*(1-(i/4-1)**2))),...Array.from({length:7},(_,i)=>arc((7-i)/8,w))];let x=0,y=0;return pts.map(([a,b])=>{const i=Math.round(a*10),j=Math.round(b*10),r=`${i-x} ${j-y}`;x=i;y=j;return r;}).join(' ');});
 return {...layer,eye:'',iris:'',base:without(layer.base),line:[without(layer.line),...lids].filter(Boolean).join('|')};
}
const SHAPES=['base','s1','s2','s3','hi','line','cloth','hair','lip','eye','iris'] as const;
/** The way of every drawing point to the next moment, in tenths of a unit: the front-most skin under the point decides. */
function follow(p:Picture,layer:SkinLayer,now:Body,then:Body){
 const {cam}=shotOf(p),toward=p.right.clone().cross(p.up),R=5,cells=new Map<number,{x:number;y:number;z:number;dx:number;dy:number}[]>(),cell=(x:number,y:number)=>Math.floor(x/R)*4096+Math.floor(y/R),a=V3(0,0,0),b=V3(0,0,0);
 now.skin.forEach((g,k)=>{const h=then.skin[k],from=g.getAttribute('position') as T.BufferAttribute,to=h.getAttribute('position') as T.BufferAttribute,keep=g.getAttribute('keep') as T.BufferAttribute|undefined,used=new Set(g.index!.array as Uint32Array);
  for(const i of used){if(keep&&keep.getX(i)<0)continue;a.fromBufferAttribute(from,i);b.fromBufferAttribute(to,i);const [x,y]=cam.to(a),[u,w]=cam.to(b),c=cell(x,y),l=cells.get(c),e={x,y,z:a.dot(toward),dx:u-x,dy:w-y};if(l)l.push(e);else cells.set(c,[e]);}});
 const seen=new Map<string,[number,number]>(),at=(x:number,y:number):[number,number]=>{const k=x+' '+y;let m=seen.get(k);if(m)return m;
  for(const [r,s] of [[2.2,1],[5,1],[12,3]]){const near:{d:number;e:{z:number;dx:number;dy:number}}[]=[];for(let i=-s;i<=s;i++)for(let j=-s;j<=s;j++)for(const e of cells.get(cell(x+i*R,y+j*R))??[]){const d=Math.hypot(e.x-x,e.y-y);if(d<r)near.push({d,e});}if(!near.length)continue;
   const top=Math.max(...near.map(n=>n.e.z-n.d*.01));let w=0,dx=0,dy=0;for(const {d,e} of near)if(e.z>top-.05){const g=1/(d*d+.15);w+=g;dx+=e.dx*g;dy+=e.dy*g;}m=[dx/w,dy/w];break;}
  seen.set(k,m??=[0,0]);return m;};
 const out:Record<string,string>={};for(const s of SHAPES)out[s]=unpack(layer[s]).map(loop=>{let x=0,y=0;return loop.map(([a,b])=>{const m=at(a,b),i=Math.round(m[0]*10),j=Math.round(m[1]*10),r=`${i-x} ${j-y}`;x=i;y=j;return r;}).join(' ');}).join('|');
 return out;
}
const facesOf=(p:Picture,boxes:Box[]|undefined)=>boxes?.length?furniture({t:{...p,table:boxes},v:shotOf(p).cam} as never):[];
const groups=(p:Picture,g:Record<string,Box[]>|undefined)=>Object.fromEntries(Object.entries(g??{}).map(([k,b])=>[k,facesOf(p,b)]));
const marksAt=(p:Picture,t:number)=>{const b=posing(p,t),{cam}=shotOf(p);return Object.fromEntries(Object.entries(p.marks??{}).map(([k,[q,n]])=>[k,cam.to(placeBone(q.clone(),n,b)).map(x=>+x.toFixed(1))]));};
const frame=(p:Picture,inner:React.ReactNode)=>{const [x,y,w,h]=p.box??[0,0,360,250];return renderToStaticMarkup(<svg xmlns="http://www.w3.org/2000/svg" viewBox={`${x} ${y} ${w} ${h}`} width={w*3} height={h*3}>{inner}</svg>);};
const TABLE=['#cfdee3','#b3c8d0','#9ab4be'],paths=(f:(string|number)[][],tones=TABLE)=>f.map(([d,t],i)=><path key={i} d={d as string} fill={tones[t as number]}/>),coloured=(p:Picture,g:Record<string,Box[]>|undefined)=>Object.entries(groups(p,g)).map(([k,f])=><g key={k}>{paths(f,['#d99a45','#b87a2a','#96611d'])}</g>);
Object.assign(window,{
 pictureIds:Object.keys(PICTURES),pictureKeys:(id:string)=>PICTURES[id]().keys,
 /** The finished drawing at one moment, with its furniture; `change` tries another pose. */
 trial(id:string,t:number,change:(p:Picture)=>void=()=>{}){const p=PICTURES[id]();change(p);missed=0;const test=testOf(p,t),layer=draw(p,test,bodyOf(p,test));return {missed,svg:frame(p,<><rect width="100%" height="100%" fill="#f8f5f5"/>{paths(facesOf(p,p.back))}{coloured(p,p.things)}<Skin id="k" layer={layer} chain={[]}/>{paths(facesOf(p,p.front))}{coloured(p,p.over)}{Object.entries(marksAt(p,t)).map(([k,[x,y]])=><circle key={k} cx={x} cy={y} r="2" fill="red"/>)}</>)};},
 /** The posed picture for web/figur-render.py; furniture in front of the body is named `front`. */
 mesh3d:(id:string,t:number)=>{const p=PICTURES[id](),b=bodyOf(p,testOf(p,t)),box=(name:string,l:Box[]=[])=>l.map(q=>({kind:'box' as const,name,g:tableBox(q)})),head=!p.only||p.only(V3(0,1.65,.05))>0;
  const pieces:Piece[]=[...b.skin.map(g=>({kind:'skin' as const,g})),...(head?face(b.body):[]),...box('back',p.back),...box('front',p.front),...Object.entries({...p.things,...p.over}).flatMap(([k,l])=>box(k,l))];
  return handOver({...p,box:shotOf(p).box},p.zero,pieces,trousers);},
 buildPicture(id:string){const p=PICTURES[id]();missed=0;const tests=p.keys.map(t=>testOf(p,t)),bodies=tests.map(t=>bodyOf(p,t)),layers=tests.map((t,i)=>draw(p,t,bodies[i]));
  return {missed,loops:true,keys:p.keys,layers,moves:layers.slice(0,-1).map((l,i)=>follow(p,l,bodies[i],bodies[i+1])),marks:p.keys.map(t=>marksAt(p,t)),back:facesOf(p,p.back),front:facesOf(p,p.front),things:groups(p,p.things),over:groups(p,p.over),parts:tests.map((t,i)=>partsOf({t,v:shotOf(p).cam} as never)),svg:p.keys.length===1?frame(p,<Skin id="k" layer={layers[0]} chain={[]}/>):undefined};},
 ready5:true});
void HANDL;void HANDR;void NX;void HAND;void legCut;void hipAbd;void stiff;

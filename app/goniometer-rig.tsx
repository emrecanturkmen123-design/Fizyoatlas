import {useId,type ReactNode} from 'react';
import {bendSkin,trace,turn,unpack,type Chain,type XY} from './atlas-skin';
import {BentPicture,type Sheet,type Way} from './bent-picture';
import {FRAMES} from './goniometer-frames';
import {SCENES,type SkinLayer} from './goniometer-scenes';
import {SHEETS} from './goniometer-sheets';
export {bendSkin,trace,unpack,type Chain,type XY};

/** Bends the traced layers of goniometer-scenes.ts to any angle. The drawing and the bone pictures under it share
 * one chain of joints, so they always lie on top of each other. Screen angles: 0 right, 90 down, clockwise. */
const RAD=Math.PI/180;
export const polar=(p:XY,deg:number,r:number):XY=>[p[0]+Math.cos(deg*RAD)*r,p[1]+Math.sin(deg*RAD)*r];
export const heading=(a:XY,b:XY)=>Math.atan2(b[1]-a[1],b[0]-a[0])/RAD;
const wrap=(deg:number)=>((deg%360)+540)%360-180;

export const REST:Chain=[],rigid=(chain:Chain):Chain=>chain.map(({at,deg})=>({at,deg}));
/** Where a point that moves with the first `depth` joints ends up. */
export const carry=(chain:Chain,p:XY,depth=chain.length)=>{let q=p;for(let i=depth-1;i>=0;i--)q=turn(q,chain[i].at,chain[i].deg);return q;};
const matrix=(chain:Chain,depth:number)=>{const o=carry(chain,[0,0],depth),deg=chain.slice(0,depth).reduce((n,j)=>n+j.deg,0);return `translate(${o[0].toFixed(2)} ${o[1].toFixed(2)}) rotate(${deg.toFixed(2)})`;};
export interface Pose {skins:Chain[];/** Joint chain and how many of its joints carry the bone, for every bone picture. */pieces:(readonly [Chain,number])[];axis:XY;fixed:number;zero:number;sign:1|-1}
interface Rig {scene:string;view:string;pose:(angle:number)=>Pose;fixedLength:number;movingLength:number;radius:number;back?:ReactNode;front?:(angle:number)=>ReactNode}

/** Finds the bend that makes the two landmarks read exactly the wanted direction. */
export function solve(read:(bend:number)=>number,want:number,from:number,to:number){let a=from,b=to;const off=(t:number)=>wrap(read(t)-want);let fa=off(a);for(let i=0;i<46;i++){const m=(a+b)/2,fm=off(m);if((fm>0)===(fa>0)){a=m;fa=fm;}else b=m;}return (a+b)/2;}
export const at=(scene:string,name:string)=>SCENES[scene].points[name] as unknown as XY;
const origin=(scene:string)=>SCENES[scene].at as unknown as XY;

/** One hinge that carries a landmark; the goniometer axis stays on a fixed landmark. */
const hinge=(scene:string,joint:string,mark:string,zero:number,sign:1|-1,angle:number,toward:number,soft:number,only?:(p:XY)=>boolean)=>{
 const axis=origin(scene),make=(deg:number):Chain=>[{at:at(scene,joint),deg,toward,soft,only}],want=zero+sign*angle;
 const read=(deg:number)=>heading(axis,carry(make(deg),at(scene,mark)));return make(solve(read,want,sign*angle-35,sign*angle+35));};

const ink='#8ba6b1';
const pad=(x:number,y:number,width:number,legs:number[])=><><rect x={x} y={y} width={width} height="10" rx="4" fill="#aac1ca"/><path d={legs.map(l=>`M${l} ${y+10} V262`).join(' ')} stroke={ink} strokeWidth="6"/></>;

const bed=(x:number,y:number,width:number,height:number)=><rect x={x} y={y} width={width} height={height} rx="8" fill="#e4edf0" stroke="#b9ced6"/>;
const shoulderRotation=(sign:1|-1):Rig=>({scene:'shoulder-rotation',view:'Yandan görünüm · humerus izleyene doğru uzanır',fixedLength:118,movingLength:100,radius:84,
 back:pad(-10,189,400,[40,320]),pose:angle=>{const arm=hinge('shoulder-rotation','elbow','mark',-90,sign,angle,-90,9);return {skins:[REST,arm],pieces:[[REST,0],[REST,0],[arm,1]],axis:origin('shoulder-rotation'),fixed:-90,zero:-90,sign};}});
const forearm=(sign:1|-1):Rig=>({scene:'forearm',view:'Önden görünüm · sağ el, parmak ucu izleyene bakar',fixedLength:112,movingLength:96,radius:80,
 pose:angle=>{const hand:Chain=[{at:at('forearm','spin'),deg:sign*angle}];
  return {skins:[REST,hand],pieces:[[REST,0],[REST,0],[hand,1]],axis:origin('forearm'),fixed:-90,zero:-90,sign};}});
const wristSide=(sign:1|-1):Rig=>({scene:'wrist-side',back:<rect x="-10" y="143" width="156" height="120" rx="4" fill="#cfdde2" stroke="#aac1ca"/>,view:'Küçük parmak tarafından görünüm',fixedLength:125,movingLength:110,radius:88,
 pose:angle=>{const hand=hinge('wrist-side','spin','mark',0,sign,angle,0,16);return {skins:[hand],pieces:[[REST,0],[hand,1]],axis:origin('wrist-side'),fixed:180,zero:0,sign};}});
const wristTop=(sign:1|-1):Rig=>({scene:'wrist-top',back:bed(60,-12,240,274),view:'Üstten görünüm · sağ el',fixedLength:92,movingLength:118,radius:96,
 pose:angle=>{const hand=hinge('wrist-top','spin','mark',-90,sign,angle,-90,16);return {skins:[hand],pieces:[[REST,0],[hand,1]],axis:origin('wrist-top'),fixed:90,zero:-90,sign};}});
const hipFront=(scene:string,sign:1|-1):Rig=>({scene,view:'Üstten görünüm · sırtüstü, sağ bacak',back:bed(24,-12,312,274),fixedLength:84,movingLength:130,radius:104,
 pose:angle=>{const leg=hinge(scene,'hip','mark',90,sign,angle,115,15,p=>p[0]<SCENES[scene].at[0]+26.7);return {skins:[leg],pieces:[[REST,0],[leg,1]],axis:origin(scene),fixed:0,zero:90,sign};}});
const hipRotation=(sign:1|-1):Rig=>({scene:'hip-rotation',back:pad(40,118,290,[60,310]),view:'Önden görünüm · oturarak, sağ bacak',fixedLength:128,movingLength:118,radius:92,
 pose:angle=>{const leg=hinge('hip-rotation','spin','mark',90,sign,angle,90,16);return {skins:[REST,leg],pieces:[[REST,0],[REST,0],[REST,0],[leg,1]],axis:origin('hip-rotation'),fixed:90,zero:90,sign};}});
const ankle=(sign:1|-1):Rig=>({scene:'ankle',view:'Dış yandan görünüm',fixedLength:120,movingLength:114,radius:94,
 pose:angle=>{const axis=origin('ankle'),fixed=heading(axis,at('ankle','fibula')),foot:Chain=[{at:at('ankle','spin'),deg:sign*angle,toward:80,soft:24}];return {skins:[foot],pieces:[[REST,0],[REST,0],[foot,1]],axis,fixed,zero:fixed+90,sign};}});
const neck=(scene:string,degrees:readonly number[],toward:number,soft:number)=>(t:number):Chain=>degrees.map((part,i)=>({at:at(scene,'j'+i),deg:part*t,toward,soft}));
const neckSide=(sign:1|-1):Rig=>({scene:'neck-side',back:<rect x="113" y="196" width="12" height="70" rx="5" fill="#aac1ca"/>,view:'Yandan görünüm · oturarak',fixedLength:120,movingLength:112,radius:86,
 pose:angle=>{const build=neck('neck-side',[.12,.12,.12,.12,.1,.1,.08,.24],-62,15),mark=at('neck-side','nose'),o=origin('neck-side'),want=sign*angle;
  const chain=build(solve(t=>heading(carry(build(t),o),carry(build(t),mark)),want,want-30,want+30)),pieces=[[REST,0],...[1,2,3,4,5,6,7].map(n=>[chain,n]),[chain,8],[REST,0]] as unknown as Pose['pieces'];
  return {skins:[chain],pieces,axis:carry(chain,o),fixed:90,zero:0,sign};}});
const spineParts=(count:number,total:number)=>Array.from({length:count},()=>total/count);
const trunkSide=(sign:1|-1):Rig=>({scene:'trunk-side',view:'Yandan görünüm · ayakta',fixedLength:100,movingLength:sign===1?84:98,radius:sign===1?62:84,
 back:<path d="M40 244 H330" stroke={ink} strokeWidth="4" strokeLinecap="round"/>,
 pose:angle=>{const s='trunk-side',hip=sign===1?.5:.3,o=origin(s),want=-90+sign*angle;
  const build=(t:number):Chain=>[{at:at(s,'hip'),deg:hip*t,toward:-90,soft:11},...spineParts(8,1-hip).map((part,i)=>({at:at(s,'j'+i),deg:part*t,toward:-90,soft:9}))];
  const t=solve(x=>heading(carry(build(x),o),carry(build(x),at(s,'axilla'))),want,want+90-25,want+90+25),chain=build(t),arm:Chain=[...rigid(chain),{at:at(s,'shoulder'),deg:-t*.93,toward:90,soft:9}];
  return {skins:[chain,arm],pieces:[[REST,0],[chain,1],...[2,3,4,5,6,7,8].map(n=>[chain,n] as const),[chain,9],[chain,9],[arm,10]].slice(0,SCENES[s].pieces.length) as Pose['pieces'],axis:carry(chain,o),fixed:90,zero:-90,sign};}});

export const RIGS:Record<string,Rig>={
 'shoulder-extension':{scene:'shoulder-extension',back:pad(-10,186,290,[40,240]),view:'Yandan görünüm · yüzüstü, sağ kol',fixedLength:125,movingLength:98,radius:82,
  pose:angle=>{const arm=hinge('shoulder-extension','head','mark',180,1,angle,180,12);return {skins:[REST,arm],pieces:[[REST,0],[arm,1],[REST,0]],axis:origin('shoulder-extension'),fixed:180,zero:180,sign:1};}},
 'shoulder-abduction':{scene:'shoulder-abduction',view:'Önden görünüm · oturarak, sağ kol',fixedLength:104,movingLength:100,radius:84,
  // The scapula turns 1° for every 3° (as in shoulder-motion.ts) and carries the acromion; the collar bone follows it.
  pose:angle=>{const s='shoulder-abduction',o=origin(s),build=(t:number):Chain=>[{at:at(s,'spin'),deg:angle/3,toward:180,soft:9},{at:at(s,'head'),deg:t-angle/3,toward:125,soft:18}],axis=carry(build(0),o,1);
   const arm=build(solve(t=>heading(axis,carry(build(t),at(s,'mark'))),90+angle,angle-40,angle+40)),root=at(s,'collar'),collar:Chain=[{at:root,deg:wrap(heading(root,axis)-heading(root,o))}];
   return {skins:[REST,arm],pieces:[[arm,1],[REST,0],[collar,1],[arm,2]],axis,fixed:90,zero:90,sign:1};}},
 'shoulder-internal':shoulderRotation(1),'shoulder-external':shoulderRotation(-1),
 'elbow-flexion':{scene:'elbow',back:pad(-10,196,400,[40,320]),view:'Dış yandan görünüm · sırtüstü',fixedLength:100,movingLength:104,radius:84,
  pose:angle=>{const s='elbow',o=origin(s),fixed=heading(o,at(s,'shoulder')),zero=fixed+180,arm=hinge(s,'elbow','mark',zero,-1,angle,0,11);return {skins:[REST,arm],pieces:[[REST,0],[REST,0],[arm,1]],axis:o,fixed,zero,sign:-1};}},
 'forearm-pronation':forearm(1),'forearm-supination':forearm(-1),
 'wrist-flexion':wristSide(1),'wrist-extension':wristSide(-1),'wrist-radial':wristTop(-1),'wrist-ulnar':wristTop(1),
 'hip-flexion':{scene:'hip-flexion',back:pad(8,194,344,[40,320]),view:'Yandan görünüm · sırtüstü',fixedLength:108,movingLength:96,radius:80,
  pose:angle=>{const s='hip-flexion',[hip]=hinge(s,'hip','mark',0,-1,angle,38,13),leg:Chain=[hip,{at:at(s,'knee'),deg:-hip.deg,toward:0,soft:9}];return {skins:[REST,leg],pieces:[[REST,0],[REST,0],[leg,1],[leg,2]],axis:origin(s),fixed:180,zero:0,sign:-1};}},
 'hip-extension':{scene:'hip-extension',back:pad(8,198,344,[40,320]),view:'Yandan görünüm · yüzüstü, sağ bacak',fixedLength:108,movingLength:112,radius:98,
  pose:angle=>{const s='hip-extension',leg=hinge(s,'hip','mark',180,1,angle,218,13);return {skins:[REST,leg,REST],pieces:[[REST,0],[REST,0],[leg,1]],axis:origin(s),fixed:0,zero:180,sign:1};}},
 'knee-flexion':{scene:'knee',back:pad(-10,183,400,[40,320]),view:'Dış yandan görünüm · sırtüstü',fixedLength:92,movingLength:100,radius:62,
  pose:angle=>{const s='knee',o=origin(s),knee=at(s,'knee'),hip=at(s,'hip'),heel=at(s,'heel'),straight=heading(o,at(s,'trochanter'))+180;
   const bend=solve(t=>heading(o,turn(at(s,'mark'),knee,t)),straight+angle,angle-30,angle+30),build=(h:number):Chain=>[{at:hip,deg:-h,toward:38,soft:16},{at:knee,deg:bend,toward:0,soft:11}];
   // The heel slides along the table: raise the thigh until it is back at its starting height.
   let a=0,b=80;for(let i=0;i<40;i++){const m=(a+b)/2;if(carry(build(m),heel)[1]>heel[1])a=m;else b=m;}
   const leg=build((a+b)/2),axis=carry(leg,o,1),fixed=heading(axis,carry(leg,at(s,'trochanter'),1));return {skins:[REST,leg],pieces:[[REST,0],[REST,0],[leg,1],[leg,2]],axis,fixed,zero:fixed+180,sign:1};}},
 'hip-abduction':hipFront('hip-abduction',1),'hip-adduction':hipFront('hip-adduction',-1),
 'hip-internal':hipRotation(1),'hip-external':hipRotation(-1),
 'ankle-dorsiflexion':ankle(-1),'ankle-plantarflexion':ankle(1),
 'neck-flexion':neckSide(1),'neck-extension':neckSide(-1),
 'neck-lateral':{scene:'neck-back',view:'Arkadan görünüm · oturarak',fixedLength:84,movingLength:124,radius:104,
  pose:angle=>{const s='neck-back',o=origin(s),build=neck(s,[.24,.2,.16,.12,.1,.08,.05,.05],-90,13),chain=build(solve(t=>heading(o,carry(build(t),at(s,'occiput'))),-90+angle,angle-20,angle*2+20));
   return {skins:[chain],pieces:[[chain,8],...[7,6,5,4,3,2,1].map(n=>[chain,n] as const),[REST,0]],axis:o,fixed:90,zero:-90,sign:1};}},
 'neck-rotation':{scene:'neck-top',view:'Üstten görünüm · oturarak',fixedLength:124,movingLength:104,radius:88,
  pose:angle=>{const s='neck-top',head:Chain=[{at:origin(s),deg:angle}];return {skins:[REST,head],pieces:[[REST,0],[head,1]],axis:origin(s),fixed:0,zero:-90,sign:1};}},
 'trunk-flexion':trunkSide(1),'trunk-extension':trunkSide(-1),
 'trunk-lateral':{scene:'trunk-back',view:'Arkadan görünüm · ayakta',fixedLength:70,movingLength:124,radius:104,
  pose:angle=>{const s='trunk-back',o=origin(s),build=(t:number):Chain=>[.2,.18,.15,.12,.1,.07,.05,.04,.03,.03,.03].map((part,i)=>({at:at(s,'j'+i),deg:part*t,toward:-90,soft:12})),t=solve(x=>heading(o,carry(build(x),at(s,'c7'))),-90+angle,angle-20,angle*2+20),chain=build(t);
   const arm=(side:string,k:number):Chain=>[...rigid(chain),{at:at(s,side),deg:-t*k,toward:90,soft:16}],left=arm('left',.5),right=arm('right',.72);
   return {skins:[chain,left,right],pieces:[[REST,0],[left,12],[right,12],[REST,0],...Array.from({length:11},(_,i)=>[chain,i+1] as const),[chain,11]],axis:o,fixed:90,zero:-90,sign:1};}},
 'trunk-rotation':{scene:'trunk-top',back:bed(96,112,168,92),
  front:angle=><><circle cx="180" cy="36" r="15" fill="#e7b45c" stroke="#a87526"/><path d="M172 25 Q180 36 172 47 M188 25 Q180 36 188 47" fill="none" stroke="#a87526" strokeWidth=".9"/>
   <rect x="102" y="101" width="156" height="6" rx="3" fill="#c79a62" stroke="#7d5a30" strokeWidth=".9" transform={`rotate(${angle} ${origin('trunk-top').join(' ')})`}/></>,view:'Üstten görünüm · oturarak',fixedLength:122,movingLength:122,radius:96,
  pose:angle=>{const s='trunk-top',chest:Chain=[{at:origin(s),deg:angle}];return {skins:[REST,chest,REST],pieces:[[REST,0],[chest,1],[REST,0]],axis:origin(s),fixed:180,zero:0,sign:1};}},
};

/** The skin over the bones: clear in the middle, denser at the rim. */
export function Ghost({id,layer,chain}:{id:string;layer:SkinLayer;chain:Chain}){
 const base=trace(layer.base,chain),rim=layer.edge?trace(layer.edge,chain,true):base;
 return <g><clipPath id={id}><path d={base}/></clipPath><filter id={id+'rim'} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.2"/></filter>
  <path d={base} fill="#efb89c" opacity=".26"/><g clipPath={`url(#${id})`}><path d={rim} fill="none" stroke="#d98f6f" strokeWidth="6" opacity=".6" filter={`url(#${id}rim)`}/></g><path d={rim} fill="none" stroke="#c98468" strokeWidth=".8" opacity=".8"/></g>;
}

/** The bone pictures of one scene with the clear skin over them. */
function RigModel({id,scene:name,skins,pieces}:{id:string;scene:string;skins:readonly Chain[];pieces:readonly (readonly [Chain,number,string?])[]}){
 const scene=SCENES[name];
 return <>{scene.pieces.map(([x,y,width,height,left,top],i)=>{const [chain,depth,extra='']=pieces[i];return width>0&&<g key={i} transform={matrix(chain,depth)+extra}><svg x={x} y={y} width={width} height={height} viewBox={`${left} ${top} ${width} ${height}`}><image href={`/measurements/${name}.webp`} width={scene.sheet[0]} height={scene.sheet[1]}/></svg></g>;})}
   {scene.skins.map((layer,i)=><Ghost key={i} id={`${id}g${i}`} layer={layer} chain={skins[i]}/>)}</>;
}
const sheets=Object.fromEntries(Object.entries(SHEETS).map(([name,boxes])=>[name,boxes.map((box,i)=>({src:`/measurements/aci/${name}-${i}.webp`,box}))]));
/** A bent figure between what lies behind it and what is drawn on it. `clear`: 0 drawing only, 1 model only; `up` moves the figure higher. */
export function RigStack({id,scene,skins,pieces,clear,up=0,back,picture,label,children}:{id:string;/** Pictures to show in place of the layers of the scene. */picture?:Picture;scene:string;skins:readonly Chain[];pieces:readonly (readonly [Chain,number,string?])[];clear:number;up?:number;back?:ReactNode;label:string;children:ReactNode}){
 return <div className="figure-stack"><svg viewBox="0 0 360 250" aria-hidden="true">{back}{clear>0&&<g transform={up?`translate(0 ${-up})`:undefined}><RigModel id={id} scene={scene} skins={skins} pieces={pieces}/></g>}</svg>
  {clear<1&&<BentPicture sheets={picture?.sheets??sheets[scene]} chains={picture?.chains??skins} soon={picture?.soon} shift={up} opacity={1-clear}/>}
  <svg viewBox="0 0 360 250" role="img" aria-label={label}>{children}</svg></div>;
}

/** Where the skin of a limb moves on with it: along the limb from its joint, and how far beside its middle line (inner, outer). `behind`: the layer that stays where it is lies behind the picture. */
interface Limb {joint:string;mark?:string;/** Which skin of the pose the limb is; the last one unless given. */skin?:number;soft:number;near:number;far:number;behind?:boolean}
const LIMBS:Record<string,Limb>={'shoulder-abduction':{joint:'head',mark:'mark',soft:14,near:12,far:21},'shoulder-rotation':{joint:'elbow',mark:'mark',soft:9,near:14,far:24},'hip-abduction':{joint:'hip',mark:'mark',soft:18,near:17,far:27},'hip-adduction':{joint:'hip',mark:'mark',soft:18,near:17,far:27},forearm:{joint:'spin',soft:0,near:32,far:50},
 'shoulder-extension':{joint:'head',mark:'mark',soft:12,near:12,far:21},elbow:{joint:'elbow',mark:'mark',soft:11,near:15,far:25},'hip-extension':{joint:'hip',mark:'mark',skin:1,soft:13,near:17,far:27,behind:true},'hip-rotation':{joint:'spin',mark:'mark',soft:12,near:17,far:27},'trunk-top':{joint:'spin',skin:1,soft:0,near:95,far:130}};
/** Figures with several joints one after the other: the arms that hang from the spine, by the skin of the pose and the end of the hand, and the layer that stays where it is behind the picture. */
const BODIES:Record<string,{arms:readonly (readonly [skin:number,tip:XY])[];behind?:boolean}>={'trunk-side':{arms:[[1,[149,165]]]},'trunk-back':{arms:[[1,[132,180]],[2,[208,180]]]},'hip-flexion':{arms:[],behind:true},knee:{arms:[],behind:true}};
const ease=(t:number)=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);},degrees=(chain:Chain)=>chain.reduce((n,j)=>n+j.deg,0),back=(chain:Chain,p:XY)=>chain.reduce<XY>((q,j)=>turn(q,j.at,-j.deg),p);
export interface Picture {sheets:Sheet[];chains:Way[];soon:Sheet[]}
/** The rendered pictures of a movement around an angle: the nearest one, and the others from near to far. */
export const near=(move:string,angle:number)=>{const frames=FRAMES[move],all=Object.keys(frames).map(Number).sort((a,b)=>Math.abs(a-angle)-Math.abs(b-angle)),[first,...rest]=all.map((a):Sheet=>({src:`/measurements/aci/${move}_${a}.webp`,box:frames[a]}));return {at:all[0],first,rest};};
/** The picture of a pose that has no angles in between. */
export const still=(name:string,number:number):Picture=>({sheets:[near(name,number).first],chains:[REST],soon:near(name,number).rest});
/** Like framed(), for a figure with several joints one after the other: each joint turns on by what is left of its own angle. */
function jointed(move:string,scene:string,angle:number,skinsAt:(angle:number)=>readonly Chain[]):Picture{
 const {at:shown,first,rest}=near(move,angle),from=skinsAt(shown),to=skinsAt(angle),{arms,behind}=BODIES[scene];
 // Where the joints lie on the picture, and the middle between the two parts that meet there.
 const left=(a:Chain,b:Chain):Chain=>{let sum=0;return a.map((j,i)=>{const toward=j.toward===undefined?undefined:(arms.length?j.toward:j.toward*Math.max(0,1-Math.abs(j.deg)/90))+sum+j.deg/2;sum+=j.deg;return {...j,at:carry(a,j.at,i),deg:b[i].deg-j.deg,toward};});};
 const body=arms.length?left(from[0],to[0]):left(from.at(-1)!,to.at(-1)!),hands=arms.map(([skin,tip])=>{const joint=left(from[skin],to[skin]).at(-1)!,end=carry(from[skin],tip);return {joint,long:Math.hypot(end[0]-joint.at[0],end[1]-joint.at[1]),along:heading(joint.at,end)};});
 const way:Way=shown===angle?REST:p=>{let arm=0,q=p;for(const {joint,long,along} of hands){const d=Math.hypot(p[0]-joint.at[0],p[1]-joint.at[1]),a=(heading(joint.at,p)-along)*RAD,go=Math.cos(a)*d,w=ease((go+9)/18)*(1-ease((Math.abs(Math.sin(a)*d)-11)/9))*(1-ease((go-long-12)/12));if(w>arm){arm=w;q=turn(p,joint.at,joint.deg*w);}}
  const bent=bendSkin(body,q);if(!arm)return bent;const stiff=carry(body,q);return [bent[0]+(stiff[0]-bent[0])*arm,bent[1]+(stiff[1]-bent[1])*arm];};
 return {sheets:behind?[sheets[scene][0],first]:[first],chains:behind?[REST,way]:[way],soon:rest};
}
/** The picture rendered nearest to the angle (web/figur-render.py). What is left, five degrees at most, the limb turns on it with the bones. */
export function framed(move:string,angle:number,chainAt:(angle:number)=>Chain,joint:XY,mark:XY|undefined,{soft,near:inner,far}:Omit<Limb,'joint'|'mark'|'skin'>):Picture{
 const {at,first,rest}=near(move,angle),result=(way:Way):Picture=>({sheets:[first],chains:[way],soon:rest});
 const from=chainAt(at),to=chainAt(angle),deg=degrees(to)-degrees(from);if(Math.abs(deg)<.01)return result(REST);
 // The rest of the way as one turn around the point that stays where it is.
 const [x,y]=carry(to,back(from,[0,0])),c=1-Math.cos(deg*RAD),n=Math.sin(deg*RAD),pivot:XY=[(c*x-n*y)/(2*c),(n*x+c*y)/(2*c)],o=carry(from,joint),along=mark?heading(o,carry(from,mark)):0;
 return result(p=>{const d=Math.hypot(p[0]-o[0],p[1]-o[1]),a=heading(o,p)-along,go=Math.cos(a*RAD)*d,beside=mark?Math.abs(Math.sin(a*RAD)*d):d;return turn(p,pivot,deg*(soft?ease((go+soft)/(2*soft)):1)*(1-ease((beside-inner)/(far-inner))));});
}
const over=(scene:string,p:Picture):Picture=>({...p,sheets:[sheets[scene][0],...p.sheets],chains:[REST,...p.chains]});
/** The rendered picture of a movement at an angle; without one the skin layers of the scene bend. */
export function pictureOf(move:string,angle:number):Picture|undefined{const rig=RIGS[move],limb=LIMBS[rig.scene];if(BODIES[rig.scene])return jointed(move,rig.scene,angle,a=>rig.pose(a).skins);const picture=limb&&framed(move,angle,a=>rig.pose(a).skins.at(limb.skin??-1)!,at(rig.scene,limb.joint)??origin(rig.scene),limb.mark?at(rig.scene,limb.mark):undefined,limb);return picture&&limb.behind?over(rig.scene,picture):picture;}
export function RigFigure({move,title,angle,expected,clear=0,focus,showAngle=true}:{move:string;title:string;angle:number;expected:number;/** 0 drawing only, 1 model only */clear?:number;focus?:'axis'|'fixed'|'moving';showAngle?:boolean}){
 const id=useId().replace(/[^a-zA-Z0-9]/g,''),rig=RIGS[move],pose=rig.pose(angle),{axis,sign,zero,fixed}=pose,moving=zero+sign*angle,r=rig.radius,picture=pictureOf(move,angle);
 const point=(value:number,radius:number)=>polar(axis,zero+sign*value,radius),path=(p:XY)=>p.map(n=>n.toFixed(2)).join(' ');
 const arc=(value:number,radius:number)=>`M${path(point(0,radius))} A${radius} ${radius} 0 0 ${sign===1?1:0} ${path(point(value,radius))}`;
 const step=expected<=60?10:30,blade=(dir:number,length:number,active:boolean)=>{const tip=polar(axis,dir,length);return <>
  <rect transform={`translate(${path(axis)}) rotate(${dir})`} x="-8" y="-3.2" width={length+11} height="6.4" rx="3.2" fill={active?'#f6c9a8':'#d8eef3'} fillOpacity=".5" stroke={active?'#b9582a':'#276779'} strokeWidth="1.2"/>
  <line className="study-goniometer-arm" data-active={active} style={{strokeWidth:1.3}} x1={axis[0].toFixed(3)} y1={axis[1].toFixed(3)} x2={tip[0].toFixed(3)} y2={tip[1].toFixed(3)}/></>;};
 return <RigStack id={id} scene={rig.scene} skins={pose.skins} pieces={pose.pieces} clear={clear} back={rig.back} picture={picture} label={`${title}, ${rig.view.toLocaleLowerCase('tr')}${showAngle?`, gösterilen açı ${angle} derece`:''}`}>
  {rig.front?.(angle)}
  <path d={arc(expected,r)} fill="none" stroke="#4b6d78" strokeWidth="1.5"/>
  {Array.from({length:Math.floor(expected/10)+1},(_,i)=>i*10).map(value=>{const major=value%step===0,a=point(value,r),b=point(value,r-(major?7:4));return <line key={value} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#4b6d78" strokeWidth={major?1.5:.9}/>;})}
  {angle>0&&<><path d={`${arc(angle,34)} L${path(axis)}Z`} fill="#b9582a" fillOpacity=".16"/><path d={arc(angle,34)} fill="none" stroke="#b9582a" strokeWidth="2.5"/></>}
  {blade(fixed,rig.fixedLength,focus==='fixed')}{blade(moving,rig.movingLength,focus==='moving')}
  {Array.from({length:Math.floor(expected/step)+1},(_,i)=>i*step).filter(value=>step===30||value%20===0).map(value=>{const t=point(value,r+13);return <text key={value} className="study-scale" x={t[0]} y={t[1]+4} textAnchor="middle">{value}°</text>;})}
  <circle cx={axis[0]} cy={axis[1]} r="10" fill="#eef8fa" fillOpacity=".75" stroke="#276779" strokeWidth="1.2"/><circle cx={axis[0]} cy={axis[1]} r="4.5" fill={focus==='axis'?'#107150':'#fff'} stroke={focus==='axis'?'#fff':'#235a68'} strokeWidth="1.5"/>
 </RigStack>;
}

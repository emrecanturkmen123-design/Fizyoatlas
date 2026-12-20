import {useId} from 'react';
import {ARM,HAIR,TRUNK} from './figure-outlines';

/** Realistic goniometer figures. A shaded drawing lies exactly over a picture of the 3D atlas, so making the
 * drawing transparent shows the bones under it. web/model-cekim.ts makes the pictures and the outlines. */
const figures=new Set(['shoulder-flexion']);
export const hasFigure=(id:string)=>figures.has(id);
type XY=readonly [number,number];
const RAD=Math.PI/180,SCALE=180;                                   // drawing units per metre of the 3D model
const AXIS:XY=[152,168];                                           // middle of the lateral face of the acromion
const HEAD:XY=[5.77,-5.49],EPICONDYLE:XY=[53.7,.99];              // from the acromion, arm at the side
const SCAPULA_OFFSET:XY=[-.0042,-.0197];                           // humeral head from the scapula pivot: lateral, vertical

/** Where the arm lies when the goniometer reads `angle`.
 * The scapula turns 1° for every 3° (as in shoulder-motion.ts) and carries the humeral head. The arm is then
 * turned until acromion → lateral epicondyle is exactly the measured angle, so both landmarks stay on the arm of the goniometer. */
export function armPose(angle:number){
 const turn=angle/3*RAD,[dx,dy]=SCAPULA_OFFSET,rise=-dx*Math.sin(turn)+dy*Math.cos(turn)-dy;
 const head:XY=[HEAD[0]-rise*SCALE,HEAD[1]],ray:XY=[Math.cos(angle*RAD),-Math.sin(angle*RAD)];
 const humerus:XY=[EPICONDYLE[0]-HEAD[0],EPICONDYLE[1]-HEAD[1]],along=ray[0]*head[0]+ray[1]*head[1];
 const reach=along+Math.sqrt(humerus[0]**2+humerus[1]**2-head[0]**2-head[1]**2+along**2);
 const epicondyle:XY=[ray[0]*reach,ray[1]*reach];
 const rotation=(Math.atan2(epicondyle[1]-head[1],epicondyle[0]-head[0])-Math.atan2(humerus[1],humerus[0]))/RAD;
 return {head,epicondyle,rotation,transform:`translate(${(head[0]-HEAD[0]).toFixed(2)} ${head[1]-HEAD[1]}) rotate(${rotation.toFixed(2)} ${HEAD[0]} ${HEAD[1]})`};
}

function DrawnBody({id,transform}:{id:string;transform:string}){
 return <>
  <defs>
   <linearGradient id={id+'skin'} gradientUnits="userSpaceOnUse" x1="0" y1="-26" x2="0" y2="22"><stop offset="0" stopColor="#f8d8c1"/><stop offset=".45" stopColor="#e9b697"/><stop offset="1" stopColor="#bd7f64"/></linearGradient>
   <linearGradient id={id+'arm'} gradientUnits="userSpaceOnUse" x1="0" y1="-17" x2="0" y2="12"><stop offset="0" stopColor="#f9dcc7"/><stop offset=".5" stopColor="#ecbb9d"/><stop offset="1" stopColor="#c98c70"/></linearGradient>
   <linearGradient id={id+'hair'} gradientUnits="userSpaceOnUse" x1="0" y1="-20" x2="0" y2="18"><stop offset="0" stopColor="#7a5a48"/><stop offset="1" stopColor="#3d2b23"/></linearGradient>
   <linearGradient id={id+'cloth'} gradientUnits="userSpaceOnUse" x1="0" y1="-18" x2="0" y2="22"><stop offset="0" stopColor="#5b93a6"/><stop offset="1" stopColor="#255769"/></linearGradient>
   <filter id={id+'soft'} x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2.4"/></filter>
   <clipPath id={id+'trunk'}><path d={TRUNK}/></clipPath><clipPath id={id+'hairline'}><path d={HAIR}/></clipPath><clipPath id={id+'limb'}><path d={ARM}/></clipPath>
  </defs>
  <path d={TRUNK} fill={`url(#${id}skin)`}/>
  <g clipPath={`url(#${id}trunk)`}>
   <g filter={`url(#${id}soft)`} fill="none" strokeLinecap="round">
    <path d="M-15 -14 C-17 -7 -23 -2 -29 4" stroke="#9c5f49" strokeWidth="5" opacity=".55"/>
    <path d="M-20 7 C-12 11 -4 14 6 18" stroke="#8d513e" strokeWidth="5" opacity=".4"/>
    <path d="M22 -14 C32 -9 42 -14 47 -25" stroke="#a5664f" strokeWidth="4" opacity=".5"/>
    <path d="M44 2 C60 8 74 4 86 10" stroke="#8d513e" strokeWidth="6" opacity=".3"/>
    <path d="M52 -12 C62 -10 70 -12 80 -8" stroke="#fff0e2" strokeWidth="5" opacity=".5"/>
    <path d="M128 -9 C148 -12 164 -9 180 -4" stroke="#fff0e2" strokeWidth="6" opacity=".55"/>
    <path d="M130 12 C150 9 168 8 188 10 M190 4 C200 1 206 2 212 4" stroke="#8d513e" strokeWidth="5" opacity=".35"/>
   </g>
   <path d="M78 -40 C75 -20 76 6 72 40 H132 C127 20 130 0 126 -40Z" fill={`url(#${id}cloth)`}/>
   <path d="M78 -40 C75 -20 76 6 72 40 M81.5 -40 C78.5 -20 79.5 6 75.5 40" fill="none" stroke="#1f4b5b" strokeWidth=".7" opacity=".6"/>
   <path d="M126 -40 C130 0 127 20 132 40 M104 -8 C110 -2 112 6 111 16" fill="none" stroke="#1f4b5b" strokeWidth=".8" opacity=".5"/>
   <path d="M41.5 -23 C42 -18 37 -12 28 -10 M60 -17 C64 -14 67 -9 67 -3 M172 -8 C177 -5 177 0 173 4" fill="none" stroke="#9c5f49" strokeWidth=".8" strokeLinecap="round" opacity=".6"/>
  </g>
  <path d={HAIR} fill={`url(#${id}hair)`}/>
  <path clipPath={`url(#${id}hairline)`} d="M-57 -8 C-52 -15 -45 -18 -38 -18 M-58 0 C-53 -8 -46 -11 -38 -11 M-56 8 C-50 0 -43 -3 -36 -3" fill="none" stroke="#a98570" strokeWidth=".7" strokeLinecap="round" opacity=".45"/>
  <path d="M-33 -10 C-29 -13 -23 -11 -22 -8 C-21 -5 -25 -3 -29 -4 C-33 -5 -36 -7 -33 -10Z" fill="#e3a98b" stroke="#9c5f49" strokeWidth=".8"/><path d="M-31.5 -8.8 C-28 -11 -24.5 -9.5 -24.5 -7.5 M-30 -6.5 C-28 -7.8 -26.5 -7 -26.5 -6" fill="none" stroke="#9c5f49" strokeWidth=".7"/>
  <path d="M-32.5 -21.8 C-31.5 -20 -30.5 -18.8 -29.5 -18.2 M-31.2 -19.8 L-29 -20.2" fill="none" stroke="#4a3027" strokeWidth=".9" strokeLinecap="round"/><path d="M-36.5 -20.8 C-36 -18.5 -34.8 -16.8 -33.6 -16" fill="none" stroke="#5b4034" strokeWidth="1.4" strokeLinecap="round"/>
  <path d="M-19.8 -24 C-19.5 -22.5 -19 -21.3 -18.3 -20.5" fill="none" stroke="#a5493f" strokeWidth="1" strokeLinecap="round"/><path d="M-25 -24.5 C-24.6 -23.5 -24 -23.2 -23.3 -23.5" fill="none" stroke="#9c5f49" strokeWidth=".7" strokeLinecap="round"/>
  <path d={TRUNK} fill="none" stroke="#95604c" strokeWidth=".9" strokeLinejoin="round"/>
  <g clipPath={`url(#${id}trunk)`}><g transform={transform}><path d={ARM} transform="translate(1.5 3)" fill="#6f3f30" opacity=".35" filter={`url(#${id}soft)`}/></g></g>
  <g transform={transform}>
   <path d={ARM} fill={`url(#${id}arm)`}/>
   <g clipPath={`url(#${id}limb)`}>
    <g filter={`url(#${id}soft)`} fill="none" strokeLinecap="round">
     <path d="M2 8 C14 6 24 3 33 -2" stroke="#9c5f49" strokeWidth="4" opacity=".4"/><path d="M34 4 C44 4 50 5 56 8" stroke="#9c5f49" strokeWidth="4" opacity=".4"/><path d="M62 8 C80 8 96 4 108 1" stroke="#8d513e" strokeWidth="4" opacity=".35"/>
     <path d="M4 -11 C14 -12 24 -8 32 -6 M38 -6 C46 -6 52 -4 58 -3 M66 -2 C80 -4 92 -4 104 -5" stroke="#fff3e8" strokeWidth="4" opacity=".7"/>
    </g>
    <path d="M18 5 C26 3 32 0 36 -3 M30 -9 C32 -6 34 -4 36 -3 M38 2 C44 2 49 2 53 1" fill="none" stroke="#9c5f49" strokeWidth=".8" strokeLinecap="round" opacity=".6"/>
    <path d="M57 -6 C58.5 -4 59 -2 58.5 0 M115 -5 C116 -2 116 1 115 4 M122 -5 C126 -4 130 -4 133 -5 M122 0 C127 0 130 0 133 0 M121 3 C125 4 128 5 130 5" fill="none" stroke="#9c5f49" strokeWidth=".7" strokeLinecap="round" opacity=".55"/>
   </g>
   <path d="M-4.8 -5 C-4.2 -8.5 -3 -11 -3 -11 C-1 -13.5 2.5 -15.2 9.5 -16" fill="none" stroke="#95604c" strokeWidth=".9" opacity=".35"/>
   <clipPath id={id+'edge'}><path d="M20 -30 H160 V40 H20Z"/></clipPath><path d={ARM} clipPath={`url(#${id}edge)`} fill="none" stroke="#95604c" strokeWidth=".9" strokeLinejoin="round"/>
  </g>
 </>;
}

const BOX={body:[-.34,-.17,1.52,.3],arm:[-.08,-.1,.92,.22],scapula:[-.06,-.06,.28,.15]} as const;
const frame=([x,y,width,height]:readonly number[])=>({x:x*SCALE,y:y*SCALE,width:width*SCALE,height:height*SCALE});
function ModelBody({angle,transform}:{angle:number;transform:string}){
 const s=frame(BOX.scapula),shot=Math.round(angle/30);
 return <>
  <image href="/measurements/shoulder-flexion-body.webp" {...frame(BOX.body)}/>
  <svg {...s} viewBox={`${shot*s.width} 0 ${s.width} ${s.height}`} opacity=".6"><image href="/measurements/shoulder-flexion-scapula.webp" width={s.width*7} height={s.height}/></svg>
  <g transform={transform}><image href="/measurements/shoulder-flexion-arm.webp" {...frame(BOX.arm)}/></g>
 </>;
}

export function ShoulderFlexionFigure({angle,clear=0,focus,showAngle=true}:{angle:number;/** 0 drawing only, 1 model only */clear?:number;focus?:'axis'|'fixed'|'moving';showAngle?:boolean}){
 const id=useId().replace(/[^a-zA-Z0-9]/g,''),pose=armPose(angle),end=180,radius=78;
 const at=(value:number,r:number):XY=>[Math.cos(value*RAD)*r,-Math.sin(value*RAD)*r];
 const arc=(value:number,r:number)=>`M${r} 0 A${r} ${r} 0 0 0 ${at(value,r).map(n=>n.toFixed(2)).join(' ')}`;
 // Absolute ends, so the drawn arms can be checked against the stated angle.
 const blade=(value:number,length:number,active:boolean)=>{const tip=at(value,length),colour=active?'#b9582a':'#276779';return <>
  <rect transform={`translate(${AXIS.join(' ')}) rotate(${-value})`} x="-8" y="-3.2" width={length+11} height="6.4" rx="3.2" fill={active?'#f6c9a8':'#d8eef3'} fillOpacity=".5" stroke={colour} strokeWidth="1.2"/>
  <line className="study-goniometer-arm" data-active={active} style={{strokeWidth:1.3}} x1={AXIS[0]} y1={AXIS[1]} x2={(AXIS[0]+tip[0]).toFixed(3)} y2={(AXIS[1]+tip[1]).toFixed(3)}/></>;};
 return <svg viewBox="0 0 360 250" role="img" aria-label={`Omuz fleksiyonu, yandan görünüm${showAngle?`, gösterilen açı ${angle} derece`:''}`}>
  <defs><linearGradient id={id+'pad'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9ced6"/><stop offset="1" stopColor="#8ba6b1"/></linearGradient></defs>
  <g transform={`translate(${AXIS.join(' ')})`}>
   <rect x="-148" y="20.5" width="380" height="11" rx="4" fill={`url(#${id}pad)`}/><path d="M-118 31 V84 M178 31 V84" stroke="#8ba6b1" strokeWidth="6"/>
   <rect x="-68" y="10" width="42" height="11" rx="5" fill="#fff" stroke="#a9bfc8"/>
   {clear>0&&<ModelBody angle={angle} transform={pose.transform}/>}{clear<1&&<g opacity={1-clear}><DrawnBody id={id} transform={pose.transform}/></g>}
   <path d={arc(end,radius)} fill="none" stroke="#4b6d78" strokeWidth="1.5"/>
   {Array.from({length:19},(_,i)=>i*10).map(value=>{const major=value%30===0,a=at(value,radius),b=at(value,radius-(major?7:4));
    return <g key={value}><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#4b6d78" strokeWidth={major?1.5:.9}/></g>;})}
   {angle>0&&<path d={`${arc(angle,34)} L0 0Z`} fill="#b9582a" fillOpacity=".16"/>}{angle>0&&<path d={arc(angle,34)} fill="none" stroke="#b9582a" strokeWidth="2.5"/>}
  </g>
  {blade(0,115,focus==='fixed')}{blade(angle,95,focus==='moving')}
  <g transform={`translate(${AXIS.join(' ')})`}>
   {[0,30,60,90,120,150,180].map(value=>{const t=at(value,radius+13);return <text key={value} className="study-scale" x={t[0]} y={t[1]+(value%180===0?-6:4)} textAnchor="middle">{value}°</text>;})}
   <circle cx={pose.epicondyle[0]} cy={pose.epicondyle[1]} r="3" fill="#fff" stroke="#235a68" strokeWidth="1.5"/>
   <circle r="10" fill="#eef8fa" fillOpacity=".75" stroke="#276779" strokeWidth="1.2"/><circle r="4.5" fill={focus==='axis'?'#107150':'#fff'} stroke={focus==='axis'?'#fff':'#235a68'} strokeWidth="1.5"/>
  </g>
 </svg>;
}

import {useId} from 'react';
import {BentPicture} from './bent-picture';
import {framed} from './goniometer-rig';
import type {Chain} from './atlas-skin';

/** The shoulder flexion figure. A shaded picture of the skin lies exactly over a picture of the bones of the 3D atlas, so making the
 * skin transparent shows the bones under it. web/model-cekim.ts makes the bones, web/figur-render.py the skin. */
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
 // The same movement as one turn around a fixed point of the drawing, for the picture of the arm.
 const move:XY=[head[0]-HEAD[0],head[1]-HEAD[1]],c=1-Math.cos(rotation*RAD),n=Math.sin(rotation*RAD),chain:Chain=Math.abs(rotation)<.01?[]:[{at:[AXIS[0]+HEAD[0]+(c*move[0]-n*move[1])/(2*c),AXIS[1]+HEAD[1]+(n*move[0]+c*move[1])/(2*c)],deg:rotation}];
 return {head,epicondyle,rotation,chain,transform:`translate(${(head[0]-HEAD[0]).toFixed(2)} ${head[1]-HEAD[1]}) rotate(${rotation.toFixed(2)} ${HEAD[0]} ${HEAD[1]})`};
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

const SHOULDER:XY=[AXIS[0]+HEAD[0],AXIS[1]+HEAD[1]],ELBOW:XY=[AXIS[0]+EPICONDYLE[0],AXIS[1]+EPICONDYLE[1]];
export function ShoulderFlexionFigure({angle,clear=0,focus,showAngle=true}:{angle:number;/** 0 drawing only, 1 model only */clear?:number;focus?:'axis'|'fixed'|'moving';showAngle?:boolean}){
 const id=useId().replace(/[^a-zA-Z0-9]/g,''),pose=armPose(angle),picture=framed('shoulder-flexion',angle,a=>armPose(a).chain,SHOULDER,ELBOW,{soft:13,near:12,far:21}),end=180,radius=78;
 const at=(value:number,r:number):XY=>[Math.cos(value*RAD)*r,-Math.sin(value*RAD)*r];
 const arc=(value:number,r:number)=>`M${r} 0 A${r} ${r} 0 0 0 ${at(value,r).map(n=>n.toFixed(2)).join(' ')}`;
 // Absolute ends, so the drawn arms can be checked against the stated angle.
 const blade=(value:number,length:number,active:boolean)=>{const tip=at(value,length),colour=active?'#b9582a':'#276779';return <>
  <rect transform={`translate(${AXIS.join(' ')}) rotate(${-value})`} x="-8" y="-3.2" width={length+11} height="6.4" rx="3.2" fill={active?'#f6c9a8':'#d8eef3'} fillOpacity=".5" stroke={colour} strokeWidth="1.2"/>
  <line className="study-goniometer-arm" data-active={active} style={{strokeWidth:1.3}} x1={AXIS[0]} y1={AXIS[1]} x2={(AXIS[0]+tip[0]).toFixed(3)} y2={(AXIS[1]+tip[1]).toFixed(3)}/></>;};
 return <div className="figure-stack"><svg viewBox="0 0 360 250" aria-hidden="true">
  <defs><linearGradient id={id+'pad'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9ced6"/><stop offset="1" stopColor="#8ba6b1"/></linearGradient></defs>
  <g transform={`translate(${AXIS.join(' ')})`}>
   <rect x="-148" y="20.5" width="380" height="11" rx="4" fill={`url(#${id}pad)`}/><path d="M-118 31 V84 M178 31 V84" stroke="#8ba6b1" strokeWidth="6"/>
   <rect x="-68" y="10" width="42" height="11" rx="5" fill="#fff" stroke="#a9bfc8"/>
   {clear>0&&<ModelBody angle={angle} transform={pose.transform}/>}
  </g>
 </svg>
 {clear<1&&<BentPicture {...picture} opacity={1-clear}/>}
 <svg viewBox="0 0 360 250" role="img" aria-label={`Omuz fleksiyonu, yandan görünüm${showAngle?`, gösterilen açı ${angle} derece`:''}`}>
  <g transform={`translate(${AXIS.join(' ')})`}>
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
 </svg></div>;
}

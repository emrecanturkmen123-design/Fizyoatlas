import {BERG_ITEMS} from './berg-data';

type Point=readonly [number,number];
/** Angles are degrees from straight down; positive turns towards the right, where the person faces. */
interface Pose {hip:Point;trunk:number;near:Point;far:Point;armNear:Point;armFar:Point}
const GROUND=196,THIGH=42,SHANK=42,TRUNK=58,UPPER=29,FORE=27;
const move=([x,y]:Point,angle:number,length:number):Point=>[x+Math.sin(angle*Math.PI/180)*length,y+Math.cos(angle*Math.PI/180)*length];
const at=(p:Point)=>p.map(n=>n.toFixed(1)).join(' ');
const line=(...points:Point[])=>'M'+points.map(at).join(' L');

function Person({pose,eyesClosed}:{pose:Pose;eyesClosed?:boolean}){
 const shoulder=move(pose.hip,180-pose.trunk,TRUNK),head=move(shoulder,180-pose.trunk*.8,25);
 const leg=([thigh,shank]:Point)=>{const knee=move(pose.hip,thigh,THIGH),ankle=move(knee,shank,SHANK);return line(pose.hip,knee,ankle,[ankle[0]+13,ankle[1]]);};
 const arm=([upper,fore]:Point)=>{const elbow=move(shoulder,upper,UPPER);return line(shoulder,elbow,move(elbow,fore,FORE));};
 return <g className="berg-person">
  <path className="berg-far" d={arm(pose.armFar)}/><path className="berg-far berg-leg" d={leg(pose.far)}/>
  <path className="berg-near berg-leg" d={leg(pose.near)}/><path className="berg-trunk" d={line(pose.hip,shoulder)}/>
  <circle className="berg-head" cx={head[0]} cy={head[1]} r="13"/>
  {eyesClosed&&<path className="berg-eye" d={`M${head[0]+3} ${head[1]-1} q3.5 3 7 0`}/>}
  <path className="berg-near berg-arm" d={arm(pose.armNear)}/>
 </g>;
}
/** Seen from the front, for tasks that turn or bring the feet together. */
function Front({x,gap,turned}:{x:number;gap:number;turned?:boolean}){
 const hip=106,shoulder=52;
 return <g className="berg-person">
  <path className="berg-near berg-leg" d={`M${x-7} ${hip} L${x-gap} 190 M${x+7} ${hip} L${x+gap} 190`}/>
  <path className="berg-near berg-arm" d={turned?`M${x-15} ${shoulder+4} L${x-29} 78 L${x-10} 96 M${x+15} ${shoulder+4} L${x+27} 80 L${x+34} 104`:`M${x-16} ${shoulder+4} L${x-24} 82 L${x-24} 108 M${x+16} ${shoulder+4} L${x+24} 82 L${x+24} 108`}/>
  <path className="berg-trunk berg-chest" d={`M${x} ${hip-2} V${shoulder+8}`}/><circle className="berg-head" cx={x} cy="27" r="13"/>
  {turned&&<path className="berg-near berg-nose" d={`M${x+12} 25 l6 4 l-6 3`}/>}
 </g>;
}
const Chair=({x,arms=true,flip=false}:{x:number;arms?:boolean;flip?:boolean})=><g transform={flip?`translate(${2*x} 0) scale(-1 1)`:undefined}>
 <path className="study-surface" d={`M${x-26} 98 V${GROUND} M${x-26} 154 H${x+24} V${GROUND}${arms?` M${x-26} 130 H${x+14} V154`:''}`}/></g>;
const Foot=({x,y}:{x:number;y:number})=><rect className="berg-foot" x={x} y={y} width="40" height="15" rx="7.5"/>;
/** Footprints seen from above. */
const Feet=({feet}:{feet:Point[]})=><g><rect className="berg-inset" x="232" y="66" width="112" height="62" rx="10"/>{feet.map(([x,y])=><Foot key={`${x} ${y}`} x={x} y={y}/>)}<text x="288" y="145" textAnchor="middle">Üstten ayaklar</text></g>;

const standHip=GROUND-6-THIGH-SHANK,HANG:Point=[4,12];
const standing=(x:number,extra:Partial<Pose>={}):Pose=>({hip:[x,standHip],trunk:0,near:[3,-1],far:[-4,-6],armNear:HANG,armFar:[-6,4],...extra});
const sitting=(x:number,extra:Partial<Pose>={}):Pose=>({hip:[x,146],trunk:0,near:[90,0],far:[84,2],armNear:[38,96],armFar:[30,88],...extra});
/** Halfway between sitting and standing. */
const rising=(x:number,extra:Partial<Pose>={}):Pose=>({hip:[x,128],trunk:34,near:[66,-14],far:[60,-10],armNear:[42,74],armFar:[34,66],...extra});

const SCENES:Record<string,React.ReactNode>={
 'stand-up':<><Chair x={128}/><Person pose={rising(142)}/><path className="study-motion" d="M236 108 V52 M227 63 L236 52 L245 63"/></>,
 stand:<Person pose={standing(172)}/>,
 sit:<><Chair x={156} arms={false}/><Person pose={sitting(164,{armNear:[34,128],armFar:[40,120]})}/></>,
 'sit-down':<><Chair x={128}/><Person pose={rising(154,{hip:[150,117],trunk:20,near:[42,-14],far:[36,-10],armNear:[-8,14],armFar:[-14,8]})}/><path className="study-motion" d="M236 52 V108 M227 97 L236 108 L245 97"/></>,
 transfer:<><Chair x={96}/><Chair x={272} arms={false} flip/><Person pose={rising(112)}/><path className="study-motion" d="M186 56 Q222 34 258 62 M246 61 L258 62 L255 50"/></>,
 'eyes-closed':<Person pose={standing(172)} eyesClosed/>,
 'feet-together':<><Front x={140} gap={6}/><Feet feet={[[268,80],[268,98]]}/></>,
 reach:<><Person pose={standing(116,{hip:[108,standHip+1],trunk:22,near:[8,3],far:[4,0],armNear:[88,90],armFar:[84,88]})}/><path className="study-baseline" d="M182 40 V96"/><path className="study-motion" d="M182 34 H250 M240 26 L250 34 L240 42"/><path className="berg-ruler" d="M182 96 H262 M182 90 V102 M202 92 V100 M222 92 V100 M242 92 V100 M262 90 V102"/></>,
 'pick-up':<><Person pose={standing(150,{hip:[140,124],trunk:76,near:[38,-22],far:[32,-18],armNear:[12,16],armFar:[4,12]})}/><path className="berg-shoe" d="M196 190 q0 -13 10 -13 h7 q4 8 17 8 q7 1 7 5 z"/></>,
 'look-behind':<><Front x={176} gap={13} turned/><path className="study-motion" d="M138 66 A40 13 0 0 0 217 64 M204 64 L217 64 L220 77"/></>,
 turn:<><Front x={176} gap={10}/><path className="study-motion" d="M134 184 A44 13 0 1 0 218 184 M207 188 L218 184 L224 194"/></>,
 step:<><path className="berg-step" d="M196 166 H262 V196 H196 Z"/><Person pose={standing(158,{near:[72,-2],far:[0,-3]})}/></>,
 tandem:<><Person pose={standing(136,{near:[7,8],far:[-6,-8],armNear:[22,34],armFar:[-20,-10]})}/><Feet feet={[[248,90],[289,90]]}/></>,
 'one-leg':<Person pose={standing(172,{near:[58,-6],far:[0,0],armNear:[30,40],armFar:[-26,-14]})}/>,
};
export const hasBergFigure=(id:string)=>id in SCENES;

export function BergFigure({id}:{id:string}){
 const item=BERG_ITEMS.find(x=>x.id===id)!;
 return <svg viewBox="0 0 360 220" role="img" aria-label={`${item.name}. ${item.task}`}>
  <path className="study-surface" d={`M36 ${GROUND+4} H324`}/>{SCENES[id]}
  {item.mark&&<text className="berg-mark" x="344" y="30" textAnchor="end">{item.mark}</text>}
 </svg>;
}

/** The stick person shared by the balance scale, functional tests and case exercises. */
export type Point=readonly [number,number];
/** Angles are degrees from straight down; positive turns towards the right, where the person faces. */
export interface Pose {hip:Point;trunk:number;near:Point;far:Point;armNear:Point;armFar:Point;
 /** Turn of the foot from level, toes down; for heel raises and feet off the floor. */
 footNear?:number;footFar?:number}
export const GROUND=196,THIGH=42,SHANK=42;
const TRUNK=58,UPPER=29,FORE=27;
export const move=([x,y]:Point,angle:number,length:number):Point=>[x+Math.sin(angle*Math.PI/180)*length,y+Math.cos(angle*Math.PI/180)*length];
const at=(p:Point)=>p.map(n=>n.toFixed(1)).join(' ');
export const line=(...points:Point[])=>'M'+points.map(at).join(' L');

export const shoulderOf=(pose:Pose)=>move(pose.hip,180-pose.trunk,TRUNK);
export const elbowOf=(pose:Pose,[upper]:Point)=>move(shoulderOf(pose),upper,UPPER);
export const handOf=(pose:Pose,arm:Point)=>move(elbowOf(pose,arm),arm[1],FORE);

export function Person({pose,eyesClosed}:{pose:Pose;eyesClosed?:boolean}){
 const shoulder=shoulderOf(pose),head=move(shoulder,180-pose.trunk*.8,25);
 const leg=([thigh,shank]:Point,foot=0)=>{const knee=move(pose.hip,thigh,THIGH),ankle=move(knee,shank,SHANK);return line(pose.hip,knee,ankle,move(ankle,90-foot,13));};
 const arm=(angles:Point)=>line(shoulder,elbowOf(pose,angles),handOf(pose,angles));
 return <g className="berg-person">
  <path className="berg-far" d={arm(pose.armFar)}/><path className="berg-far berg-leg" d={leg(pose.far,pose.footFar)}/>
  <path className="berg-near berg-leg" d={leg(pose.near,pose.footNear)}/><path className="berg-trunk" d={line(pose.hip,shoulder)}/>
  <circle className="berg-head" cx={head[0]} cy={head[1]} r="13"/>
  {eyesClosed&&<path className="berg-eye" d={`M${head[0]+3} ${head[1]-1} q3.5 3 7 0`}/>}
  <path className="berg-near berg-arm" d={arm(pose.armNear)}/>
 </g>;
}
export const Chair=({x,arms=true,flip=false}:{x:number;arms?:boolean;flip?:boolean})=><g transform={flip?`translate(${2*x} 0) scale(-1 1)`:undefined}>
 <path className="study-surface" d={`M${x-26} 98 V${GROUND} M${x-26} 154 H${x+24} V${GROUND}${arms?` M${x-26} 130 H${x+14} V154`:''}`}/></g>;

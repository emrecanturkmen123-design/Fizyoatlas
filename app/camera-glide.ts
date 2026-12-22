import * as T from 'three';
export interface CameraPose {position:T.Vector3;target:T.Vector3;x:number;y:number}
/** Speed of the approach: a sheet follows the finger closely, a requested view takes about a third of a second. */
export const SHEET_GLIDE=22,VIEW_GLIDE=12;
/** Share of the way covered in a frame. A requested view also starts softly instead of leaving at full speed. */
export function glideShare(rate:number,age:number,dt:number){return 1-Math.exp(-rate*dt*(rate===VIEW_GLIDE?Math.min(1,(age+dt)/.15):1));}
const turn=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle));
/** Moves `at` toward `goal` by the share `t`. The camera travels around the target, so going from the
 *  front to the back never passes through the body. */
export function stepCamera(at:CameraPose,goal:CameraPose,t:number){
 const from=new T.Spherical().setFromVector3(at.position.clone().sub(at.target)),to=new T.Spherical().setFromVector3(goal.position.clone().sub(goal.target));
 at.target.lerp(goal.target,t);
 from.radius*=(to.radius/from.radius)**t;from.phi+=(to.phi-from.phi)*t;from.theta+=turn(to.theta-from.theta)*t;
 at.position.setFromSpherical(from).add(at.target);
 at.x+=(goal.x-at.x)*t;at.y+=(goal.y-at.y)*t;
}
export function cameraArrived(at:CameraPose,goal:CameraPose){
 return at.position.distanceTo(goal.position)<goal.position.distanceTo(goal.target)*.001&&Math.abs(at.x-goal.x)+Math.abs(at.y-goal.y)<.3;
}

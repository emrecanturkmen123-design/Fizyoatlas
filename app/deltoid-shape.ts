/** Shape of one deltoid head while the arm is raised.
 *
 * Turning the tissue about the joint inside a short band folds it like a step as soon as the fibres shorten.
 * Here the head follows a smooth curve from its origin to the humerus instead: the curve keeps the direction of the
 * fibres at both ends, and the belly thickens as the curve gets shorter. The origin stays rigid with its bone and
 * everything below the shoulder cap stays rigid with the humerus. A teaching shape, not a tissue simulation.
 */
import * as T from 'three';

export interface DeltoidShape{along:Float32Array;control:T.Vector3[];length:number}
/** How far the fibres have already turned with the arm where they leave the origin. */
const LEAD=.3;
/** Thickening per shortening; .5 would keep the volume of a straight belly, the ends here do not thicken. */
const BULGE=.8;
const bernstein=(u:number)=>{const v=1-u;return [v*v*v,3*v*v*u,3*v*u*u,u*u*u];};
const curveLength=(c:T.Vector3[])=>{let sum=0;const a=c[0].clone(),b=new T.Vector3();for(let i=1;i<=16;i++){const w=bernstein(i/16);b.set(0,0,0);c.forEach((p,k)=>b.addScaledVector(p,w[k]));sum+=b.distanceTo(a);a.copy(b);}return sum;};

/** `origin`: points of the head on its origin bone. `rigidBelow`: height under which the head moves with the humerus. */
export function deltoidShape(rest:Float32Array,origin:T.Vector3[],rigidBelow:number):DeltoidShape{
 const n=rest.length/3,along=new Float32Array(n),p=new T.Vector3();
 for(let i=0;i<n;i++){
  p.fromArray(rest,i*3);let near=Infinity;for(const o of origin)near=Math.min(near,o.distanceToSquared(p));
  const above=Math.max(0,p.y-rigidBelow),from=Math.max(0,Math.sqrt(near)-.002);along[i]=above===0?1:from/(from+above);
 }
 // Least-squares cubic through the head: its centre line at rest.
 const m=Array.from({length:4},()=>[0,0,0,0,0,0,0]);
 for(let i=0;i<n;i++){const w=bernstein(along[i]);for(let r=0;r<4;r++){for(let c=0;c<4;c++)m[r][c]+=w[r]*w[c];for(let k=0;k<3;k++)m[r][4+k]+=w[r]*rest[i*3+k];}}
 for(let r=0;r<4;r++)m[r][r]+=1e-6*n;
 for(let c=0;c<4;c++){let best=c;for(let r=c+1;r<4;r++)if(Math.abs(m[r][c])>Math.abs(m[best][c]))best=r;[m[c],m[best]]=[m[best],m[c]];for(let r=0;r<4;r++)if(r!==c){const f=m[r][c]/m[c][c];for(let k=c;k<7;k++)m[r][k]-=f*m[c][k];}}
 const control=m.map((row,r)=>new T.Vector3(row[4]/row[r],row[5]/row[r],row[6]/row[r]));
 return {along,control,length:curveLength(control)};
}

/** Returns the mapping of a rest point for one pose. */
export function poseDeltoid(shape:DeltoidShape,origin:T.Matrix4,humerus:T.Matrix4){
 const {control,along}=shape,from=new T.Quaternion().setFromRotationMatrix(origin),to=new T.Quaternion().setFromRotationMatrix(humerus);
 const start=control[0].clone().applyMatrix4(origin),end=control[3].clone().applyMatrix4(humerus),scale=start.distanceTo(end)/control[0].distanceTo(control[3]);
 const lead=from.clone().slerp(to,LEAD),posed=[start,start.clone().add(control[1].clone().sub(control[0]).applyQuaternion(lead).multiplyScalar(scale)),end.clone().add(control[2].clone().sub(control[3]).applyQuaternion(to).multiplyScalar(scale)),end];
 const swell=T.MathUtils.clamp((shape.length/curveLength(posed))**BULGE,.85,1.7)-1,turn=new T.Quaternion(),rest=new T.Vector3(),centre=new T.Vector3();
 return (p:T.Vector3,i:number)=>{
  const u=along[i];if(u===0)return p.applyMatrix4(origin);if(u===1)return p.applyMatrix4(humerus);
  const w=bernstein(u);rest.set(0,0,0);centre.set(0,0,0);for(let k=0;k<4;k++){rest.addScaledVector(control[k],w[k]);centre.addScaledVector(posed[k],w[k]);}
  return p.sub(rest).multiplyScalar(1+swell*T.MathUtils.smoothstep(u,0,.3)*(1-T.MathUtils.smoothstep(u,.75,1))).applyQuaternion(turn.copy(from).slerp(to,T.MathUtils.smoothstep(u,0,1))).add(centre);
 };
}

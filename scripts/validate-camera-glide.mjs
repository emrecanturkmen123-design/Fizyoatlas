import assert from 'node:assert/strict';import * as T from 'three';
import {cameraArrived,glideShare,SHEET_GLIDE,stepCamera,VIEW_GLIDE} from '../app/camera-glide.ts';
const pose=(direction,distance=3,target=[0,.85,0],x=0,y=0)=>{const t=new T.Vector3(...target);return {position:t.clone().addScaledVector(new T.Vector3(...direction).normalize(),distance),target:t,x,y};};
const front=[0,.02,1],back=[0,.02,-1],side=[1,.02,0],other=[-1,.1,.12];
const run=(at,goal,rate,dt)=>{let seconds=0,closest=Infinity;while(!cameraArrived(at,goal)){stepCamera(at,goal,glideShare(rate,seconds,dt));seconds+=dt;closest=Math.min(closest,at.position.distanceTo(at.target));assert(at.position.toArray().every(Number.isFinite));assert(seconds<2,'the glide ends');}return {seconds,closest};};
for(const [a,b] of [[front,back],[back,front],[side,other],[front,side]])for(const dt of [1/120,1/60,.05]){
 const {seconds,closest}=run(pose(a),pose(b),VIEW_GLIDE,dt);
 assert(closest>2.99,'the camera goes around the body, not through it');assert(seconds<.8,'short glide');
}
// Turning takes the short way: from +170° to -170° passes behind, not in front.
const angled=deg=>[Math.sin(deg*Math.PI/180),0,Math.cos(deg*Math.PI/180)],short=pose(angled(170));stepCamera(short,pose(angled(-170)),.5);assert(short.position.z<-2.9);
// Zooming to a small structure moves the target, the distance and the screen offset together.
const close=pose(side,.3,[.2,1.4,0],40,-25),at=pose(front);run(at,close,VIEW_GLIDE,1/60);assert(at.position.distanceTo(close.position)<.001&&at.target.distanceTo(close.target)<.01);
const jump=pose(front);stepCamera(jump,close,1);assert(jump.position.distanceTo(close.position)<1e-9,'reduced motion arrives at once');
assert(SHEET_GLIDE>VIEW_GLIDE);
console.log('PASS: requested views glide around the body, take the short way, arrive exactly and stay brief.');

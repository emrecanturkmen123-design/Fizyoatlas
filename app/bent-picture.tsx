import {useLayoutEffect,useRef} from 'react';
import {bendSkin,type Chain,type XY} from './atlas-skin';

/** Shaded pictures of the 3D atlas that bend with a joint. A picture is laid on a grid; every grid point goes where bendSkin sends it, so the
 * picture stays on the same bones and landmarks as the traced outline. web/figur-render.py makes the pictures. */
export interface Sheet {src:string;/** Part of the drawing the picture covers: left, top, width, height. */box:readonly number[]}
/** A chain of joints, or any other way from a place of the picture to a place of the drawing; `joint` is where a limb that goes this way hangs on the body. */
export type Way=Chain|(((p:XY)=>XY)&{joint?:XY});
interface Loaded {image:HTMLImageElement;/** Grid cells with something in them, row by row. */full:Uint8Array;across:number;down:number}
const STEP=3,PX=3;
const ready=new Map<string,Loaded>(),tasks=new Map<string,Promise<Loaded>>();
function load({src,box}:Sheet){
 let task=tasks.get(src);
 if(!task){task=new Promise<Loaded>((done,fail)=>{const image=new Image();image.onerror=()=>fail(Error(src));image.onload=()=>{
   const across=Math.ceil(box[2]/STEP),down=Math.ceil(box[3]/STEP),small=document.createElement('canvas'),k=2;small.width=across*k;small.height=down*k;const c=small.getContext('2d',{willReadFrequently:true})!;c.drawImage(image,0,0,box[2]/STEP*k,box[3]/STEP*k);
   const a=c.getImageData(0,0,across*k,down*k).data,full=new Uint8Array(across*down);for(let i=3;i<a.length;i+=4)if(a[i]>2){const n=(i-3)/4,x=Math.floor(n%(across*k)/k),y=Math.floor(n/(across*k)/k);for(let v=Math.max(0,y-1);v<=Math.min(down-1,y+1);v++)for(let u=Math.max(0,x-1);u<=Math.min(across-1,x+1);u++)full[v*across+u]=1;}
   const loaded={image,full,across,down};ready.set(src,loaded);done(loaded);};image.src=src;});
  tasks.set(src,task);task.catch(()=>tasks.delete(src));}
 return task;
}
/** a, b, c, d, e, f of the flat map that takes p, p+(w,0) and p+(0,h) to q, r and s. */
const flat=(p:XY,w:number,h:number,q:XY,r:XY,s:XY)=>{const a=(r[0]-q[0])/w,b=(r[1]-q[1])/w,c=(s[0]-q[0])/h,d=(s[1]-q[1])/h;return [a,b,c,d,q[0]-a*p[0]-c*p[1],q[1]-b*p[0]-d*p[1]] as const;};
function bend(c:CanvasRenderingContext2D,{box}:Sheet,{image,full,across,down}:Loaded,way:Way,shift:number){
 const [left,top,w,h]=box,point=(i:number,j:number):XY=>[left+i*STEP,top+j*STEP],moved:XY[]=[];
 for(let j=0;j<=down;j++)for(let i=0;i<=across;i++)moved.push(typeof way==='function'?way(point(i,j)):bendSkin(way,point(i,j)));
 const at=(i:number,j:number)=>moved[j*(across+1)+i],piece=(m:readonly number[],path:readonly XY[])=>{c.save();c.setTransform(m[0]*PX,m[1]*PX,m[2]*PX,m[3]*PX,m[4]*PX,(m[5]-shift)*PX);c.beginPath();path.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.clip();c.drawImage(image,left,top,w,h);c.restore();};
 const o=.16,same=(m:readonly number[],p:XY,q:XY)=>Math.abs(m[0]*p[0]+m[2]*p[1]+m[4]-q[0])<.02&&Math.abs(m[1]*p[0]+m[3]*p[1]+m[5]-q[1])<.02,done=new Uint8Array(full.length);
 for(let j=0;j<down;j++)for(let i=0;i<across;i++){const n=j*across+i;if(!full[n]||done[n])continue;
  const m=flat(point(i,j),STEP,STEP,at(i,j),at(i+1,j),at(i,j+1)),fits=(u:number,v:number)=>!done[v*across+u]&&[[u,v],[u+1,v],[u,v+1],[u+1,v+1]].every(([x,y])=>same(m,point(x,y),at(x,y)));
  if(fits(i,j)){ // The largest stiff block from here is one piece.
   let u=i+1,v=j+1;while(u<across&&fits(u,j))u++;row:while(v<down){for(let x=i;x<u;x++)if(!fits(x,v))break row;v++;}
   for(let y=j;y<v;y++)done.fill(1,y*across+i,y*across+u);const [x0,y0]=point(i,j),[x1,y1]=point(u,v);piece(m,[[x0-o,y0-o],[x1+o,y0-o],[x1+o,y1+o],[x0-o,y1+o]]);continue;}
  done[n]=1;const [x0,y0]=point(i,j),[x1,y1]=point(i+1,j+1),far=at(i+1,j+1),l=at(i,j+1),r=at(i+1,j);
  piece(m,[[x0-o,y0-o],[x1+2.5*o,y0-o],[x0-o,y1+2.5*o]]);piece(flat([x1,y1],-STEP,-STEP,far,l,r),[[x1+o,y1+o],[x0-2.5*o,y1+o],[x1+o,y0-2.5*o]]);}
}
let spare:HTMLCanvasElement|undefined,filled:HTMLCanvasElement|undefined;
/** How far from its joint a limb may fade into the body. */
const FADE=48;
function paint(canvas:HTMLCanvasElement,sheets:readonly Sheet[],chains:readonly Way[],shift:number){
 const W=canvas.width,H=canvas.height,c=canvas.getContext('2d')!,layer=spare??=document.createElement('canvas');c.clearRect(0,0,W,H);
 sheets.forEach((sheet,i)=>{const loaded=ready.get(sheet.src);if(!loaded)return;
  if(!i){bend(c,sheet,loaded,chains[i],shift);return;}
  // An arm or a leg throws a soft shadow on the body it lies on.
  layer.width=W;layer.height=H;const k=layer.getContext('2d')!;bend(k,sheet,loaded,chains[i],shift);
  c.save();c.globalCompositeOperation='source-atop';c.shadowColor='rgba(95,51,35,.42)';c.shadowBlur=3.2*PX;c.shadowOffsetX=1.2*PX;c.shadowOffsetY=2*PX;c.drawImage(layer,0,0);c.restore();
  // At its joint a limb fades into the body. Where it has left the body there is nothing to fade into: there its skin is full.
  const way=chains[i],joint=typeof way==='function'?way.joint:way.find(j=>j.soft&&j.deg)?.at;
  if(joint){const full=filled??=document.createElement('canvas');full.width=W;full.height=H;const f=full.getContext('2d')!;f.beginPath();f.arc(joint[0]*PX,(joint[1]-shift)*PX,FADE*PX,0,7);f.clip();
   f.drawImage(layer,0,0);for(let n=0;n<3;n++)f.drawImage(full,0,0);f.globalCompositeOperation='destination-out';f.drawImage(canvas,0,0);c.drawImage(layer,0,0);c.drawImage(full,0,0);}
  else c.drawImage(layer,0,0);});
}
/** The skin layers of a scene, from back to front, each bent by its own chain. */
export function BentPicture({sheets,chains,shift=0,opacity=1,size=[360,250],soon}:{sheets:readonly Sheet[];chains:readonly Way[];/** Pictures of the other angles, fetched once these are drawn. */soon?:readonly Sheet[];/** Width and height of the drawing. */size?:readonly [number,number];/** Drawn this much higher. */shift?:number;opacity?:number}){
 const ref=useRef<HTMLCanvasElement>(null);
 useLayoutEffect(()=>{const canvas=ref.current;if(!canvas)return;let on=true;const draw=()=>{if(on)paint(canvas,sheets,chains,shift);},missing=sheets.filter(s=>!ready.has(s.src));if(missing.length<sheets.length||!missing.length)draw();
  Promise.all(missing.map(load)).then(()=>{if(missing.length)draw();if(on)soon?.forEach(s=>{if(!ready.has(s.src))load(s).catch(()=>{});});},()=>{});return()=>{on=false;};});
 return <canvas ref={ref} className="figure-canvas" data-pictures={sheets.map(s=>s.src).join(' ')} width={size[0]*PX} height={size[1]*PX} style={opacity<1?{opacity}:undefined} aria-hidden="true"/>;
}

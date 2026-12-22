/** Development only: the atlas scene alone, for pictures and frame times with a fixed camera. Not part of the production build.
 * /vitrin-cekim.html shows the showcase surfaces and /vitrin-cekim.html?vitrin=0 the plain atlas. In the console:
 * `await shoot('yeni',[['pc',900,900,1.5]],['on','arka','omuz'])` sends JPEGs to a local receiver on port 3079,
 * `await frames(40)` measures the time of one drawing, finished on the GPU. */
import {createRoot} from 'react-dom/client';
import type * as Three from 'three';
import AnatomyScene from '../app/scene';
import {DEFAULT_VISIBLE,type Atlas,type SceneState} from '../app/anatomy';

type View={T:typeof Three;scene:Three.Scene;camera:Three.PerspectiveCamera;renderer:Three.WebGLRenderer;redraw:()=>void;ready:()=>boolean};
const started=performance.now(),atlas:Atlas=await fetch('/models/atlas.json').then(r=>r.json());
const state:SceneState={explode:0,visible:DEFAULT_VISIBLE,selected:[],isolate:false,view:'front',rotate:false,reset:0};
createRoot(document.getElementById('root')!).render(<AnatomyScene embedded atlas={atlas} state={state} onSelect={id=>Object.assign(window,{picked:id})} onProgress={()=>{}} onError={e=>console.warn(e)}/>);

/** Centre, height of the frame (m) and side the camera stands on. */
const FRAMES:Record<string,[number[],number,number[]]>={on:[[0,1.2,0],.86,[0,.02,1]],arka:[[0,1.2,0],.86,[0,.02,-1]],omuz:[[.13,1.33,0],.36,[.45,.1,1]],sirt:[[.11,1.33,-.05],.36,[.35,.12,-1]],karin:[[.02,1.05,.05],.34,[.25,.03,1]],bel:[[.06,1.05,-.03],.34,[.5,.03,-1]],yan:[[.1,1.2,0],.42,[1,.05,.15]],tum:[[0,.86,0],1.9,[0,.02,1]]};
const view=()=>(window as unknown as {atlasView:View}).atlasView;
async function ready(){while(!(window as {atlasView?:View}).atlasView?.ready())await new Promise(r=>setTimeout(r,50));const t=Math.round(performance.now()-started);await new Promise(r=>setTimeout(r,500));return t;}
function aim(name:string,W:number,H:number){const {T,camera}=view(),[at,height,side]=FRAMES[name],c=camera.clone();c.clearViewOffset();c.aspect=W/H;c.updateProjectionMatrix();const span=Math.max(height,height*.86*H/W),target=new T.Vector3(...at);c.position.copy(target).addScaledVector(new T.Vector3(...side).normalize(),span/2/Math.tan(c.fov*Math.PI/360));c.lookAt(target);c.updateMatrixWorld();return c;}
function sized<R>(W:number,H:number,ratio:number,run:()=>R){const {T,renderer,redraw}=view(),size=renderer.getSize(new T.Vector2()),before=renderer.getPixelRatio();renderer.setPixelRatio(ratio);renderer.setSize(W,H,false);const result=run();renderer.setPixelRatio(before);renderer.setSize(size.x,size.y);redraw();return result;}
async function shoot(tag:string,sizes:[string,number,number,number][],names:string[]){
 await ready();
 for(const [size,W,H,ratio] of sizes)for(const name of names){const {scene,renderer}=view(),blob=await sized(W,H,ratio,()=>{renderer.render(scene,aim(name,W,H));return new Promise<Blob>(r=>renderer.domElement.toBlob(b=>r(b!),'image/jpeg',.92));});await fetch(`http://127.0.0.1:3079/?n=${size}-${name}-${tag}.jpg`,{method:'POST',body:new Blob([blob],{type:'text/plain'})});}
 return 'ok';
}
async function frames(count:number,name='tum',W=375,H=812,ratio=1.5){
 const load=await ready(),{scene,renderer}=view(),gl=renderer.getContext(),pixel=new Uint8Array(4),times:number[]=[];
 sized(W,H,ratio,()=>{const c=aim(name,W,H);for(let i=0;i<count+5;i++){const t=performance.now();renderer.render(scene,c);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);if(i>4)times.push(performance.now()-t);}});
 times.sort((a,b)=>a-b);return {load,median:+times[times.length>>1].toFixed(2),p90:+times[Math.floor(times.length*.9)].toFixed(2),triangles:renderer.info.render.triangles,calls:renderer.info.render.calls};
}
Object.assign(window,{shoot,frames,readyScene:ready});

/** Development only: the atlas scene alone, for pictures and frame times with a fixed camera. Not part of the production build.
 * /vitrin-cekim.html shows the showcase surfaces and /vitrin-cekim.html?vitrin=0 the plain atlas. In the console:
 * `?bag=1` adds the connective tissue and `?durum={...}` any other scene state, such as a movement.
 * `await shoot('yeni',[['pc',900,900,1.5]],['on','arka','omuz'])` sends JPEGs to a local receiver on port 3079,
 * `await frames(40)` measures the time of one drawing, finished on the GPU. */
import {createRoot} from 'react-dom/client';
import type * as Three from 'three';
import AnatomyScene from '../app/scene';
import {DEFAULT_VISIBLE,type Atlas,type SceneState} from '../app/anatomy';

type View={T:typeof Three;scene:Three.Scene;camera:Three.PerspectiveCamera;renderer:Three.WebGLRenderer;redraw:()=>void;ready:()=>boolean};
const started=performance.now(),atlas:Atlas=await fetch('/models/atlas.json').then(r=>r.json());
const query=new URLSearchParams(location.search),state:SceneState={explode:0,visible:query.has('bag')?[...DEFAULT_VISIBLE,'connective']:DEFAULT_VISIBLE,selected:[],isolate:false,view:'front',rotate:false,reset:0,...JSON.parse(query.get('durum')??'{}')};
createRoot(document.getElementById('root')!).render(<AnatomyScene embedded atlas={atlas} state={state} onSelect={id=>Object.assign(window,{picked:id})} onProgress={()=>{}} onError={e=>console.warn(e)}/>);

/** Centre, height of the frame (m) and side the camera stands on. */
const FRAMES:Record<string,[number[],number,number[]]>={belgenis:[[.245,.855,.035],.16,[.25,-.1,1]],bense:[[0,1.5,-.03],.17,[.15,.05,-1]],bboyunyan:[[.02,1.47,.01],.22,[1,.05,.45]],bpsoas:[[.04,1.02,0],.27,[.25,.05,1]],byanak:[[.03,1.54,.045],.085,[1,.05,.45]],byanakon:[[.0,1.54,.05],.11,[.25,0,1]],bavuc:[[.26,.82,.035],.09,[.25,-.1,1]],belsirt:[[.26,.82,.035],.09,[-.2,-.1,-1]],bayaksirt:[[.11,.05,.03],.16,[.35,1,.5]],bpelvistaban:[[0,.87,-.03],.11,[.1,1,-.15]],bpelvisalt:[[0,.87,-.03],.11,[.1,-1,-.15]],bomuz:[[.145,1.4,-.02],.13,[.35,.12,1]],bomuzust:[[.13,1.41,-.02],.15,[.4,.9,.8]],bomuzyan:[[.145,1.4,-.02],.14,[1,.15,.25]],bayakic:[[.06,.055,0],.17,[-1,.15,.15]],bayakdis:[[.095,.08,-.02],.13,[1,.1,.5]],bayakarka:[[.08,.07,-.03],.13,[.1,.1,-1]],btaban:[[.1,.02,.01],.24,[0,-1,.05]],bdirsekic:[[.21,1.12,-.03],.14,[-1,.05,.5]],bdirsekdis:[[.21,1.12,-.03],.14,[1,.1,.4]],bdirsekarka:[[.205,1.14,-.05],.2,[.1,.05,-1]],bpelvis:[[0,.92,0],.3,[0,.1,1]],bpelvisarka:[[0,.92,-.04],.3,[0,.05,-1]],bkalca:[[.1,.89,0],.18,[.35,.05,1]],bbel:[[0,1.08,-.03],.22,[1,.05,-.25]],bbelon:[[0,1.08,0],.24,[.35,.05,1]],bbelarka:[[0,1.08,-.05],.22,[.35,.05,-1]],bboyun:[[0,1.49,-.03],.2,[1,.05,-.15]],burunyan:[[0,1.572,.075],.11,[1,.03,.02]],buruncapraz:[[0,1.572,.08],.11,[.75,.08,1]],on:[[0,1.2,0],.86,[0,.02,1]],arka:[[0,1.2,0],.86,[0,.02,-1]],omuz:[[.13,1.33,0],.36,[.45,.1,1]],sirt:[[.11,1.33,-.05],.36,[.35,.12,-1]],karin:[[.02,1.05,.05],.34,[.25,.03,1]],bel:[[.06,1.05,-.03],.34,[.5,.03,-1]],gogus:[[.06,1.17,.1],.2,[.3,0,1]],kasik:[[.05,.93,.08],.2,[.3,.1,1]],yan:[[.1,1.2,0],.42,[1,.05,.15]],onkol:[[.22,1.0,0],.5,[.35,.05,1]],onkolarka:[[.22,1.0,0],.5,[.4,.05,-1]],el:[[.26,.83,.03],.2,[.3,.1,1]],elarka:[[.26,.83,.03],.2,[.5,.1,-1]],uyluk:[[.09,.72,0],.56,[.25,.02,1]],uylukarka:[[.09,.72,0],.56,[.3,.02,-1]],kalca:[[.08,.92,-.02],.4,[.9,.05,-.6]],baldir:[[.1,.27,0],.56,[.3,.02,1]],baldirarka:[[.1,.27,0],.56,[.25,.02,-1]],ayak:[[.1,.05,.03],.26,[.8,.55,1]],boyun:[[.03,1.47,0],.28,[.5,.05,1]],boyunarka:[[.03,1.47,0],.28,[.4,.1,-1]],yuz:[[0,1.59,.02],.26,[0,.02,1]],yuzcapraz:[[.015,1.575,.03],.24,[.75,.05,1]],yuzyan:[[.02,1.585,-.01],.27,[1,.03,.05]],yuzarka:[[0,1.6,-.03],.25,[.35,.1,-1]],agiz:[[0,1.55,.06],.11,[.2,0,1]],goz:[[.028,1.6,.07],.09,[.15,.05,1]],cene:[[.045,1.555,.02],.13,[1,0,.45]],ayakust:[[.115,.035,.06],.15,[.25,1,.5]],tumarka:[[0,.86,0],1.9,[0,.02,-1]],tumyan:[[0,.86,0],1.9,[1,.02,0]],tum:[[0,.86,0],1.9,[0,.02,1]],
 'h-omuz':[[.2,1.35,0],.62,[.25,.05,1]],'h-dirsek':[[.2,1.12,.06],.56,[.8,.05,1]],'h-diz':[[.09,.48,-.08],.8,[1,.05,.25]],'h-ayak':[[.1,.2,0],.5,[1,.1,.1]],'h-el':[[.25,.85,.03],.24,[.3,.1,1]],'h-yuru':[[0,.55,0],1.25,[1,.05,.35]]};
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
/** Every surface on its own, seen on its flat side from outside the body, with its name: to check the direction of the fibres. */
async function sheet(tag:string,from:number,to:number,columns=6,size=260){
 const {T,renderer}=view(),{loadVitrin,vitrinFiles,fibreMaterial}=await import('../app/vitrin'),all:[string,Three.BufferGeometry][]=[];
 for(const f of vitrinFiles){const {parts}=await loadVitrin(atlas,f,new AbortController().signal);f.parts.forEach(p=>{const i=atlas.parts.findIndex(a=>a.id===p.left[0]);all.push([atlas.parts[i].name,parts.get(i)!]);});}
 const list=all.slice(from,to),canvas=document.createElement('canvas'),rows=Math.ceil(list.length/columns);canvas.width=columns*size;canvas.height=rows*size;const g=canvas.getContext('2d')!;g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);g.font='11px sans-serif';
 list.forEach(([name,geometry],k)=>{
  const a=geometry.getAttribute('position'),scene=new T.Scene(),centre=geometry.boundingSphere!.center,radius=geometry.boundingSphere!.radius,normal=geometry.getAttribute('normal'),away=new T.Vector3(centre.x*(Math.abs(centre.x)>.02?1:0),0,centre.z+.02).normalize();let best=away,most=-1;
  for(let t=0;t<16;t++){const d=new T.Vector3(Math.cos(t/8*Math.PI),0,Math.sin(t/8*Math.PI));let sum=0;for(let i=0;i<a.count;i+=3)sum+=Math.max(0,normal.getX(i)*d.x+normal.getZ(i)*d.z);sum*=1+.6*d.dot(away);if(sum>most){most=sum;best=d;}}
  scene.background=new T.Color('#fff');scene.add(new T.HemisphereLight('#fff','#999',2.2));const light=new T.DirectionalLight('#fff',1.6);light.position.copy(best).add(new T.Vector3(.5,.8,0));scene.add(light,new T.Mesh(geometry,fibreMaterial(new T.MeshStandardMaterial({color:0xaf5550,roughness:.7,side:T.DoubleSide}),geometry)));
  const camera=new T.OrthographicCamera(-radius,radius,radius,-radius,.001,2);camera.position.copy(centre).addScaledVector(best,1);camera.lookAt(centre);
  sized(size,size,1,()=>{renderer.render(scene,camera);g.drawImage(renderer.domElement,k%columns*size,Math.floor(k/columns)*size);});g.fillStyle='#000';g.fillText(name.slice(0,42),k%columns*size+4,Math.floor(k/columns)*size+size-5);
 });
 const blob=await new Promise<Blob>(r=>canvas.toBlob(b=>r(b!),'image/jpeg',.9));await fetch(`http://127.0.0.1:3079/?n=liste-${tag}.jpg`,{method:'POST',body:new Blob([blob],{type:'text/plain'})});return all.length;
}
Object.assign(window,{shoot,sheet,frames,readyScene:ready});

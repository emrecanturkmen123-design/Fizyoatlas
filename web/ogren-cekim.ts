/** Development only: takes the six Öğren card pictures (public/learn/*.webp, 360×260, transparent) from the
 * published atlas. Open /ogren-cekim.html on the dev server; `window.pictures` holds them as WebP data URLs.
 * Not part of the production build. */
import * as T from 'three';
import type {Atlas,Part} from '../app/anatomy';
import {decodeModelResponse} from '../app/model-download';
import {CLINICAL_STRUCTURES} from '../app/clinical-structures';
import {connectiveSelection} from '../app/connective-study';

/** File name, centre of the frame, height of the frame (m), turn of the camera (radians). */
const FRAMES:[string,[number,number,number],number,number][]=[
 ['knee',[.0911,.4462,-.0191],.3,0],['shoulder',[.1904,1.3931,-.0244],.42,0],['elbow',[.1904,1.1135,-.0244],.36,0],
 ['hand',[.2495,.8289,-.0056],.34,0],['hip',[0,.8797,-.0191],.45,0],['ankle',[.0699,.07,.0272],.3,-.6]];
const COLOURS={muscular:'#a9544a',skeletal:'#e9e2d0',connective:'#efe9dc'} as Record<string,string>;

const atlas:Atlas=await fetch('/models/atlas.json').then(r=>r.json());
const tendons=new Set(CLINICAL_STRUCTURES.flatMap(s=>(['right','left'] as const).flatMap(side=>{try{return connectiveSelection(atlas,s.key,side).structures;}catch{return [];}})));
const parts=atlas.parts.filter(p=>p.system==='muscular'||p.system==='skeletal'&&!/gingiva/i.test(p.name)||p.system==='connective'&&tendons.has(p.id));
const buffers=new Map(await Promise.all([...new Set(parts.map(p=>p.chunk))].map(async i=>{const c=atlas.chunks[i];return [i,await decodeModelResponse(await fetch(c.gzip??c.url),c.bytes,!!c.gzip)] as const;})));
const read=(p:Part)=>{const b=buffers.get(p.chunk)!;return {position:new Float32Array(b,p.positions,p.vertexCount*3),normal:Float32Array.from(new Int16Array(b,p.normals,p.vertexCount*3),v=>v/32767),index:new Uint32Array(b,p.indices,p.indexCount)};};

// Soft shade in the gaps between structures, from a 6 mm grid of muscle and bone.
const CELL=.006,NX=260,NY=340,NZ=160,grid=new Uint8Array(NX*NY*NZ),cell=(x:number,y:number,z:number)=>{const i=Math.round(x)+NX/2,j=Math.round(y)+10,k=Math.round(z)+NZ/2;return i<0||j<0||k<0||i>=NX||j>=NY||k>=NZ?-1:(i*NY+j)*NZ+k;};
for(const p of parts)if(p.system!=='connective'){const a=read(p).position;for(let i=0;i<a.length;i+=3){const c=cell(a[i]/CELL,a[i+1]/CELL,a[i+2]/CELL);if(c>=0)grid[c]=1;}}
const rays=Array.from({length:40},(_,i)=>{const y=1-2*(i+.5)/40,r=Math.sqrt(1-y*y),a=i*2.39996;return [Math.cos(a)*r,y,Math.sin(a)*r];});
function openness({position:p,normal:n,index}:ReturnType<typeof read>){
 let open=new Float32Array(p.length/3);
 for(let i=0;i<open.length;i++){const o=i*3;let hit=0,all=0;
  for(const d of rays){const w=d[0]*n[o]+d[1]*n[o+1]+d[2]*n[o+2];if(w<.15)continue;all+=w;
   for(let s=2.2;s<9;s+=1.1){const c=cell(p[o]/CELL+n[o]*1.2+d[0]*s,p[o+1]/CELL+n[o+1]*1.2+d[1]*s,p[o+2]/CELL+n[o+2]*1.2+d[2]*s);if(c>=0&&grid[c]){hit+=w*(1-(s-2.2)/9);break;}}}
  open[i]=1-hit/(all||1);}
 // Copies of a vertex at one position share a value, so no seam shows.
 const first=new Map<string,number>(),shared=Uint32Array.from(open,(_,i)=>{const k=p[i*3]+','+p[i*3+1]+','+p[i*3+2],j=first.get(k);if(j===undefined)first.set(k,i);return j??i;});
 for(let r=0;r<4;r++){const sum=new Float32Array(open.length),count=new Float32Array(open.length);for(let t=0;t<index.length;t+=3){const v=(open[index[t]]+open[index[t+1]]+open[index[t+2]])/3;for(let k=0;k<3;k++){sum[shared[index[t+k]]]+=v;count[shared[index[t+k]]]++;}}open=open.map((v,i)=>count[shared[i]]?sum[shared[i]]/count[shared[i]]:v);}
 return open;}
/** 1 at both ends of a muscle along its long axis, where the tendon colour begins. */
function ends(p:Float32Array){
 const n=p.length/3,c=[0,0,0];for(let i=0;i<p.length;i++)c[i%3]+=p[i]/n;let v=[.3,1,.2];
 for(let r=0;r<12;r++){const w=[0,0,0];for(let i=0;i<p.length;i+=3){const d=[p[i]-c[0],p[i+1]-c[1],p[i+2]-c[2]],t=d[0]*v[0]+d[1]*v[1]+d[2]*v[2];for(let k=0;k<3;k++)w[k]+=d[k]*t;}const l=Math.hypot(...w)||1;v=w.map(x=>x/l);}
 const t=Float32Array.from({length:n},(_,i)=>p[i*3]*v[0]+p[i*3+1]*v[1]+p[i*3+2]*v[2]);let lo=Infinity,hi=-Infinity;for(const x of t){lo=Math.min(lo,x);hi=Math.max(hi,x);}
 return t.map(x=>{const u=(x-lo)/(hi-lo);return Math.max(0,1-Math.min(u,1-u)/.13);});}

const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{base:{value:new T.Color()},tendon:{value:new T.Color('#f3e6da')},sky:{value:new T.Color('#ffffff')},ground:{value:new T.Color('#b79fa2')}},
 vertexShader:`attribute float open,end;varying vec3 vN,vP;varying float vO,vE;void main(){vO=open;vE=end;vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*m;}`,
 fragmentShader:`varying vec3 vN,vP;varying float vO,vE;uniform vec3 base,tendon,sky,ground;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(-vP),b=mix(base,tendon,smoothstep(.1,1.,vE)*.75);
 float a=mix(.28,1.,smoothstep(.05,.95,vO));vec3 k=normalize(vec3(-.45,.7,.62)),f=normalize(vec3(.8,.0,.45));
 vec3 c=b*(mix(ground,sky,n.y*.5+.5)*.62*a+vec3(1.,.97,.93)*max(0.,dot(n,k))*1.02*mix(.6,1.,a)+vec3(.85,.92,1.)*max(0.,dot(n,f))*.26*a);
 c+=vec3(1.)*pow(max(0.,dot(n,normalize(k+v))),38.)*.17*a+vec3(1.)*pow(1.-max(0.,dot(n,v)),3.)*.28*mix(.5,1.,a);gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`});
const scene=new T.Scene();
for(const p of parts){const m=read(p),g=new T.BufferGeometry(),look=material.clone();look.uniforms.base.value.set(COLOURS[p.system]);
 g.setAttribute('position',new T.BufferAttribute(m.position,3));g.setAttribute('normal',new T.BufferAttribute(m.normal,3));g.setIndex(new T.BufferAttribute(m.index,1));
 g.setAttribute('open',new T.BufferAttribute(openness(m),1));g.setAttribute('end',new T.BufferAttribute(p.system==='muscular'?ends(m.position):new Float32Array(p.vertexCount),1));scene.add(new T.Mesh(g,look));}
// Shadow on the floor, visible under the feet.
const floor=new T.Mesh(new T.PlaneGeometry(1.5,1.5),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new T.Color('#3b121e').convertLinearToSRGB()}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;void main(){float d=length(u);gl_FragColor=vec4(c,.42*exp(-d*d*7.));}'}));
floor.rotation.x=-Math.PI/2;floor.position.y=-.004;floor.renderOrder=-1;scene.add(floor);

const W=360,H=260,renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}),camera=new T.PerspectiveCamera(22,W/H,.1,30);renderer.setPixelRatio(1);renderer.setSize(W,H);
const pictures:Record<string,string>={};
for(const [name,[x,y,z],span,yaw] of FRAMES){
 const pitch=.05,d=Math.max(span,span*H/W)/(2*Math.tan(camera.fov*Math.PI/360));
 camera.position.set(x-Math.sin(yaw)*Math.cos(pitch)*d,y+Math.sin(pitch)*d,z+Math.cos(yaw)*Math.cos(pitch)*d);camera.lookAt(x,y,z);renderer.render(scene,camera);
 pictures[name]=renderer.domElement.toDataURL('image/webp',.85);const image=new Image();image.src=pictures[name];image.title=name;document.body.appendChild(image);}
Object.assign(window,{pictures});

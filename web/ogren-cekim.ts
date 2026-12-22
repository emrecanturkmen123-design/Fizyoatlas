/** Development only: the six Öğren card pictures (public/learn/*.webp, 720×440, transparent) from the published model
 * with its showcase muscles. `node scripts/make-learn-pictures.mjs` opens this page in Chrome and writes the files;
 * /ogren-cekim.html on the dev server shows them. Not part of the production build.
 *
 * Every picture follows one rule: the left side of the body, the same lens and light, seen from the front and turned
 * towards the outside, the joint in the middle, and the taught region filling the same share of the height. The region
 * keeps its colours; what lies around it is pale and fades out before the edge, so nothing looks cut. Muscles
 * that cover the joint of the elbow, hip and knee are left out, so that bones, menisci and ligaments can be seen; the
 * shoulder keeps the pale trunk it belongs to. Only the foot is turned further: from the front it is too short. */
import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {Atlas,Part} from '../app/anatomy';
import {decodeModelResponse} from '../app/model-download';
import {loadVitrin,vitrinFiles,vitrinShader} from '../app/vitrin';

const W=720,H=440,SMOOTH=4,TURN=.42,PITCH=.07;
/** `at`: the joint, middle of the picture. `reach`: half the height of the taught region (m). `parts`: what belongs to it.
 * `hide`: a cover left out because it hides the region. `pale`: parts around it that stay as a pale shape. */
type Frame={at:[number,number,number];reach:number;parts:RegExp;hide?:RegExp;pale?:RegExp;turn?:number;pitch?:number;floor?:boolean};
const ARM=/deltoid|biceps brachii|triceps brachii|brachialis|coracobrachialis|brachioradialis|carpi|pronator|supinator|anconeus|pollicis|digitorum (superficialis|profundus)|extensor digitorum$|extensor indicis|extensor digiti minimi|palmaris|of left hand|humerus|radius|ulna$|carpal|scaphoid|lunate|triquetral|pisiform|trapezium|trapezoid|capitate|hamate|finger|thumb|forearm/i;
const SHOULDER=/deltoid|biceps brachii|triceps brachii|brachialis|coracobrachialis|pectoralis|spinatus|subscapularis|teres|humerus|scapula$|clavicle/i;
const HIP=/glute|piriformis|gemell|obturator|quadratus femoris|iliacus|psoas|pectineus|adductor (longus|brevis|magnus|minimus)|gracilis|sartorius|(rectus|biceps) femoris|semi(tendinosus|membranosus)|vastus|tensor fasciae|hip bone|femur/i;
const LEG=/femoris|vastus|sartorius|gracilis|semi(tendinosus|membranosus)|adductor (longus|magnus)|gastrocnemius|soleus|plantaris|popliteus|tibialis|fibularis|(digitorum|hallucis) (longus|brevis)|hallucis|of left foot|abductor hallucis|flexor accessorius|femur|patella|tibia$|fibula$|of left (second|third|fourth|big|little) toe|(second|third|fourth|big|little) toe|metatarsal|calcane|talus|cuboid|cuneiform|navicular|sesamoid|talofibular|cruciate|collateral|meniscus|membrane of left leg/i;
const FRAMES:Record<string,Frame>={
 knee:{at:[.0911,.45,-.01],reach:.08,parts:LEG,hide:/biceps femoris|gracilis|semi(tendinosus|membranosus)|sartorius|gastrocnemius|soleus|plantaris|fibularis|digitorum longus|hallucis longus|tibialis posterior|popliteus/i},
 shoulder:{at:[.165,1.36,-.02],reach:.14,parts:SHOULDER,pale:/./},
 elbow:{at:[.207,1.108,-.02],reach:.076,parts:ARM,hide:/biceps brachii|brachialis|brachioradialis|pronator teres/i},
 hand:{at:[.25,.808,0],reach:.101,parts:ARM,hide:/palmaris longus/i},
 hip:{at:[.1,.89,-.01],reach:.135,parts:HIP,hide:/iliacus|psoas|pectineus|sartorius|rectus femoris|tensor fasciae|adductor longus|piriformis/i},
 ankle:{at:[.09,.075,.035],reach:.1,parts:LEG,turn:1.05,pitch:.16,floor:true}};
/** Ligaments and tendons that the muscles do not bring themselves. */
const CONNECTIVE=/patellar ligament|calcaneal tendon|talofibular|calcaneofibular|cruciate|collateral|meniscus|interosseous membrane/i;

const atlas:Atlas=await fetch('/models/atlas.json').then(r=>r.json());
const muscles=new Map((await Promise.all(vitrinFiles.map(f=>loadVitrin(atlas,f,new AbortController().signal)))).flatMap(f=>[...f.parts]));
const wanted=atlas.parts.map((p,i)=>({p,i})).filter(({p,i})=>muscles.has(i)||p.system==='skeletal'&&!/gingiva/i.test(p.name)||p.system==='connective'&&CONNECTIVE.test(p.name));
const buffers=new Map(await Promise.all([...new Set(wanted.filter(x=>!muscles.has(x.i)).map(x=>x.p.chunk))].map(async i=>{const c=atlas.chunks[i];return [i,await decodeModelResponse(await fetch(c.gzip??c.url),c.bytes,!!c.gzip)] as const;})));
function plain(p:Part){const b=buffers.get(p.chunk)!,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(b,p.positions,p.vertexCount*3),3));g.setAttribute('normal',new T.BufferAttribute(new Int16Array(b,p.normals,p.vertexCount*3),3,true));g.setIndex(new T.BufferAttribute(new Uint32Array(b,p.indices,p.indexCount),1));return g;}

const renderer=new T.WebGLRenderer({antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(W*SMOOTH,H*SMOOTH);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
// The light of the atlas scene.
const scene=new T.Scene(),pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;
scene.add(new T.HemisphereLight(0xffffff,0xb8a8a6,1.05));
const key=new T.DirectionalLight(0xfffaf4,2.3),rim=new T.DirectionalLight(0xfff0ee,1.8);scene.add(key,key.target,rim,rim.target);

const joint={value:new T.Vector3()},reach={value:1},size={value:new T.Vector2(W*SMOOTH,H*SMOOTH)};
function look(name:string,system:string,flag:{value:number}){
 const m=new T.MeshStandardMaterial({color:/meniscus/i.test(name)?'#a9c3cc':system==='connective'?'#e6cf9f':'#e9dcc6',metalness:.04,roughness:.53,side:T.DoubleSide});
 if(system==='muscular'){m.color.set('#9c534b');m.envMapIntensity=.65;m.roughness=.62;}
 m.blending=T.NoBlending;m.customProgramCacheKey=()=>'learn-'+(system==='muscular');
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{joint,reach,size,taught:flag});
  if(system==='muscular')vitrinShader(shader,{neighbours:{value:1},sheath:{value:1}});
  shader.vertexShader='varying vec3 place;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplace=position;');
  shader.fragmentShader='varying vec3 place;uniform vec3 joint;uniform float reach,taught;uniform vec2 size;\n'+shader.fragmentShader.replace('#include <dithering_fragment>',`
 float near=taught*(1.-smoothstep(1.,1.5,distance(place,joint)/reach));
 vec2 at=gl_FragCoord.xy/size*2.-1.;
 float edge=(1.-smoothstep(.45,.95,abs(at.x)))*(1.-smoothstep(.6,.98,abs(at.y)));
 float grey=dot(gl_FragColor.rgb,vec3(.3,.59,.11));
 vec3 pale=mix(vec3(.60,.55,.56),vec3(1.,.985,.98),smoothstep(.12,.85,grey));
 float a=mix(.62*edge,1.-smoothstep(.8,.99,abs(at.y)),near);
 gl_FragColor=vec4(mix(pale,gl_FragColor.rgb,near)*a,a);`);};
 return m;}
const drawn=wanted.map(({p,i})=>{const flag={value:0},mesh=new T.Mesh(muscles.get(i)??plain(p),look(p.name,p.system,flag));mesh.frustumCulled=false;scene.add(mesh);return {p,flag,mesh};});

// A soft shadow under the foot.
const ground=new T.Mesh(new T.PlaneGeometry(.2,.4),new T.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float d=length(u);gl_FragColor=vec4(0.,0.,0.,.34*exp(-d*d*4.)*(1.-smoothstep(.8,1.,d)));}'}));
ground.rotation.x=-Math.PI/2;ground.position.set(.095,-.002,.05);ground.renderOrder=-1;scene.add(ground);

const camera=new T.PerspectiveCamera(20,W/H,.1,30),pictures:Record<string,string>={};
for(const [name,{at,reach:r,parts,hide,pale,turn=TURN,pitch=PITCH,floor}] of Object.entries(FRAMES)){
 joint.value.set(...at);reach.value=r;
 for(const {p,flag,mesh} of drawn){const left=/left/i.test(p.name);flag.value=left&&parts.test(p.name)?1:0;mesh.visible=(flag.value===1||!!pale?.test(p.name))&&!hide?.test(p.name.replace(/right/i,'left'));}
 ground.visible=!!floor;
 const away=new T.Vector3(Math.sin(turn)*Math.cos(pitch),Math.sin(pitch),Math.cos(turn)*Math.cos(pitch)),span=r*2/.86;
 camera.position.copy(joint.value).addScaledVector(away,span/2/Math.tan(camera.fov*Math.PI/360));camera.lookAt(joint.value);camera.updateMatrixWorld();
 for(const [light,x,y,z] of [[key,-2,4,3],[rim,2,2,-3]] as const){light.target.position.copy(joint.value);light.position.copy(joint.value).add(new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),turn));light.target.updateMatrixWorld();}
 renderer.render(scene,camera);
 // Halved step by step, so that every pixel is the mean of the ones under it.
 let small:HTMLCanvasElement=renderer.domElement;for(let k=SMOOTH/2;k>=1;k/=2){const next=document.createElement('canvas');next.width=W*k;next.height=H*k;next.getContext('2d')!.drawImage(small,0,0,next.width,next.height);small=next;}
 pictures[name]=small.toDataURL('image/webp',.88);const image=new Image();image.src=pictures[name];image.title=name;image.width=W/2;document.body.appendChild(image);}
Object.assign(window,{pictures});
// The script that opened this page takes the pictures here; on the plain dev server nobody listens.
if(new URLSearchParams(location.search).has('kaydet'))await fetch('/learn-pictures',{method:'POST',body:JSON.stringify(pictures)});

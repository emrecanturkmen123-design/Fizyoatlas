/** Development only: makes the pictures of app/reflex-drawing.tsx and app/dermatome-figure.tsx from the 3D atlas.
 * A reflex is posed twice with one camera: at rest and in its response. The examiner's hand is the one of kas-testi-cekim.tsx.
 * The dermatome figure colours the skin with dermatomeBand(), the same function that paints the 3D model of the site. */
import {renderToStaticMarkup} from 'react-dom/server';
import {dermatomeBand,surfaceLevels} from '../app/dermatome-surface';
import {Skin} from './duz-cizim';
import {TESTS,PRESS,calm,footOf,from,holdsTable,restArm,seat,sit,soft,type Hold,type Test} from './kas-testi-cekim';
import {T,L,V3,bone,mean,X,Y,Z,adduct,armCut,both,contour,placeBone,placeSkin,pose,posed,skinPart,sketch,subset,view,type Bend,type V} from './olcum-cekim';

const R={humerus:'Right humerus',radius:'Right radius',femur:'Right femur',tibia:'Right tibia',foot:'Right talus'},v=(x:number,y:number,z:number)=>V3(x,y,z).normalize();
interface Reflex extends Omit<Test,'bends'|'muscles'>{/** 0 at rest, 1 at the end of the response. */bends:(t:number)=>Bend[];/** Struck place in rest coordinates with the bone that carries it, and the way the hammer falls. */strike:[V,string];blow:V;/** The hammer lands on the examiner's finger, metres above the skin. */over?:number;/** Part of the body the response picture shows, when it lies in front of the patient. */limb?:(q:V)=>number;/** Point whose path is the response arrow. */mark:[V,string]}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
/** A cushion on the lap carries both forearms; the bench has its legs far back, clear of the hammer. */
const CUSHION:[number,number,number,number,number,number]=[-.33,.95,.12,.33,.99,.36],BENCH=[...seat().slice(0,1),[-.37,.1,-.3,-.32,.735,-.25],[.32,.1,-.3,.37,.735,-.25]] as Test['table'];
/** Just beyond the fingertips and the toes: the arrow runs beside the drawing. */
const FINGERTIP=mean(bone('Distal phalanx of right middle finger')).add(V3(0,-.045,0)),TOETIP=V3(-.09,.025,L.mt5.z+.17);
const REFLEXES:Record<string,()=>Reflex>={
 C5:()=>({...from(-1,.1,.25,Y),at:[140,104],scale:235,origin:[L.humeralHead,'Sacrum'],bends:t=>[adduct(),pose.elbow(mix(46,74,t)),pose.pronate(15),...restArm(-1),...sit(90)],
  table:[...seat(),CUSHION],strike:[V3(-.2,1.135,.02),R.humerus],blow:v(0,-.75,-.66),over:.018,mark:[FINGERTIP,'Right capitate'],
  hands:[{role:'hold',side:-1,on:[V3(-.2,1.135,.02),R.humerus],push:v(0,-.5,-.87),fingers:v(.8,.4,-.3),tip:0,pitch:25,...PRESS}]}),
 C6:()=>({...from(-1,.1,.25,Y),at:[140,104],scale:235,origin:[L.humeralHead,'Sacrum'],bends:t=>[adduct(),pose.elbow(mix(46,74,t)),pose.pronate(mix(85,50,t)),...restArm(-1),...sit(90)],
  table:[...seat(),CUSHION],strike:[L.radialStyloid.clone().add(V3(0,.05,0)),R.radius],blow:v(0,-1,-.1),mark:[FINGERTIP,'Right capitate'],hands:[]}),
 C7:()=>({...from(-1,.1,-.1,Y),at:[165,104],scale:235,origin:[L.humeralHead,'Sacrum'],bends:t=>[soft(pose.shoulder(-14,1,Z),1),soft(pose.shoulder(28),1),pose.elbow(mix(72,44,t)),pose.pronate(75),...restArm(-1),...sit(90)],
  limb:q=>Math.min(armCut(q),L.elbow.y+.03-q.y),table:seat(),strike:[L.olecranon.clone().add(V3(0,.035,0)),R.humerus],blow:v(0,-.25,1),mark:[FINGERTIP,'Right capitate'],
  hands:[{role:'hold',side:-1,on:[V3(-.23,1.25,0),R.humerus],push:v(1,0,0),fingers:v(0,.2,-1),wrist:0,elbow:15,curl:[20,28,18]}]}),
 L4:()=>({right:Z,up:Y,at:[110,155],scale:172,origin:[L.femoralHead,'Sacrum'],bends:t=>[...both(holdsTable),...sit(mix(90,58,t))],table:BENCH,
  strike:[V3(L.patella.x,L.patella.y-.045,L.patella.z),R.tibia],blow:v(0,-.1,-1),mark:[TOETIP,R.foot],hands:[]}),
 S1:()=>({right:Z,up:Y,at:[110,143],scale:172,origin:[L.femoralHead,'Sacrum'],bends:t=>[...both(holdsTable),...sit(90),footOf(X,mix(-10,24,t))],table:BENCH,
  strike:[V3(L.talus.x,.11,-.07),R.tibia],blow:v(0,-.3,1),mark:[TOETIP,R.foot],
  hands:[{role:'hold',side:1,on:[V3(-.09,.01,.08),R.foot],push:v(0,1,-.15),fingers:v(.1,0,-1),wrist:10,elbow:15,curl:[10,15,10]}]}),
};
type Change=(r:Reflex)=>void;
const reflex=(id:string,change:Change=()=>{})=>{const r=REFLEXES[id]();change(r);return r;};
const poseAt=(r:Reflex,t:number):Test=>({...r,bends:r.bends(t),muscles:[],only:t?r.limb:undefined,hands:t?[]:r.hands as Hold[]});
function marks(r:Reflex){
 const cam=view({...r,box:[0,0,360,250]},placeBone(r.origin[0].clone(),r.origin[1],calm(r.bends(0)))),at=(p:V)=>cam.to(p).map(n=>+n.toFixed(1)),rest=calm(r.bends(0));
 const target=placeBone(r.strike[0].clone(),r.strike[1],rest),skin=new T.Mesh(posed(skinPart,q=>placeSkin(q,rest)),new T.MeshBasicMaterial({side:T.DoubleSide})),d=r.blow.clone().normalize();
 const hit=new T.Raycaster(target.clone().addScaledVector(d,-.2),d,0,.4).intersectObject(skin).filter(x=>x.point.distanceTo(target)<.09)[0],spot=(hit?.point??target).clone(),top=spot.clone().addScaledVector(d,-(r.over??0)),a=at(top),b=at(top.clone().addScaledVector(d,-.1));
 return {found:!!hit,strike:a,blow:+(Math.atan2(a[1]-b[1],a[0]-b[0])*180/Math.PI).toFixed(1),swing:Array.from({length:7},(_,i)=>at(placeBone(r.mark[0].clone(),r.mark[1],calm(r.bends(i/6)))))};
}
const win=window as unknown as {look:(n:string,c?:undefined,bare?:boolean,turn?:number)=>string;build:(n:string)=>Promise<{drawing:string;hands:string;table:[string,number][];parts:{part:string;box:number[]}[]}>;mesh3d:(n:string)=>unknown};
const put=(id:string,r:Reflex)=>{TESTS['r0']=()=>poseAt(r,0);TESTS['r1']=()=>poseAt(r,1);};

/** Front and back of the body in the reference pose of dermatomeBand(). */
const FIGURE={width:210,height:352,scale:195,at:[105,346] as [number,number]};
function dermatomes(front:boolean){
 const {width,height,scale,at}=FIGURE,box:[number,number,number,number]=[0,0,width,height],s={right:front?X:X.clone().negate(),up:Y,at,scale,box},cam=view(s,V3(0,0,0)),body=subset(skinPart,()=>1);body.computeVertexNormals();
 const layer=sketch({at,scale,box,shoot:cam.shoot},[body],[],()=>[]),px=6,k=document.createElement('canvas');k.width=width*px;k.height=height*px;const g=k.getContext('2d',{willReadFrequently:true})!;
 g.drawImage(cam.shoot([new T.Mesh(body,new T.MeshBasicMaterial({side:T.DoubleSide}))],box,px),0,0);const data=g.getImageData(0,0,k.width,k.height).data;
 const band=new Array<string>(k.width*k.height);for(let j=0;j<k.height;j++)for(let i=0;i<k.width;i++)if(data[(j*k.width+i)*4+3]>127)band[j*k.width+i]=dermatomeBand(((i+.5)/px-at[0])/scale*(front?1:-1),(at[1]-(j+.5)/px)/scale,front);
 const areas:Record<string,{d:string;at:number[]}>={};
 for(const level of surfaceLevels){
  const on=(i:number,j:number)=>band[j*k.width+i]===level,loops=contour(on,k.width,k.height,box,px,.12,1.5,2);if(!loops.length)continue;
  // Label point: the inmost pixel of the area on the drawing's right half, found by shrinking runs.
  let best=-1,spot=[0,0];for(let j=0;j<k.height;j+=3)for(let i=k.width/2+3;i<k.width;i+=3)if(on(i,j)){let r=0;while(r<60&&on(i+r,j)&&on(i-r,j)&&on(i,j+r)&&on(i,j-r))r++;if(r>best){best=r;spot=[i/px,j/px];}}
  areas[level]={d:loops.map(l=>'M'+l.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join('L')+'Z').join(''),at:spot.map(n=>+n.toFixed(1))};
 }
 return {drawing:renderToStaticMarkup(<svg xmlns="http://www.w3.org/2000/svg" viewBox={box.join(' ')} width={width*3} height={height*3}><Skin id="k" layer={layer} chain={[]}/></svg>),areas};
}
Object.assign(window,{
 reflexIds:Object.keys(REFLEXES),
 peek:(id:string,t=0,turn=0,change?:Change)=>{put(id,reflex(id,change));return win.look(t?'r1':'r0',undefined,false,turn);},
 /** Rest (0) and response (1) for web/figur-render.py. */
 reflexMesh:(id:string,t=0)=>{put(id,reflex(id));return win.mesh3d(t?'r1':'r0');},
 reflexMarks:(id:string,change?:Change)=>marks(reflex(id,change)),
 async reflexBuild(id:string){const r=reflex(id);put(id,r);const rest=await win.build('r0'),end=await win.build('r1');return {rest:rest.drawing,response:end.drawing,hand:r.hands.length?rest.hands:'',scene:{...marks(r),table:rest.table,parts:[...rest.parts,...end.parts].map(p=>[p.part,...p.box])}};},
 dermatomes,ready3:true});

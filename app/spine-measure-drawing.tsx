import {useId,type ReactNode} from 'react';
import {at,bendSkin,carry,heading,polar,REST,RigStack,solve,still,unpack,type Chain,type XY} from './goniometer-rig';
import {SCENES} from './goniometer-scenes';

/** Tape, wall and inclinometer measurements on the traced figures of goniometer-scenes.ts.
 * Every length and angle written on a picture is read from that picture. */
type Skins=readonly Chain[];type Pieces=readonly (readonly [Chain,number,string?])[];
interface Picture {scene:string;skins:Skins;pieces:Pieces;back?:ReactNode;front:ReactNode;/** Moves the whole figure up, to keep a low pose in the frame. */up?:number}

const TAPE='#b9582a',INK='#276779';
const d=(points:readonly XY[])=>'M'+points.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join(' L');
const length=(points:readonly XY[])=>points.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
const cm=(scene:string,units:number)=>(units/SCENES[scene].scale*100).toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1})+' cm';
const Tape=({points}:{points:readonly XY[]})=><><path d={d(points)} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><path d={d(points)} fill="none" stroke={TAPE} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></>;
const Mark=({p}:{p:XY})=><circle cx={p[0].toFixed(1)} cy={p[1].toFixed(1)} r="3.6" fill="#fff" stroke={TAPE} strokeWidth="1.8"/>;
const Label=({x,y,children,end=false,strong=false}:{x:number;y:number;children:ReactNode;end?:boolean;strong?:boolean})=><text x={x.toFixed(1)} y={y.toFixed(1)} className="study-scale" textAnchor={end?'end':'start'} style={strong?{fontWeight:700,fill:'#8f3f1a'}:undefined}>{children}</text>;
/** A straight distance with end ticks. */
const Span=({a,b}:{a:XY;b:XY})=>{const n=polar([0,0],heading(a,b)+90,4);return <path d={`${d([a,b])} M${a[0]-n[0]} ${a[1]-n[1]} L${a[0]+n[0]} ${a[1]+n[1]} M${b[0]-n[0]} ${b[1]-n[1]} L${b[0]+n[0]} ${b[1]+n[1]}`} fill="none" stroke={TAPE} strokeWidth="2.2" strokeLinecap="round"/>;};

/** Standing, seen from the right: positive bends forwards. The pelvis turns on the hips, then each lumbar and low thoracic disc. */
const LUMBAR_SHARE=[.22,.2,.18,.16,.13,.11];
function standing(scene:'back'|'back-hips',pelvis:number,lumbar:number,thoracic:number){
 const chain:Chain=[{at:at(scene,'hip'),deg:pelvis,toward:-90,soft:15},...LUMBAR_SHARE.map((part,i)=>({at:at(scene,'j'+i),deg:part*lumbar,toward:-90,soft:7})),...[6,7].map(i=>({at:at(scene,'j'+i),deg:thoracic/2,toward:-90,soft:12}))];
 const turned=pelvis+lumbar+thoracic,arm:Chain=[...chain.map(({at,deg})=>({at,deg})),{at:at(scene,'shoulder'),deg:-turned*(scene==='back'?1:.1)}];
 const pieces:Pieces=[[REST,0],[chain,1],...[2,3,4,5,6,7,8,9].map(n=>[chain,n] as const),[chain,9],[arm,10]];
 return {scene,chain,skins:[chain,arm],pieces,skin:(name:string)=>bendSkin(chain,at(scene,name))};
}
const POSES=[{scene:'back',pelvis:0,lumbar:0,thoracic:0},{scene:'back',pelvis:50,lumbar:48,thoracic:16},{scene:'back-hips',pelvis:-8,lumbar:-24,thoracic:-6}] as const;
const stand=(phase:number)=>{const {scene,pelvis,lumbar,thoracic}=POSES[phase];return {...standing(scene,pelvis,lumbar,thoracic),up:phase===1?44:0};};
/** Along the skin from the SIPS line to the mark drawn `marked` cm above it while standing upright. */
function skinTape(body:ReturnType<typeof stand>,marked:number){
 const rest:XY[]=[at(body.scene,'b0')];let left=marked/100*SCENES[body.scene].scale;
 for(let i=0;i<6&&left>0;i++){const a=at(body.scene,'b'+i),b=at(body.scene,'b'+(i+1)),full=Math.hypot(b[0]-a[0],b[1]-a[1]),part=Math.min(full,left);for(let k=1;k<=4;k++)rest.push([a[0]+(b[0]-a[0])*part/full*k/4,a[1]+(b[1]-a[1])*part/full*k/4]);left-=part;}
 return rest.map(p=>bendSkin(body.chain,p));
}
function schober(phase:number,marked:number):Picture{
 const body=stand(phase),line=skinTape(body,marked),low=line[0],high=line[line.length-1],mid=line[line.length>>1],upright=phase!==1;
 return {...body,front:<><Tape points={line}/><Mark p={low}/><Mark p={high}/>
  {upright?<><Label x={low[0]-9} y={low[1]+8} end>SIPS çizgisi</Label><Label x={high[0]-9} y={high[1]} end>üst işaret</Label><Label x={mid[0]-9} y={mid[1]+4} end strong>{cm(body.scene,length(line))}</Label></>:
   <><Label x={low[0]-8} y={low[1]+4} end>SIPS çizgisi</Label><Label x={high[0]-4} y={high[1]-9}>üst işaret</Label><Label x={mid[0]-9} y={mid[1]-6} end strong>{cm(body.scene,length(line))}</Label></>}</>};
}
function inclinometer(phase:number):Picture{
 const body=stand(phase),{pelvis,lumbar}=POSES[phase];
 const device=(name:string,deg:number)=>{const p=body.skin(name),out=heading(body.skin(name==='s1'?'b0':'b5'),p)+(name==='s1'?90:-90),c=polar(p,out+(phase===2?name==='s1'?-28:28:0),11.5);
  return <><circle cx={c[0].toFixed(1)} cy={c[1].toFixed(1)} r="10" fill="#eef8fa" stroke={INK} strokeWidth="1.6"/>{deg!==0&&<path d={`${d([c,polar(c,-90,8)])} A8 8 0 0 ${deg>0?1:0} ${polar(c,-90+deg,8).map(n=>n.toFixed(1)).join(' ')}Z`} fill={TAPE} fillOpacity=".25"/>}
   <path d={d([c,polar(c,-90,8)])} stroke="#8ba6b1" strokeWidth="1.2"/><path d={d([c,polar(c,-90+deg,8)])} stroke={TAPE} strokeWidth="2" strokeLinecap="round"/><circle cx={c[0].toFixed(1)} cy={c[1].toFixed(1)} r="1.8" fill={INK}/><Mark p={p}/>
   <Label x={c[0]-14} y={c[1]+4-(phase===1&&name==='t12'?7:0)} end strong={phase>0}>{name==='s1'?'S1':'T12'} {Math.abs(deg)}°</Label></>;};
 return {...body,front:<>{device('s1',pelvis)}{device('t12',pelvis+lumbar)}{phase>0&&<Label x={350} y={phase===1?100:140} end strong>Lomber hareket: {Math.abs(pelvis+lumbar)}° − {Math.abs(pelvis)}° = {Math.abs(lumbar)}°</Label>}</>};
}
function wall(phase:number):Picture{
 const s='wall',x=Math.min(at(s,'back')[0],at(s,'buttock')[0])-.6;
 // The low neck bends one way and the high neck the other, so the chin keeps its height; the upper trunk adds to the second picture.
 const build=(t:number):Chain=>[...(phase?[{at:[at(s,'j0')[0]-8,150] as XY,deg:9,toward:-90,soft:26}]:[]),...[.3,.27,.25,.18,-.18,-.25,-.27,-.3].map((part,i)=>({at:at(s,'j'+i),deg:part*t-(phase&&i>3?9/4:0),toward:-62,soft:11}))];
 const n=phase?1:0,chain=build(phase?20:solve(t=>bendSkin(build(t),at(s,'occiput'))[0]-x,0,-70,10));
 const occiput=bendSkin(chain,at(s,'occiput')),tragus=carry(chain,at(s,'tragus')),up=tragus[1]-58;
 const pieces:Pieces=[[chain,n],...[1,2,3,4,5,6,7].map(k=>[chain,n+k] as const),[chain,n+8],[chain,n]];
 return {scene:s,skins:[chain],pieces,back:<><rect x={(x-14).toFixed(1)} y="0" width="14" height="250" fill="#cfdde2"/><path d={`M${x.toFixed(1)} 0 V250`} stroke="#8ba6b1" strokeWidth="1.5"/></>,
  front:<><Span a={[x,tragus[1]]} b={tragus}/><circle cx={tragus[0].toFixed(1)} cy={tragus[1].toFixed(1)} r="3.6" fill="#fff" stroke={TAPE} strokeWidth="1.8"/>
   <path d={d([tragus,[262,44+up]])} stroke={INK} strokeWidth=".9"/><Label x={265} y={42+up}>tragus–duvar</Label><Label x={265} y={56+up} strong>{cm(s,tragus[0]-x)}</Label>
   {phase>0&&<Span a={[x,occiput[1]-9]} b={[occiput[0],occiput[1]-9]}/>}<Label x={x-20} y={occiput[1]-10} end>oksiput–duvar</Label><Label x={x-20} y={occiput[1]+4} end strong>{cm(s,Math.max(0,occiput[0]-x))}</Label></>};
}
function reach(phase:number):Picture{
 const s='reach',t=phase?-44:0,chain:Chain=[.17,.16,.15,.13,.11,.08,.06,.05,.04,.03,.02].map((part,i)=>({at:at(s,'j'+i),deg:part*t,toward:-90,soft:8})),stiff=chain.map(({at,deg})=>({at,deg}));
 const right:Chain=[...stiff,{at:at(s,'right'),deg:-t*.93}],left:Chain=[...stiff,{at:at(s,'left'),deg:-t*.2}],tip=carry(right,at(s,'tip')),from=at(s,'tip'),floor=240;
 return {scene:s,skins:[chain,right,left],pieces:[[REST,0],...Array.from({length:11},(_,i)=>[chain,i+1] as const),[REST,0],[chain,11],[right,12],[left,12]],
  back:<><rect x="0" y="0" width="360" height={floor-2} fill="#eef4f6"/><path d={`M20 ${floor} H340`} stroke="#8ba6b1" strokeWidth="4" strokeLinecap="round"/></>,
  front:<>{phase>0&&<path d={d([[tip[0]-26,from[1]],[tip[0]+6,from[1]]])} stroke={INK} strokeWidth="1.2" strokeDasharray="3 3"/>}<Span a={[tip[0]-12,tip[1]]} b={[tip[0]-12,floor-2]}/><path d={d([[tip[0]-12,tip[1]],tip])} stroke={TAPE} strokeWidth="1"/>
   <Label x={tip[0]-20} y={(tip[1]+floor)/2-4} end>parmak ucu–yer</Label><Label x={tip[0]-20} y={(tip[1]+floor)/2+10} end strong>{cm(s,floor-tip[1])}</Label>{phase>0&&<Label x={tip[0]-30} y={from[1]+4} end>başlangıç</Label>}</>};
}
/** Left and right edge of the trunk at a height. */
function width(y:number,layer:number,scene:string){const xs:number[]=[];for(const loop of unpack(SCENES[scene].skins[layer].base))loop.forEach((a,i)=>{const b=loop[(i+1)%loop.length];if((a[1]-y)*(b[1]-y)<=0&&a[1]!==b[1])xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));});return [Math.min(...xs),Math.max(...xs)] as const;}
const smooth=(x:number)=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
function chest(phase:number):Picture{
 const s='chest',y=at(s,'space')[1],grow=phase?.07:0,lift=phase?3:0,share=(h:number)=>smooth((h-y+75)/45)*(1-smooth((h-y-45)/55));
 const trunk:Chain=phase?[{at:[180,y],deg:0,swell:p=>[180+(p[0]-180)*(1+grow*share(p[1])),p[1]-lift*share(p[1])]}]:REST,[l,r]=width(y,0,s),band=(k:number,up=0)=>{const a=180+(l-180)*k,b=180+(r-180)*k;return `M${a.toFixed(1)} ${(y-up).toFixed(1)} Q180 ${(y-up+11).toFixed(1)} ${b.toFixed(1)} ${(y-up).toFixed(1)}`;};
 const ribs=` translate(180 ${y}) scale(${1+grow} 1) translate(-180 ${-y-lift})`,edge=180+(r-180)*(1+grow);
 return {scene:s,skins:[trunk],pieces:[[REST,0],[REST,0],[REST,0,ribs],[REST,0],[REST,0]],
  front:<><path d={band(1+grow,lift)} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round"/><path d={band(1+grow,lift)} fill="none" stroke={TAPE} strokeWidth="4.4" strokeLinecap="round"/><path d={band(1+grow,lift)} fill="none" stroke="#fff" strokeWidth="2.4" strokeDasharray=".8 4"/>
   {phase>0&&[l,r].map((x,i)=><path key={i} d={`M${x} ${y-16} V${y+16}`} stroke={INK} strokeWidth="1.2" strokeDasharray="3 3"/>)}
   <Label x={edge+10} y={y+1}>4. interkostal</Label><Label x={edge+10} y={y+15} strong={phase>0}>{phase?'çevre arttı':'çevreyi ölç'}</Label></>};
}

const drawings:Record<string,{view:string;draw:(phase:number)=>Picture}>={
 schober:{view:'Yandan görünüm · ayakta',draw:phase=>schober(phase,10)},
 'schober-15':{view:'Yandan görünüm · ayakta',draw:phase=>schober(phase,15)},
 inclinometer:{view:'Yandan görünüm · ayakta',draw:inclinometer},
 wall:{view:'Yandan görünüm · ayakta',draw:wall},
 'lateral-fingertip':{view:'Önden görünüm · sırt duvarda',draw:reach},
 chest:{view:'Önden görünüm · eller başın arkasında',draw:chest},
};
export const hasMeasureDrawing=(id:string)=>id in drawings;
/** The scene and the joints of a phase, for web/figur-render.py. */
export const measurePose=(id:string,phase:number)=>{const {scene,skins,up=0}=drawings[id].draw(phase);return {scene,skins,up};};
export const measureView=(id:string)=>drawings[id].view;
export function SpineMeasureDrawing({id,title,phase,phaseName,clear=0}:{id:string;title:string;phase:number;phaseName:string;/** 0 drawing only, 1 model only */clear?:number}){
 const key=useId().replace(/[^a-zA-Z0-9]/g,''),{scene,skins,pieces,back,front,up}=drawings[id].draw(phase);
 return <RigStack id={key} scene={scene} skins={skins} pieces={pieces} clear={clear} up={up} picture={scene.startsWith('back')?still('stand',phase):scene==='reach'?still('reach',phase):scene==='chest'?{...still('chest',0),chains:[skins[0]]}:undefined} back={back} label={`${title}, ${drawings[id].view.toLocaleLowerCase('tr')}, ${phaseName.toLocaleLowerCase('tr')}`}><g transform={up?`translate(0 ${-up})`:undefined}>{front}</g></RigStack>;
}

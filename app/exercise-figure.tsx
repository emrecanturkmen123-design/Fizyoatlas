import type {Exercise} from './case-exercises';
import {Chair,GROUND,Person,SHANK,THIGH,handOf,line,move,type Point,type Pose} from './stick-person';

/** 0: ready, 1: moving, 2: returning. `t` is how far the movement has gone, from 0 to 1. */
export type Phase=0|1|2;
interface Stage {t:number;phase:Phase}
const FLOOR=GROUND-6,STAND=FLOOR-THIGH-SHANK;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
/** The value between numbered stops. */
const along=(t:number,...stops:readonly Point[])=>{for(let i=1;i<stops.length;i++)if(t<=stops[i][0]){const [a,from]=stops[i-1],[b,to]=stops[i];return mix(from,to,(t-a)/(b-a));}return stops[stops.length-1][1];};
/** Thigh and shank angles that put the ankle on its place, with the knee in front. */
const reach=(hip:Point,ankle:Point):Point=>{const x=ankle[0]-hip[0],y=ankle[1]-hip[1],turn=Math.atan2(x,y)*180/Math.PI,bend=Math.acos(Math.min(1,Math.hypot(x,y)/(THIGH+SHANK)))*180/Math.PI;return [turn+bend,turn-bend];};

const Ghost=({children}:{children:React.ReactNode})=><g className="figure-ghost">{children}</g>;
/** An arrow along a curve; the head follows the last stretch. */
function Arrow({from,bend,to}:{from:Point;bend?:Point;to:Point}){
 const back=bend??from,angle=Math.atan2(back[0]-to[0],back[1]-to[1])*180/Math.PI;
 return <path className="study-motion" d={`M${from.join(' ')} ${bend?`Q${bend.join(' ')}`:'L'} ${to.join(' ')} ${line(move(to,angle-38,11),to,move(to,angle+38,11))}`}/>;
}
/** The arrow of the movement, turned round while returning. */
const Way=({phase,from,bend,to}:{phase:Phase;from:Point;bend?:Point;to:Point})=>phase===0?null:phase===1?<Arrow from={from} bend={bend} to={to}/>:<Arrow from={to} bend={bend} to={from}/>;
const Label=({x,y,lines,end,middle,mark}:{x:number;y:number;lines:readonly string[];end?:boolean;middle?:boolean;mark?:boolean})=><text className={mark?'figure-label figure-mark':'figure-label'} x={x} y={y} textAnchor={middle?'middle':end?'end':'start'}>{lines.map((text,i)=><tspan key={text} x={x} dy={i?14:0}>{text}</tspan>)}</text>;
const Joint=({at}:{at:Point})=><circle className="figure-joint" cx={at[0]} cy={at[1]} r="4.5"/>;
const Weight=({at}:{at:Point})=><circle className="figure-weight" cx={at[0]} cy={at[1]} r="9"/>;
const Rail=({x,to,y=86}:{x:number;to:number;y?:number})=><path className="study-surface" d={`M${x} ${y} H${to} M${(x+to)/2} ${y} V${GROUND}`}/>;
const Floor=()=><path className="study-surface" d={`M36 ${GROUND+4} H324`}/>;

/** Sitting (0) to standing (1): the trunk leans forward first, then the hips rise over the feet. */
export function riseFrom(x:number,t:number,hands:'thighs'|'arms'='thighs'):Pose{
 const hip:Point=[x+along(t,[0,0],[.3,3],[.6,24],[1,38]),along(t,[0,146],[.25,146],[.6,126],[1,STAND])],ankle:Point=[x+38,FLOOR];
 const trunk=along(t,[0,0],[.3,36],[.6,32],[1,0]),start:Point=hands==='arms'?[-6,58]:[24,72];
 return {hip,trunk,near:reach(hip,ankle),far:reach(hip,[ankle[0]-7,FLOOR]),armNear:[along(t,[0,start[0]],[.5,30],[1,4]),along(t,[0,start[1]],[.5,60],[1,12])],armFar:[along(t,[0,start[0]-6],[.5,22],[1,-6]),along(t,[0,start[1]-6],[.5,50],[1,4])]};
}
function SitStand({t,phase,arms=false}:Stage&{arms?:boolean}){
 const hands=arms?'arms':'thighs';
 return <><Floor/><Chair x={128} arms={arms}/>{phase>0&&<Ghost><Person pose={riseFrom(138,phase===1?.42:.6,hands)}/></Ghost>}<Person pose={riseFrom(138,t,hands)}/>
  <Way phase={phase} from={[238,112]} to={[238,52]}/>
  {phase===0?<Label x={214} y={186} lines={['Ayaklar zeminde']}/>:<Label x={250} y={78} lines={phase===1?['Gövde öne,','sonra ayağa kalk']:['Yavaş ve','kontrollü otur']}/>}</>;
}

/** One step: the near foot passes and lands, then the far foot joins it. */
function stepPose(p:number,x:number,length:number,clear:number):Pose{
 const swing=(from:number,to:number)=>{const s=Math.min(1,Math.max(0,(p-from)/(to-from)));return [s*length,Math.sin(Math.PI*s)*clear,s] as const;};
 const [near,up,s]=swing(.05,.72),[far,lift,q]=swing(.74,1),spread=Math.abs(near-far),hip:Point=[x+mix(near,far,.45),FLOOR-Math.sqrt((THIGH+SHANK)**2-(spread*.62)**2)+.6+Math.min(3,spread*.1)];
 return {hip,trunk:2,near:reach(hip,[x+near,FLOOR-up]),far:reach(hip,[x+far-6,FLOOR-lift]),armNear:[-near*.45+far*.45+3,12-near*.2+far*.3],armFar:[near*.5-far*.5-4,20+near*.4-far*.4],footNear:s>0&&s<1?-6:0,footFar:q>0&&q<1?18*(1-q):p>.4&&p<.75?8:0};
}
function Walk({t,phase,cue,rail}:Stage&{cue?:boolean;rail?:boolean}){
 const p=phase===2?1-t*.5:t*.5,x=128,length=cue?56:50,clear=rail?15:9,pose=stepPose(p,x,length,clear),hold:Point=[18,40];
 return <><Floor/>{rail&&<path className="study-surface" d={`M92 104 H322 M104 104 V${GROUND} M310 104 V${GROUND}`}/>}
  {cue&&[0,1,2].map(i=><path key={i} className="figure-cue" d={`M${x+20+i*length} ${GROUND+4} V${GROUND-9}`}/>)}
  {phase>0&&<Ghost><Person pose={rail?{...stepPose(phase===1?0:.4,x,length,clear),armNear:hold}:stepPose(phase===1?0:.4,x,length,clear)}/></Ghost>}
  <Person pose={rail?{...pose,armNear:hold}:pose}/>
  {phase===1&&<Arrow from={[216,48]} to={[272,48]}/>}
  {phase===1&&rail&&<><path className="figure-lead" d="M188 178 L212 166"/><Label x={216} y={156} lines={['Ayak ucu','yere takılmaz']} mark/></>}
  {phase===1&&cue&&<Label x={226} y={146} lines={['Hedefe','bir adım']} mark/>}
  {phase===1&&!cue&&!rail&&<Label x={214} y={74} lines={['Rahat tempo,','kısa adımlar']}/>}
  {phase===0&&(rail?<Label x={214} y={74} lines={['Seçilmiş destek']}/>:cue?<Label x={204} y={176} lines={['Görsel hedef']} mark/>:<Label x={214} y={74} lines={['Düz ve','güvenli yol']}/>)}
  {phase===2&&<Label x={226} y={74} lines={cue||rail?['Dur, dengeyi','yeniden kur']:['Molada belirtileri','değerlendir']}/>}</>;
}

function Heel({t,phase}:Stage){
 const pose=(s:number):Pose=>{const turn=40*s,ankle=(x:number)=>[x+13-Math.cos(turn*Math.PI/180)*13,FLOOR-Math.sin(turn*Math.PI/180)*13] as const,near=ankle(112),far=ankle(106),hip:Point=[near[0],near[1]-THIGH-SHANK+.5];return {hip,trunk:0,near:reach(hip,near),far:reach(hip,far),armNear:[mix(42,36,s),mix(72,58,s)],armFar:[mix(36,30,s),mix(66,53,s)],footNear:turn,footFar:turn};};
 const turn=34*t,toe:Point=[298,150],ball:Point=[276,152],heel=move(ball,-90-turn,50),ankle=move(move(ball,-90-turn,38),180-turn*.4,10);
 return <><Floor/><Rail x={150} to={190}/>{phase>0&&<Ghost><Person pose={pose(phase===1?0:1)}/></Ghost>}<Person pose={pose(t)}/>
  <circle className="figure-lens" cx="266" cy="116" r="60"/><path className="study-surface" d="M218 161 H314"/>
  <g className="berg-person"><path className="berg-near figure-foot" d={line(ankle,move(ankle,180,38))}/><path className="berg-near figure-foot" d={line(heel,ball,toe)}/></g><Joint at={ankle}/>
  <Way phase={phase} from={[208,154]} to={[208,122]}/>
  <Label x={266} y={194} lines={[phase===1?'Topuklar yükselir':phase===2?'Topuklar yavaşça iner':'İki ayağa dengeli yük']} middle/></>;
}

function KneeFlexion({t,phase}:Stage){
 const pose=(s:number):Pose=>({hip:[140,STAND],trunk:0,near:[0,-78*s],far:[2,-2],armNear:[42,72],armFar:[36,66],footNear:78*s});
 return <><Floor/><Rail x={178} to={218}/>{phase>0&&<Ghost><Person pose={pose(phase===1?0:1)}/></Ghost>}<Person pose={pose(t)}/><Joint at={[140,STAND+THIGH]}/>
  <Way phase={phase} from={[112,186]} bend={[76,180]} to={[74,142]}/>
  <Label x={236} y={82} lines={['Sağlam destek']}/><Label x={64} y={118} lines={['Uyluk ve','gövde sabit']} middle/></>;
}

function Hip({t,phase}:Stage){
 const hip=108,person=(s:number)=>{const foot=move([170,hip],34*s,82),turn=34*s;return <g className="berg-person">
  <path className="berg-far berg-leg" d={`M156 ${hip} L154 190 l-7 0`}/><path className="berg-near berg-leg" d={line([170,hip],foot,move(foot,90+turn*.6,7))}/>
  <path className="berg-near berg-arm" d="M148 58 L128 80 L112 102 M178 58 L187 84 L180 106"/><path className="berg-trunk berg-chest" d={`M163 ${hip-2} V60`}/><circle className="berg-head" cx="163" cy="28" r="13"/></g>;};
 return <><Floor/><Rail x={86} to={126} y={110}/>{phase>0&&<Ghost>{person(phase===1?0:1)}</Ghost>}{person(t)}<path className="study-baseline" d={`M136 ${hip-6} H192`}/>
  <Way phase={phase} from={[216,192]} bend={[242,186]} to={[252,164]}/>
  <Label x={74} y={98} lines={['Sağlam','destek']} end/><Label x={200} y={92} lines={['Pelvis dengeli']}/>{phase===1&&<Label x={234} y={142} lines={['Bacak yana açılır']} mark/>}</>;
}

function ElbowFlexion({t,phase}:Stage){
 const pose=(s:number):Pose=>({hip:[150,STAND],trunk:0,near:[3,-1],far:[-4,-6],armNear:[3,mix(8,142,s)],armFar:[-6,4]}),now=pose(t),before=pose(phase===1?0:1);
 return <><Floor/>{phase>0&&<Ghost><Person pose={before}/><Weight at={handOf(before,before.armNear)}/></Ghost>}<Person pose={now}/><Weight at={handOf(now,now.armNear)}/>
  <Way phase={phase} from={[174,110]} bend={[204,88]} to={[184,56]}/>
  <Label x={120} y={74} lines={['Üst kol','gövde yanında']} end/>{phase===0?<Label x={176} y={116} lines={['Hafif yük']}/>:<Label x={206} y={86} lines={phase===1?['Önkol kalkar']:['Yavaşça iner']} mark/>}</>;
}

/** The body from above, facing the top of the picture; the elbow stays under the shoulder. */
function External({t,phase,assisted}:Stage&{assisted?:boolean}){
 const right:Point=[208,136],left:Point=[128,136],angle=(s:number)=>mix(assisted?178:196,assisted?142:126,s),hand=(from:Point,s:number)=>move(from,angle(s),70);
 const arms=(s:number)=>{const working=hand(right,s),other=hand(left,s);return <g className="berg-person">
  {assisted?<><path className="figure-stick" d={line(move(other,-90,16),move(working,90,16))}/><path className="berg-far berg-leg" d={line(left,other)}/></>:<path className="berg-far berg-leg" d={line(left,[122,112])}/>}
  <path className="berg-near berg-leg" d={line(right,working)}/></g>;};
 const working=hand(right,t);
 return <>{!assisted&&<><path className="study-surface" d="M58 44 V92"/><path className="figure-band" d={line([60,68],working)}/></>}
  {phase>0&&<Ghost>{arms(phase===1?0:1)}</Ghost>}
  <ellipse className="figure-body" cx="168" cy="146" rx="52" ry="23"/>{arms(t)}<path className="berg-head" d="M162 125 l6 -9 l6 9 z"/><circle className="berg-head" cx="168" cy="140" r="17"/><Joint at={right}/>
  <Way phase={phase} from={assisted?[222,50]:[206,46]} bend={assisted?[250,52]:[258,48]} to={assisted?[270,74]:[280,86]}/>
  <path className="figure-lead" d="M214 142 L238 156"/><Label x={242} y={160} lines={assisted?['Dirsek','gövdeye yakın']:['Dirsek gövde','yanında, sabit']}/>
  {assisted?<Label x={168} y={26} lines={['Sağlam el çubukla yardım eder']} middle/>:<Label x={70} y={42} lines={['Hafif direnç']}/>}
  <Label x={168} y={204} lines={['Üstten görünüş']} middle/></>;
}

function Wrist({t,phase}:Stage){
 const wrist:Point=[210,112],hand=(s:number)=>{const a=mix(66,128,s),palm=move(wrist,a,34);return <><g className="berg-person"><path className="berg-near figure-hand" d={line(wrist,palm)}/><path className="berg-near figure-finger" d={line(palm,move(palm,a-62,15),move(move(palm,a-62,15),a-150,13))}/></g><Weight at={move(palm,a-88,12)}/></>;};
 return <><path className="study-surface" d={`M52 136 H198 V${GROUND+4} M70 136 V${GROUND+4}`}/>{phase>0&&<Ghost>{hand(phase===1?0:1)}</Ghost>}
  <g className="berg-person"><path className="berg-near figure-forearm" d={line([72,115],wrist)}/></g>{hand(t)}<Joint at={wrist}/>
  <Way phase={phase} from={[264,146]} bend={[282,112]} to={[262,76]}/>
  <Label x={50} y={92} lines={['Önkol masada, avuç aşağı']}/>{phase===0?<Label x={262} y={118} lines={['Bilek kenarda','serbest']}/>:<Label x={250} y={56} lines={phase===1?['El sırtı kalkar']:['Kontrollü iner']} mark/>}</>;
}

/** The hand from the thumb side, palm to the right. */
function Glide({t,phase}:Stage){
 const wrist:Point=[150,158],knuckle:Point=[150,100],finger=(s:number)=>{const middle=move(knuckle,180,34),tip=move(middle,180-98*s,24);return {middle,tip,end:move(tip,180-166*s,18)};},now=finger(t),before=finger(phase===1?0:1);
 const draw=(f:typeof now)=><g className="berg-person"><path className="berg-near figure-finger" d={line(knuckle,f.middle,f.tip,f.end)}/></g>;
 return <>{phase>0&&<Ghost>{draw(before)}</Ghost>}<g className="berg-person"><path className="berg-near figure-forearm" d={line([150,212],wrist)}/><path className="berg-near figure-palm" d={line(wrist,[150,106])}/><path className="berg-far figure-finger" d="M160 146 L178 126 L184 106"/></g>
  {draw(now)}<Joint at={knuckle}/><Joint at={now.middle}/><Joint at={now.tip}/><Joint at={wrist}/>
  <Way phase={phase} from={[172,26]} bend={[206,36]} to={[204,70]}/>
  <path className="figure-lead" d="M142 100 L118 100 M142 158 L118 158"/><Label x={114} y={97} lines={['Kök eklem','düz kalır']} end/><Label x={114} y={162} lines={['Bilek nötr']} end/>
  <Label x={218} y={62} lines={phase===1?['Orta ve uç','eklemler bükülür']:phase===2?['Parmaklar','nazikçe açılır']:['Parmaklar açık']} mark/></>;
}

function Typing({t,phase}:Stage){
 const pose=(s:number):Pose=>({hip:[112,146],trunk:0,near:[90,0],far:[84,2],armNear:[mix(6,24,s),mix(62,92,s)],armFar:[mix(2,32,s),mix(58,88,s)]});
 return <><Floor/><Chair x={104} arms={false}/>{phase>0&&<Ghost><Person pose={pose(phase===1?0:1)}/></Ghost>}<Person pose={pose(t)}/>
  <path className="study-surface" d={`M150 126 H290 M276 126 V${GROUND}`}/><rect className="figure-keys" x="154" y="116" width="42" height="7" rx="2.5"/><path className="figure-screen" d="M222 123 H252 M237 123 V112 M232 112 L240 64"/>
  {phase===1&&<><path className="figure-lead" d="M132 120 L176 146"/></>}
  <Label x={phase===1?180:264} y={phase===1?152:92} lines={phase===1?['Dirsek kenara','dayanmaz']:phase===2?['Eller klavyeden','çekilir']:['Klavye yakında']} mark={phase===1}/></>;
}

export function ExerciseFigure({exercise,t,phase}:Stage&{exercise:Exercise}){
 const {id,kind}=exercise,stage={t,phase};
 const drawing=kind==='sitstand'?<SitStand {...stage} arms={id==='supported-sitstand'}/>:kind==='walk'?<Walk {...stage} cue={id==='cue-walk'} rail={id==='foot-clearance'}/>:kind==='heel'?<Heel {...stage}/>:kind==='knee-flexion'?<KneeFlexion {...stage}/>:kind==='hip'?<Hip {...stage}/>:kind==='elbow'?<ElbowFlexion {...stage}/>:kind==='external'?<External {...stage} assisted={id==='assisted-external'}/>:kind==='wrist'?<Wrist {...stage}/>:kind==='glide'?<Glide {...stage}/>:<Typing {...stage}/>;
 return <svg className="exercise-figure" viewBox="0 0 360 220" role="img" aria-label={`${exercise.title}. ${exercise.steps[phase]}`}>{drawing}</svg>;
}

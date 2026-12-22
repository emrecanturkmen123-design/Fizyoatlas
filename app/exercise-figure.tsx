import {useId} from 'react';
import {Button} from '@/components/ui/button';
import {Arrow,Label,Lead,Scene,Spot,markAt,useDrawings} from './atlas-figure';
import type {XY} from './atlas-skin';
import type {Exercise} from './case-exercises';

/** 0: ready, 1: moving, 2: returning. `t` is how far the movement has gone, from 0 to 1. */
export type Phase=0|1|2;
interface Stage {t:number;phase:Phase}
/** The arrow of the movement, turned round while returning. */
const Way=({phase,points}:{phase:Phase;points:readonly XY[]})=>phase===0?null:<Arrow points={phase===1?points:[...points].reverse()}/>;
/** The way of a place of the body between two moments, seen `far` times as far from the joint. */
const path=(name:string,mark:string,centre:string|XY,far:number,from=.12,to=.88):XY[]=>[0,1,2,3,4].map(i=>{const t=from+(to-from)*i/4,p=markAt(name,mark,t),c=typeof centre==='string'?markAt(name,centre,t):centre;return [c[0]+(p[0]-c[0])*far,c[1]+(p[1]-c[1])*far];});
/** Phase 1 shows where the movement began, phase 2 where the return began. */
const before=(phase:Phase,first=0,last=1)=>phase===0?undefined:phase===1?first:last;
/** A dumbbell seen from its end. */
const Weight=({at,r}:{at:XY;r:number})=><g className="figure-weight"><circle cx={at[0]} cy={at[1]} r={r}/><circle cx={at[0]} cy={at[1]} r={r*.42}/></g>;

function SitStand({t,phase,arms=false}:Stage&{arms?:boolean}){
 return <><Scene name={arms?'sitstand-arms':'sitstand'} t={t} ghost={before(phase,.4,.6)}/>
  <Way phase={phase} points={[[232,150],[232,84]]}/>
  {phase===0?<Label x={214} y={212} lines={['Ayaklar zeminde']}/>:<Label x={246} y={112} lines={phase===1?['Gövde öne,','sonra ayağa kalk']:['Yavaş ve','kontrollü otur']}/>}</>;
}
function Walk({t,phase,cue,rail}:Stage&{cue?:boolean;rail?:boolean}){
 const p=phase===2?1-t*.5:t*.5;
 return <><Scene name={rail?'walk-rail':cue?'walk-cue':'walk'} t={p} ghost={before(phase,0,.4)}/>
  {phase===1&&<Arrow points={[[238,52],[296,52]]}/>}
  {phase===1&&rail&&<><Lead from={[262,190]} to={[224,216]}/><Label x={266} y={182} lines={['Ayak ucu','yere takılmaz']} mark/></>}
  {phase===1&&cue&&<Label x={262} y={190} lines={['Hedefe','bir adım']} mark/>}
  {phase===1&&!cue&&!rail&&<Label x={238} y={82} lines={['Rahat tempo,','kısa adımlar']}/>}
  {phase===0&&(rail?<Label x={226} y={82} lines={['Seçilmiş destek']}/>:cue?<Label x={246} y={206} lines={['Görsel hedef']} mark/>:<Label x={226} y={82} lines={['Düz ve','güvenli yol']}/>)}
  {phase===2&&<Label x={250} y={82} lines={cue||rail?['Dur, dengeyi','yeniden kur']:['Molada belirtileri','değerlendir']}/>}</>;
}
function Heel({t,phase}:Stage){
 const id=useId().replace(/:/g,'');
 return <><Scene name="heel" t={t} ghost={before(phase)}/>
  <clipPath id={id}><circle cx="268" cy="118" r="72"/></clipPath><circle className="figure-lens" cx="268" cy="118" r="72"/>
  <g clipPath={`url(#${id})`}><path d="M190 158 H346 V200 H190 Z" fill="#cfdee3"/><g transform="translate(152 -34)"><Scene name="heel-near" t={t} ghost={before(phase)}/></g></g>
  <Way phase={phase} points={[[212,150],[212,112]]}/>
  <Label x={268} y={210} lines={[phase===1?'Topuklar yükselir':phase===2?'Topuklar yavaşça iner':'İki ayağa dengeli yük']} middle/></>;
}
function KneeFlexion({t,phase}:Stage){
 return <><Scene name="knee" t={t} ghost={before(phase)}/><Spot at={markAt('knee','knee',t)}/>
  <Way phase={phase} points={path('knee','heel','knee',1.24)}/>
  <Label x={226} y={106} lines={['Sağlam destek']}/><Label x={104} y={132} lines={['Uyluk ve','gövde sabit']} end/></>;
}
function Hip({t,phase}:Stage){
 const a=markAt('hip','right',t),b=markAt('hip','left',t);
 return <><Scene name="hip" t={t} ghost={before(phase)}/><path className="study-baseline" d={`M${a[0]-16} ${a[1]} L${b[0]+16} ${b[1]}`}/>
  <Way phase={phase} points={path('hip','foot','right',1.1)}/>
  <Label x={252} y={92} lines={['Sağlam','destek']}/><Label x={a[0]-22} y={a[1]+4} lines={['Pelvis dengeli']} end/>{phase===1&&<Label x={108} y={164} lines={['Bacak yana açılır']} end mark/>}</>;
}
function ElbowFlexion({t,phase}:Stage){
 const ghost=before(phase);
 return <><Scene name="elbow" t={t} ghost={ghost}/>{ghost!==undefined&&<g className="figure-ghost"><Weight at={markAt('elbow','hand',ghost)} r={8}/></g>}<Weight at={markAt('elbow','hand',t)} r={8}/>
  <Way phase={phase} points={path('elbow','hand','elbow',1.5)}/>
  <Label x={134} y={84} lines={['Üst kol','gövde yanında']} end/>{phase===0?<Label x={186} y={150} lines={['Hafif yük']}/>:<Label x={226} y={104} lines={phase===1?['Önkol kalkar']:['Yavaşça iner']} mark/>}</>;
}
/** The body from above, facing the top of the picture; the elbow stays under the shoulder. */
function External({t,phase,assisted}:Stage&{assisted?:boolean}){
 const name=assisted?'assisted':'external',hand=markAt(name,'hand',t),elbow=markAt(name,'elbow',t),start=markAt(name,'hand',0);
 let stick='';if(assisted){const other=markAt(name,'other',t),l=Math.hypot(hand[0]-other[0],hand[1]-other[1]),u=[(hand[0]-other[0])/l,(hand[1]-other[1])/l];stick=`M${other[0]-u[0]*22} ${other[1]-u[1]*22} L${hand[0]+u[0]*18} ${hand[1]+u[1]*18}`;}
 return <><Scene name={name} t={t} ghost={before(phase)}/>
  {assisted?<path className="figure-stick" d={stick}/>:<><path className="study-surface" d={`M34 ${start[1]-24} V${start[1]+24}`}/><path className="figure-band" d={`M36 ${start[1]} L${hand[0].toFixed(1)} ${hand[1].toFixed(1)}`}/></>}
  <Way phase={phase} points={path(name,'hand','elbow',assisted?1.24:1.34)}/>
  <Lead from={[276,190]} to={elbow}/><Label x={262} y={204} lines={assisted?['Dirsek','gövdeye yakın']:['Dirsek gövde','yanında, sabit']}/>
  {assisted?<Label x={150} y={18} lines={['Sağlam el çubukla yardım eder']} middle/>:<Label x={24} y={start[1]-34} lines={['Hafif direnç']}/>}
  <Label x={150} y={240} lines={['Üstten görünüş']} middle/></>;
}
function Wrist({t,phase}:Stage){
 const ghost=before(phase);
 return <><Scene name="wrist" t={t} ghost={ghost}/>{ghost!==undefined&&<g className="figure-ghost"><Weight at={markAt('wrist','hand',ghost)} r={15}/></g>}<Weight at={markAt('wrist','hand',t)} r={15}/><Spot at={markAt('wrist','wrist',t)}/>
  <Way phase={phase} points={path('wrist','hand','wrist',2.5)}/>
  <Label x={24} y={236} lines={['Önkol masada, avuç aşağı']}/>{phase===0?<Label x={262} y={96} lines={['Bilek kenarda','serbest']}/>:<Label x={262} y={72} lines={phase===1?['El sırtı kalkar']:['Kontrollü iner']} mark/>}</>;
}
/** The hand from the thumb side, palm to the left. */
function Glide({t,phase}:Stage){
 const [wrist,knuckle,middle,end]=['wrist','mcp','pip','dip'].map(m=>markAt('glide',m,t));
 return <><Scene name="glide" t={t} ghost={before(phase)}/><Spot at={knuckle}/><Spot at={middle}/><Spot at={end}/><Spot at={wrist}/>
  <Way phase={phase} points={path('glide','dip','mcp',1.7)}/>
  <Lead from={[232,knuckle[1]]} to={knuckle}/><Lead from={[232,wrist[1]]} to={wrist}/><Label x={236} y={knuckle[1]-3} lines={['Kök eklem','düz kalır']}/><Label x={236} y={wrist[1]+4} lines={['Bilek nötr']}/>
  <Label x={124} y={54} lines={phase===1?['Orta ve uç','eklemler bükülür']:phase===2?['Parmaklar','nazikçe açılır']:['Parmaklar açık']} end mark/></>;
}
function Typing({t,phase}:Stage){
 return <><Scene name="typing" t={t} ghost={before(phase)}/>
  {phase===1&&<Lead from={[254,186]} to={[156,153]}/>}
  <Label x={phase===1?258:250} y={phase===1?188:66} lines={phase===1?['Dirsek kenara','dayanmaz']:phase===2?['Eller klavyeden','çekilir']:['Klavye yakında']} mark={phase===1}/></>;
}

/** The drawings that an exercise needs. */
export const exerciseDrawings=({id,kind}:Exercise):string[]=>kind==='sitstand'?[id==='supported-sitstand'?'sitstand-arms':'sitstand']:kind==='walk'?[id==='cue-walk'?'walk-cue':id==='foot-clearance'?'walk-rail':'walk']:kind==='heel'?['heel','heel-near']:kind==='knee-flexion'?['knee']:kind==='external'?[id==='assisted-external'?'assisted':'external']:[kind];
export function ExerciseFigure({exercise,t,phase}:Stage&{exercise:Exercise}){
 const {id,kind}=exercise,stage={t,phase},{ready,failed,retry}=useDrawings(exerciseDrawings(exercise));
 const drawing=kind==='sitstand'?<SitStand {...stage} arms={id==='supported-sitstand'}/>:kind==='walk'?<Walk {...stage} cue={id==='cue-walk'} rail={id==='foot-clearance'}/>:kind==='heel'?<Heel {...stage}/>:kind==='knee-flexion'?<KneeFlexion {...stage}/>:kind==='hip'?<Hip {...stage}/>:kind==='elbow'?<ElbowFlexion {...stage}/>:kind==='external'?<External {...stage} assisted={id==='assisted-external'}/>:kind==='wrist'?<Wrist {...stage}/>:kind==='glide'?<Glide {...stage}/>:<Typing {...stage}/>;
 return <><svg className="exercise-figure" viewBox="0 0 360 250" role="img" aria-label={`${exercise.title}. ${exercise.steps[phase]}`} aria-busy={!ready&&!failed}>{ready?drawing:!failed&&<Label x={180} y={128} lines={['Çizim hazırlanıyor…']} middle/>}</svg>
  {failed&&<p className="figure-failed" role="alert">Çizim yüklenemedi. <Button variant="outline" onClick={retry}>Yeniden dene</Button></p>}</>;
}

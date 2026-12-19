import type {ReactNode} from 'react';

type P={x:number;y:number};
const polar=(p:P,deg:number,r:number):P=>({x:p.x+Math.cos(deg*Math.PI/180)*r,y:p.y+Math.sin(deg*Math.PI/180)*r});
const path=(...points:P[])=>'M'+points.map(p=>`${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L');
const Limb=({d,trunk}:{d:string;trunk?:boolean})=><path className={'study-limb-line'+(trunk?' study-trunk-line':'')} d={d}/>;
const Head=({p}:{p:P})=><circle className="study-limb" cx={p.x} cy={p.y} r="21"/>;
const Mark=({p}:{p:P})=><circle className="study-target-dot" cx={p.x} cy={p.y} r="6"/>;
const Tape=({a,b}:{a:P;b:P})=><line className="study-goniometer-arm" data-active="true" x1={a.x} y1={a.y} x2={b.x} y2={b.y}/>;
const Text=({x,y,children}:{x:number;y:number;children:ReactNode})=><text x={x} y={y} textAnchor="middle">{children}</text>;
const floor=<path className="study-surface" d="M40 244 H320"/>;

/** Side view facing left; bend is positive forwards. Marks sit on the back, low first. */
function sagittal(bend:number,far:number,device:'tape'|'inclinometer',labels:readonly [string,string]){
 // The pelvis tilts less than the upper trunk, so S1 and T12 end at different angles.
 const pelvis={x:180,y:146},tilt=-90-bend*.45,dir=-90-bend,waist=polar(pelvis,tilt,30),neck=polar(waist,dir,46),head=polar(waist,dir,90);
 const low=polar(pelvis,tilt+90,24),high=polar(polar(waist,dir,far-30),dir+90,24),lowText=polar(low,tilt+90,62),highText=polar(high,dir+90,62);
 return <>{floor}<Limb d="M180 170 V230"/><Limb trunk d={path(pelvis,waist,neck)}/><Head p={head}/>
  {device==='tape'?<><Tape a={low} b={high}/><Mark p={low}/><Mark p={high}/></>:([[low,tilt],[high,dir]] as const).map(([p,angle],i)=>{const c=polar(p,angle+90,9);return <g key={i}><circle className="study-target" cx={c.x} cy={c.y} r="13"/><line className="study-landmark" x1={c.x} y1={c.y} x2={polar(c,angle,12).x} y2={polar(c,angle,12).y}/></g>;})}
  <Text x={Math.min(306,lowText.x)} y={lowText.y+16}>{labels[0]}</Text><Text x={Math.min(306,highText.x)} y={highText.y-2}>{labels[1]}</Text></>;
}
const drawings:Record<string,{view:string;draw:(phase:number)=>ReactNode}>={
 schober:{view:'Yandan görünüm · ayakta',draw:phase=>sagittal(phase?62:0,phase?58:40,'tape',['SIPS çizgisi',phase?'işaret uzaklaştı':'10 cm üstü'])},
 'schober-15':{view:'Yandan görünüm · ayakta',draw:phase=>sagittal([0,62,-22][phase],[56,76,46][phase],'tape',['SIPS çizgisi',['15 cm üstü','işaret uzaklaştı','işaret yaklaştı'][phase]])},
 inclinometer:{view:'Yandan görünüm · ayakta',draw:phase=>sagittal([0,62,-22][phase],60,'inclinometer',['S1','T12'])},
 wall:{view:'Yandan görünüm · ayakta',draw:phase=>{const x=phase?204:239,y=phase?62:56;return <>{floor}<path className="study-surface" d="M262 12 V244"/><Limb d="M238 168 V230"/><Limb trunk d="M238 146 V104"/><Limb d={`M236 100 L${x-2} ${y+18}`}/><circle className="study-limb" cx={x-21} cy={y+4} r="5"/><circle className="study-limb" cx={x} cy={y} r="21"/><circle className="study-target" cx={x} cy={y+2} r="4"/>
   {phase===1&&<Tape a={{x:x+21,y}} b={{x:260,y}}/>}<line className="study-baseline" x1={x} y1={y+2} x2={x} y2="22"/><line className="study-baseline" x1={x} y1="22" x2="260" y2="22"/><Text x={130} y={26}>tragus–duvar</Text><Text x={118} y={y+6}>{phase?'oksiput–duvar':'oksiput duvarda'}</Text></>;}},
 'lateral-fingertip':{view:'Önden görünüm · sırt duvarda',draw:phase=>{const pelvis={x:170,y:146},dir=-90+(phase?30:0),neck=polar(pelvis,dir,72),head=polar(pelvis,dir,114),shoulder=polar(neck,dir+90,34),hand=phase?{x:shoulder.x+6,y:shoulder.y+86}:{x:shoulder.x+4,y:shoulder.y+86},other=polar(neck,dir-90,34);
   return <>{floor}<Limb d="M156 166 V230"/><Limb d="M186 166 V230"/><Limb trunk d={path(pelvis,neck)}/><Limb d={path(shoulder,hand)}/><Limb d={path(other,{x:other.x-4,y:other.y+84})}/><Head p={head}/><Tape a={{x:hand.x,y:hand.y+14}} b={{x:hand.x,y:242}}/><Text x={Math.min(300,hand.x+52)} y={232}>yere mesafe</Text></>;}},
 chest:{view:'Önden görünüm',draw:phase=>{const w=phase?54:43;return <><circle className="study-limb" cx="180" cy="40" r="22"/><Limb d="M150 96 L104 74 L150 34"/><Limb d="M210 96 L256 74 L210 34"/><path className="study-limb" d={`M${180-w+6} 88 Q180 76 ${180+w-6} 88 Q${180+w+6} 130 ${180+w-8} 226 H${180-w+8} Q${180-w-6} 130 ${180-w+6} 88`}/><path className="study-goniometer-arm" fill="none" data-active="true" d={`M${180-w-1} 134 Q180 148 ${180+w+1} 134`}/><Text x={304} y={138}>4. interkostal</Text></>;}},
};
export const hasMeasureDrawing=(id:string)=>id in drawings;
export const measureView=(id:string)=>drawings[id].view;
export function SpineMeasureDrawing({id,title,phase,phaseName}:{id:string;title:string;phase:number;phaseName:string}){
 return <svg viewBox="0 0 360 250" role="img" aria-label={`${title}, ${drawings[id].view.toLocaleLowerCase('tr')}, ${phaseName.toLocaleLowerCase('tr')}`}>{drawings[id].draw(phase)}</svg>;
}

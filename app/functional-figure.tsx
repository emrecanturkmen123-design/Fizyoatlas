import {riseFrom} from './exercise-figure';
import {Chair,GROUND,Person,type Pose} from './stick-person';

const Watch=({x,y,text}:{x:number;y:number;text:string})=><g><circle className="figure-watch" cx={x} cy={y} r="11"/><path className="figure-watch" d={`M${x} ${y-11} v-5 M${x-4} ${y-17} h8 M${x} ${y} V${y-6} M${x} ${y} l4 3`}/><text className="figure-label" x={x+18} y={y+4}>{text}</text></g>;
const Counter=({done}:{done:number})=><g>{[0,1,2,3,4].map(i=><circle key={i} className={i<done?'figure-count figure-counted':'figure-count'} cx={262+i*17} cy="66" r="5.5"/>)}<text className="figure-label" x="296" y="92" textAnchor="middle">{done===5?'5 tekrar bitti':'5 tekrar'}</text></g>;
const walking:Omit<Pose,'hip'>={trunk:4,near:[24,8],far:[-14,-32],armNear:[-24,-8],armFar:[26,44],footFar:22};

/** Timed Up and Go and the five times sit-to-stand, one drawing for each stage. */
export function FunctionalFigure({kind,index,label}:{kind:'tug'|'sts';index:number;label:string}){
 const scene=kind==='tug'?<>
   <Chair x={62}/><path className="study-baseline" d={`M276 120 V${GROUND+4}`}/><text className="figure-label figure-mark" x="276" y="216" textAnchor="middle">3 m işaret</text>
   {index===0&&<><g className="figure-ghost"><Person pose={riseFrom(72,0,'arms')}/></g><Person pose={riseFrom(72,.56,'arms')}/><path className="study-motion" d="M164 108 V54 M155 65 L164 54 L173 65"/><Watch x={196} y={34} text="Süre başlar"/></>}
   {index===1&&<><Person pose={{...walking,hip:[176,109]}}/><path className="study-motion" d="M212 62 H262 M252 53 L262 62 L252 71"/></>}
   {index===2&&<><g transform="translate(424 0) scale(-1 1)"><Person pose={{...walking,hip:[212,109]}}/></g><path className="study-motion" d="M256 34 Q302 34 302 62 Q302 86 262 86 M273 77 L262 86 L273 95 M176 62 H126 M136 53 L126 62 L136 71"/></>}
   {index===3&&<><g className="figure-ghost"><Person pose={riseFrom(72,.56,'arms')}/></g><Person pose={riseFrom(72,0,'arms')}/><path className="study-motion" d="M164 54 V108 M155 97 L164 108 L173 97"/><Watch x={196} y={34} text="Süre durur"/></>}
  </>:<>
   <Chair x={112} arms={false}/>
   {index===1&&<g className="figure-ghost"><Person pose={riseFrom(122,.42)}/></g>}{index===2&&<g className="figure-ghost"><Person pose={riseFrom(122,.6)}/></g>}
   <Person pose={riseFrom(122,index===1?1:0)}/>
   {index===1&&<path className="study-motion" d="M216 112 V52 M207 63 L216 52 L225 63"/>}{index===2&&<path className="study-motion" d="M216 52 V112 M207 101 L216 112 L225 101"/>}
   <Counter done={index===3?5:index===2?1:0}/>{index===0&&<Watch x={226} y={34} text="Süre başlar"/>}{index===3&&<Watch x={226} y={34} text="Süre durur"/>}
  </>;
 return <svg viewBox="0 0 360 220" role="img" aria-label={label}><path className="study-surface" d={`M24 ${GROUND+4} H336`}/>{scene}</svg>;
}

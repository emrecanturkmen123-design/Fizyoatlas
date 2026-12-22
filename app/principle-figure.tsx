import {useId} from 'react';
import {PRINCIPLE_FORCE,PRINCIPLE_HOLD,PRINCIPLE_TABLE} from './muscle-principle-scene';

const TABLE=['#cfdee3','#b3c8d0','#9ab4be'],LIFT='M325 178 Q346 151 338 122';
/** The three steps of "Dereceler ve ilkeler", drawn from the 3D atlas by web/kas-testi-cekim.tsx. */
export function PrincipleFigure({index,label}:{index:number;label:string}){
 const marker=useId().replace(/:/g,''),picture=(file:string,opacity?:number)=><image href={`/measurements/ilkeler/${file}.svg`} width="360" height="250" opacity={opacity}/>;
 const arrow=(d:string,kind:'lift'|'force')=><><path d={d} fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round"/><path className={kind==='lift'?'study-motion':'study-force'} d={d} markerEnd={`url(#${marker}-${kind})`}/></>;
 return <svg viewBox="0 0 360 250" role="img" aria-label={`${label}. Yandan görünüm, sağ kol: önkol masada, el masanın kenarından dışarıda.`}>
  <defs>{(['lift','force'] as const).map(kind=><marker key={kind} id={`${marker}-${kind}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth={kind==='lift'?5:4} markerHeight={kind==='lift'?5:4} orient="auto"><path className={kind==='force'?'study-force-head':undefined} fill={kind==='lift'?'#921f3f':undefined} d="M0 0 L10 5 L0 10 z"/></marker>)}</defs>
  {PRINCIPLE_TABLE.map(([d,tone],i)=><path key={i} d={d} fill={TABLE[tone]}/>)}
  {index===1&&picture('dinlenme',.35)}{picture(index===0?'dinlenme':'ekstansiyon')}
  {index===1&&arrow(LIFT,'lift')}
  {index===2&&<>{picture('el')}{arrow('M'+PRINCIPLE_FORCE.map(p=>p.join(' ')).join(' L'),'force')}<circle className="study-target-dot" cx={PRINCIPLE_HOLD[0]} cy={PRINCIPLE_HOLD[1]} r="5"/></>}
 </svg>;
}

import {useId,useState} from 'react';
import {Button} from '@/components/ui/button';
import {ShoulderFlexionFigure} from './goniometer-figures';
import {RIGS,RigFigure} from './goniometer-rig';
import type {GoniometryMove} from './goniometry-data';

/** Shoulder flexion has its own figure; every other movement bends a scene of goniometer-rig.tsx. */
const view=(id:string)=>id==='shoulder-flexion'?'Yandan görünüm':RIGS[id].view;
export const hasDrawing=(id:string)=>id==='shoulder-flexion'||id in RIGS;
const PARTS=[['axis','Eksen'],['fixed','Sabit kol'],['moving','Hareketli kol']] as const;

export function GoniometerDrawing({move,angle,focus,showAngle=true,clear}:{move:GoniometryMove;angle:number;focus?:'axis'|'fixed'|'moving';showAngle?:boolean;clear?:number}){
 if(move.id==='shoulder-flexion')return <ShoulderFlexionFigure angle={angle} clear={clear} focus={focus} showAngle={showAngle}/>;
 return <RigFigure move={move.id} title={move.title} expected={move.expected} angle={angle} clear={clear} focus={focus} showAngle={showAngle}/>;
}

export function Goniometer({move}:{move:GoniometryMove}){
 const id=useId(),[angle,setAngle]=useState(Math.round(move.expected/2/5)*5),[focus,setFocus]=useState<'axis'|'fixed'|'moving'>('axis'),[clear,setClear]=useState(0);
 return <figure className="clinical-study-diagram clinical-measure-graphic">
  <GoniometerDrawing move={move} angle={angle} focus={focus} clear={clear/100}/>
  <figcaption>{move.title} · {view(move.id)} · Eğitim şeması</figcaption>
  <div className="clinical-angle-controls">
   <label htmlFor={id}>Hareket açısı <output htmlFor={id}>{angle}°</output></label>
   <input id={id} type="range" min="0" max={move.expected} value={angle} onChange={event=>setAngle(Number(event.target.value))}/>
   <label htmlFor={id+'clear'}>Saydamlık · altındaki iskelet <output htmlFor={id+'clear'}>%{clear}</output></label>
    <input id={id+'clear'} type="range" min="0" max="100" step="5" value={clear} aria-valuetext={`Yüzde ${clear}`} onChange={event=>setClear(Number(event.target.value))}/>
   <div className="clinical-study-actions">{PARTS.map(([part,label])=><Button key={part} variant={focus===part?'default':'outline'} aria-pressed={focus===part} onClick={()=>setFocus(part)}>{label}</Button>)}</div>
   <p>{move[focus]}.</p>
  </div>
 </figure>;
}

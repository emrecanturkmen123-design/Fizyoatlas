import {useId} from 'react';
import {REFLEX_SCENES} from './reflex-scenes';

type P=readonly number[];
const TABLE=['#cfdee3','#b3c8d0','#9ab4be'];
type Label={x:number;y:number;end?:boolean};
/** The patient, the examiner's hand and both poses are drawn from the 3D atlas by web/refleks-cekim.tsx: public/measurements/refleks. */
const figures:Record<string,{view:string;/** Label places: struck point and response. */hit:Label;answer:Label&{lines:readonly string[]};/** Handle on the other side of the head. */flip?:boolean;/** The response passes in front of the body. */front?:boolean}>={
 C5:{view:'Yandan görünüm · sağ kol',flip:true,hit:{x:214,y:96},answer:{x:248,y:172,lines:['Dirsek','fleksiyonu']}},
 C6:{view:'Yandan görünüm · sağ kol',flip:true,hit:{x:214,y:96},answer:{x:248,y:166,lines:['Dirsek','fleksiyonu, hafif','supinasyon']}},
 C7:{view:'Yandan görünüm · sağ kol',front:true,hit:{x:106,y:112,end:true},answer:{x:250,y:166,lines:['Dirsek','ekstansiyonu']}},
 L4:{view:'Yandan görünüm · oturarak, sağ bacak',hit:{x:236,y:112},answer:{x:262,y:214,lines:['Diz','ekstansiyonu']}},
 S1:{view:'Yandan görünüm · oturarak, sağ ayak',hit:{x:214,y:150},answer:{x:240,y:184,lines:['Plantar','fleksiyon']}},
};
export const reflexView=(level:string)=>figures[level].view;
const line=(points:readonly P[])=>'M'+points.map(p=>p.join(' ')).join(' L');

/** Reflex hammer whose rubber edge touches the struck point; drawn falling along +x. */
function Hammer({at:[x,y],blow,flip}:{at:P;blow:number;flip?:boolean}){
 return <g transform={`translate(${x} ${y}) rotate(${blow})${flip?' scale(1 -1)':''}`}>
  <path d="M-10 4 L-13 46" stroke="#fff" strokeWidth="6.4" strokeLinecap="round"/><path d="M-10 4 L-13 46" stroke="#5f7680" strokeWidth="3.6" strokeLinecap="round"/><path d="M-11.8 26 L-13 46" stroke="#34505b" strokeWidth="5.6" strokeLinecap="round"/>
  <path d="M-1.6 -1.6 Q0 0 -1.6 1.6 L-15 8.6 Q-18 9.4 -18 6.4 V-6.4 Q-18 -9.4 -15 -8.6Z" fill="#c9563a" stroke="#7c2d1c" strokeWidth="1.1" strokeLinejoin="round"/>
 </g>;
}

export function ReflexDrawing({level,title,where,response}:{level:string;title:string;where:string;response:string}){
 const marker=useId().replace(/:/g,''),{view,hit,answer,flip,front}=figures[level],{strike,blow,swing,table,hand}=REFLEX_SCENES[level],picture=(end:string,opacity?:number)=><image href={`/measurements/refleks/${level}${end}.svg`} width="360" height="250" opacity={opacity}/>;
 return <svg viewBox="0 0 360 250" role="img" aria-label={`${title} refleksi, ${view.toLocaleLowerCase('tr')}. Çekicin vurduğu nokta: ${where}. Beklenen yanıt: ${response}.`}>
  <defs><marker id={marker} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path className="reflex-arrow-head" d="M0 0 L10 5 L0 10 z"/></marker></defs>
  {table.map(([d,tone],i)=><path key={i} d={d} fill={TABLE[tone]}/>)}
  {!front&&picture('-yanit',.42)}{picture('')}{front&&picture('-yanit',.5)}{hand&&picture('-el')}
  <path d={line(swing)} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round"/><path className="reflex-arrow" d={line(swing)} markerEnd={`url(#${marker})`}/>
  <Hammer at={strike} blow={blow} flip={flip}/>
  <path className="reflex-lead" d={`M${hit.x+(hit.end?3:-3)} ${hit.y-4} L${strike[0]} ${strike[1]}`}/>
  <circle className="reflex-hit" cx={strike[0]} cy={strike[1]} r="3.6"/>
  <text className="reflex-label reflex-label-hit" x={hit.x} y={hit.y} textAnchor={hit.end?'end':'start'}>Vuruş noktası</text>
  <text className="reflex-label" x={answer.x} y={answer.y} textAnchor={answer.end?'end':'start'}>{answer.lines.map((text,i)=><tspan key={text} x={answer.x} dy={i?13:0}>{text}</tspan>)}</text>
 </svg>;
}

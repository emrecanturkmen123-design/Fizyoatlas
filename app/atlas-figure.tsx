import {memo,useEffect,useId,useState,type ReactNode} from 'react';
import type {XY} from './atlas-skin';
import {ATLAS_FIGURES} from './atlas-figure-scenes';
import {ATLAS_SHEETS} from './atlas-figure-sheets';

/** Pictures of the case exercises, the timed tests and the Berg scale. web/egzersiz-cekim.tsx poses them on the 3D atlas and web/figur-render.py renders them:
 * public/measurements/egzersiz. An exercise is a sheet of moments from start to end; between two of them one fades into the other. */
export const ACROSS=4;
const pictures=new Set<string>(),tasks=new Map<string,Promise<void>>(),files=(name:string)=>ATLAS_FIGURES[name].back.length?[`${name}.webp`,`${name}-oda.webp`]:[`${name}.webp`];
function load(file:string){
 let task=tasks.get(file);
 if(!task){task=new Promise<void>((done,fail)=>{const image=new Image();image.onload=()=>{pictures.add(file);done();};image.onerror=()=>fail(Error(file));image.src='/measurements/egzersiz/'+file;});tasks.set(file,task);task.catch(()=>tasks.delete(file));}
 return task;
}
/** Marks the pictures as fetched, for pages drawn without a network. */
export const keepDrawing=(name:string)=>{for(const f of files(name))pictures.add(f);};
/** Fetches the drawings; `failed` stays until `retry`. */
export function useDrawings(names:readonly string[]){
 const key=names.flatMap(files).join(),[,setLoaded]=useState(0),[failed,setFailed]=useState(''),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let on=true;setFailed('');const missing=key.split(',').filter(n=>!pictures.has(n));if(missing.length)Promise.all(missing.map(load)).then(()=>{if(on)setLoaded(n=>n+1);},()=>{if(on)setFailed(key);});return()=>{on=false;};},[key,attempt]);
 return {ready:key.split(',').every(n=>pictures.has(n)),failed:failed===key,retry:()=>setAttempt(n=>n+1)};
}

const moment=(keys:readonly number[],t:number)=>{let k=0;while(k<keys.length-1&&t>=keys[k+1]-1e-6)k++;return {k,part:k<keys.length-1?(t-keys[k])/(keys[k+1]-keys[k]):0};};
const Moment=({name,k}:{name:string;k:number})=>{const [x,y,w,h,n]=ATLAS_SHEETS[name];return <svg x={x} y={y} width={w} height={h} viewBox={`${k%ACROSS*w} ${Math.floor(k/ACROSS)*h} ${w} ${h}`}><image href={`/measurements/egzersiz/${name}.webp`} width={w*ACROSS} height={h*Math.ceil(n/ACROSS)}/></svg>;};
/** A moment of the movement. `still`: the nearest picture alone, for a position that stays. */
const Body=memo(function Body({name,t,still}:{name:string;t:number;still?:boolean}){
 const last=ATLAS_SHEETS[name][4]-1,at=Math.max(0,Math.min(1,t))*last,k=still?Math.round(at):Math.min(last,Math.floor(at+.02)),part=still?0:at-k;
 return <><Moment name={name} k={k}/>{part>.02&&<g opacity={part.toFixed(2)}><Moment name={name} k={k+1}/></g>}</>;
});
/** Where a named place of the body is at this moment. */
export function markAt(name:string,mark:string,t=0):XY{const {keys,marks}=ATLAS_FIGURES[name],{k,part}=moment(keys,t),a=marks[k][mark],b=marks[Math.min(k+1,marks.length-1)][mark];return [a[0]+(b[0]-a[0])*part,a[1]+(b[1]-a[1])*part];}

const TABLE=['#cfdee3','#b3c8d0','#9ab4be'],ORANGE=['#dd9d47','#bd7d2b','#986219'],DARK=['#8d6b70','#6c484d','#543739'],TONES:Record<string,string[]>={cue:ORANGE,mark:ORANGE,keys:DARK,screen:DARK};
const Faces=({faces,tones=TABLE}:{faces:readonly (readonly [string,number])[];tones?:string[]})=><>{faces.map(([d,tone],i)=><path key={i} d={d} fill={tones[tone]}/>)}</>;
/** The room around the body, the previous position and the body itself. `under` lies behind the body, children in front of it. */
export function Scene({name,t=0,ghost,ghostName=name,under}:{name:string;t?:number;/** Moment of the faint earlier position. */ghost?:number;ghostName?:string;under?:ReactNode}){
 const {things,keys}=ATLAS_FIGURES[name],still=keys.length===1,picture=(n:string)=><image href={`/measurements/egzersiz/${n}.webp`} width="360" height="250"/>,body=(n:string,at:number,pale?:boolean)=>still?picture(n+(pale?'-soluk':'')):<Body name={n} t={at} still={pale}/>;
 return <>{ATLAS_FIGURES[name].back.length>0&&picture(name+'-oda')}{(Object.entries(things) as [string,[string,number][]][]).map(([key,faces])=><g key={key} className={'figure-'+key}><Faces faces={faces} tones={TONES[key]}/></g>)}{under}
  {ghost!==undefined&&<g className="figure-ghost">{body(ghostName,ghost,true)}</g>}{body(name,t)}</>;
}

/** An arrow through the points; two points make a straight one. */
export function Arrow({points}:{points:readonly XY[]}){
 const id='m'+useId().replace(/:/g,''),n=points.length,at=(i:number)=>points[Math.max(0,Math.min(n-1,i))],f=(x:number)=>+x.toFixed(1);
 let d='M'+points[0].map(f).join(' ');for(let i=0;i<n-1;i++){const [a,b,c,e]=[at(i-1),at(i),at(i+1),at(i+2)];d+=` C${[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,c[0],c[1]].map(f).join(' ')}`;}
 return <g><marker id={id} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path className="atlas-arrow-head" d="M0 0 L10 5 L0 10 z"/></marker><path d={d} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round"/><path className="study-motion atlas-arrow" d={d} markerEnd={`url(#${id})`}/></g>;
}
export const Label=({x,y,lines,end,middle,mark}:{x:number;y:number;lines:readonly string[];end?:boolean;middle?:boolean;mark?:boolean})=><text className={mark?'figure-label figure-mark':'figure-label'} x={x} y={y} textAnchor={middle?'middle':end?'end':'start'}>{lines.map((text,i)=><tspan key={text} x={x} dy={i?14:0}>{text}</tspan>)}</text>;
export const Lead=({from,to}:{from:XY;to:XY})=><path className="figure-lead" d={`M${from.join(' ')} L${to.map(v=>+v.toFixed(1)).join(' ')}`}/>;
/** A place on the skin that a label names. */
export const Spot=({at}:{at:XY})=><circle className="figure-joint" cx={+at[0].toFixed(1)} cy={+at[1].toFixed(1)} r="3.6"/>;

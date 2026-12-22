import {memo,useEffect,useId,useState,type ReactNode} from 'react';
import {Skin,unpack,type Chain,type XY} from './atlas-skin';
import {ATLAS_FIGURES} from './atlas-figure-scenes';
import type {SkinLayer} from './goniometer-scenes';

/** Pictures of the case exercises, the timed tests and the Berg scale. web/egzersiz-cekim.tsx makes them from the 3D atlas: public/measurements/egzersiz.
 * An exercise is drawn at several moments; between two of them every point of the drawing moves on (`moves`). */
export interface Drawing {layers:SkinLayer[];moves:Partial<Record<keyof SkinLayer,string>>[]}
const drawings=new Map<string,Drawing>(),tasks=new Map<string,Promise<Drawing>>();
/** Puts a drawing in place without the network. */
export const keepDrawing=(name:string,drawing:Drawing)=>{drawings.set(name,drawing);};
function load(name:string){
 let task=tasks.get(name);
 if(!task){task=fetch(`/measurements/egzersiz/${name}.json`).then(r=>{if(!r.ok)throw Error(name);return r.json() as Promise<Drawing>;}).then(d=>{drawings.set(name,d);return d;});tasks.set(name,task);task.catch(()=>tasks.delete(name));}
 return task;
}
/** Fetches the drawings; `failed` stays until `retry`. */
export function useDrawings(names:readonly string[]){
 const key=names.join(),[,setLoaded]=useState(0),[failed,setFailed]=useState(''),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let on=true;setFailed('');const missing=key.split(',').filter(n=>!drawings.has(n));if(missing.length)Promise.all(missing.map(load)).then(()=>{if(on)setLoaded(n=>n+1);},()=>{if(on)setFailed(key);});return()=>{on=false;};},[key,attempt]);
 return {ready:names.every(n=>drawings.has(n)),failed:failed===key,retry:()=>setAttempt(n=>n+1)};
}

const ways=new WeakMap<Drawing,Map<XY,XY>[]>();
/** The way of every point from one drawn moment to the next. */
function wayOf(drawing:Drawing,k:number){
 let all=ways.get(drawing);if(!all)ways.set(drawing,all=[]);
 return all[k]??=new Map((Object.entries(drawing.moves[k]) as [keyof SkinLayer,string][]).flatMap(([shape,text])=>{const to=unpack(text);return unpack(drawing.layers[k][shape]??'').flatMap((loop,i)=>loop.map((p,j)=>[p,to[i][j]] as const));}));
}
const moment=(keys:readonly number[],t:number)=>{let k=0;while(k<keys.length-1&&t>=keys[k+1]-1e-6)k++;return {k,part:k<keys.length-1?(t-keys[k])/(keys[k+1]-keys[k]):0};};
const Body=memo(function Body({name,t}:{name:string;t:number}){
 const id=useId().replace(/:/g,''),drawing=drawings.get(name);if(!drawing)return null;
 const {k,part}=moment(ATLAS_FIGURES[name].keys,t);let chain:Chain=[];
 if(part>.002){const way=wayOf(drawing,k);chain=[{at:[0,0],deg:0,swell:p=>{const m=way.get(p);return m?[p[0]+m[0]*part,p[1]+m[1]*part]:p;}}];}
 return <Skin id={'a'+id} layer={drawing.layers[k]} chain={chain}/>;
});
/** Where a named place of the body is at this moment. */
export function markAt(name:string,mark:string,t=0):XY{const {keys,marks}=ATLAS_FIGURES[name],{k,part}=moment(keys,t),a=marks[k][mark],b=marks[Math.min(k+1,marks.length-1)][mark];return [a[0]+(b[0]-a[0])*part,a[1]+(b[1]-a[1])*part];}

const TABLE=['#cfdee3','#b3c8d0','#9ab4be'],ORANGE=['#dd9d47','#bd7d2b','#986219'],DARK=['#8d6b70','#6c484d','#543739'],TONES:Record<string,string[]>={cue:ORANGE,mark:ORANGE,keys:DARK,screen:DARK};
const Faces=({faces,tones=TABLE}:{faces:readonly (readonly [string,number])[];tones?:string[]})=><>{faces.map(([d,tone],i)=><path key={i} d={d} fill={tones[tone]}/>)}</>;
/** The room around the body, the previous position and the body itself. `under` lies behind the body, children in front of it. */
export function Scene({name,t=0,ghost,ghostName=name,under}:{name:string;t?:number;/** Moment of the faint earlier position. */ghost?:number;ghostName?:string;under?:ReactNode}){
 const {back,front,things,keys}=ATLAS_FIGURES[name],still=keys.length===1,body=(n:string,at:number)=>still?<image href={`/measurements/egzersiz/${n}.svg`} width="360" height="250"/>:<Body name={n} t={at}/>;
 return <><Faces faces={back}/>{(Object.entries(things) as [string,[string,number][]][]).map(([key,faces])=><g key={key} className={'figure-'+key}><Faces faces={faces} tones={TONES[key]}/></g>)}{under}
  {ghost!==undefined&&<g className="figure-ghost">{body(ghostName,ghost)}</g>}{body(name,t)}<Faces faces={front}/></>;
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

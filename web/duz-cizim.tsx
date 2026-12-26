import {trace,type Chain} from '../app/atlas-skin';

/** Development only: the flat drawing of the traced skin. The capture pages use it to place the marks; the site shows the pictures of web/figur-render.py. */
export interface SkinLayer {base:string;edge?:string;s1:string;s2:string;s3:string;hi:string;line:string;cloth:string;hair:string;lip:string;eye:string;iris:string}
const TONE={skin:'#ecbd9f',line:'#8f5a47',cloth:'#4d8da2'};
export function Skin({id,layer,chain,over,tone=TONE}:{tone?:typeof TONE;id:string;layer:SkinLayer;chain:Chain;/** Clip of the body this layer lies on. */over?:string}){
 const base=trace(layer.base,chain),shape=(key:keyof SkinLayer)=>trace(layer[key]??'',chain);
 return <g>{over&&<g clipPath={`url(#${over})`}><path d={base} transform="translate(1.4 2.4)" fill="#5f3323" opacity=".38" filter={`url(#${id}soft)`}/></g>}<clipPath id={id}><path d={base}/></clipPath><path d={base} fill={tone.skin}/>
  <g clipPath={`url(#${id})`}>
   <path d={shape('cloth')} fill={tone.cloth}/><path d={shape('lip')} fill="#c9796b"/><path d={shape('eye')} fill="#fdfaf6"/><path d={shape('iris')} fill="#4a3027"/><path d={shape('hair')} fill="#6b4c3c"/>
   <g filter={`url(#${id}soft)`}><path d={shape('hi')} fill="#fff4ea" opacity=".42"/><path d={shape('s1')} fill="#a75f43" opacity=".2"/><path d={shape('s2')} fill="#8d4a33" opacity=".24"/><path d={shape('s3')} fill="#6f3524" opacity=".3"/></g>
   <path d={shape('line')} fill={tone.line} opacity=".75"/>
  </g>
  <filter id={id+'soft'} x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.1"/></filter>
  <path d={layer.edge?trace(layer.edge,chain,true):base} fill="none" stroke={tone.line} strokeWidth=".9" strokeLinejoin="round" strokeLinecap="round"/></g>;
}

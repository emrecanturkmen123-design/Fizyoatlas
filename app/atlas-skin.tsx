import type {SkinLayer} from './goniometer-scenes';

/** Draws the skin traced from the 3D atlas. The traced points can be moved before the smooth outline is laid through them. */
export type XY=readonly [number,number];
const RAD=Math.PI/180;
export const turn=(p:XY,c:XY,deg:number):XY=>{const s=Math.sin(deg*RAD),k=Math.cos(deg*RAD),x=p[0]-c[0],y=p[1]-c[1];return [c[0]+x*k-y*s,c[1]+x*s+y*k];};

/** `toward` is the screen direction of the moving side; skin within `soft` of the joint turns part of the way.
 * Without `soft` the whole layer turns. */
interface Joint {at:XY;deg:number;toward?:number;soft?:number;only?:(p:XY)=>boolean;/** Moves skin points before the joints turn them. */swell?:(p:XY)=>XY}
export type Chain=readonly Joint[];
export function bendSkin(chain:Chain,p:XY):XY{let q=p;for(let i=chain.length-1;i>=0;i--){const j=chain[i];if(j.swell)q=j.swell(q);if(!j.deg||j.only&&!j.only(p))continue;if(!j.soft||j.toward===undefined){q=turn(q,j.at,j.deg);continue;}
 const along=(p[0]-j.at[0])*Math.cos(j.toward*RAD)+(p[1]-j.at[1])*Math.sin(j.toward*RAD),t=Math.max(0,Math.min(1,(along+j.soft)/(2*j.soft)));q=turn(q,j.at,j.deg*t*t*(3-2*t));}return q;}


const unpacked=new Map<string,XY[][]>();
export const unpack=(text:string)=>{let loops=unpacked.get(text);if(!loops){loops=text?text.split('|').map(loop=>{const n=loop.split(' ').map(Number),out:XY[]=[];let x=0,y=0;for(let i=0;i<n.length;i+=2){x+=n[i];y+=n[i+1];out.push([x/10,y/10]);}return out;}):[];unpacked.set(text,loops);}return loops;};
/** Smooth path through the bent points. */
export function trace(text:string,chain:Chain,open=false){
 return unpack(text).map(loop=>{const p=chain.length?loop.map(q=>bendSkin(chain,q)):loop,n=p.length,at=(i:number)=>open?p[Math.max(0,Math.min(n-1,i))]:p[(i+n)%n],f=(x:number)=>x.toFixed(1);
  let d='M'+p[0].map(f).join(' ');for(let i=0;i<(open?n-1:n);i++){const [a,b,c,e]=[at(i-1),at(i),at(i+1),at(i+2)],len=Math.hypot(c[0]-b[0],c[1]-b[1])/3,dir=(u:XY,v:XY)=>{const l=Math.hypot(v[0]-u[0],v[1]-u[1])||1;return [(v[0]-u[0])/l*len,(v[1]-u[1])/l*len];},m=dir(a,c),k=dir(b,e);
   d+='C'+[b[0]+m[0],b[1]+m[1],c[0]-k[0],c[1]-k[1],c[0],c[1]].map(f).join(' ');}
  return open?d:d+'Z';}).join('');
}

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

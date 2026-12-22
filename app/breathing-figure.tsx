import {BREATH_PHASES,LUNG_CAPACITIES,LUNG_VOLUMES,litres,litreText,VOLUME_ORDER,type BreathMuscle} from './breathing-data';

export type BreathView='front'|'side';
/** Rib lift and diaphragm descent of each phase, 0 at the end of a quiet breath out. Drawn larger than life. */
const MOTION:Record<string,{lift:number;drop:number;belly:number}>={rest:{lift:0,drop:0,belly:0},quiet:{lift:.4,drop:.45,belly:.6},deep:{lift:1,drop:1,belly:.8},forced:{lift:-.5,drop:-.5,belly:-.9}};
const f=(n:number)=>n.toFixed(1);
const CX=180,RIBS=[0,1,2,3,4,5,6,7];

function Front({lift,drop,belly,on}:{lift:number;drop:number;belly:number;on:(m:BreathMuscle)=>string}){
 // Bucket handle: the side of each rib swings up and out, more in the lower ribs.
 const ribs=RIBS.map(i=>{const k=i/7,wide=(34+58*Math.sin(Math.min(1,k*.92+.16)*Math.PI/2))*(1+.1*lift*(.4+k)),inner=58+i*13-lift*3,side=74+i*17-lift*(4+k*9);return {i,wide,inner,side};});
 const low=ribs[7],edge=low.wide-3,rim=low.side+4,dome=138+drop*24;
 // Each half dome runs from the midline over its top to the costal margin; the lung rests on the same line.
 const top=dome-22,mid=dome+8,domePath=`M${f(CX-edge)} ${f(rim)} C${f(CX-edge*.97)} ${f(top+6)} ${f(CX-edge*.36)} ${f(top)} ${CX} ${f(mid)} C${f(CX+edge*.36)} ${f(top)} ${f(CX+edge*.97)} ${f(top+6)} ${f(CX+edge)} ${f(rim)}`;
 const lung=(s:1|-1)=>{const x=(n:number)=>f(CX+s*n);return `M${x(15)} ${f(56-lift*3)} C${x(28)} ${f(42-lift*3)} ${x(ribs[1].wide*.8)} ${f(62-lift*3)} ${x(ribs[3].wide*.9)} ${f(98-lift*4)} C${x(ribs[5].wide*.95)} ${f(122-lift*4)} ${x(edge*.98)} ${f(rim-24)} ${x(edge)} ${f(rim)} C${x(edge*.97)} ${f(top+6)} ${x(edge*.36)} ${f(top)} ${CX} ${f(mid)} Z`;};
 const waist=edge-9+belly*4;
 return <>
  <path className="breath-body" d={`M156 8 V30 C152 42 118 44 98 54 C80 62 74 82 ${f(CX-ribs[4].wide-10)} 112 C${f(CX-ribs[6].wide-13)} 150 ${f(CX-edge-10)} 176 ${f(CX-waist-8)} 206 C${f(CX-waist-8)} 226 ${f(CX-edge-6)} 240 ${f(CX-edge-10)} 256 H${f(CX+edge+10)} C${f(CX+edge+6)} 240 ${f(CX+waist+8)} 226 ${f(CX+waist+8)} 206 C${f(CX+edge+10)} 176 ${f(CX+ribs[6].wide+13)} 150 ${f(CX+ribs[4].wide+10)} 112 C286 82 280 62 262 54 C242 44 208 42 204 30 V8 Z`}/>
  <path className="breath-spine" d="M180 10 V250"/>
  {([1,-1] as const).map(s=><path key={s} className="breath-lung" d={lung(s)}/>)}
  {([1,-1] as const).flatMap(s=>ribs.map(r=>{const x=(n:number)=>f(CX+s*n);return <path key={`${s}${r.i}`} className="breath-rib" d={`M${x([7,7,7,7,7,7,15,32][r.i])} ${f(r.inner+[0,0,0,0,0,0,1,4][r.i])} C${x(r.wide*.55)} ${f(r.inner-7+r.i)} ${x(r.wide)} ${f(r.side-16)} ${x(r.wide)} ${f(r.side)}`}/>;}))}
  {([1,-1] as const).flatMap(s=>ribs.slice(0,7).map((r,i)=>{const n=ribs[i+1],a=r.wide*.86,b=n.wide*.72;return <path key={`m${s}${i}`} className={on('intercostals')} d={`M${f(CX+s*a)} ${f(r.side-12)} L${f(CX+s*b)} ${f(n.side-19)} M${f(CX+s*(a-9))} ${f(r.side-17)} L${f(CX+s*(b-9))} ${f(n.side-23)}`}/>;}))}
  <path className="breath-sternum" d={`M180 ${f(54-lift*3)} V${f(134-lift*3)}`}/>
  {([1,-1] as const).map(s=><g key={'n'+s}><path className={on('scalenes')} d={`M${CX+s*5} 16 L${f(CX+s*26)} ${f(59-lift*3)} M${CX+s*5} 26 L${f(CX+s*19)} ${f(58-lift*3)}`}/><path className={on('neck')} d={`M${CX+s*23} 6 L${f(CX+s*7)} ${f(53-lift*3)}`}/></g>)}
  {([1,-1] as const).map(s=><path key={'a'+s} className={on('abdominals')} d={`M${CX+s*11} ${f(dome+44)} V248 M${f(CX+s*(waist-4))} ${f(rim+12)} L${CX+s*24} 232 M${f(CX+s*(waist-8))} ${f(rim+34)} L${CX+s*34} 246`}/>)}
  <path className={on('diaphragm')+' breath-dome'} d={domePath}/>
 </>;
}
function Side({lift,drop,belly,on}:{lift:number;drop:number;belly:number;on:(m:BreathMuscle)=>string}){
 // Pump handle: the front end of each rib moves up and forwards with the sternum.
 const back=(i:number)=>[128-Math.sin((i+.6)/8*Math.PI)*13,56+i*14] as const,front=(i:number)=>[200+i*5.5+lift*(5+i*1.4),76+i*13.5-lift*(7+i*.4)] as const;
 const xiphoid=front(6),spine=[134,186] as const,dome=132+drop*25,abdomen=240+belly*13;
 const [f0,f3]=[front(0),front(3)];
 return <>
  <path className="breath-body" d={`M136 8 C130 26 128 34 118 44 C100 62 98 100 104 130 C110 160 120 176 116 200 C112 222 108 240 110 256 H${f(232+belly*5)} C${f(abdomen)} 238 ${f(abdomen+2)} 212 ${f(xiphoid[0]+6)} ${f(xiphoid[1]+22)} C${f(xiphoid[0]+16)} ${f(xiphoid[1]-12)} ${f(f3[0]+16)} ${f(f3[1]-8)} ${f(f0[0]+8)} ${f(f0[1]-12)} C190 52 178 44 178 8 Z`}/>
  <path className="breath-lung" d={`M152 ${f(52-lift*3)} C176 ${f(50-lift*4)} ${f(f0[0]+2)} ${f(f0[1]+6)} ${f(f3[0]-4)} ${f(f3[1]+6)} C${f(xiphoid[0]-4)} ${f(xiphoid[1]-20)} ${f(xiphoid[0]-4)} ${f(xiphoid[1]-10)} ${f(xiphoid[0]-7)} ${f(xiphoid[1]-3)} C${f(xiphoid[0]-26)} ${f(dome-4)} 168 ${f(dome-8)} 150 ${f(dome+12)} C142 ${f(dome+24)} 138 ${f(dome+34)} 135 ${f(dome+36)} C124 140 118 82 152 ${f(52-lift*3)} Z`}/>
  <path className="breath-spine" d="M146 8 C144 34 120 64 116 100 C114 136 136 168 136 196 C136 220 126 236 126 252"/>
  {RIBS.slice(0,7).map(i=>{const [a,b]=back(i),[c,e]=front(i);return <path key={i} className="breath-rib" d={`M${f(a)} ${f(b)} C${f(a+26)} ${f(b+4)} ${f(c-34)} ${f(e+7+i)} ${f(c)} ${f(e)}`}/>;})}
  {RIBS.slice(0,6).map(i=>{const [a,b]=back(i),[c,e]=front(i),x=(a+c)/2-4,y=(b+e)/2+5;return <path key={'m'+i} className={on('intercostals')} d={`M${f(x-14)} ${f(y-2)} l9 11 M${f(x+2)} ${f(y+1)} l9 11 M${f(x+18)} ${f(y+3)} l9 10`}/>;})}
  <path className="breath-sternum" d={`M${f(f0[0])} ${f(f0[1]-5)} L${f(xiphoid[0])} ${f(xiphoid[1])}`}/>
  <path className={on('scalenes')} d={`M146 18 L${f(164+lift)} ${f(66-lift*3)} M145 28 L${f(152+lift)} ${f(62-lift*2)}`}/><path className={on('neck')} d={`M150 6 L${f(f0[0]-2)} ${f(f0[1]-8)}`}/>
  <path className={on('abdominals')} d={`M${f(xiphoid[0]+1)} ${f(xiphoid[1]+14)} C${f(abdomen-5)} 214 ${f(abdomen-6)} 236 ${f(225+belly*5)} 252 M158 206 L${f(206+belly*7)} 244 M150 226 L${f(182+belly*5)} 250`}/>
  <path className={on('diaphragm')+' breath-dome'} d={`M${f(xiphoid[0]-3)} ${f(xiphoid[1]+2)} C${f(xiphoid[0]-22)} ${f(dome-2)} 170 ${f(dome-8)} 152 ${f(dome+10)} C142 ${f(dome+22)} 137 ${f(dome+38)} ${spine[0]} ${spine[1]+8}`}/>
 </>;
}
const LABELS:Record<BreathMuscle,string>={diaphragm:'Diyafram',intercostals:'İnterkostaller',scalenes:'Skalenler',neck:'Sternokleidomastoid',abdominals:'Karın kasları'};
const SPOTS:Record<BreathView,Record<BreathMuscle,readonly [labelY:number,x:number,y:number]>>={
 front:{neck:[20,196,24],scalenes:[42,202,48],intercostals:[104,250,112],diaphragm:[172,226,0],abdominals:[222,212,226]},
 side:{neck:[20,172,34],scalenes:[42,156,48],intercostals:[100,186,102],diaphragm:[166,196,0],abdominals:[222,222,226]},
};
export function BreathingFigure({phase:id,view}:{phase:string;view:BreathView}){
 const phase=BREATH_PHASES.find(x=>x.id===id)!,motion=MOTION[id],on=(m:BreathMuscle)=>'breath-muscle'+(phase.active.includes(m)?' is-active':''),Body=view==='front'?Front:Side;
 return <svg className="breath-figure" viewBox="62 0 356 260" role="img" aria-label={`${phase.name}, ${view==='front'?'önden':'yandan'} görünüm. ${phase.change}`}>
  <Body {...motion} on={on}/>
  {phase.active.map(m=>{const [labelY,x,y]=SPOTS[view][m],py=y||138+motion.drop*24+(view==='front'?-10:-4);return <g key={m}><path className="breath-lead" d={`M${x} ${f(py)} L292 ${labelY-4}`}/><text className="breath-label" x="296" y={labelY}>{LABELS[m]}</text></g>;})}
 </svg>;
}

const TOP=16,SCALE=30,level=(l:number)=>TOP+(6-l)*SCALE;
/** Spirogram: quiet breaths, a full breath in, a full breath out; the chosen volume or capacity is marked. */
export function LungVolumeFigure({selected}:{selected:string}){
 const capacity=LUNG_CAPACITIES.find(x=>x.id===selected),parts=capacity?.parts??VOLUME_ORDER.filter(x=>x===selected),value=litres(parts),from=litres(VOLUME_ORDER.slice(0,VOLUME_ORDER.indexOf(parts[0]))),name=capacity??LUNG_VOLUMES[parts[0]];
 const rest=litres(['rv','erv']),quiet=litres(['rv','erv','tv']),full=litres(VOLUME_ORDER),empty=litres(['rv']);
 const wave=[[34,rest],[50,quiet],[66,rest],[82,quiet],[98,rest],[130,full],[172,empty],[196,rest],[212,quiet],[228,rest]] as const;
 const curve=wave.map(([x,l],i)=>{if(!i)return `M${x} ${f(level(l))}`;const [a,b]=wave[i-1],m=(a+x)/2;return `C${m} ${f(level(b))} ${m} ${f(level(l))} ${x} ${f(level(l))}`;}).join(' ');
 return <svg className="breath-figure" viewBox="0 0 340 214" role="img" aria-label={`${name.name} (${name.short}) yaklaşık ${litreText(value)}. ${name.text}`}>
  <rect className="lung-band" x="28" y={f(level(from+value))} width="244" height={f(value*SCALE)}/>
  {[0,1,2,3,4,5,6].map(l=><g key={l}><path className="lung-grid" d={`M28 ${level(l)} H272`}/><text className="study-scale" x="22" y={level(l)+3.5} textAnchor="end">{l}</text></g>)}
  <path className="lung-curve" d={curve}/>
  <path className="lung-span" d={`M252 ${f(level(from+value)+1)} V${f(level(from)-1)} M246 ${f(level(from+value)+1)} h12 M246 ${f(level(from)-1)} h12`}/>
  <text className="lung-name" x="280" y={f(level(from+value/2)-2)}>{name.short}</text><text className="lung-value" x="280" y={f(level(from+value/2)+14)}>{litreText(value)}</text>
  <text className="study-scale" x="22" y="9" textAnchor="end">L</text>
 </svg>;
}

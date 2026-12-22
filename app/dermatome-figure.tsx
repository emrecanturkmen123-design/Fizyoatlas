import {rootGroup,rootGroups,sensoryLevels} from './clinical-model';
import {FIGURE_AREAS} from './dermatome-figure-areas';

type View='front'|'back';
const FILES={front:'on',back:'arka'} as const,NAMES={front:'Ön',back:'Arka'} as const;
/** Labels of the head and trunk stand left of the body, those of the limbs right of it. */
const LEFT:Record<View,ReadonlySet<string>>={
 front:new Set(['V1','V2','V3','C3','C4','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12','L1']),
 back:new Set(['V1','C2','C3','C4','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12','L1','L2','L3','L4','S3','S4–5']),
};
const WIDTH=210,HEIGHT=352,GAP=11.2,/** Room for the widest label, S4–5. */MARGIN=7;
/** Leaders start inside their area; these few start elsewhere in it so that no two leaders cross. */
const STARTS:Record<View,Readonly<Record<string,readonly number[]>>>={front:{L2:[125,212]},back:{S3:[114.5,178]}};
const inside=(view:View,level:string):readonly number[]=>STARTS[view][level]??FIGURE_AREAS[view][level].at;
/** Keeps the labels of one column apart while they stay close to their areas. */
function column(view:View,left:boolean){
 const own=Object.keys(FIGURE_AREAS[view]).filter(level=>LEFT[view].has(level)===left).map(level=>{const [x,y]=inside(view,level);return {level,x:left?WIDTH-x:x,y,label:y};}).sort((a,b)=>a.y-b.y);
 for(let pass=0;pass<200;pass++)for(let i=1;i<own.length;i++){const short=GAP-(own[i].label-own[i-1].label);if(short>0){own[i].label+=short/2;own[i-1].label-=short/2;}}
 const over=9-own[0].label;if(over>0)own.forEach((item,i)=>{item.label=Math.max(item.label,9+i*GAP);});
 return own;
}
const COLUMNS={front:[column('front',true),column('front',false)],back:[column('back',true),column('back',false)]};
const shade=(level:string)=>{const order=sensoryLevels.findIndex(item=>item.id===level);return .34+(order%3)*.15;};

function Body({view,level}:{view:View;level:string}){
 const areas=FIGURE_AREAS[view],order=Object.keys(areas).sort((a,b)=>Number(a===level)-Number(b===level));
 return <figure>
  <svg viewBox={`${-MARGIN} 0 ${WIDTH+2*MARGIN} ${HEIGHT}`} role="img" aria-label={`Dermatom figürü, ${NAMES[view].toLocaleLowerCase('tr')} görünüm. Etiketli alanlar: ${Object.keys(areas).join(', ')}.${areas[level]?` ${level} vurgulu.`:''}`}>
   <image href={`/measurements/dermatom-${FILES[view]}.svg`} width={WIDTH} height={HEIGHT} opacity=".6"/>
   {order.map(id=><path key={id} className="dermatome-figure-area" data-active={id===level||undefined} d={areas[id].d} fill={rootGroup(id)?.color} fillOpacity={id===level?.92:shade(id)}/>)}
   {COLUMNS[view].flatMap((items,right)=>items.map(({level:id,x,y,label})=>{const edge=right?WIDTH-23:23;return <g key={id} data-active={id===level||undefined} className="dermatome-figure-label">
    <path d={`M${edge} ${label.toFixed(1)} L${x} ${y}`}/><circle cx={x} cy={y} r="1.3"/><text x={right?edge+2:edge-2} y={(label+3.3).toFixed(1)} textAnchor={right?'start':'end'}>{id}</text></g>;}))}
  </svg>
  <figcaption>{NAMES[view]}</figcaption>
 </figure>;
}

/** Labelled front and back figure beside the interactive dermatome map. */
export function DermatomeFigure({level}:{level:string}){
 return <section id="dermatom-figuru" className="dermatome-figure" aria-label="Etiketli dermatom figürü">
  <h3>Ön ve arka, etiketli</h3>
  <div className="dermatome-figure-views"><Body view="front" level={level}/><Body view="back" level={level}/></div>
  <p className="dermatome-figure-key">{rootGroups.map(group=><span key={group.prefix}><i style={{background:group.color}}/>{group.name}</span>)}</p>
  <p className="clinical-reference-hint">Şematik figür. Sınırlar 3D modeldeki dermatom görünümüyle aynıdır.</p>
 </section>;
}

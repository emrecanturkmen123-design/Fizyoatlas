import {useId} from 'react';
import {SPECIAL_TEST_SCENES} from './special-test-scenes';

const TABLE=['#cfdee3','#b3c8d0','#9ab4be'];
/** Text of a label with its place; `to` draws a thin line to a point of the picture. */
interface Label {x:number;y:number;lines:readonly string[];end?:boolean;to?:readonly [number,number];spot?:boolean}
interface Figure {view:string;labels:readonly Label[];/** The faint limb passes in front of the body. */front?:boolean}
/** The patient, the examiner's hands and both poses are drawn from the 3D atlas by web/ozel-test-cekim.tsx: public/measurements/ozel-test.
 * The labels only repeat the texts of clinical-reference.json. */
const figures:Record<string,Figure>={
 neer:{view:'Yandan · oturarak, sağ kol',front:true,labels:[{x:248,y:34,lines:['Kol pasif olarak','öne kaldırılır']},{x:84,y:92,end:true,lines:['Ön-yan','omuz'],spot:true},{x:88,y:232,end:true,lines:['Skapula sabit'],to:[127,166]}]},
 hawkins:{view:'Önden ve yandan · oturarak, sağ kol',front:true,labels:[{x:270,y:112,lines:['Pasif iç','rotasyon']},{x:104,y:92,end:true,lines:['Ön-yan','omuz'],spot:true}]},
 jobe:{view:'Önden · oturarak, sağ kol',labels:[{x:48,y:48,lines:['Aşağı yönlü direnç']},{x:20,y:196,lines:['Başparmak aşağı']}]},
 drop_arm:{view:'Önden · oturarak, sağ kol',labels:[{x:14,y:92,lines:['Kontrollü','indirme']}]},
 speed:{view:'Yandan · oturarak, sağ kol',labels:[{x:236,y:92,lines:['Aşağı yönlü','direnç']},{x:88,y:70,end:true,lines:['Bisipital','oluk'],spot:true},{x:262,y:190,lines:['Avuç yukarı']}]},
 yergason:{view:'Önden ve yandan · oturarak, sağ kol',labels:[{x:262,y:160,lines:['Supinasyon']},{x:82,y:60,end:true,lines:['Bisipital','oluk'],spot:true},{x:88,y:134,end:true,lines:['Dirence karşı'],to:[176,174]}]},
 apprehension:{view:'Önden · oturarak, sağ kol',front:true,labels:[{x:20,y:30,lines:['Dış rotasyon']},{x:20,y:158,lines:['Kol','abdüksiyonda']}]},
 cozen:{view:'Yandan · oturarak, sağ kol',labels:[{x:197,y:74,lines:['Direnç']},{x:66,y:60,end:true,lines:['Lateral','epikondil'],spot:true}]},
 mill:{view:'Yandan · oturarak, sağ kol',front:true,labels:[{x:270,y:54,lines:['Dirsek','düzleştirilir']},{x:76,y:40,end:true,lines:['Lateral','epikondil'],spot:true}]},
 phalen:{view:'Yandan · oturarak, el sırtları birleşik',labels:[{x:272,y:112,lines:['Bilekler','fleksiyonda'],to:[252,120]}]},
 tinel:{view:'Avuç içi · sağ el bileği',labels:[{x:40,y:46,lines:['Median sinir hattı,','karpal tünel üzeri'],spot:true}]},
 finkelstein:{view:'Avuç içi · sağ el bileği',labels:[{x:250,y:34,end:true,lines:['Ulnar yön']},{x:120,y:206,lines:['Radial','stiloid'],spot:true}]},
 spurling:{view:'Arkadan · bir varyant, sağ taraf',labels:[{x:204,y:40,end:true,lines:['Hafif aksiyel yük']}]},
 slr:{view:'Yandan · sırtüstü, sağ bacak',labels:[{x:262,y:52,lines:['Pasif','kaldırma']},{x:176,y:84,end:true,lines:['Diz düz'],to:[206,137]}]},
 femoral_stretch:{view:'Yandan · yüzüstü, sağ bacak',labels:[{x:40,y:70,lines:['Diz bükülür']}]},
 faber:{view:'Üstten · sırtüstü, sağ bacak',front:true,labels:[{x:96,y:36,lines:['Diz yüzeye yönelir']},{x:242,y:236,lines:['Karşı pelvis sabit']}]},
 gaenslen:{view:'Yandan · masa kenarı, sağ bacak',labels:[{x:276,y:204,lines:['Ekstansiyon']},{x:120,y:60,end:true,lines:['Diz göğse','alınır'],to:[140,76]}]},
};
export const hasSpecialTestDrawing=(id:string)=>Object.hasOwn(figures,id)&&Object.hasOwn(SPECIAL_TEST_SCENES,id);
export const specialTestView=(id:string)=>figures[id].view;
const line=(points:readonly (readonly number[])[])=>'M'+points.map(p=>p.join(' ')).join(' L');

/** `step` hides what the four-step player has not reached yet: 0 position, 1 hands, 2 movement, 3 everything. */
export function SpecialTestDrawing({testId,title,step}:{testId:string;title:string;step?:number}){
 const marker=useId().replace(/:/g,''),{view,labels,front}=figures[testId],{move,press,table,spot,hand,faint}=SPECIAL_TEST_SCENES[testId],shown=step??3;
 const picture=(end:string,opacity?:number)=><image href={`/measurements/ozel-test/${testId}${end}.svg`} width="360" height="250" opacity={opacity}/>,ghost=faint&&shown>=2,hands=hand&&shown>=1,arrows=shown>=2;
 const arrow=(kind:'arrow'|'resistance',points:readonly (readonly number[])[],key:string)=><g key={key}><path d={line(points)} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round"/><path className={`clinical-diagram-${kind} special-test-arrow`} data-motion={step===2||undefined} pathLength={step===2?1:undefined} d={line(points)} markerEnd={`url(#${marker}-${kind})`}/></g>;
 return <>
  <svg className="special-test-svg" viewBox="0 0 360 250" role="img" aria-label={`${title}, ${view.toLocaleLowerCase('tr')}`}>
   <defs>{(['arrow','resistance'] as const).map(kind=><marker key={kind} id={`${marker}-${kind}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path className={`clinical-diagram-arrowhead-${kind}`} d="M0 0 L10 5 L0 10 z"/></marker>)}</defs>
   {table.map(([d,tone],i)=><path key={i} d={d} fill={TABLE[tone]}/>)}
   {ghost&&!front&&picture('-soluk',.42)}{picture('')}{ghost&&front&&picture('-soluk',.45)}{hands&&picture('-el')}
   {arrows&&move.map((m,i)=>arrow('arrow',m,'m'+i))}{arrows&&press.map((p,i)=>arrow('resistance',p,'p'+i))}
   {shown===3&&labels.map(({x,y,lines,end,to,spot:isSpot})=>{const target=isSpot?spot:to,mid=y+(lines.length-1)*6.5-4;return <g key={lines[0]}>
    {target&&<path className="special-test-lead" d={`M${mid>target[1]+30||mid<target[1]-30?x+(end?-14:14):x+(end?3:-3)} ${mid>target[1]+30?y-12:mid<target[1]-30?y+(lines.length-1)*13+4:mid} L${target[0]} ${target[1]}`}/>}
    {isSpot&&spot&&<circle className="special-test-spot" cx={spot[0]} cy={spot[1]} r="3.6"/>}
    <text className={`special-test-label${isSpot?' special-test-label-spot':''}`} x={x} y={y} textAnchor={end?'end':'start'}>{lines.map((text,i)=><tspan key={text} x={x} dy={i?13:0}>{text}</tspan>)}</text></g>;})}
  </svg>
  <div className="clinical-test-illustration-legend">
   {hands&&<span data-key="examiner">Klinisyenin eli</span>}
   {arrows&&move.length>0&&<span data-key="arrow">Hareket yönü</span>}
   {arrows&&press.length>0&&<span data-key="resistance">Basınç veya direnç</span>}
   {ghost&&<span data-key="faint">{testId==='drop_arm'?'Hareketin sonu':'Hareketin başı'}</span>}
  </div>
 </>;
}

import {useId} from 'react';
import {SPECIAL_TEST_SCENES} from './special-test-scenes';

/** Text of a label with its place; `to` draws a thin line to a point of the picture. */
interface Label {x:number;y:number;lines:readonly string[];end?:boolean;to?:readonly [number,number];spot?:boolean}
interface Figure {view:string;labels:readonly Label[];/** The faint limb passes in front of the body. */front?:boolean;/** A warning sign: the picture shows a place and no manoeuvre. */warn?:boolean}
/** The patient, the examiner's hands and both poses are drawn from the 3D atlas by web/ozel-test-cekim.tsx: public/measurements/ozel-test.
 * The labels only repeat the texts of clinical-reference.json. */
const figures:Record<string,Figure>={
 neer:{view:'Yandan · oturarak, sağ kol',front:true,labels:[{x:248,y:34,lines:['Kol pasif olarak','öne kaldırılır']},{x:84,y:92,end:true,lines:['Ön-yan','omuz'],spot:true},{x:88,y:232,end:true,lines:['Skapula sabit'],to:[127,166]}]},
 hawkins:{view:'Önden ve yandan · oturarak, sağ kol',front:true,labels:[{x:270,y:112,lines:['Pasif iç','rotasyon']},{x:104,y:92,end:true,lines:['Ön-yan','omuz'],spot:true}]},
 jobe:{view:'Önden · oturarak, iki kol',labels:[{x:28,y:48,lines:['Aşağı yönlü direnç']},{x:12,y:172,lines:['Başparmak aşağı']}]},
 drop_arm:{view:'Önden · oturarak, sağ kol',labels:[{x:14,y:92,lines:['Kontrollü','indirme']}]},
 speed:{view:'Yandan · oturarak, sağ kol',labels:[{x:236,y:92,lines:['Aşağı yönlü','direnç']},{x:88,y:70,end:true,lines:['Bisipital','oluk'],spot:true},{x:262,y:190,lines:['Avuç yukarı']}]},
 yergason:{view:'Önden ve yandan · oturarak, sağ kol',labels:[{x:262,y:160,lines:['Supinasyon']},{x:82,y:60,end:true,lines:['Bisipital','oluk'],spot:true},{x:88,y:134,end:true,lines:['Dirence karşı'],to:[176,174]}]},
 apprehension:{view:'Önden · oturarak, sağ kol',front:true,labels:[{x:20,y:30,lines:['Dış rotasyon']},{x:20,y:158,lines:['Kol','abdüksiyonda']}]},
 cozen:{view:'Yandan · oturarak, sağ kol',labels:[{x:197,y:50,lines:['Direnç']},{x:66,y:60,end:true,lines:['Lateral','epikondil'],spot:true}]},
 mill:{view:'Yandan · oturarak, sağ kol',front:true,labels:[{x:270,y:54,lines:['Dirsek','düzleştirilir']},{x:76,y:40,end:true,lines:['Lateral','epikondil'],spot:true}]},
 phalen:{view:'Yandan · oturarak, el sırtları birleşik',labels:[{x:272,y:112,lines:['Bilekler','fleksiyonda'],to:[252,120]}]},
 tinel:{view:'Avuç içi · sağ el bileği',labels:[{x:40,y:46,lines:['Median sinir hattı,','karpal tünel üzeri'],spot:true}]},
 finkelstein:{view:'Avuç içi · sağ el bileği',labels:[{x:250,y:34,end:true,lines:['Ulnar yön']},{x:120,y:206,lines:['Radial','stiloid'],spot:true}]},
 spurling:{view:'Arkadan · bir varyant, sağ taraf',labels:[{x:204,y:40,end:true,lines:['Hafif aksiyel yük']}]},
 slr:{view:'Yandan · sırtüstü, sağ bacak',labels:[{x:262,y:52,lines:['Pasif','kaldırma']},{x:176,y:84,end:true,lines:['Diz düz'],to:[206,137]}]},
 femoral_stretch:{view:'Yandan · yüzüstü, sağ bacak',labels:[{x:40,y:70,lines:['Diz bükülür']}]},
 faber:{view:'Üstten · sırtüstü, sağ bacak',front:true,labels:[{x:96,y:36,lines:['Diz yüzeye yönelir']},{x:242,y:236,lines:['Karşı pelvis sabit']}]},
 gaenslen:{view:'Yandan · masa kenarı, sağ bacak',labels:[{x:276,y:204,lines:['Ekstansiyon']},{x:120,y:60,end:true,lines:['Diz göğse','alınır'],to:[140,76]}]},
 si_distraction:{view:'Üstten · sırtüstü',labels:[{x:186,y:30,lines:['Arkaya ve dışa','basınç']},{x:196,y:236,lines:['İki taraftaki SIAS'],to:[176,176]}]},
 si_thigh_thrust:{view:'Yandan · sırtüstü, sağ taraf',labels:[{x:172,y:36,end:true,lines:['Uyluk boyunca','basınç']},{x:118,y:98,end:true,lines:['Karşı pelvis','sabit'],to:[160,138]}]},
 si_compression:{view:'Arkadan · sol yan yatış, sağ taraf',labels:[{x:170,y:92,lines:['Aşağı basınç']},{x:92,y:62,lines:['Üstteki iliak krest'],to:[151,134]}]},
 si_sacral_thrust:{view:'Yandan ve arkadan · yüzüstü',labels:[{x:200,y:84,lines:['Arkadan öne','basınç']},{x:96,y:84,lines:['Sakrum'],to:[178,126]}]},
 passive_lumbar_extension:{view:'Yandan · yüzüstü, iki bacak',labels:[{x:80,y:152,end:true,lines:['İki bacak','birlikte','kaldırılır']},{x:112,y:76,lines:['Hafifçe çekilir']},{x:216,y:116,lines:['Dizler düz'],to:[190,146]}]},
 adams:{view:'Arkadan · ayakta, öne eğilmiş',labels:[{x:100,y:40,end:true,lines:['Sağ ve sol','yükseklik','karşılaştırılır'],to:[150,72]}]},
 thomas:{view:'Yandan · masa kenarı, sağ bacak',labels:[{x:190,y:212,lines:['Uyluk serbest','bırakılır']},{x:128,y:44,end:true,lines:['Karşı diz','göğse çekilir'],to:[148,66]},{x:20,y:92,lines:['Pelvis kontrolü'],to:[172,122]}]},
 ober:{view:'Önden · sol yan yatış, sağ bacak',labels:[{x:8,y:92,lines:['Addüksiyona','bırakılır']},{x:236,y:86,lines:['Pelvis sabit'],to:[222,130]}]},
 trendelenburg:{view:'Arkadan · sağ ayak üzerinde',labels:[{x:104,y:98,end:true,lines:['Destek almayan','tarafta pelvis','düşer']}]},
 lachman:{view:'Yandan · sırtüstü, sağ diz',labels:[{x:206,y:60,lines:['Tibia öne']},{x:40,y:54,lines:['Femur sabit'],to:[136,106]}]},
 knee_anterior:{view:'Yandan · sırtüstü, sağ diz',labels:[{x:226,y:42,lines:['Tibia öne']}]},
 knee_posterior:{view:'Yandan · sırtüstü, sağ diz',labels:[{x:222,y:40,lines:['Tibia arkaya']}]},
 posterior_sag:{view:'Yandan · sırtüstü, sağ bacak',labels:[{x:164,y:48,end:true,lines:['Yerçekimiyle','arkaya çökme']},{x:296,y:82,lines:['Topuk','destekli']}]},
 valgus:{view:'Önden · sırtüstü, sağ diz',labels:[{x:258,y:80,lines:['İç eklem','hattı'],spot:true},{x:46,y:76,end:true,lines:['Diz','içe']},{x:250,y:224,lines:['Ayak dışa']}]},
 varus:{view:'Önden · sırtüstü, sağ diz',labels:[{x:112,y:76,end:true,lines:['Dış eklem','hattı'],spot:true},{x:252,y:88,lines:['Diz dışa']},{x:126,y:206,end:true,lines:['Ayak içe']}]},
 mcmurray:{view:'Yandan · sırtüstü, sağ diz',labels:[{x:92,y:54,end:true,lines:['Eklem hattı'],spot:true},{x:112,y:26,lines:['Tibial rotasyon,','diz açılır']}]},
 apley:{view:'Yandan · yüzüstü, sağ diz',labels:[{x:134,y:36,end:true,lines:['Kompresyon']},{x:108,y:118,end:true,lines:['Tibia','döndürülür']}]},
 clarke:{view:'Yandan · sırtüstü, sağ diz',labels:[{x:214,y:60,lines:['Patella'],spot:true},{x:60,y:40,lines:['Kuadriseps','kasılması']}]},
 ankle_anterior:{view:'Yandan · sırtüstü, sağ ayak bileği',labels:[{x:216,y:58,lines:['Talus öne']},{x:60,y:54,lines:['Distal bacak','sabit'],to:[122,110]}]},
 talar_tilt:{view:'Önden · sağ ayak bileği',labels:[{x:222,y:220,lines:['İnversiyon']},{x:14,y:36,lines:['Bacak sabit'],to:[130,82]}]},
 thompson:{view:'Yandan · yüzüstü, sağ ayak',labels:[{x:204,y:56,lines:['Baldır sıkılır']},{x:20,y:206,lines:['Normal yanıt:','plantar fleksiyon']}]},
 homans:{view:'Alt bacak · güvenlik',warn:true,labels:[{x:226,y:58,lines:['Şüpheli baldır','bölgesi'],spot:true}]},
};
export const hasSpecialTestDrawing=(id:string)=>Object.hasOwn(figures,id)&&Object.hasOwn(SPECIAL_TEST_SCENES,id);
export const specialTestView=(id:string)=>figures[id].view;
const line=(points:readonly (readonly number[])[])=>'M'+points.map(p=>p.join(' ')).join(' L');

/** `step` hides what the four-step player has not reached yet: 0 position, 1 hands, 2 movement, 3 everything. */
export function SpecialTestDrawing({testId,title,step}:{testId:string;title:string;step?:number}){
 const marker=useId().replace(/:/g,''),{view,labels,front,warn}=figures[testId],{move,press,table,spot,rule,hand,faint}=SPECIAL_TEST_SCENES[testId],shown=step??3;
 const picture=(end:string,opacity?:number)=><image href={`/measurements/ozel-test/${testId}${end}.webp`} width="360" height="250" opacity={opacity}/>,ghost=faint&&shown>=2,hands=hand&&shown>=1,arrows=shown>=2;
 const arrow=(kind:'arrow'|'resistance',points:readonly (readonly number[])[],key:string)=><g key={key}><path d={line(points)} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round"/><path className={`clinical-diagram-${kind} special-test-arrow`} data-motion={step===2||undefined} pathLength={step===2?1:undefined} d={line(points)} markerEnd={`url(#${marker}-${kind})`}/></g>;
 return <>
  <svg className="special-test-svg" viewBox="0 0 360 250" role="img" aria-label={`${title}, ${view.toLocaleLowerCase('tr')}`}>
   <defs>{(['arrow','resistance'] as const).map(kind=><marker key={kind} id={`${marker}-${kind}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path className={`clinical-diagram-arrowhead-${kind}`} d="M0 0 L10 5 L0 10 z"/></marker>)}</defs>
   {table.length>0&&picture('-oda')}{ghost&&!front&&picture('-soluk',.42)}{picture('-kisi')}{ghost&&front&&picture('-soluk',.45)}{hands&&picture('-el')}
   {warn&&spot&&<><ellipse className="clinical-diagram-warning" cx={spot[0]} cy={spot[1]} rx="19" ry="31"/><path className="clinical-diagram-warning" d="M268 104 Q272 96 277 104 L309 162 Q313 169 303 169 H242 Q232 169 236 162Z"/><path className="clinical-diagram-warning-mark" d="M272.5 122 V145 M272.5 156 V157"/></>}
   {rule&&shown===3&&<path className="special-test-rule" d={line(rule)}/>}
   {arrows&&move.map((m,i)=>arrow('arrow',m,'m'+i))}{arrows&&press.map((p,i)=>arrow('resistance',p,'p'+i))}
   {shown===3&&labels.map(({x,y,lines,end,to,spot:isSpot})=>{const target=isSpot?spot:to,mid=y+(lines.length-1)*6.5-4;return <g key={lines[0]}>
    {target&&<path className="special-test-lead" d={`M${mid>target[1]+30||mid<target[1]-30?x+(end?-14:14):x+(end?3:-3)} ${mid>target[1]+30?y-12:mid<target[1]-30?y+(lines.length-1)*13+4:mid} L${target[0]} ${target[1]}`}/>}
    {isSpot&&spot&&<circle className="special-test-spot" cx={spot[0]} cy={spot[1]} r="3.6"/>}
    <text className={`special-test-label${isSpot?' special-test-label-spot':''}`} x={x} y={y} textAnchor={end?'end':'start'}>{lines.map((text,i)=><tspan key={text} x={x} dy={i?13:0}>{text}</tspan>)}</text></g>;})}
  </svg>
  {(hands||arrows&&move.length+press.length>0||ghost)&&<div className="clinical-test-illustration-legend">
   {hands&&<span data-key="examiner">Klinisyenin eli</span>}
   {arrows&&move.length>0&&<span data-key="arrow">Hareket yönü</span>}
   {arrows&&press.length>0&&<span data-key="resistance">Basınç veya direnç</span>}
   {ghost&&<span data-key="faint">{testId==='drop_arm'?'Hareketin sonu':testId==='posterior_sag'||testId==='trendelenburg'?'Çökme olmadan':'Hareketin başı'}</span>}
  </div>}
 </>;
}

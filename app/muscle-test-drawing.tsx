import {useId,type ReactNode} from 'react';
import {TEST_MARKS} from './muscle-test-scenes';

type P=readonly number[];
const path=(points:readonly P[])=>'M'+points.map(p=>p.join(' ')).join(' L');
const TABLE=['#cfdee3','#b3c8d0','#9ab4be'];
const pad=(x:number,y:number,width:number,legs:readonly number[])=><><rect x={x} y={y} width={width} height="10" rx="4" fill="#aac1ca"/><path d={legs.map(l=>`M${l} ${y+10} V262`).join(' ')} stroke="#8ba6b1" strokeWidth="6"/></>;
/** Tests drawn from the 3D atlas by web/kas-testi-cekim.tsx: public/measurements/kas holds the patient, the examiner's hands and the model. */
const figures:Record<string,{view:string;back?:ReactNode}>={
 'neck-flexion':{view:'Yandan görünüm · sırtüstü'},
 'neck-extension':{view:'Yandan görünüm · yüzüstü, baş masa kenarında'},
 serratus:{view:'Yandan görünüm · oturarak, sağ kol'},
 'scapular-elevation':{view:'Arkadan görünüm · oturarak'},
 'middle-trapezius':{view:'Arka-yan görünüm · yüzüstü, sağ kol'},
 'lower-trapezius':{view:'Yandan görünüm · yüzüstü, kol başın yanında'},
 rhomboids:{view:'Arka-yan görünüm · yüzüstü, el sırtta'},
 'shoulder-flexion':{view:'Yandan görünüm · oturarak, sağ kol',back:pad(-10,228,210,[50])},
 'shoulder-extension':{view:'Yandan görünüm · yüzüstü, sağ kol'},
 'shoulder-abduction':{view:'Önden görünüm · oturarak, sağ kol'},
 'shoulder-horizontal-abduction':{view:'Baş ucundan görünüm · yüzüstü, sağ kol'},
 'shoulder-horizontal-adduction':{view:'Yandan görünüm · sırtüstü, sağ kol'},
 'shoulder-external':{view:'Arka-yan görünüm · yüzüstü, sağ kol'},
 'shoulder-internal':{view:'Arka-yan görünüm · yüzüstü, sağ kol'},
 'elbow-flexion':{view:'Yandan görünüm · oturarak, önkol supinasyonda'},
 'elbow-extension':{view:'Baş ucundan görünüm · yüzüstü, sağ kol'},
 'forearm-supination':{view:'Ön-yan görünüm · oturarak, sağ önkol'},
 'forearm-pronation':{view:'Ön-yan görünüm · oturarak, sağ önkol'},
 'wrist-flexion':{view:'Dış yandan görünüm · sağ el, avuç içi yukarı'},
 'wrist-extension':{view:'Dış yandan görünüm · sağ el, el sırtı yukarı'},
 'finger-extension':{view:'Dış yandan görünüm · sağ el, el sırtı yukarı'},
 'finger-pip-flexion':{view:'Dış yandan görünüm · sağ el, avuç içi yukarı'},
 'finger-dip-flexion':{view:'Dış yandan görünüm · sağ el, avuç içi yukarı'},
 'little-finger-abduction':{view:'Üstten görünüm · sağ el, el sırtı'},
 'thumb-flexion':{view:'Üst-yan görünüm · sağ el, avuç içi yukarı'},
 'thumb-opposition':{view:'Üstten görünüm · sağ el, avuç içi'},
 'hip-flexion':{view:'Yandan görünüm · oturarak, sağ bacak'},
 'hip-sartorius':{view:'Önden görünüm · oturarak, sağ bacak'},
 'hip-extension':{view:'Yandan görünüm · yüzüstü, sağ bacak'},
 'hip-gluteus-maximus':{view:'Yandan görünüm · yüzüstü, sağ bacak'},
 'hip-abduction':{view:'Arkadan görünüm · sol yan üstünde, sağ bacak üstte'},
 'hip-tfl':{view:'Önden görünüm · sol yan üstünde, sağ kalça fleksiyonda'},
 'hip-adduction':{view:'Önden görünüm · sağ yan üstünde, sağ bacak altta'},
 'hip-external':{view:'Önden görünüm · oturarak, sağ bacak'},
 'hip-internal':{view:'Önden görünüm · oturarak, sağ bacak'},
 'knee-flexion':{view:'Yandan görünüm · yüzüstü, sağ bacak'},
 'knee-extension':{view:'Yandan görünüm · oturarak, sağ bacak',back:<>{pad(-10,141,176,[40,140])}<ellipse cx="153" cy="134.5" rx="8" ry="6.8" fill="#f3ead8" stroke="#b79f78" strokeWidth="1.2"/></>},
 'ankle-plantarflexion':{view:'Yandan görünüm · ayakta, sağ ayak'},
 'ankle-dorsiflexion':{view:'Ön-iç yandan görünüm · sağ ayak'},
 'ankle-inversion':{view:'Ön-iç yandan görünüm · sağ ayak'},
 'ankle-eversion':{view:'Ön-dış yandan görünüm · sağ ayak'},
 'great-toe-extension':{view:'İç yandan görünüm · sağ ayak'},
};
export const hasTestDrawing=(id:string)=>id in figures;
export const testDrawingView=(id:string)=>figures[id].view;
/** Body weight is the load when no hand resists. */
export const testHasHands=(id:string)=>id!=='ankle-plantarflexion';
export const testHasHold=(id:string)=>TEST_MARKS[id].hold.length>0;
export function MuscleTestDrawing({id,title,clear=0}:{id:string;title:string;/** 0 drawing only, 1 bones and tested muscles only */clear?:number}){
 const marker=useId().replace(/:/g,''),figure=figures[id],marks=TEST_MARKS[id],hands=testHasHands(id),picture=(file:string)=><image href={`/measurements/kas/${id}${file}`} width="360" height="250"/>;
 return <svg viewBox="0 0 360 250" role="img" aria-label={`${title}, ${figure.view.toLocaleLowerCase('tr')}. ${hands?'Muayene edenin elleri görünür; ok direncin yerini ve yönünü gösterir.':'Ok vücut ağırlığını gösterir.'}`}>
  <defs><marker id={marker} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path className="study-force-head" d="M0 0 L10 5 L0 10 z"/></marker></defs>
  {marks.table?.map(([d,tone],i)=><path key={i} d={d} fill={TABLE[tone]}/>)}
  {figure.back}{clear>0&&picture('.webp')}{clear<1&&<g opacity={1-clear}>{picture('.svg')}</g>}{hands&&picture('-el.svg')}
  {marks.force.map((line,i)=><g key={i}><path d={path(line)} fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round"/><path className="study-force" d={path(line)} markerEnd={`url(#${marker})`}/></g>)}
  {marks.hold.map(([x,y],i)=><circle key={i} className="study-target-dot" cx={x} cy={y} r="5"/>)}
 </svg>;
}

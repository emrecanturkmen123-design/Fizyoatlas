import {useId,type ReactNode} from 'react';

type P=readonly [number,number];
type Kind=''|'trunk'|'palm'|'thumb'|'finger';
type Line=readonly [Kind,...P[]];
interface Drawing {view:string;surface?:string;head?:P;nose?:P;body?:readonly Line[];test:readonly Line[];
 /** Arrows run from the examiner's hand towards the tested part. */
 force:readonly (readonly [P,P])[];curve?:string;hold?:P;labels?:readonly (readonly [string,number,number])[]}
const path=(points:readonly P[])=>'M'+points.map(p=>p.join(' ')).join(' L');
const classes:Record<Kind,string>={'':'',trunk:' study-trunk-line',palm:' study-palm-line',thumb:' study-thumb-line',finger:' study-finger-line'};

const table='M20 200 H346',seat='M60 204 H186 V244';
const supine={view:'Yandan görünüm · sırtüstü',surface:table,head:[62,166] as P,nose:[62,139] as P};
const prone={view:'Yandan görünüm · yüzüstü',surface:table,head:[62,166] as P,nose:[62,193] as P};
const trunk:Line=['trunk',[112,166],[196,166]],legs:Line=['',[212,174],[330,174]];
const sitting={view:'Yandan görünüm · oturarak',surface:seat,head:[120,46] as P,nose:[147,46] as P};
const sittingBody:Line[]=[['trunk',[120,98],[120,166]],['',[124,178],[204,178],[204,236]]];
const headEnd={view:'Baş ucundan görünüm · yüzüstü',surface:'M40 196 H214',body:[['trunk',[92,166],[168,166]]] as Line[],head:[130,160] as P};
const side={view:'Önden görünüm · yan yatarak',surface:table,head:[62,160] as P};
const sideTrunk:Line=['trunk',[112,164],[196,164]],bentLeg:Line=['',[214,182],[262,180],[292,186]];
const seatedFront={view:'Önden görünüm · sağ bacak',surface:'M70 58 H290',labels:[['dış yan',62,238],['orta hat',304,238]] as const};
const hand={view:'Yandan görünüm · el ve önkol',surface:'M20 156 H158 V244'};
const rotation={view:'Elin ucundan bakış · sağ el',test:[['',[180,186],[180,124]],['thumb',[180,118],[180,94]]] as Line[],force:[],labels:[['dış yan',56,238],['gövde yanı',304,238]] as const};
const palm:Line=['palm',[180,172],[180,146]];

const drawings:Record<string,Drawing>={
 'neck-flexion':{...supine,head:[68,136],nose:[82,113],body:[trunk,legs,['',[92,152],[110,164]]],test:[],force:[[[48,74],[58,106]]],hold:[78,178]},
 'neck-extension':{...prone,head:[66,134],nose:[42,144],body:[trunk,legs,['',[90,150],[110,162]]],test:[],force:[[[78,66],[74,104]]],hold:[122,142]},
 serratus:{...sitting,body:sittingBody,test:[['',[126,96],[216,24]]],force:[[[168,4],[168,40]]],hold:[98,112]},
 'scapular-elevation':{view:'Arkadan görünüm · oturarak',head:[180,52],body:[['trunk',[180,118],[180,214]]],test:[['',[180,108],[134,112],[126,196]],['',[180,108],[226,112],[234,196]]],force:[[[132,48],[132,92]],[[228,48],[228,92]]]},
 'middle-trapezius':{...headEnd,test:[['',[176,158],[268,146],[268,222]]],force:[[[244,82],[244,128]]],hold:[92,146]},
 'lower-trapezius':{...prone,view:'Yandan görünüm · yüzüstü, kol başın yanında',head:[132,166],nose:[132,193],body:[['trunk',[182,166],[248,166]],['',[264,174],[334,174]]],test:[['',[176,152],[46,112]]],force:[[[98,58],[98,108]]],hold:[206,144]},
 rhomboids:{...prone,body:[trunk,legs],test:[['',[106,152],[158,108],[196,128]]],force:[[[142,48],[142,98]]],hold:[216,150]},
 'shoulder-flexion':{...sitting,body:sittingBody,test:[['',[126,98],[234,98]]],force:[[[184,34],[184,80]]],hold:[104,88]},
 'shoulder-extension':{...prone,body:[trunk,legs],test:[['',[106,152],[214,96]]],force:[[[158,56],[158,106]]],hold:[98,146]},
 'shoulder-abduction':{view:'Önden görünüm · sağ kol',head:[222,56],body:[['trunk',[206,120],[238,120]],['trunk',[222,124],[222,222]]],test:[['',[190,112],[72,112]]],force:[[[110,46],[110,94]]],hold:[250,106]},
 'shoulder-horizontal-abduction':{...headEnd,test:[['',[176,158],[268,140],[268,216]]],force:[[[240,76],[240,126]]],hold:[160,146]},
 'shoulder-horizontal-adduction':{...headEnd,view:'Baş ucundan görünüm · sırtüstü',test:[['',[172,156],[208,92],[150,62]]],force:[[[90,62],[132,60]]]},
 'shoulder-external':{...prone,view:'Yandan görünüm · yüzüstü, kol sana doğru uzanır',surface:'M20 160 H346',head:[62,126],nose:[62,153],body:[['trunk',[112,126],[196,126]],['',[212,134],[330,134]]],test:[['',[146,140],[84,206]]],force:[[[44,166],[78,194]]],hold:[146,140],labels:[['baş yönü',46,236],['ayak yönü',300,236]]},
 'shoulder-internal':{...prone,view:'Yandan görünüm · yüzüstü, kol sana doğru uzanır',surface:'M20 160 H346',head:[62,126],nose:[62,153],body:[['trunk',[112,126],[196,126]],['',[212,134],[330,134]]],test:[['',[146,140],[208,206]]],force:[[[248,166],[214,194]]],hold:[146,140],labels:[['baş yönü',46,236],['ayak yönü',300,236]]},
 'elbow-flexion':{...sitting,body:sittingBody,test:[['',[126,98],[134,156],[214,132]]],force:[[[198,66],[198,118]]],hold:[142,96]},
 'elbow-extension':{...headEnd,test:[['',[176,160],[244,156],[308,196]]],force:[[[298,118],[298,172]]],hold:[232,180]},
 'forearm-supination':{...rotation,curve:'M108 78 A104 104 0 0 1 238 66'},
 'forearm-pronation':{...rotation,curve:'M252 78 A104 104 0 0 0 122 66'},
 'wrist-flexion':{...hand,body:[['',[44,132],[176,132]]],test:[['',[176,132],[256,98]]],force:[[[238,36],[238,86]]],hold:[146,114],labels:[['avuç içi yukarı',250,160]]},
 'wrist-extension':{...hand,body:[['',[44,132],[176,132]]],test:[['',[176,132],[256,98]]],force:[[[238,36],[238,86]]],hold:[146,114],labels:[['el sırtı yukarı',250,160]]},
 'finger-extension':{...hand,body:[['',[44,132],[206,132]]],test:[['finger',[222,126],[256,112],[298,100]]],force:[[[238,48],[238,108]]],hold:[150,114],labels:[['el sırtı yukarı',250,168]]},
 'finger-pip-flexion':{...hand,body:[['',[44,132],[192,132]],['finger',[208,128],[248,128]]],test:[['finger',[248,128],[260,84],[268,56]]],force:[[[194,76],[246,98]]],hold:[228,128],labels:[['avuç içi yukarı',250,168]]},
 'finger-dip-flexion':{...hand,body:[['',[44,132],[192,132]],['finger',[208,128],[280,128]]],test:[['finger',[280,128],[294,94]]],force:[[[226,82],[278,106]]],hold:[260,128],labels:[['avuç içi yukarı',250,168]]},
 'little-finger-abduction':{view:'Üstten görünüm · sağ el, el sırtı',body:[['',[180,244],[180,206]],palm,['thumb',[158,178],[128,138]],['finger',[166,126],[160,72]],['finger',[178,124],[178,62]],['finger',[190,126],[196,72]]],test:[['finger',[202,142],[244,92]]],force:[[[300,82],[254,92]]],hold:[180,164]},
 'thumb-flexion':{view:'Yandan görünüm · başparmak',body:[['',[40,168],[128,156]],['thumb',[140,152],[188,138],[238,138]]],test:[['thumb',[238,138],[256,98]]],force:[[[182,82],[238,108]]],hold:[208,138],labels:[['volar yüz yukarı',250,176]]},
 'thumb-opposition':{view:'Önden görünüm · sağ el, avuç içi',body:[['',[180,244],[180,212]],['palm',[180,178],[180,152]],['finger',[170,130],[166,70]],['finger',[184,130],[184,62]],['finger',[196,132],[202,72]]],test:[['finger',[158,138],[158,108],[174,96]],['thumb',[206,176],[216,128],[186,104]]],force:[[[160,168],[112,176]],[[204,166],[252,172]]],hold:[180,222],labels:[['5. metakarp',64,198],['1. metakarp',300,196]]},
 'hip-flexion':{...sitting,body:[['trunk',[120,98],[120,166]],['',[124,186],[190,186]]],test:[['',[124,174],[214,142],[216,222]]],force:[[[186,78],[186,134]]],hold:[110,90]},
 'hip-sartorius':{...seatedFront,view:'Önden görünüm · sağ bacak, oturarak',test:[['',[152,92],[206,202]]],force:[[[90,62],[130,82]],[[262,226],[222,200]]]},
 'hip-extension':{...prone,body:[trunk,legs],test:[['',[206,160],[326,104]]],force:[[[304,44],[304,96]]],hold:[192,146]},
 'hip-gluteus-maximus':{...prone,body:[trunk,legs],test:[['',[206,160],[284,132],[272,56]]],force:[[[238,72],[238,130]]],hold:[192,146]},
 'hip-abduction':{...side,body:[sideTrunk,bentLeg],test:[['',[210,158],[330,96]]],force:[[[308,36],[308,90]]],hold:[196,142]},
 'hip-tfl':{...side,view:'Önden görünüm · yan yatarak, üstteki kalça 45° fleksiyonda',body:[sideTrunk,bentLeg],test:[['',[210,158],[330,108]]],force:[[[266,62],[266,118]]],hold:[196,142]},
 'hip-adduction':{...side,body:[sideTrunk,['',[210,154],[326,42]]],test:[['',[214,178],[334,166]]],force:[[[284,108],[284,154]]],hold:[270,98]},
 'hip-external':{...seatedFront,test:[['',[180,84],[230,194]]],force:[[[294,176],[244,184]]],hold:[158,80]},
 'hip-internal':{...seatedFront,test:[['',[180,84],[130,194]]],force:[[[66,176],[116,184]]],hold:[202,80]},
 'knee-flexion':{...prone,body:[trunk,['',[212,172],[262,174]]],test:[['',[262,174],[324,112]]],force:[[[264,72],[296,112]]],hold:[232,156]},
 'knee-extension':{...sitting,body:[['trunk',[120,98],[120,166]],['',[124,178],[206,178]]],test:[['',[206,178],[302,194]]],force:[[[282,118],[282,172]]],hold:[184,160]},
 'ankle-dorsiflexion':{view:'Yandan görünüm · ayak',body:[['',[130,16],[130,140]]],test:[['',[130,148],[236,122]]],force:[[[208,50],[212,108]]],hold:[130,104]},
 'ankle-plantarflexion':{view:'Yandan görünüm · ayakta',surface:'M60 244 H300 M262 20 V244',head:[160,34],nose:[187,34],body:[['trunk',[160,82],[160,128]],['',[164,82],[244,74]]],test:[['',[160,142],[160,204],[182,226]]],force:[[[104,84],[104,150]]],labels:[['vücut ağırlığı',88,172]]},
 'ankle-inversion':{view:'Önden görünüm · sağ ayak',body:[['',[170,16],[170,132]]],test:[['',[170,142],[218,206]]],force:[[[282,232],[238,208]]],hold:[170,104],labels:[['dış yan',62,150],['iç yan',300,150]]},
 'ankle-eversion':{view:'Önden görünüm · sağ ayak',body:[['',[190,16],[190,132]]],test:[['',[190,142],[142,206]]],force:[[[78,232],[122,208]]],hold:[190,104],labels:[['dış yan',62,150],['iç yan',300,150]]},
 'great-toe-extension':{view:'Yandan görünüm · ayak',body:[['',[104,24],[104,146]],['',[104,154],[210,164]]],test:[['thumb',[222,160],[274,128]]],force:[[[252,56],[262,118]]],hold:[170,160]},
};
export const hasTestDrawing=(id:string)=>id in drawings;
export const testDrawingView=(id:string)=>drawings[id].view;
const Lines=({lines,tested}:{lines?:readonly Line[];tested?:boolean}):ReactNode=>lines?.map(([kind,...points],i)=><path key={i} className={'study-limb-line'+classes[kind]+(tested?' study-tested-line':'')} d={path(points)}/>);
export function MuscleTestDrawing({id,title}:{id:string;title:string}){
 const d=drawings[id],marker=useId().replace(/:/g,'');
 return <svg viewBox="0 0 360 250" role="img" aria-label={`${title}, ${d.view.toLocaleLowerCase('tr')}. Ok direncin yerini ve yönünü gösterir.`}>
  <defs><marker id={marker} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path className="study-force-head" d="M0 0 L10 5 L0 10 z"/></marker></defs>
  {d.surface&&<path className="study-surface" d={d.surface}/>}
  {d.head&&<>{d.nose&&<circle className="study-limb" cx={d.nose[0]+(d.head[0]-d.nose[0])*.22} cy={d.nose[1]+(d.head[1]-d.nose[1])*.22} r="5"/>}<circle className="study-limb" cx={d.head[0]} cy={d.head[1]} r="22"/></>}
  <Lines lines={d.body}/><Lines lines={d.test} tested/>
  {d.labels?.map(([text,x,y])=><text key={text} x={x} y={y} textAnchor="middle">{text}</text>)}
  {d.force.map(([a,b],i)=><path key={i} className="study-force" d={path([a,b])} markerEnd={`url(#${marker})`}/>)}
  {d.curve&&<path className="study-force" d={d.curve} markerEnd={`url(#${marker})`}/>}
  {d.hold&&<circle className="study-target-dot" cx={d.hold[0]} cy={d.hold[1]} r="7"/>}
 </svg>;
}
export const testHasHold=(id:string)=>!!drawings[id].hold;

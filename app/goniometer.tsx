import {useId,useState,type ReactNode} from 'react';
import {Button} from '@/components/ui/button';
import {ShoulderFlexionFigure,hasFigure} from './goniometer-figures';
import type {GoniometryMove} from './goniometry-data';

type Point={x:number;y:number};
const polar=(p:Point,deg:number,r:number):Point=>({x:p.x+Math.cos(deg*Math.PI/180)*r,y:p.y+Math.sin(deg*Math.PI/180)*r});
const line=(...points:Point[])=>'M'+points.map(p=>`${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L');
const Limb=({d}:{d:string})=><path className="study-limb-line" d={d}/>;
const Trunk=({d}:{d:string})=><path className="study-limb-line study-trunk-line" d={d}/>;
const Head=({x,y}:Point)=><circle className="study-limb" cx={x} cy={y} r="22"/>;
const Table=({d}:{d:string})=><path className="study-surface" d={d}/>;

// Angles are screen degrees: 0 right, 90 down. sign is the direction of the measured movement.
interface Drawing {view:string;pivot:Point;fixed:number;fixedLength:number;zero:number;sign:1|-1;length:number;scene:ReactNode;limb:(dir:number,angle:number)=>ReactNode}
const supineShoulder={view:'Yandan görünüm',pivot:{x:140,y:168},fixed:0,fixedLength:125,zero:0,sign:-1 as const,length:105,
 scene:<><Table d="M36 200 H340"/><Head x={92} y={168}/><Trunk d="M146 172 H300"/></>};
const shoulderRotation=(sign:1|-1):Drawing=>({view:'Yandan görünüm · humerus izleyene doğru uzanır',pivot:{x:180,y:160},fixed:-90,fixedLength:110,zero:-90,sign,length:100,
 scene:<><Table d="M40 196 H330"/><Head x={84} y={168}/><Trunk d="M140 172 H300"/><text x="84" y="225" textAnchor="middle">baş yönü</text><text x="292" y="225" textAnchor="middle">ayak yönü</text></>,
 limb:dir=><Limb d={line({x:180,y:160},polar({x:180,y:160},dir,100))}/>});
const forearm=(sign:1|-1):Drawing=>({view:'Elin ucundan bakış · sağ el',pivot:{x:180,y:170},fixed:-90,fixedLength:120,zero:-90,sign,length:104,
 scene:<><text x="60" y="225" textAnchor="middle">dış yan</text><text x="300" y="225" textAnchor="middle">gövde yanı</text></>,
 limb:dir=>{const p={x:180,y:170},top=polar(p,dir,66);return <><Limb d={line(polar(p,dir,6),top)}/><path className="study-limb-line study-thumb-line" d={line(top,polar(top,dir,24))}/></>;}});
const wristSide=(sign:1|-1):Drawing=>({view:'Küçük parmak tarafından görünüm',pivot:{x:176,y:130},fixed:180,fixedLength:125,zero:0,sign,length:100,
 scene:<><Table d="M20 154 H160 V240"/><Limb d="M44 130 H176"/></>,
 limb:dir=><Limb d={line({x:176,y:130},polar({x:176,y:130},dir,88))}/>});
const wristTop=(sign:1|-1):Drawing=>({view:'Üstten görünüm · sağ el',pivot:{x:180,y:140},fixed:90,fixedLength:100,zero:-90,sign,length:108,
 scene:<><Limb d="M180 242 V140"/><text x="84" y="236" textAnchor="middle">başparmak yanı</text><text x="288" y="236" textAnchor="middle">küçük parmak yanı</text></>,
 limb:dir=>{const p={x:180,y:140},palm=polar(p,dir,48);return <><path className="study-limb-line study-palm-line" d={line(polar(p,dir,18),palm)}/><path className="study-limb-line study-thumb-line" d={line(polar(p,dir,20),polar(polar(p,dir,30),dir-65,44))}/>
  {[-15,-5,5,15].map((spread,i)=><path key={spread} className="study-limb-line study-finger-line" d={line(polar(p,dir+spread*.75,56),polar(p,dir+spread*.75,[98,108,106,90][i]))}/>)}</>;}});
const hipSide=(extension:boolean):Drawing=>({view:'Yandan görünüm',pivot:{x:170,y:166},fixed:180,fixedLength:105,zero:0,sign:-1,length:100,
 scene:<><Table d="M14 200 H346"/><Head x={40} y={166}/><Trunk d="M86 170 H168"/></>,
 limb:(dir)=>{const hip={x:170,y:166},knee=polar(hip,dir,92);return <Limb d={line(hip,knee,extension?polar(knee,dir,78):{x:knee.x+78,y:knee.y})}/>;}});
const hipFront=(sign:1|-1):Drawing=>({view:'Önden görünüm · sağ bacak',pivot:{x:140,y:74},fixed:0,fixedLength:86,zero:90,sign,length:130,
 scene:<><Trunk d="M183 12 V56"/><Trunk d="M152 72 H214"/><Limb d={sign===1?'M216 80 V236':'M216 80 L262 232'}/><circle className="study-target" cx="226" cy="74" r="5"/></>,
 limb:dir=><Limb d={line({x:146,y:86},polar({x:146,y:86},dir,150))}/>});
const hipRotation=(sign:1|-1):Drawing=>({view:'Önden görünüm · sağ bacak',pivot:{x:180,y:84},fixed:90,fixedLength:120,zero:90,sign,length:112,
 scene:<><Table d="M70 60 H290"/><circle className="study-limb" cx="180" cy="82" r="24"/><text x="66" y="236" textAnchor="middle">dış yan</text><text x="296" y="236" textAnchor="middle">orta hat</text></>,
 limb:dir=>{const ankle=polar({x:180,y:84},dir,118);return <><Limb d={line({x:180,y:84},ankle)}/><Limb d={line(ankle,polar(ankle,dir,8))}/></>;}});
const ankleSide=(sign:1|-1):Drawing=>({view:'Dış yandan görünüm',pivot:{x:140,y:132},fixed:-90,fixedLength:105,zero:0,sign,length:118,
 scene:<Limb d="M140 18 V132"/>,
 limb:dir=>{const p={x:140,y:132},heel=polar(polar(p,dir,-16),dir+90,18);return <Limb d={line(p,heel,polar(polar(p,dir,104),dir+90,20))}/>;}});
const profile=(sign:1|-1):Drawing=>({view:'Yandan görünüm · oturarak',pivot:{x:180,y:96},fixed:90,fixedLength:128,zero:0,sign,length:112,
 scene:<><path className="study-surface" d="M118 246 V150"/><Trunk d="M160 206 V240"/><Limb d="M164 200 L176 118"/></>,
 limb:dir=>{const p={x:180,y:96},nose=polar(p,dir,42);return <><circle className="study-limb" cx={nose.x} cy={nose.y} r="7"/><circle className="study-limb" cx={p.x} cy={p.y} r="40"/></>;}});
const standing=(sign:1|-1):Drawing=>({view:'Yandan görünüm · ayakta',pivot:{x:170,y:138},fixed:90,fixedLength:100,zero:-90,sign,length:100,
 scene:<><Table d="M60 246 H300"/><Limb d="M170 178 V230"/><Trunk d="M170 142 V166"/></>,
 limb:dir=>{const p={x:170,y:138},head=polar(p,dir,104);return <><Trunk d={line(p,polar(p,dir,56))}/><Head x={head.x} y={head.y}/></>;}});
const drawings:Record<string,Drawing>={
 'neck-flexion':profile(1),'neck-extension':profile(-1),
 'neck-lateral':{view:'Arkadan görünüm · oturarak',pivot:{x:180,y:150},fixed:90,fixedLength:92,zero:-90,sign:1,length:122,
  scene:<><Trunk d="M124 190 H236"/><Trunk d="M180 190 V240"/></>,
  limb:dir=>{const p={x:180,y:150},head=polar(p,dir,74);return <><Limb d={line(p,polar(p,dir,34))}/><circle className="study-limb" cx={head.x} cy={head.y} r="34"/></>;}},
 'neck-rotation':{view:'Üstten görünüm',pivot:{x:180,y:150},fixed:0,fixedLength:120,zero:-90,sign:1,length:112,
  scene:<><Trunk d="M96 154 H264"/><text x="66" y="232" textAnchor="middle">sol omuz</text><text x="296" y="232" textAnchor="middle">sağ omuz</text></>,
  limb:dir=>{const p={x:180,y:150},nose=polar(p,dir,45);return <><circle className="study-limb" cx={nose.x} cy={nose.y} r="8"/><circle className="study-limb" cx={p.x} cy={p.y} r="42"/></>;}},
 'trunk-flexion':standing(1),'trunk-extension':standing(-1),
 'trunk-lateral':{view:'Arkadan görünüm · ayakta',pivot:{x:180,y:168},fixed:90,fixedLength:72,zero:-90,sign:1,length:108,
  scene:<><Table d="M60 246 H300"/><Limb d="M164 188 V232"/><Limb d="M196 188 V232"/></>,
  limb:dir=>{const p={x:180,y:168},neck=polar(p,dir,84),head=polar(p,dir,132),left=polar(neck,dir-90,34),right=polar(neck,dir+90,34);return <><Trunk d={line(p,neck)}/><Limb d={line(left,right)}/><Head x={head.x} y={head.y}/></>;}},
 'trunk-rotation':{view:'Üstten görünüm · oturarak',pivot:{x:180,y:140},fixed:180,fixedLength:124,zero:0,sign:1,length:124,
  scene:<><Limb d="M158 112 V44"/><Limb d="M202 112 V44"/><circle className="study-target" cx="180" cy="56" r="9"/><text x="180" y="24" textAnchor="middle">ön</text></>,
  limb:dir=>{const p={x:180,y:140},front=polar(p,dir-90,30);return <><Trunk d={line(polar(p,dir,-70),polar(p,dir,70))}/><path className="study-surface" d={line(polar(front,dir,-104),polar(front,dir,104))}/><circle className="study-limb" cx="180" cy="101" r="6"/><circle className="study-limb" cx="180" cy="124" r="22"/></>;}},
 'shoulder-flexion':{...supineShoulder,limb:()=>null}, // drawn by goniometer-figures.tsx
 'shoulder-extension':{...supineShoulder,limb:dir=><Limb d={line({x:140,y:168},polar({x:140,y:168},dir,118))}/>},
 'shoulder-abduction':{view:'Önden görünüm · sağ kol',pivot:{x:150,y:112},fixed:90,fixedLength:115,zero:90,sign:1,length:100,
  scene:<><Head x={202} y={62}/><Trunk d="M178 118 H226"/><Trunk d="M202 118 V226"/></>,limb:dir=><Limb d={line({x:150,y:112},polar({x:150,y:112},dir,112))}/>},
 'shoulder-internal':shoulderRotation(1),'shoulder-external':shoulderRotation(-1),
 'elbow-flexion':{view:'Dış yandan görünüm',pivot:{x:186,y:158},fixed:180,fixedLength:110,zero:0,sign:-1,length:100,
  scene:<><Table d="M24 188 H336"/><Head x={34} y={158}/><Limb d="M76 158 H186"/></>,limb:dir=><Limb d={line({x:186,y:158},polar({x:186,y:158},dir,112))}/>},
 'forearm-pronation':forearm(1),'forearm-supination':forearm(-1),
 'wrist-flexion':wristSide(1),'wrist-extension':wristSide(-1),'wrist-radial':wristTop(-1),'wrist-ulnar':wristTop(1),
 'hip-flexion':hipSide(false),'hip-extension':hipSide(true),'hip-abduction':hipFront(1),'hip-adduction':hipFront(-1),
 'hip-internal':hipRotation(1),'hip-external':hipRotation(-1),
 'knee-flexion':{view:'Dış yandan görünüm',pivot:{x:160,y:104},fixed:141,fixedLength:118,zero:-39,sign:1,length:108,
  scene:<><Table d="M20 206 H346"/><Trunk d="M20 176 H62"/><Limb d="M66 180 L160 104"/></>,
  limb:dir=>{const p={x:160,y:104},ankle=polar(p,dir,108);return <Limb d={line(p,ankle,polar(ankle,dir-90,26))}/>;}},
 'ankle-dorsiflexion':ankleSide(-1),'ankle-plantarflexion':ankleSide(1),
};
export const hasDrawing=(id:string)=>id in drawings;
const PARTS=[['axis','Eksen'],['fixed','Sabit kol'],['moving','Hareketli kol']] as const;

export function GoniometerDrawing({move,angle,focus,showAngle=true,clear}:{move:GoniometryMove;angle:number;focus?:'axis'|'fixed'|'moving';showAngle?:boolean;clear?:number}){
 if(hasFigure(move.id))return <ShoulderFlexionFigure angle={angle} clear={clear} focus={focus} showAngle={showAngle}/>;
 const d=drawings[move.id],dir=d.zero+d.sign*angle,step=move.expected<=60?10:30,end=move.expected,radius=step===10?92:78;
 const fixed=polar(d.pivot,d.fixed,d.fixedLength),moving=polar(d.pivot,dir,d.length),at=(value:number,r:number)=>polar(d.pivot,d.zero+d.sign*value,r);
 const arc=(value:number,r:number)=>{const a=at(0,r),b=at(value,r);return `M${a.x} ${a.y} A${r} ${r} 0 ${value>180?1:0} ${d.sign===1?1:0} ${b.x} ${b.y}`;};
 return <svg viewBox="0 0 360 250" role="img" aria-label={`${move.title}, ${d.view.toLocaleLowerCase('tr')}${showAngle?`, gösterilen açı ${angle} derece`:''}`}>
  {d.scene}{d.limb(dir,angle)}
  <path className="study-protractor" d={arc(end,radius)}/>
  {Array.from({length:Math.floor(end/step)+1},(_,i)=>i*step).map(value=>{const a=at(value,radius),b=at(value,radius-8),t=at(value,radius+15);
   return <g key={value}><line className="study-landmark" x1={a.x} y1={a.y} x2={b.x} y2={b.y}/>{(value%(step*2)===0||step===30)&&<text className="study-scale" x={t.x} y={t.y+4} textAnchor="middle">{value}°</text>}</g>;})}
  <line className="study-baseline" x1={d.pivot.x} y1={d.pivot.y} x2={at(0,d.length).x} y2={at(0,d.length).y}/>
  {angle>0&&<path className="study-angle" d={arc(angle,38)}/>}
  <line className="study-goniometer-arm" data-active={focus==='fixed'} x1={d.pivot.x} y1={d.pivot.y} x2={fixed.x} y2={fixed.y}/>
  <line className="study-goniometer-arm" data-active={focus==='moving'} x1={d.pivot.x} y1={d.pivot.y} x2={moving.x} y2={moving.y}/>
  <circle className={focus==='axis'?'study-target-dot':'study-target'} cx={d.pivot.x} cy={d.pivot.y} r="6"/>
 </svg>;
}

export function Goniometer({move}:{move:GoniometryMove}){
 const id=useId(),[angle,setAngle]=useState(Math.round(move.expected/2/5)*5),[focus,setFocus]=useState<'axis'|'fixed'|'moving'>('axis'),[clear,setClear]=useState(0);
 return <figure className="clinical-study-diagram clinical-measure-graphic">
  <GoniometerDrawing move={move} angle={angle} focus={focus} clear={clear/100}/>
  <figcaption>{move.title} · {drawings[move.id].view} · Eğitim şeması</figcaption>
  <div className="clinical-angle-controls">
   <label htmlFor={id}>Hareket açısı <output htmlFor={id}>{angle}°</output></label>
   <input id={id} type="range" min="0" max={move.expected} value={angle} onChange={event=>setAngle(Number(event.target.value))}/>
   {hasFigure(move.id)&&<><label htmlFor={id+'clear'}>Saydamlık · altındaki iskelet <output htmlFor={id+'clear'}>%{clear}</output></label>
    <input id={id+'clear'} type="range" min="0" max="100" step="5" value={clear} aria-valuetext={`Yüzde ${clear}`} onChange={event=>setClear(Number(event.target.value))}/></>}
   <div className="clinical-study-actions">{PARTS.map(([part,label])=><Button key={part} variant={focus===part?'default':'outline'} aria-pressed={focus===part} onClick={()=>setFocus(part)}>{label}</Button>)}</div>
   <p>{move[focus]}.</p>
  </div>
 </figure>;
}

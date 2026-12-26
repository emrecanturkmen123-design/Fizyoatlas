import {BentPicture} from './bent-picture';
import {SHEETS} from './goniometer-sheets';
import {POSTURES,type PostureMark} from './posture-data';

type Point=readonly [number,number];
/** Side view, facing right. The spine is built upwards from S1: `tilt` is its first lean in degrees
 * (positive forwards) and each part turns evenly over its length. */
interface Shape {hip:number;knee:number;tilt:number;parts:readonly (readonly [region:'lumbar'|'thoracic'|'cervical',length:number,turn:number])[]}
const SHAPES:Record<string,Shape>={
 reference:{hip:2,knee:-2,tilt:17,parts:[['lumbar',29,-36],['thoracic',47,40],['cervical',20,-22]]},
 'kyphosis-lordosis':{hip:3,knee:-4,tilt:31,parts:[['lumbar',30,-62],['thoracic',49,69],['cervical',21,-38]]},
 'flat-back':{hip:3,knee:-2,tilt:3,parts:[['lumbar',29,-6],['thoracic',28,4],['thoracic',19,24],['cervical',20,-20]]},
 'sway-back':{hip:17,knee:5,tilt:0,parts:[['lumbar',18,-33],['thoracic',60,62],['cervical',21,-30]]},
 'forward-head':{hip:2,knee:-2,tilt:17,parts:[['lumbar',29,-37],['thoracic',47,56],['cervical',13,10],['cervical',11,-52]]},
};
const PLUMB=150,GROUND=290,ANKLE=279,KNEE=217,HIP=152;
const rad=(deg:number)=>deg*Math.PI/180,fix=(n:number)=>n.toFixed(1);
const off=(p:Point,lean:number,forward:number):Point=>[p[0]+Math.cos(rad(lean))*forward,p[1]+Math.sin(rad(lean))*forward];

interface Step {p:Point;lean:number;region:'lumbar'|'thoracic'|'cervical'}
export function postureBody(id:string){
 const shape=SHAPES[id],hip:Point=[PLUMB+shape.hip,HIP],knee:Point=[PLUMB+shape.knee,KNEE],ankle:Point=[PLUMB-4,ANKLE];
 // The sacrum sits behind and above the hip and turns with the pelvis.
 const turn=(shape.tilt-17)*.5,s1:Point=[hip[0]-9*Math.cos(rad(turn))+15*Math.sin(rad(turn)),hip[1]-9*Math.sin(rad(turn))-15*Math.cos(rad(turn))];
 let x=s1[0],y=s1[1],lean=shape.tilt;const spine:Step[]=[{p:s1,lean,region:'lumbar'}];
 for(const [region,length,bend] of shape.parts){const n=Math.round(length);for(let i=0;i<n;i++){lean+=bend/n;x+=Math.sin(rad(lean))*length/n;y-=Math.cos(rad(lean))*length/n;spine.push({p:[x,y],lean,region});}}
 const thoracic=spine.filter(s=>s.region==='thoracic'),top=spine[spine.length-1],shoulderStep=thoracic[Math.round(thoracic.length*.84)];
 const head:Point=[top.p[0]+5,top.p[1]-13],ear:Point=[top.p[0]+3,top.p[1]-6],shoulder=off(shoulderStep.p,shoulderStep.lean,11);
 return {hip,knee,ankle,s1,spine,head,ear,shoulder,turn};
}
/** The standing figure of the 3D atlas (scene `posture` of web/olcum-cekim.ts): its joints and the middles of the vertebrae L5–T7, T1 and C7–C1 on the picture. */
const REST={ankle:[150,277.2],knee:[149.7,216.2],hip:[150,152],shoulder:[151.1,76.9],ear:[150.6,47.2],spine:[[151.1,135.5],[152.9,130.6],[154,125.3],[153.4,120.2],[152.5,115.6],[151.5,110.7],[150.3,106.4],[148.9,102.3],[148,98.2],[146.9,94.5],[146,90.5],[148.7,69],[149.4,66.4],[149.9,64.4],[149.7,62.1],[149.6,59.8],[149,57.6],[149.1,54.9],[149.4,52.3]]} as {readonly [name in 'ankle'|'knee'|'hip'|'shoulder'|'ear']:Point}&{readonly spine:readonly Point[]};
/** Places of the picture from the ground up, each with the turn it takes and the place of the posture it comes to. */
function knots(body:ReturnType<typeof postureBody>){
 const {spine,hip,knee,ankle,ear,turn}=body,of=(region:Step['region'],t:number)=>{const steps=spine.filter(s=>s.region===region);return steps[Math.min(steps.length-1,Math.round(t*(steps.length-1)))];};
 const target=[...[0,1,2,3,4].map(i=>of('lumbar',(i+.5)/5)),...[0,1,2,3,4,5,11].map(i=>of('thoracic',(i+.5)/12)),...[0,1,2,3,4,5,6].map(i=>of('cervical',(i+.5)/7))],v=REST.spine;
 const lean=(i:number)=>{const a=v[Math.max(0,i-1)],b=v[Math.min(v.length-1,i+1)];return Math.atan2(b[0]-a[0],a[1]-b[1])/rad(1);},down=(a:Point,b:Point)=>Math.atan2(a[0]-b[0],b[1]-a[1])/rad(1);
 const thigh=down(hip,knee)-down(REST.hip,REST.knee),shank=down(knee,ankle)-down(REST.knee,REST.ankle);
 return [{from:REST.ankle,to:ankle,turn:0},{from:REST.knee,to:knee,turn:(thigh+shank)/2},{from:REST.hip,to:hip,turn:(thigh+turn)/2},...v.map((from,i)=>({from,to:target[i].p,turn:target[i].lean-lean(i)})),{from:REST.ear,to:ear,turn:0}];
}
/** Bends the picture so that its spine and joints lie on those of the posture. */
export function postureWay(body:ReturnType<typeof postureBody>){
 const all=knots(body),move=(k:typeof all[number],[x,y]:Point):Point=>{const a=rad(k.turn),dx=x-k.from[0],dy=y-k.from[1];return [k.to[0]+dx*Math.cos(a)-dy*Math.sin(a),k.to[1]+dx*Math.sin(a)+dy*Math.cos(a)];};
 return (p:Point):Point=>{let i=0;while(i<all.length-2&&p[1]<all[i+1].from[1])i++;const a=all[i],b=all[i+1],w=Math.max(0,Math.min(1,(a.from[1]-p[1])/(a.from[1]-b.from[1]))),q=move(a,p),r=move(b,p);return [q[0]+(r[0]-q[0])*w,q[1]+(r[1]-q[1])*w];};
}
/** The arm hangs from the shoulder. */
const armWay=(body:ReturnType<typeof postureBody>)=>Object.assign((p:Point):Point=>[p[0]+body.shoulder[0]-REST.shoulder[0],p[1]+body.shoulder[1]-REST.shoulder[1]],{joint:body.shoulder});
const SKIN=(SHEETS.posture??[]).map((box,i)=>({src:`/measurements/aci/posture-${i}.webp`,box}));
const REGIONS={lumbar:'posture-lumbar',thoracic:'posture-thoracic',cervical:'posture-cervical'} as const;
const COUNT={lumbar:5,thoracic:12,cervical:7} as const;
/** Vertebral bodies: 5 lumbar, 12 thoracic and 7 cervical along the curve. */
function vertebrae(spine:readonly Step[]){
 return (['lumbar','thoracic','cervical'] as const).flatMap(region=>{const steps=spine.filter(s=>s.region===region),n=COUNT[region],w=region==='lumbar'?11:region==='thoracic'?9:7,h=steps.length/n*.72;
  return Array.from({length:n},(_,i)=>{const s=steps[Math.min(steps.length-1,Math.round((i+.5)*steps.length/n))];return <rect key={region+i} className={REGIONS[region]} x={fix(-w/2)} y={fix(-h/2)} width={w} height={fix(h)} rx="1.4" transform={`translate(${fix(s.p[0])} ${fix(s.p[1])}) rotate(${fix(s.lean)})`}/>;});});
}
export function PostureFigure({id}:{id:string}){
 const posture=POSTURES.find(x=>x.id===id)!,body=postureBody(id),{hip,knee,ankle,s1,spine,head,ear,shoulder,turn}=body,reference=id==='reference';
 const middle=(region:Step['region'])=>{const steps=spine.filter(s=>s.region===region);return steps[steps.length>>1].p;};
 const anchor=(mark:PostureMark):Point=>mark.at==='head'?ear:mark.at==='pelvis'?hip:middle(mark.at);
 const points:readonly (readonly [Point,string])[]=[[ear,'Kulak yolu'],[shoulder,'Omuz ortası'],[hip,'Kalça eklemi'],[knee,'Diz ekseni'],[ankle,'Dış malleol']];
 return <div className="figure-stack posture-figure"><svg viewBox="0 0 330 304" aria-hidden="true"><path className="study-surface" d={`M60 ${GROUND+2} H250`}/></svg>
 <BentPicture sheets={SKIN} chains={[postureWay(body),armWay(body)]} size={[330,304]}/>
 <svg viewBox="0 0 330 304" role="img" aria-label={`${posture.name}, yandan görünüm. ${posture.sees}`}>
  <path className="posture-bone" d={`M${fix(hip[0])} ${hip[1]} L${fix(knee[0])} ${knee[1]} L${ankle[0]} ${ankle[1]}`}/>
  <ellipse className="posture-pelvis" cx={fix((hip[0]+s1[0])/2)} cy={fix((hip[1]+s1[1])/2+1)} rx="13" ry="9" transform={`rotate(${fix(28+turn*2)} ${fix((hip[0]+s1[0])/2)} ${fix((hip[1]+s1[1])/2+1)})`}/>
  {vertebrae(spine)}
  <ellipse className="posture-skull" cx={fix(head[0]-1)} cy={fix(head[1]-3)} rx="13" ry="11.5"/>
  <path className="posture-plumb" d={`M${PLUMB} 8 V${GROUND}`}/><path className="posture-bob" d={`M${PLUMB-4} ${GROUND-7} h8 l-4 9z`}/>
  {points.map(([p,name])=><g key={name}><circle className="posture-point" cx={fix(p[0])} cy={fix(p[1])} r="4"/>
   {reference&&<><path className="posture-lead" d={`M${fix(p[0]+5)} ${fix(p[1])} H206`}/><text x="210" y={fix(p[1]+4)}>{name}</text></>}</g>)}
  {posture.marks.map(mark=>{const p=anchor(mark),behind=mark.at==='thoracic'||mark.at==='lumbar',long=mark.text.split(' ').length>2,words=mark.text.split(' '),lines=long?[words.slice(0,2).join(' '),words.slice(2).join(' ')]:[mark.text],x=behind?92:206;
   return <g key={mark.at}><path className="posture-lead" d={behind?`M${fix(p[0]-8)} ${fix(p[1])} H${x+4}`:`M${fix(p[0]+6)} ${fix(p[1])} H${x-4}`}/>
    {lines.map((line,i)=><text key={line} className="posture-mark" x={x} y={fix(p[1]+4+i*14)} textAnchor={behind?'end':'start'}>{line}</text>)}</g>;})}
 </svg></div>;
}

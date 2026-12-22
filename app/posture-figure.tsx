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
/** A smooth closed line through the points. */
function loop(points:readonly Point[]){
 const n=points.length,at=(i:number)=>points[(i+n)%n];
 return `M${at(0).map(fix).join(' ')}`+points.map((p,i)=>{const a=at(i-1),c=at(i+1),d=at(i+2);return ` C${fix(p[0]+(c[0]-a[0])/6)} ${fix(p[1]+(c[1]-a[1])/6)} ${fix(c[0]-(d[0]-p[0])/6)} ${fix(c[1]-(d[1]-p[1])/6)} ${fix(c[0])} ${fix(c[1])}`;}).join('')+'Z';
}
const lerp=(stops:readonly Point[],t:number)=>{for(let i=1;i<stops.length;i++)if(t<=stops[i][0]){const [a,va]=stops[i-1],[b,vb]=stops[i];return va+(vb-va)*(t-a)/(b-a);}return stops[stops.length-1][1];};
/** Skin behind and in front of the spine, from S1 (0) to C1 (1). */
const BACK:readonly Point[]=[[0,-9],[.15,-8],[.5,-8],[.75,-9],[.86,-9],[1,-10]],FRONT:readonly Point[]=[[0,27],[.15,27],[.32,25],[.52,28],[.68,27],[.78,17],[.86,11],[1,11]];
function outline(body:ReturnType<typeof postureBody>){
 const {spine,hip,knee,ankle,head}=body,at=(t:number)=>spine[Math.round(t*(spine.length-1))],ts=[.06,.18,.3,.42,.54,.66,.77,.87,.95];
 const back=ts.map(t=>off(at(t).p,at(t).lean,lerp(BACK,t))),front=ts.map(t=>off(at(t).p,at(t).lean,lerp(FRONT,t)));
 const [hx,hy]=head,[kx,ky]=knee,[ax,ay]=ankle,[px,py]=hip,mid=(px+kx)/2;
 return loop([...back,[hx-15,hy+7],[hx-18,hy-3],[hx-14,hy-14],[hx-1,hy-19],[hx+11,hy-14],[hx+15,hy-5],[hx+19,hy+2],[hx+15,hy+5],[hx+15,hy+11],[hx+9,hy+15],
  ...front.reverse(),[px+17,py-2],[mid+15,(py+ky)/2],[kx+11,ky-5],[kx+9,ky+9],[ax+9,ay-28],[ax+9,ay-7],[ax+27,ay+5],[ax+27,GROUND],[ax-9,GROUND],[ax-9,ay+1],[ax-6,ay-16],[(ax+kx)/2-12,(ay+ky)/2-8],[kx-9,ky+3],[mid-13,(py+ky)/2+4],[px-19,py+18],[px-22,py+3]]);
}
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
 return <svg className="posture-figure" viewBox="0 0 330 304" role="img" aria-label={`${posture.name}, yandan görünüm. ${posture.sees}`}>
  <path className="study-surface" d={`M60 ${GROUND+2} H250`}/>
  <path className="posture-skin" d={outline(body)}/>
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
 </svg>;
}

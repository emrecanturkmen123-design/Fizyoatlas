/** Development only: makes the pictures of app/special-test-drawing.tsx from the 3D atlas.
 * Every test is posed with one camera: in the test position and, faintly, where the movement starts or ends.
 * The examiner's hands are those of kas-testi-cekim.tsx. The poses follow the texts of app/clinical-reference.json and
 * app/clinical-test-illustration-data.ts; they add no angle or grip as a claim. */
import {TESTS,armPart,footOf,neck,PRESS,TIPS,UP,abducted,armsAside,atSide,calm,finger,forearm,from,handBends,hipAbd,onHand,prone,restArm,scapulaTop,seat,sit,soft,supine,thigh,type Hold,type Test} from './kas-testi-cekim';
import {CERVICAL,LUMBAR,FOOT,side,T,L,V3,X,Y,Z,adduct,armCut,bone,both,disc,ease,isHead,legCut,mean,placeBone,placeSkin,pose,posed,skinPart,subset,twist,vertebra,view,type Bend,type V} from './olcum-cekim';

const R={humerus:'Right humerus',radius:'Right radius',femur:'Right femur',tibia:'Right tibia',foot:'Right talus',scapula:'Right scapula',hand:'Right capitate'},v=(x:number,y:number,z:number)=>V3(x,y,z).normalize();
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
/** t: 0 where the movement starts, 1 where it ends. */
interface Exam extends Omit<Test,'bends'|'muscles'> {bends:(t:number)=>Bend[];/** Drawn in full; 1 unless told otherwise. */main?:number;/** Drawn faintly. */ghost?:number;/** Part of the body in the faint picture. */limb?:(q:V)=>number;
 /** Points whose paths are the movement arrows, in rest coordinates, with the stretch of the movement they show. */move?:[V,string,number?,number?][];/** The arrow turns around a point: posed centre, axis, start, degrees, metres. */turn?:{on:[V,string];axis:V;start:V;deg:number;r:number};
 /** A place on the skin that the text names, with the way to look at it. */spot?:[V,string,V];/** Movement arrows of a few centimetres: place, posed direction, start and end along it, metres. */way?:[[V,string],V,number,number][];/** A line through two places, to compare their heights. */rule?:[[V,string],[V,string]];hands:Hold[]}
const TIP3=mean(bone('Distal phalanx of right middle finger')).add(V3(0,-.045,0)),EPI=L.epicondyle.clone(),GROOVE=V3(-.165,1.365,.03),HEEL=V3(-.08,.03,-.06),TOE=V3(-.09,.03,L.mt5.z+.1);
/** Neck bent sideways; positive: to the right. */
const neckSide=(deg:number):Bend[]=>{const all=CERVICAL.slice(1);return [...all.map((c,i)=>({at:disc(CERVICAL[i],c),axis:Z,deg:deg/8,bone:(n:string)=>isHead(n)||all.slice(i).some((_,k)=>vertebra(CERVICAL,i+k+1)(n))})),{at:V3(0,1.558,-.02),axis:Z,deg:deg/8,bone:(n:string)=>isHead(n)}].map(b=>({...b,skin:(q:V)=>ease(q.clone().sub(b.at).dot(V3(0,.94,-.34)),.022)*(q.y>1.4?1:0)}));};
const GRIP={wrist:20,elbow:15,curl:[35,45,30]},FLAT={wrist:35,elbow:15,curl:[20,28,18]};
/** The forearm alone, for tests whose upper arm stays in place; a whole arm would bring torn skin of the armpit along. */
const foreCut=(q:V)=>Math.min(armCut(q),L.elbow.y+.02-q.y,-.16-q.x);
const rightLeg=(n:string)=>side(n,1)&&(/femur|patella|tibia|fibula/i.test(n)||FOOT.test(n)),anyLeg=(n:string)=>rightLeg(n)||side(n,-1)&&(/femur|patella|tibia|fibula/i.test(n)||FOOT.test(n)),shank=(n:string)=>side(n,1)&&(/tibia|fibula/i.test(n)||FOOT.test(n));
/** Skin below the right knee. */
const belowKnee=(q:V)=>q.x<.002&&armPart(q)<0?ease(L.knee.y-.012-q.y,.035):0;
/** The right shank glides along `dir` (rest directions) without turning: a turn around a far point. */
const glide=(dir:V,metres:number):Bend=>{const axis=X,u=dir.clone().cross(axis);return {at:L.knee.clone().addScaledVector(u,-20),axis,deg:T.MathUtils.radToDeg(metres/20),skin:belowKnee,bone:shank};};
/** Right shank turned outwards (negative) or inwards at the knee. */
const gape=(deg:number):Bend=>({at:L.knee,axis:Z,deg,skin:belowKnee,bone:shank});
/** Lumbar and lower thoracic spine bent around `axis`; the arms and the head follow. */
const spine=(axis:V,deg:number):Bend[]=>{const all=LUMBAR.slice(1);return all.map((c,i)=>{const at=disc(LUMBAR[i],c),low=all.slice(0,i);return {at,axis,deg:deg/all.length,skin:(q:V)=>Math.max(armPart(q),armPart(q,-1))>0?1:ease(q.y-at.y,.03),bone:(n:string)=>!anyLeg(n)&&!/hip bone|sacrum|coccyx/i.test(n)&&!low.some((_,k)=>vertebra(LUMBAR,k+1)(n))};});};
/** Pelvis, both legs and the lumbar vertebrae below each disc turn backwards while the trunk stays on the table. */
const extend=(deg:number,hips:number):Bend[]=>{const all=LUMBAR.slice(1,7);return [...all.map((c,i)=>{const at=disc(LUMBAR[i],c);return {at,axis:X,deg:deg/all.length,skin:(q:V)=>Math.max(armPart(q),armPart(q,-1))>0?0:ease(at.y-q.y,.03),bone:(n:string)=>anyLeg(n)||/hip bone|sacrum|coccyx/i.test(n)||all.slice(0,i).some((_,k)=>vertebra(LUMBAR,k+1)(n))};}).reverse(),pose.hip(-hips),pose.hip(-hips,-1)];};
/** Everything but the standing right leg turns around its hip: the left side of the pelvis sinks. */
const sink=(deg:number):Bend=>{const h=pose.hip(1);return {at:L.femoralHead,axis:Z,deg:-deg,skin:q=>1-h.skin(q),bone:n=>!rightLeg(n)};};
/** Directions of a segment of the leg lifted by `a` degrees from the lying position. */
const seg=(a:number)=>{const r=T.MathUtils.degToRad(a);return {down:V3(0,-Math.cos(r),Math.sin(r)),front:V3(0,Math.sin(r),Math.cos(r))};};
const BENT=70,bentUp=V3(0,Math.cos(T.MathUtils.degToRad(BENT)),-Math.sin(T.MathUtils.degToRad(BENT))),bentBack=V3(0,-Math.sin(T.MathUtils.degToRad(BENT)),-Math.cos(T.MathUtils.degToRad(BENT))),bentFrom=bentBack.clone().addScaledVector(bentUp,.55).add(V3(-.12,0,0));
const FLOOR=(y:number):Test['table']=>[[-.4,y-.03,-.3,.4,y,.4]],CREST=V3(-.12,1.06,-.02),TUBER=V3(-.085,.415,.05),CALF=V3(-.095,.375,-.075),SOLE=V3(-.085,.0,.0);
const crook=()=>[...armsAside(),pose.hip(42),pose.knee(94),footOf(X,36)];
/** Arms a hand's breadth away from the body: beside a bent hip they would run through the thigh. */
const armsClear=()=>both(s=>[adduct(s),pose.shoulder(-10*s,s,Z),pose.elbow(-17,s),pose.pronate(85,s)]);
const kneeSide=(sign:1|-1)=>():Exam=>({...from(-.12,-.25,1,Y),at:[180,120],scale:330,origin:[L.knee,R.femur],ghost:0,limb:q=>Math.min(legCut(q),L.knee.y-q.y),bends:t=>[...armsAside(),pose.hip(10),pose.knee(22),gape(-9*sign*t)],table:supine(-.42),
  spot:[V3(sign>0?-.045:-.135,.478,.01),R.femur,v(sign>0?-.8:.8,0,-.7)],
  hands:[{role:'resist',side:1,on:[V3(sign>0?-.14:-.04,.53,0),R.femur],push:v(sign,0,-.1),fingers:v(0,-1,-.35),...FLAT},{role:'resist',side:-1,on:[V3(sign>0?-.06:-.12,.16,0),R.tibia],push:v(-sign,0,-.1),fingers:v(0,1,-.35),...FLAT}]});
const EXAMS:Record<string,()=>Exam>={
 neer:()=>({...from(-1,.08,.1,Y),at:[150,138],scale:182,origin:[L.humeralHead,'Sacrum'],ghost:0,armOnly:true,limb:q=>armCut(q),bends:t=>[soft(pose.shoulder(-mix(50,142,t)),1),pose.elbow(-14),pose.pronate(80),...restArm(-1),...sit(90)],table:seat(),
  move:[[TIP3,R.hand,.05,.8]],spot:[V3(-.175,1.385,.035),R.humerus,v(.5,-.2,-.85)],
  hands:[{role:'hold',side:1,on:[V3(-.24,1,.0),R.radius],push:v(0,.6,-.8),fingers:v(.9,.2,.2),...GRIP},{role:'hold',side:-1,on:[V3(-.1,1.3,-.09),R.scapula],push:v(.2,0,1),fingers:v(.2,1,0),...FLAT}]}),
 hawkins:()=>({...from(-.75,.12,.65,Y),at:[150,120],scale:225,origin:[L.humeralHead,'Sacrum'],ghost:0,limb:foreCut,bends:t=>[soft(pose.shoulder(-88),1),soft(pose.humerus(-mix(50,115,t)),1,twist),pose.elbow(74),pose.pronate(70),...restArm(-1),...sit(90)],table:seat(),
  move:[[TIP3,R.hand,.1,.95]],spot:[V3(-.175,1.385,.035),R.humerus,v(.5,-.2,-.85)],
  hands:[{role:'hold',side:1,on:[V3(-.25,.95,.0),R.radius],push:v(0,-1,0),fingers:v(-.3,0,1),...GRIP},{role:'hold',side:-1,on:[L.elbow,R.humerus],push:v(0,1,0),fingers:v(1,0,0),...GRIP}]}),
 jobe:()=>({...from(0,.3,1,Y),at:[180,112],scale:192,origin:[V3(0,1.4,0),'Sacrum'],bends:()=>[...both(s=>[soft(pose.shoulder(30*s,s,Y),s),abducted(88,s),soft(pose.humerus(-60,s),s,twist),pose.elbow(-14,s),pose.pronate(120,s)]),...sit(90)],table:seat(),
  hands:([1,-1] as const).map(s=>({role:'resist' as const,side:s,on:[V3(-.24*s,1,.0),s===1?R.radius:'Left radius'] as [V,string],push:v(0,-1,0),fingers:v(.8*s,0,-.6),...FLAT}))}),
 drop_arm:()=>({...from(0,.06,1,Y),at:[190,112],scale:205,origin:[V3(-.05,1.4,0),'Sacrum'],main:0,ghost:1,bends:t=>[abducted(mix(92,38,t)),pose.elbow(-14),pose.pronate(80),...restArm(-1),...sit(90)],table:seat(),move:[[TIP3,R.hand,.05,.9]],hands:[]}),
 speed:()=>({...from(-1,.1,.2,Y),at:[125,112],scale:225,origin:[L.humeralHead,'Sacrum'],bends:()=>[soft(pose.shoulder(-72),1),pose.elbow(-17),pose.pronate(5),...restArm(-1),...sit(90)],table:seat(),spot:[GROOVE,R.humerus,v(.5,-.1,-.85)],
  hands:[{role:'resist',side:1,on:[V3(-.25,.96,.02),R.radius],push:v(0,-.95,-.3),fingers:v(.45,0,-1),...FLAT}]}),
 yergason:()=>({...from(-.9,.25,.45,Y),at:[130,84],scale:330,origin:[L.humeralHead,'Sacrum'],bends:()=>[adduct(),pose.elbow(71),pose.pronate(75),...restArm(-1),...sit(90)],table:seat(),spot:[GROOVE,R.humerus,v(.3,-.1,-.95)],
  turn:{on:[TIP3.clone().add(V3(0,.02,0)),R.hand],axis:Z,start:v(-.2,1,0),deg:110,r:.09},
  hands:[{role:'hold',side:1,on:[V3(-.26,.94,.02),R.radius],push:v(1,0,0),fingers:v(0,-.4,.9),...GRIP},{role:'hold',side:-1,on:[L.elbow,R.humerus],push:v(.6,0,.8),fingers:v(-.2,1,.2),...GRIP}]}),
 apprehension:()=>({...from(-.45,.12,1,Y),at:[190,120],scale:215,origin:[V3(-.05,1.4,0),'Sacrum'],ghost:0,limb:foreCut,bends:t=>[abducted(90),soft(pose.humerus(mix(0,88,t)),1,twist),pose.elbow(74),pose.pronate(70),...restArm(-1),...sit(90)],table:seat(),
  move:[[TIP3,R.hand,.1,.95]],hands:[{role:'hold',side:1,on:[V3(-.25,.95,.02),R.radius],push:v(.2,0,-1),fingers:v(1,.2,0),...GRIP},{role:'hold',side:-1,on:[V3(-.17,1.37,-.03),R.humerus],push:v(0,-.5,.8),fingers:v(-.3,.8,.5),...FLAT}]}),
 cozen:()=>({...from(-1,.18,.25,Y),at:[110,120],scale:400,origin:[L.elbow,R.humerus],bends:()=>forearm(165,{wrist:42,curl:[75,85,45],thumb:[30,20,30,30]}).concat(restArm(-1),sit(90)),table:seat(),spot:[EPI,R.humerus,v(1,0,0)],
  hands:[{role:'resist',gap:.03,side:1,on:[mean(bone('Right third metacarpal bone')),'Right third metacarpal bone'],push:v(0,-.8,.6),fingers:v(0,-.6,-.8),wrist:20,elbow:15,curl:[25,30,20]},{role:'hold',side:-1,on:[V3(-.255,.97,0),R.radius],push:v(0,1,0),fingers:v(0,0,1),wrist:30,elbow:15,curl:[35,40,25]}]}),
 mill:()=>({...from(-1,.15,.2,Y),at:[165,92],scale:270,origin:[L.elbow,R.humerus],ghost:0,limb:foreCut,bends:t=>[soft(pose.shoulder(-78),1),pose.elbow(mix(60,-12,t)),pose.pronate(165),...handBends(1,{wrist:-60,curl:[20,25,15],thumb:[8,0,5,5]}),...restArm(-1),...sit(90)],table:seat(),spot:[EPI,R.humerus,v(1,0,0)],
  move:[[L.capitate.clone().add(V3(0,-.1,0)),R.radius,.1,.9]],hands:[{role:'hold',side:1,on:[mean(bone('Right third metacarpal bone')),'Right third metacarpal bone'],push:v(0,-1,-.4),fingers:v(.5,0,-1),...GRIP},{role:'hold',side:-1,on:[L.elbow,R.humerus],push:v(0,.8,.5),fingers:v(1,0,0),...GRIP}]}),
 phalen:()=>({...from(-.9,.14,.45,Y),at:[150,125],scale:300,origin:[V3(0,1.27,0),'Sacrum'],bends:()=>[...both(s=>[...[pose.shoulder(-5.2*s,s,Z),pose.shoulder(-55.5,s),pose.humerus(-52,s)].map((b,i)=>s>0?i<2?soft(b,s):soft(b,s,twist):b),pose.elbow(72.7,s),pose.pronate(134,s),...handBends(s,{wrist:-73.7,curl:[5,8,5],thumb:[8,0,5,5]})]),...sit(90)],table:seat(),hands:[]}),
 tinel:()=>({...from(-.45,1,.25,X),...onHand([150,120],800),bends:()=>forearm(0,{curl:[15,20,12]}),spot:[L.capitate.clone().add(V3(.006,.03,0)),R.radius,v(0,-1,0)],
  hands:[{role:'hold',side:1,on:[L.capitate.clone().add(V3(.006,.03,0)),R.radius],push:v(0,-1,0),fingers:v(1,0,.2),tip:1,pitch:55,...TIPS}]}),
 finkelstein:()=>({...from(-.45,1,.25,X),...onHand([150,120],720),ghost:0,bends:t=>forearm(0,{tilt:mix(0,30,t),curl:[15,20,12],thumb:[14,6,6,4]}),spot:[L.radialStyloid,R.radius,v(1,-.4,0)],move:[[TIP3,R.hand,0,1]],
  hands:[{role:'hold',side:1,on:finger('Proximal','thumb'),push:v(.8,-.6,0),fingers:v(.4,0,-.9),tip:0,pitch:15,...PRESS},{role:'hold',side:-1,on:[V3(-.255,.98,0),R.radius],push:v(0,-1,0),fingers:v(-1,0,0),...GRIP}]}),
 spurling:()=>({...from(0,.08,-1,Y),at:[180,150],scale:280,origin:[V3(0,1.42,0),'Sacrum'],ghost:0,bends:t=>[...neckSide(mix(0,30,t)),...both(s=>atSide(s,70)),...sit(90)],limb:q=>q.y-1.46,table:seat(),
  hands:[{role:'resist',side:1,on:[V3(0,1.74,-.02),'Frontal bone'],push:v(0,-1,0),fingers:v(1,0,.25),wrist:40,elbow:15,curl:[20,25,15]}]}),
 slr:()=>({...from(-1,.05,0,UP.supine),at:[185,205],scale:165,origin:[L.femoralHead,'Sacrum'],ghost:0,limb:q=>legCut(q),bends:t=>[...armsAside(),pose.hip(mix(0,62,t))],table:supine(),move:[[HEEL.clone().add(V3(0,-.1,0)),R.foot,.08,.76]],
  hands:[{role:'hold',side:1,on:[V3(-.09,.13,-.06),R.tibia],push:v(0,.5,.87),fingers:v(.6,1,-.5),...GRIP},{role:'hold',side:-1,on:[V3(-.09,.56,.06),R.femur],push:v(0,-.7,-.7),fingers:v(.6,-1,1),...FLAT}]}),
 femoral_stretch:()=>({...from(-1,.08,-.2,UP.prone),at:[210,175],scale:190,origin:[L.femoralHead,'Sacrum'],ghost:0,limb:q=>Math.min(legCut(q),.5-q.y),bends:t=>[...armsAside(),pose.knee(mix(35,118,t))],table:prone(),move:[[TOE,R.foot,.05,.9]],
  hands:[{role:'hold',side:1,on:[V3(-.095,.14,.03),R.tibia],push:v(0,.6,-.4),fingers:v(1,0,0),...GRIP},{role:'hold',side:-1,on:[V3(-.06,1,-.1),'Sacrum'],push:v(0,0,1),fingers:v(.6,-.8,0),wrist:40,elbow:15,curl:[10,20,10]}]}),
 faber:()=>({...from(-.25,-.35,1,X.clone().negate()),at:[190,140],scale:190,origin:[V3(0,.85,0),'Sacrum'],ghost:0,limb:q=>legCut(q),bends:t=>[...armsAside(),hipAbd(mix(20,48,t)),pose.hip(mix(48,20,t)),thigh(mix(60,95,t)),pose.knee(mix(118,124.5,t))],table:supine(-.42),move:[[L.patella.clone(),R.femur,0,1]],
  hands:[{role:'hold',side:1,on:[V3(-.09,.56,.05),R.femur],push:v(0,0,-1),fingers:v(-.7,-.7,0),...FLAT},{role:'hold',side:-1,on:[V3(.12,.99,.06),'Sacrum'],push:v(0,0,-1),fingers:v(-.8,.3,0),...FLAT}]}),
 gaenslen:()=>({...from(-1,.1,.1,UP.supine),at:[190,150],scale:185,origin:[L.femoralHead,'Sacrum'],ghost:0,limb:q=>legCut(q),bends:t=>[...armsAside(),pose.hip(mix(0,-24,t)),pose.knee(mix(20,60,t)),pose.hip(118,-1),pose.knee(120,-1)],table:[[-.3,.78,-.195,.36,1.85,-.135]],move:[[L.patella.clone(),R.femur,0,1]],
  hands:[{role:'resist',side:1,on:[V3(-.09,.58,.06),R.femur],push:v(0,.2,-1),fingers:v(.6,-1,0),...FLAT},{role:'hold',side:-1,on:[V3(.09,.42,.05),'Left tibia'],push:v(0,.9,-.3),fingers:v(1,0,0),...FLAT}]}),

 passive_lumbar_extension:()=>({...from(-1,.1,-.45,UP.prone),at:[226,168],scale:142,origin:[L.femoralHead,'Sacrum'],ghost:0,limb:q=>Math.min(.9-q.y,-Math.max(armPart(q),armPart(q,-1))),bends:t=>[...armsAside(),...extend(14*t,7*t)],table:prone(-.36,-.05),move:[[TOE.clone().add(V3(0,-.1,-.02)),R.foot,0,.8]],
  way:[[[HEEL.clone().add(V3(0,0,-.17)),R.foot],v(0,-.93,-.36),-.02,.2]],
  hands:[{role:'hold',side:-1,on:[V3(-.09,.13,0),R.tibia],push:v(1,0,.25),fingers:v(0,.88,.5),fade:[.55,1],...GRIP},{role:'hold',side:1,on:[V3(.085,.13,-.02),'Left tibia'],push:v(-.6,.1,.8),fingers:v(-.1,.95,.2),fade:[.55,1],...GRIP}]}),
 si_distraction:()=>({...from(-.45,0,1,X.clone().negate()),at:[170,128],scale:330,origin:[V3(0,.98,0),'Sacrum'],bends:()=>[...armsAside()],table:supine(-.42),
  hands:([1,-1] as const).map(s=>({role:'resist' as const,side:s,on:[V3(L.asis.x*s,L.asis.y,L.asis.z),'Sacrum'] as [V,string],push:v(-.25*s,0,-1),arrow:v(-.75*s,0,-.8),shift:V3(-.095*s,0,0),fingers:v(-.8*s,.5,0),...FLAT}))}),
 si_thigh_thrust:()=>({...from(-1,.1,.25,UP.supine),at:[190,170],scale:205,origin:[L.femoralHead,'Sacrum'],bends:()=>[...armsClear(),pose.hip(90),pose.knee(100)],table:supine(),
  hands:[{role:'resist',side:1,on:[L.patella.clone(),R.femur],push:v(0,0,-1),fingers:v(.4,1,0),...FLAT},{role:'hold',side:-1,on:[V3(.12,.99,.06),'Sacrum'],push:v(0,0,-1),fingers:v(-.8,.3,0),...FLAT}]}),
 si_compression:()=>({...from(-.45,.1,-1,UP.left),at:[180,150],scale:185,origin:[L.femoralHead,'Sacrum'],bends:()=>[soft(pose.shoulder(-78),1),pose.elbow(118),soft(pose.shoulder(-85,-1),-1),pose.elbow(115,-1),pose.hip(45),pose.knee(70),pose.hip(45,-1),pose.knee(70,-1)],table:[[.2,-.1,-.3,.26,1.85,.45]],
  hands:[{role:'resist',side:1,on:[V3(-.14,1.005,-.005),'Sacrum'],push:v(1,0,0),fingers:v(0,.8,.5),...FLAT}]}),
 si_sacral_thrust:()=>({...from(-1,.1,-.8,UP.prone),at:[190,140],scale:260,origin:[V3(0,.95,-.08),'Sacrum'],bends:()=>[...armsAside()],table:prone(),
  hands:[{role:'resist',side:1,on:[mean(bone('Sacrum')).setX(0),'Sacrum'],push:v(0,0,1),fingers:v(.9,.45,0),...FLAT}]}),
 adams:()=>({...from(bentFrom.x,bentFrom.y,bentFrom.z,bentUp),at:[180,108],scale:150,origin:[V3(0,.98,0),'Sacrum'],bends:()=>[...neck(20),...spine(X,38),...both(s=>[adduct(s),pose.shoulder(-88,s),pose.elbow(-10,s),pose.pronate(80,s)]),pose.hip(BENT),pose.hip(BENT,-1)],hands:[]}),
 thomas:()=>({...from(-1,.1,.1,UP.supine),at:[190,150],scale:185,origin:[L.femoralHead,'Sacrum'],ghost:0,limb:q=>legCut(q),bends:t=>[...armsAside(),pose.hip(mix(48,-4,t)),pose.knee(mix(75,62,t)),pose.hip(118,-1),pose.knee(120,-1)],table:[[-.3,.78,-.195,.36,1.85,-.135]],move:[[L.patella.clone().add(V3(0,-.06,.02)),R.femur,.05,.85]],
  hands:[{role:'hold',side:-1,on:[V3(.09,.42,.05),'Left tibia'],push:v(0,.9,-.3),fingers:v(1,0,0),...FLAT},{role:'hold',side:1,on:[V3(-.12,1,.07),'Sacrum'],push:v(.2,0,-1),fingers:v(.4,-1,0),...FLAT}]}),
 ober:()=>({...from(-.3,.1,1,UP.left),at:[190,150],scale:172,origin:[L.femoralHead,'Sacrum'],ghost:0,limb:q=>legCut(q),bends:t=>[soft(pose.shoulder(-25)),pose.elbow(40),pose.pronate(70),soft(pose.shoulder(10,-1,Z),-1),soft(pose.shoulder(-140,-1),-1),pose.elbow(95,-1),hipAbd(mix(34,-7,t)),pose.hip(-8),pose.knee(50),pose.hip(45,-1),pose.knee(60,-1)],table:[[.2,-.1,-.3,.26,1.85,.45]],move:[[L.patella.clone().add(V3(0,-.09,.03)),R.femur,.05,.95]],
  hands:[{role:'hold',side:-1,on:[V3(-.145,1.03,.03),'Sacrum'],push:v(1,0,0),fingers:v(0,-.75,-.6),...FLAT},{role:'hold',side:1,on:[V3(-.06,.38,.0),R.tibia],push:v(-1,0,0),fingers:v(0,1,-.5),...GRIP}]}),
 trendelenburg:()=>({...from(0,.06,-1,Y),at:[180,125],scale:135,origin:[L.femoralHead,R.femur],ghost:0,limb:q=>Math.min(1.12-q.y,q.y-.5,q.x+.02),bends:t=>[...spine(Z,9*t),...both(s=>atSide(s,70,s===1?14:9)),sink(9*t),pose.hip(28,-1),pose.knee(75,-1)],table:FLOOR(0),way:[[[V3(.36,1.06,0),'Sacrum'],v(0,-1,0),-.03,.17]],rule:[[CREST,'Sacrum'],[V3(.12,1.06,-.02),'Sacrum']],hands:[]}),
 lachman:()=>({...from(-1,.05,.12,UP.supine),at:[165,130],scale:300,origin:[L.knee,R.femur],ghost:0,limb:q=>Math.min(legCut(q),L.knee.y-q.y),bends:t=>[...armsAside(),pose.hip(11),pose.knee(26),glide(Z,.018*t)],table:supine(),way:[[[TUBER,R.tibia],seg(-15).front,.02,.12]],
  hands:[{role:'hold',side:-1,on:[V3(-.09,.575,.06),R.femur],push:v(0,-.2,-1),fingers:v(.6,-1,0),...GRIP},{role:'hold',side:1,on:[CALF,R.tibia],push:seg(-15).front,fingers:v(1,.7,0),...GRIP,wrist:-5,elbow:0}]}),
 knee_anterior:()=>({...from(-1,.1,.12,UP.supine),at:[165,70],scale:250,origin:[L.knee,R.femur],ghost:0,limb:q=>Math.min(legCut(q),L.knee.y-q.y),bends:t=>[...armsClear(),pose.hip(42),pose.knee(94),glide(Z,.018*t),footOf(X,36)],table:supine(),way:[[[TUBER,R.tibia],seg(-52).front,.02,.14]],
  hands:[{role:'hold',side:1,on:[CALF,R.tibia],push:seg(-52).front,fingers:v(1,.25,.3),...GRIP,wrist:0},{role:'hold',side:-1,on:[V3(-.09,.06,.08),R.foot],push:v(0,0,-1),fingers:v(.4,1,0),...FLAT}]}),
 knee_posterior:()=>({...from(-1,.1,.12,UP.supine),at:[165,70],scale:250,origin:[L.knee,R.femur],ghost:0,limb:q=>Math.min(legCut(q),L.knee.y-q.y),bends:t=>[...armsClear(),pose.hip(42),pose.knee(94),glide(Z,-.018*t),footOf(X,36)],table:supine(),
  hands:[{role:'resist',side:1,on:[TUBER,R.tibia],push:seg(-52).front.negate(),fingers:v(.6,.6,.8),...FLAT},{role:'hold',side:-1,on:[TUBER.clone().add(V3(.02,-.065,0)),R.tibia],push:seg(-52).front.negate(),fingers:v(-.6,.6,.8),...FLAT}]}),
 posterior_sag:()=>({...from(-1,.08,.12,UP.supine),at:[165,90],scale:235,origin:[L.knee,R.femur],ghost:0,limb:q=>Math.min(legCut(q),L.knee.y-q.y),bends:t=>[...armsClear(),pose.hip(90),pose.knee(90),glide(Z,-.022*t)],table:supine(),way:[[[TUBER,R.tibia],v(0,0,-1),-.15,-.03]],
  hands:[{role:'hold',side:1,on:[V3(-.085,.07,-.075),R.tibia],push:v(0,0,1),fingers:v(.5,1,0),...GRIP}]}),
 valgus:kneeSide(1),varus:kneeSide(-1),
 mcmurray:()=>({...from(-1,.1,.15,UP.supine),at:[130,95],scale:235,origin:[L.knee,R.femur],ghost:0,limb:q=>Math.min(legCut(q),L.knee.y-q.y),bends:t=>[...armsClear(),pose.hip(mix(88,58,t)),pose.knee(mix(125,62,t))],table:supine(),move:[[TOE.clone().add(V3(0,.02,.09)),R.foot,.1,.95]],turn:{on:[V3(-.085,.27,0),R.tibia],axis:seg(-4).down,start:v(-.3,0,1),deg:-150,r:.075},spot:[V3(-.135,.478,.015),R.tibia,v(1,0,-.1)],
  hands:[{role:'hold',side:-1,on:[V3(-.09,.5,.06),R.femur],push:v(.3,-.4,-1),fingers:v(.5,-1,0),...GRIP},{role:'hold',side:1,on:[HEEL,R.foot],push:v(0,.5,1),fingers:v(.4,1,-.3),...GRIP}]}),
 apley:()=>({...from(-1,.1,-.15,UP.prone),at:[150,185],scale:245,origin:[L.knee,R.femur],bends:()=>[...armsAside(),pose.knee(90)],table:prone(),turn:{on:[V3(-.085,.2,0),R.tibia],axis:Z,start:v(-.4,-1,0),deg:170,r:.09},
  hands:[{role:'resist',side:1,on:[SOLE,R.foot],push:v(0,0,1),fingers:v(.35,-1,0),wrist:55,elbow:15,curl:[25,30,20]}]}),
 clarke:()=>({...from(-1,-.05,.45,UP.supine),at:[190,140],scale:300,origin:[L.knee,R.femur],bends:()=>[...armsAside()],table:supine(),spot:[L.patella.clone(),R.femur,v(0,0,-1)],way:[[[V3(-.12,.76,.03),R.femur],v(0,1,0),.02,.2]],
  hands:[{role:'hold',side:1,on:[V3(-.09,.555,.06),R.femur],push:v(0,-.25,-1),fingers:v(.8,-.5,0),...GRIP}]}),
 ankle_anterior:()=>({...from(-1,.1,.15,UP.supine),at:[190,140],scale:470,origin:[L.talus,R.tibia],bends:()=>[...armsAside(),footOf(X,16)],only:q=>Math.min(legCut(q),.75-q.y),table:[[-.36,.24,-.195,.36,1.85,-.135]],way:[[[V3(-.085,.07,.07),R.foot],v(0,-.15,1),.02,.12]],
  hands:[{role:'hold',side:-1,on:[V3(-.09,.17,.03),R.tibia],push:v(0,0,-1),fingers:v(.6,-1,0),...GRIP},{role:'hold',side:1,on:[V3(-.085,.04,-.075),R.foot],push:v(0,0,1),fingers:v(.4,1,0),...GRIP}]}),
 talar_tilt:()=>({...from(.1,.35,1,Y),at:[175,165],scale:480,origin:[L.talus,R.tibia],ghost:0,limb:q=>Math.min(legCut(q),.1-q.y),bends:t=>[...sit(90),footOf(X,14),footOf(v(-.3,0,1),mix(0,28,t))],only:q=>Math.min(legCut(q),.47-q.y),table:[],turn:{on:[L.talus,R.tibia],axis:Z,start:v(-1,-1.2,0),deg:75,r:.13},
  hands:[{role:'hold',side:-1,on:[V3(-.1,.2,-.06),R.tibia],push:v(0,0,1),fingers:v(1,0,0),...GRIP},{role:'hold',side:1,on:[V3(-.11,.03,.02),R.foot],push:v(.9,.4,0),fingers:v(0,-.3,-1),...GRIP}]}),
 thompson:()=>({...from(-1,.1,-.15,UP.prone),at:[190,135],scale:300,origin:[V3(-.09,.25,0),R.tibia],ghost:0,limb:q=>Math.min(legCut(q),.12-q.y),bends:t=>[...armsAside(),footOf(X,30*t)],table:prone(-.36,.16),move:[[TOE.clone().add(V3(0,-.02,.03)),R.foot,0,1]],
  hands:[{role:'resist',side:1,on:[V3(-.1,.35,-.06),R.tibia],push:v(.35,0,1),fingers:v(.8,-.8,0),...GRIP}]}),
 homans:()=>({...from(-.75,.08,-1,Y),at:[180,125],scale:440,origin:[V3(-.09,.25,0),R.tibia],bends:()=>[...armsAside()],only:q=>Math.min(legCut(q),.6-q.y),table:[],spot:[CALF,R.tibia,v(.5,0,1)],hands:[]}),
};
type Change=(e:Exam)=>void;
const exam=(id:string,change:Change=()=>{})=>{const e=EXAMS[id]();change(e);return e;};
const win=window as unknown as {look:(n:string,c?:undefined,bare?:boolean,turn?:number,px?:number)=>string;marks:(n:string)=>{role:string;found:boolean;line?:number[][];hand?:number[]}[];build:(n:string)=>Promise<{drawing:string;hands:string;table:[string,number][]}>;mesh3d:(n:string)=>unknown};
/** Both pictures share the camera of the full one. */
function put(e:Exam){
 const main=e.main??1,o=placeBone(e.origin[0].clone(),e.origin[1],calm(e.bends(main)));
 const at=(t:number,full:boolean):Test=>{const b=e.bends(t),o2=placeBone(e.origin[0].clone(),e.origin[1],calm(b)).sub(o);return {...e,at:[e.at[0]+o2.dot(e.right)*e.scale,e.at[1]-o2.dot(e.up)*e.scale],bends:b,muscles:[],only:full?e.only:e.limb??e.only,armOnly:!full&&e.armOnly,hands:full?e.hands:[]};};
 TESTS['t1']=()=>at(main,true);TESTS['t0']=()=>at(e.ghost??main,false);return o;
}
function marks(e:Exam){
 const main=e.main??1,o=put(e),cam=view({...e,box:[0,0,360,250]},o),at=(p:V)=>cam.to(p).map(n=>+n.toFixed(1)),b=calm(e.bends(main));
 const out:{move:number[][][];press:number[][][];hold:number[][];spot?:number[];rule?:number[][];found:boolean}={move:[],press:[],hold:[],found:true};
 for(const [p,n,a=0,z=1] of e.move??[])out.move.push(Array.from({length:9},(_,i)=>at(placeBone(p.clone(),n,calm(e.bends(mix(a,z,i/8)))))));
 if(e.turn){const {on,axis,start,deg,r}=e.turn,c=placeBone(on[0].clone(),on[1],b),u=start.clone().projectOnPlane(axis).normalize().multiplyScalar(r);out.move.push(Array.from({length:13},(_,i)=>at(u.clone().applyAxisAngle(axis,T.MathUtils.degToRad(deg*i/12)).add(c))));}
 for(const [[p,n],d,a,z] of e.way??[]){const c=placeBone(p.clone(),n,b);out.move.push([at(c.clone().addScaledVector(d,a)),at(c.clone().addScaledVector(d,z))]);}
 if(e.rule)out.rule=e.rule.map(([p,n])=>at(placeBone(p.clone(),n,b)));
 for(const m of win.marks('t1')){out.found&&=m.found;if(m.role==='resist'&&m.line)out.press.push(m.line);else if(m.hand)out.hold.push(m.hand);}
 if(e.spot){const [p,n,d]=e.spot,c=placeBone(p.clone(),n,b),skin=new T.Mesh(posed(subset(skinPart,e.only??(()=>1)),q=>placeSkin(q,b)),new T.MeshBasicMaterial({side:T.DoubleSide})),hit=new T.Raycaster(c.clone().addScaledVector(d,-.15),d,0,.3).intersectObject(skin).find(x=>x.point.distanceTo(c)<.08);out.found&&=!!hit;out.spot=at(hit?.point??c);}
 return out;
}
/** Random search for joint angles that bring bone-fixed points to wanted places; used while writing a pose. */
const seek=(f:(p:number[])=>Bend[],low:number[],high:number[],points:[V,string,V,number][],n=6000)=>{const cost=(p:number[])=>{const b=f(p);return points.reduce((t,[q,name,to,w])=>t+w*placeBone(q.clone(),name,b).distanceToSquared(to),0);};let best=low.map((a,i)=>(a+high[i])/2),c=cost(best);for(let k=0;k<n;k++){const r=k<n/3?1:.25*(1-k/n)+.01,p=best.map((x,i)=>Math.min(high[i],Math.max(low[i],k<n/3?low[i]+Math.random()*(high[i]-low[i]):x+(Math.random()-.5)*r*(high[i]-low[i])))),d=cost(p);if(d<c){c=d;best=p;}}return {best:best.map(x=>+x.toFixed(1)),cost:c,at:points.map(([q,name])=>placeBone(q.clone(),name,f(best)).toArray().map(x=>+x.toFixed(3)))};};
Object.assign(window,{
 seekFaber:()=>seek(([a,h,r,k])=>[hipAbd(a),pose.hip(h),thigh(r),pose.knee(k)],[0,20,0,60],[80,100,95,130],[[L.talus,R.tibia,V3(.06,.52,.085),1],[L.knee,R.femur,V3(-.42,.66,.08),.6]]),
 seekPhalen:()=>{const w=L.capitate,m=L.mc3,i=mean(bone('Right second metacarpal bone')),u=mean(bone('Right fifth metacarpal bone')),l=m.distanceTo(w),a=i.distanceTo(u);return seek(([f,b,h,e,p,x])=>[abducted(b+11),pose.shoulder(-f),pose.humerus(h),pose.elbow(e),pose.pronate(p),...handBends(1,{wrist:x})],[10,0,-110,50,0,-90],[80,70,20,125,170,-60],[[w,R.hand,V3(-.035,1.27,.33),1],[m,R.hand,V3(-.028,1.27-l,.33),2],[i,R.hand,V3(-.032,1.27-l*.55,.33-a/2),2],[u,R.hand,V3(-.032,1.27-l*.55,.33+a/2),2],[L.elbow,R.humerus,V3(-.3,1.24,.16),.3]]);},
 examIds:Object.keys(EXAMS),
 examPeek:(id:string,full=true,turn=0,change?:Change)=>{put(exam(id,change));return win.look(full?'t1':'t0',undefined,false,turn,2);},
 /** The full picture, or the faint one, for web/figur-render.py. */
 examMesh:(id:string,full=true)=>{const e=exam(id);if(!full&&e.ghost===undefined)return null;put(e);return win.mesh3d(full?'t1':'t0');},
 examMarks:(id:string,change?:Change)=>marks(exam(id,change)),
 async examBuild(id:string){const e=exam(id);put(e);const full=await win.build('t1'),faint=e.ghost===undefined?undefined:await win.build('t0');return {full:full.drawing,faint:faint?.drawing??'',hand:e.hands.length?full.hands:'',scene:{...marks(e),table:full.table}};},
 ready4:true});

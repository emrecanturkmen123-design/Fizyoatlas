import type {Part,View} from './anatomy';
import {sideOf} from './innervation';
import {modelMuscleView} from './model-study';

export type StudySide='left'|'right';
export interface StudyCamera {view:View;focusSide?:StudySide;contextOpacity:number}
/** Context fade applied automatically to covered muscles; any other value belongs to the user. */
export const AUTO_CONTEXT=.19;
// Best seen from the lateral side of the body rather than straight on.
const LATERAL=/deltoid|serratus anterior|tensor fasciae latae|fibularis|peroneus|vastus lateralis|temporalis|temporoparietalis|masseter|pterygoid|buccinator|digastric|stylohyoid|rectus capitis lateralis|abductor digiti minimi of (?:left|right) foot/i;
// Broad midline muscles read better as a pair.
const PAIRED=/trapezius|rhomboid|latissimus dorsi|iliocostalis|longissimus|spinalis|splenius|multifidus|quadratus lumborum|abdominis|(?:internal|external) oblique/i;
// Covered by another muscle or by the rib cage in the direction used above.
const DEEP=/soleus|infraspinatus|teres minor|popliteus|tibialis posterior|piriformis|gluteus minimus|gluteus medius|psoas|iliacus|rhomboid|supraspinatus|subscapularis|coracobrachialis|brachialis|pronator quadratus|supinator|flexor digitorum|flexor pollicis longus|extensor pollicis|extensor carpi radialis brevis|opponens|fibularis brevis|extensor hallucis longus|iliocostalis|longissimus|spinalis|splenius|scalenus|sternocleidomastoid|levator scapulae|pectoralis minor|adductor (?:magnus|brevis)|pectineus|flexor hallucis longus|multifidus|quadratus lumborum|abdominis|internal oblique|diaphragm|adductor pollicis|lumbrical|interosse|obturator|gemellus|quadratus femoris|intercostal|temporalis|pterygoid|corrugator|levator anguli oris|depressor (?:septi|labii)|mentalis|digastric|hyoid|sternothyroid|longus colli|capitis|semispinalis|(?:ab|ad)ductor hallucis|flexor hallucis brevis|digiti minimi|extensor indicis|abductor pollicis longus|flexor pollicis brevis|flexor accessorius|plantaris|fibularis tertius/i;

export function muscleCamera(parts:Pick<Part,'name'|'system'>[]):StudyCamera|undefined{
 if(!parts.length||parts.length>24||parts.some(p=>p.system!=='muscular'))return;
 const count=new Map<View,number>();
 for(const {name} of parts){const view:View=LATERAL.test(name)?'side':modelMuscleView(name.toLowerCase());count.set(view,(count.get(view)??0)+1);}
 const view=[...count].sort((a,b)=>b[1]-a[1])[0][0];
 const sides=new Set(parts.map(p=>sideOf(p.name)).filter(Boolean));
 const focusSide=sides.size===1?[...sides][0]:sides.size===2&&!parts.every(p=>PAIRED.test(p.name))?'right':undefined;
 return {view,focusSide,contextOpacity:parts.every(p=>DEEP.test(p.name))?AUTO_CONTEXT:1};
}
/** Keep only the framed side; structures without a side always stay. */
export function onFocusSide(name:string,side?:StudySide){const own=sideOf(name);return !side||!own||own===side;}
/** Camera offset from the target. The body's right side lies on negative x. */
export function focusDirection(view:View,side?:StudySide):[number,number,number]{
 const outward=side==='right'?-1:1;
 if(view==='side')return [outward,.1,side?.12:0];
 return [side?outward*.3:.2,.1,view==='back'?-1:1];
}

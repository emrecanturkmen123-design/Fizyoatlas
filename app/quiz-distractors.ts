import {MUSCLES} from './education-data';
import {muscleRegion} from './study-map';

// Muscles a student can genuinely confuse with the key: same compartment first,
// then neighbours. Order matters; the first few are preferred as options.
const NEAR:Record<string,string[]>={
 'psoas major':['iliacus','piriformis','sartorius','rectus femoris','adductor longus'],
 'iliacus':['psoas major','piriformis','gluteus minimus','rectus femoris','adductor longus'],
 'piriformis':['gluteus minimus','gluteus medius','gluteus maximus','psoas major','iliacus'],
 'tensor fasciae latae':['gluteus medius','gluteus minimus','rectus femoris','vastus lateralis','gluteus maximus'],
 'gluteus maximus':['gluteus medius','gluteus minimus','piriformis','tensor fasciae latae','biceps femoris'],
 'gluteus medius':['gluteus minimus','gluteus maximus','tensor fasciae latae','piriformis'],
 'gluteus minimus':['gluteus medius','piriformis','tensor fasciae latae','gluteus maximus'],
 'adductor longus':['adductor brevis','pectineus','gracilis','adductor magnus','sartorius','iliacus','vastus medialis'],
 'rectus femoris':['vastus intermedius','vastus medialis','vastus lateralis','adductor longus','tensor fasciae latae'],
 'vastus lateralis':['vastus intermedius','vastus medialis','rectus femoris','tensor fasciae latae','biceps femoris'],
 'vastus medialis':['vastus intermedius','vastus lateralis','rectus femoris','adductor longus'],
 'vastus intermedius':['rectus femoris','vastus lateralis','vastus medialis','adductor longus'],
 'semitendinosus':['semimembranosus','biceps femoris','adductor longus','gastrocnemius','popliteus'],
 'semimembranosus':['semitendinosus','biceps femoris','adductor longus','gastrocnemius','popliteus'],
 'biceps femoris':['semitendinosus','semimembranosus','vastus lateralis','gastrocnemius','gluteus maximus'],
 'popliteus':['soleus','gastrocnemius','tibialis posterior','semimembranosus','biceps femoris'],
 'soleus':['gastrocnemius','tibialis posterior','popliteus','fibularis longus','fibularis brevis'],
 'gastrocnemius':['soleus','popliteus','tibialis posterior','semimembranosus','biceps femoris','fibularis longus'],
 'tibialis posterior':['flexor digitorum longus','flexor hallucis longus','soleus','popliteus','gastrocnemius','fibularis longus','tibialis anterior'],
 'tibialis anterior':['extensor hallucis longus','extensor digitorum longus','fibularis longus','tibialis posterior','fibularis brevis'],
 'extensor hallucis longus':['tibialis anterior','extensor digitorum longus','fibularis longus','fibularis brevis','tibialis posterior'],
 'fibularis longus':['fibularis brevis','extensor hallucis longus','tibialis anterior','tibialis posterior','soleus'],
 'fibularis brevis':['fibularis longus','extensor hallucis longus','tibialis anterior','tibialis posterior','soleus'],
 'trapezius':['rhomboid major','levator scapulae','splenius capitis','latissimus dorsi','deltoid','supraspinatus','serratus anterior'],
 'rhomboid major':['levator scapulae','trapezius','serratus anterior','latissimus dorsi','subscapularis','teres major'],
 'serratus anterior':['subscapularis','rhomboid major','pectoralis major','latissimus dorsi','trapezius'],
 'latissimus dorsi':['teres major','trapezius','rhomboid major','pectoralis major','serratus anterior'],
 'pectoralis major':['pectoralis minor','deltoid','coracobrachialis','latissimus dorsi','teres major','serratus anterior'],
 'deltoid':['supraspinatus','infraspinatus','teres minor','pectoralis major','trapezius'],
 'supraspinatus':['infraspinatus','teres minor','subscapularis','deltoid','trapezius'],
 'infraspinatus':['teres minor','supraspinatus','teres major','subscapularis','deltoid'],
 'teres minor':['infraspinatus','teres major','supraspinatus','subscapularis','deltoid'],
 'teres major':['teres minor','latissimus dorsi','infraspinatus','subscapularis','triceps brachii'],
 'subscapularis':['supraspinatus','infraspinatus','teres minor','teres major','serratus anterior'],
 'coracobrachialis':['biceps brachii','brachialis','deltoid','pectoralis major','teres major'],
 'biceps brachii':['brachialis','coracobrachialis','brachioradialis','triceps brachii','supinator'],
 'brachialis':['biceps brachii','coracobrachialis','brachioradialis','pronator teres','triceps brachii'],
 'triceps brachii':['anconeus','brachialis','biceps brachii','teres major','deltoid'],
 'anconeus':['supinator','triceps brachii','extensor carpi ulnaris','extensor digitorum','flexor carpi ulnaris'],
 'brachioradialis':['extensor carpi radialis longus','brachialis','pronator teres','biceps brachii','flexor carpi radialis'],
 'pronator teres':['flexor carpi radialis','pronator quadratus','supinator','brachioradialis','flexor digitorum superficialis'],
 'pronator quadratus':['pronator teres','flexor digitorum profundus','flexor pollicis longus','supinator'],
 'supinator':['anconeus','pronator teres','extensor carpi radialis brevis','pronator quadratus','biceps brachii'],
 'flexor carpi radialis':['pronator teres','flexor carpi ulnaris','flexor digitorum superficialis','brachioradialis','flexor pollicis longus'],
 'flexor carpi ulnaris':['flexor carpi radialis','flexor digitorum superficialis','flexor digitorum profundus','extensor carpi ulnaris'],
 'flexor digitorum superficialis':['flexor digitorum profundus','flexor carpi radialis','flexor carpi ulnaris','flexor pollicis longus','pronator teres'],
 'flexor digitorum profundus':['flexor digitorum superficialis','flexor pollicis longus','flexor carpi ulnaris','pronator quadratus'],
 'flexor pollicis longus':['flexor digitorum profundus','pronator quadratus','flexor digitorum superficialis','flexor carpi radialis','abductor pollicis brevis'],
 'extensor carpi radialis longus':['extensor carpi radialis brevis','brachioradialis','extensor digitorum','extensor carpi ulnaris'],
 'extensor carpi radialis brevis':['extensor carpi radialis longus','extensor digitorum','supinator','extensor carpi ulnaris','brachioradialis'],
 'extensor carpi ulnaris':['extensor digitorum','anconeus','extensor carpi radialis brevis','flexor carpi ulnaris','extensor pollicis longus'],
 'extensor digitorum':['extensor carpi ulnaris','extensor carpi radialis brevis','extensor pollicis longus','extensor carpi radialis longus'],
 'extensor pollicis longus':['extensor pollicis brevis','extensor digitorum','extensor carpi ulnaris','flexor pollicis longus'],
 'extensor pollicis brevis':['extensor pollicis longus','extensor digitorum','extensor carpi radialis brevis','abductor pollicis brevis'],
 'abductor pollicis brevis':['opponens pollicis','flexor pollicis longus','extensor pollicis brevis','pronator quadratus'],
 'opponens pollicis':['abductor pollicis brevis','flexor pollicis longus','extensor pollicis brevis','pronator quadratus'],
 'adductor magnus':['adductor longus','adductor brevis','gracilis','semimembranosus','pectineus'],
 'adductor brevis':['adductor longus','pectineus','adductor magnus','gracilis','iliacus'],
 'gracilis':['sartorius','adductor longus','adductor magnus','semitendinosus','semimembranosus'],
 'sartorius':['gracilis','rectus femoris','tensor fasciae latae','adductor longus','iliacus'],
 'pectineus':['adductor longus','adductor brevis','iliacus','psoas major','gracilis'],
 'extensor digitorum longus':['extensor hallucis longus','tibialis anterior','fibularis longus','fibularis brevis','flexor digitorum longus'],
 'flexor digitorum longus':['flexor hallucis longus','tibialis posterior','soleus','popliteus','extensor digitorum longus'],
 'flexor hallucis longus':['flexor digitorum longus','tibialis posterior','soleus','fibularis brevis','extensor hallucis longus'],
 'levator scapulae':['rhomboid major','trapezius','splenius capitis','scalenus medius','supraspinatus'],
 'pectoralis minor':['pectoralis major','coracobrachialis','serratus anterior','subscapularis','deltoid'],
 'iliocostalis':['longissimus','multifidus','quadratus lumborum','spinalis','latissimus dorsi'],
 'longissimus':['iliocostalis','spinalis','multifidus','semispinalis capitis','splenius capitis','latissimus dorsi'],
 'spinalis':['longissimus','iliocostalis','multifidus','semispinalis capitis','splenius capitis','trapezius'],
 'semispinalis capitis':['splenius capitis','longissimus','spinalis','levator scapulae','trapezius'],
 'splenius capitis':['semispinalis capitis','levator scapulae','trapezius','longissimus','sternocleidomastoid'],
 'sternocleidomastoid':['scalenus anterior','scalenus medius','splenius capitis','levator scapulae','trapezius'],
 'scalenus anterior':['scalenus medius','sternocleidomastoid','levator scapulae','splenius capitis','semispinalis capitis'],
 'scalenus medius':['scalenus anterior','levator scapulae','sternocleidomastoid','splenius capitis','semispinalis capitis'],
 'external oblique':['internal oblique','transversus abdominis','rectus abdominis','serratus anterior','latissimus dorsi'],
 'rectus abdominis':['external oblique','internal oblique','transversus abdominis','pectoralis major','serratus anterior'],
 'internal oblique':['external oblique','transversus abdominis','rectus abdominis','quadratus lumborum','serratus anterior'],
 'transversus abdominis':['internal oblique','external oblique','rectus abdominis','quadratus lumborum','multifidus'],
 'quadratus lumborum':['iliocostalis','multifidus','longissimus','transversus abdominis','internal oblique'],
 'multifidus':['longissimus','spinalis','iliocostalis','quadratus lumborum','semispinalis capitis'],
 'rhomboid minor':['rhomboid major','levator scapulae','trapezius','serratus anterior','splenius capitis','latissimus dorsi'],
 'palmaris longus':['flexor carpi radialis','flexor carpi ulnaris','flexor digitorum superficialis','pronator teres','brachioradialis'],
 'diaphragm':['transversus abdominis','quadratus lumborum','internal oblique','rectus abdominis','scalenus medius'],
 'adductor pollicis':['opponens pollicis','abductor pollicis brevis','flexor pollicis longus','extensor pollicis longus','dorsal interossei'],
 'lumbricals':['palmar interossei','dorsal interossei','flexor digitorum superficialis','adductor pollicis','opponens pollicis'],
 'dorsal interossei':['palmar interossei','lumbricals','adductor pollicis','opponens pollicis','extensor digitorum'],
 'palmar interossei':['dorsal interossei','lumbricals','adductor pollicis','opponens pollicis','flexor digitorum superficialis'],
 'lumbrical':['plantar interosseous','flexor hallucis longus','tibialis posterior','extensor digitorum longus','fibularis longus'],
 'plantar interosseous':['lumbrical','flexor digitorum longus','flexor hallucis longus','tibialis posterior','extensor hallucis longus'],
 'obturator internus':['obturator externus','piriformis','quadratus femoris','gemellus superior','gemellus inferior','gluteus minimus'],
 'obturator externus':['obturator internus','quadratus femoris','piriformis','pectineus','gemellus inferior','adductor brevis'],
 'gemellus superior':['gemellus inferior','piriformis','obturator internus','quadratus femoris','obturator externus'],
 'gemellus inferior':['gemellus superior','obturator internus','piriformis','obturator externus','quadratus femoris'],
 'quadratus femoris':['obturator externus','gemellus inferior','piriformis','obturator internus','adductor magnus'],
 'external intercostal':['internal intercostal','innermost intercostal','diaphragm','scalenus medius','external oblique','quadratus lumborum'],
 'internal intercostal':['external intercostal','innermost intercostal','diaphragm','scalenus medius','internal oblique','quadratus lumborum'],
 'innermost intercostal':['internal intercostal','external intercostal','diaphragm','transversus abdominis','scalenus medius','quadratus lumborum'],
 'occipitofrontalis':['temporoparietalis','corrugator supercilii','procerus','temporalis','sternocleidomastoid','scalenus anterior'],
 'temporoparietalis':['temporalis','occipitofrontalis','masseter','orbicularis oculi','sternocleidomastoid','scalenus anterior'],
 'orbicularis oculi':['corrugator supercilii','procerus','occipitofrontalis','zygomaticus minor','temporalis','sternocleidomastoid','scalenus anterior'],
 'corrugator supercilii':['procerus','orbicularis oculi','occipitofrontalis','temporalis','sternocleidomastoid','scalenus anterior'],
 'procerus':['nasalis','corrugator supercilii','levator labii superioris alaeque nasi','occipitofrontalis','temporalis','sternocleidomastoid','scalenus anterior'],
 'nasalis':['levator labii superioris alaeque nasi','depressor septi nasi','procerus','levator labii superioris','masseter','sternocleidomastoid','scalenus anterior'],
 'depressor septi nasi':['nasalis','orbicularis oris','levator labii superioris alaeque nasi','levator anguli oris','masseter','sternocleidomastoid','scalenus anterior'],
 'levator labii superioris':['levator labii superioris alaeque nasi','zygomaticus minor','levator anguli oris','zygomaticus major','masseter','sternocleidomastoid','scalenus anterior'],
 'levator labii superioris alaeque nasi':['levator labii superioris','nasalis','zygomaticus minor','procerus','masseter','sternocleidomastoid','scalenus anterior'],
 'levator anguli oris':['levator labii superioris','zygomaticus major','depressor anguli oris','zygomaticus minor','masseter','sternocleidomastoid','scalenus anterior'],
 'zygomaticus major':['zygomaticus minor','risorius','levator anguli oris','levator labii superioris','masseter','sternocleidomastoid','scalenus anterior'],
 'zygomaticus minor':['zygomaticus major','levator labii superioris','levator labii superioris alaeque nasi','levator anguli oris','masseter','sternocleidomastoid','scalenus anterior'],
 'risorius':['zygomaticus major','depressor anguli oris','masseter','orbicularis oris','sternocleidomastoid','scalenus anterior'],
 'orbicularis oris':['risorius','mentalis','depressor labii inferioris','orbicularis oculi','masseter','sternocleidomastoid','scalenus anterior'],
 'depressor anguli oris':['depressor labii inferioris','risorius','mentalis','masseter','sternocleidomastoid','scalenus anterior'],
 'depressor labii inferioris':['depressor anguli oris','mentalis','orbicularis oris','masseter','sternocleidomastoid','scalenus anterior'],
 'mentalis':['depressor labii inferioris','depressor anguli oris','orbicularis oris','masseter','sternocleidomastoid','scalenus anterior'],
 'masseter':['temporalis','medial pterygoid','lateral pterygoid','risorius','zygomaticus major','sternocleidomastoid','scalenus anterior'],
 'temporalis':['masseter','temporoparietalis','lateral pterygoid','medial pterygoid','sternocleidomastoid','scalenus anterior'],
 'medial pterygoid':['lateral pterygoid','masseter','temporalis','risorius','sternocleidomastoid','scalenus anterior'],
 'lateral pterygoid':['medial pterygoid','temporalis','masseter','zygomaticus major','sternocleidomastoid','scalenus anterior'],
 'extensor digitorum brevis':['extensor digitorum longus','extensor hallucis longus','fibularis brevis','dorsal interosseous','tibialis anterior'],
 'extensor hallucis brevis':['extensor hallucis longus','extensor digitorum longus','tibialis anterior','fibularis longus','dorsal interosseous'],
 'psoas minor':['psoas major','iliacus','quadratus lumborum','piriformis','pectineus','rectus abdominis'],
 'buccinator':['masseter','risorius','orbicularis oris','medial pterygoid','zygomaticus major','sternocleidomastoid','scalenus anterior'],
 'pubococcygeus':['obturator internus','coccygeus','piriformis','external anal sphincter','iliacus','gluteus maximus'],
 'puborectalis':['coccygeus','obturator internus','external anal sphincter','piriformis','iliacus','gluteus maximus'],
 'iliococcygeus':['puborectalis','external anal sphincter','obturator internus','piriformis','iliacus','gluteus maximus'],
 'coccygeus':['puborectalis','external anal sphincter','piriformis','obturator internus','iliacus','gluteus maximus'],
 'external anal sphincter':['puborectalis','coccygeus','obturator internus','piriformis','iliacus','gluteus maximus'],
 'dorsal interosseous':['plantar interosseous','lumbrical','extensor digitorum longus','extensor hallucis longus','tibialis anterior'],
};
// Attachments that share a landmark would make a second option defensible.
const SHARED={
 origin:[
  ['flexor carpi radialis','pronator teres','flexor carpi ulnaris','flexor digitorum superficialis'],
  ['extensor carpi radialis brevis','extensor carpi ulnaris','extensor digitorum','supinator','anconeus'],
  ['brachioradialis','extensor carpi radialis longus'],['semitendinosus','semimembranosus','biceps femoris'],
  ['abductor pollicis brevis','opponens pollicis'],['coracobrachialis','biceps brachii'],['soleus','tibialis posterior','flexor hallucis longus','flexor digitorum longus'],['biceps femoris','vastus lateralis'],
  ['adductor longus','adductor brevis','adductor magnus','gracilis','pectineus'],['adductor magnus','semitendinosus','semimembranosus','biceps femoris'],
  ['extensor digitorum longus','extensor hallucis longus','tibialis anterior'],['extensor digitorum longus','fibularis longus'],
  ['scalenus anterior','scalenus medius','levator scapulae','longissimus'],['longissimus','semispinalis capitis'],['longissimus','iliocostalis'],
  ['sartorius','tensor fasciae latae'],['iliocostalis','longissimus','latissimus dorsi'],
  ['spinalis','splenius capitis','trapezius'],['pectoralis minor','external oblique','serratus anterior'],
  ['internal oblique','transversus abdominis','quadratus lumborum','latissimus dorsi','iliocostalis','longissimus'],['external oblique','transversus abdominis'],
  ['multifidus','longissimus','semispinalis capitis','iliocostalis'],
  ['rhomboid minor','trapezius','splenius capitis','spinalis'],['palmaris longus','flexor carpi radialis','flexor carpi ulnaris','flexor digitorum superficialis','pronator teres'],
  ['diaphragm','transversus abdominis'],['diaphragm','external oblique'],
  ['gemellus inferior','quadratus femoris'],...['semitendinosus','semimembranosus','biceps femoris','adductor magnus'].flatMap(k=>[['gemellus inferior',k],['quadratus femoris',k]]),
  ...['adductor longus','adductor brevis','adductor magnus','gracilis'].map(k=>['obturator externus',k]),
  ['external intercostal','internal intercostal','innermost intercostal'],
  // Face: neighbours that share a bony landmark.
  ['nasalis','depressor septi nasi'],['levator labii superioris','zygomaticus minor'],['levator labii superioris','levator labii superioris alaeque nasi'],['zygomaticus major','zygomaticus minor','masseter'],
  ['depressor anguli oris','depressor labii inferioris'],['depressor labii inferioris','mentalis'],['temporalis','temporoparietalis'],['medial pterygoid','lateral pterygoid'],['orbicularis oris','risorius'],
  ['plantar interosseous','dorsal interosseous'],
 ],
 insertion:[
  ['soleus','gastrocnemius'],['iliacus','psoas major'],['piriformis','gluteus medius','gluteus minimus'],
  ['gluteus maximus','tensor fasciae latae'],['rectus femoris','vastus intermedius','vastus lateralis'],['rectus femoris','vastus intermedius','vastus medialis'],
  ['flexor pollicis longus','extensor pollicis longus'],['extensor pollicis brevis','abductor pollicis brevis'],
  ['flexor carpi radialis','extensor carpi radialis longus'],['flexor carpi ulnaris','extensor carpi ulnaris'],
  ['tibialis anterior','fibularis longus'],['anconeus','triceps brachii'],['serratus anterior','rhomboid major','levator scapulae'],
  ['adductor longus','adductor brevis','adductor magnus'],['adductor brevis','pectineus'],['gracilis','sartorius','semitendinosus'],
  ['sternocleidomastoid','splenius capitis','longissimus','semispinalis capitis'],['spinalis','semispinalis capitis'],['scalenus anterior','scalenus medius'],
  ['external oblique','internal oblique','transversus abdominis'],['multifidus','spinalis'],['quadratus lumborum','internal oblique','iliocostalis','longissimus'],
  ['iliocostalis','longissimus'],['extensor digitorum longus','flexor digitorum longus'],['extensor hallucis longus','flexor hallucis longus'],
  // Pairs, so the existing questions keep their choices.
  ['rhomboid minor','rhomboid major'],['rhomboid minor','serratus anterior'],['rhomboid minor','levator scapulae'],['rhomboid minor','trapezius'],
  ...['piriformis','gluteus medius','gluteus minimus'].flatMap(k=>['obturator internus','gemellus superior','gemellus inferior'].map(n=>[n,k])),['obturator internus','gemellus superior','gemellus inferior','obturator externus'],
  ['lumbricals','extensor digitorum'],['dorsal interossei','extensor digitorum'],['palmar interossei','extensor digitorum'],['lumbricals','dorsal interossei'],['lumbricals','palmar interossei'],
  ['lumbrical','plantar interosseous'],['lumbrical','extensor digitorum longus'],['plantar interosseous','extensor digitorum longus'],
  ['adductor pollicis','extensor pollicis brevis'],['quadratus femoris','gemellus superior'],['quadratus femoris','gemellus inferior'],['external intercostal','internal intercostal','innermost intercostal'],
  // Face: corner of the mouth, lips, brow, scalp and mandible.
  ['levator anguli oris','zygomaticus major','risorius','depressor anguli oris'],['levator labii superioris','levator labii superioris alaeque nasi','zygomaticus minor','orbicularis oris'],['depressor labii inferioris','orbicularis oris'],
  ['corrugator supercilii','orbicularis oculi'],['corrugator supercilii','procerus'],['occipitofrontalis','temporoparietalis'],['nasalis','levator labii superioris alaeque nasi'],['masseter','medial pterygoid'],['masseter','temporalis'],
  ['dorsal interosseous','plantar interosseous'],['dorsal interosseous','lumbrical'],['dorsal interosseous','extensor digitorum longus'],
 ],
};
// A branch is never offered against its parent nerve.
const NERVE_FAMILIES:[string,RegExp][]=[
 ['radial',/radialis|interosseus posterior/i],['median',/medianus|interosseus anterior/i],['ulnar',/ulnaris/i],
 ['tibial',/tibialis|tibial bölüm|ischiadicus|plantaris/i],['fibular-deep',/fibularis profundus|ortak fibular/i],['fibular-superficial',/fibularis superficialis|ortak fibular/i],
 ['subscapular',/subscapular/i],['obturator',/obturatorius/i],['dorsal-rami',/arka dallar/i],['cervical-ventral',/servikal.*ön dallar|C3–C4 ön dallar|phrenicus/i],
 ['trunk-wall',/thoracoabdominal|subcostalis|ilioinguinal|intercostales/i],['deep-rotator',/obturatorii interni|quadrati femoris/i],['lumbar-ventral',/L\d–L\d ön dallar|lomber.*ön dallar/i],
 ['dorsal-scapular',/dorsalis scapulae/i],['pectoral',/pectoral/i],['facial',/facialis/i],['trigeminal',/mandibularis/i],
];
export function nerveFamilies(label:string){const found=NERVE_FAMILIES.filter(([,re])=>re.test(label)).map(([id])=>id);return found.length?found:[label];}
// Documented extra supply, so its nerve is not offered as a wrong option either.
const ALSO_SUPPLIED:Record<string,string[]>={pectineus:['obturator'],sternocleidomastoid:['cervical-ventral']};
const KINDS=['name','nerve','origin','insertion'] as const;
type Kind=typeof KINDS[number];
const label=(m:typeof MUSCLES[number],kind:Kind)=>kind==='nerve'?m.nerve.split(' · ')[0]:m[kind];
const LOWER=new Set(['hip','knee','ankle']);
// Main limb nerves, in the order worth confusing, before rarer regional branches.
const MAIN_NERVES={arm:['flexor carpi ulnaris','flexor carpi radialis','triceps brachii','biceps brachii','deltoid'],leg:['tibialis anterior','fibularis longus','gastrocnemius','rectus femoris','adductor longus','gluteus medius']};

/** Ordered wrong options for a muscle card question; undefined for every other question. */
export function nearbyDistractors(id:string,answer:string,options:readonly string[]):string[]|undefined{
 const kind=KINDS.find(k=>id.endsWith('-'+k)),muscle=kind&&MUSCLES.find(m=>m.key+'-'+kind===id);
 if(!kind||!muscle)return;
 const near=(NEAR[muscle.key]??[]).flatMap(key=>MUSCLES.find(m=>m.key===key)??[]);
 const region=muscleRegion(muscle.key),lower=LOWER.has(region);
 const others=MUSCLES.filter(m=>m!==muscle&&!near.includes(m));
 const main=kind!=='nerve'?[]:(region==='elbow'?MAIN_NERVES.arm:region==='knee'||region==='ankle'?MAIN_NERVES.leg:[]).flatMap(key=>MUSCLES.find(m=>m.key===key&&m!==muscle)??[]);
 const ranked=[...near,...main,...others.filter(m=>muscleRegion(m.key)===region),...others.filter(m=>muscleRegion(m.key)!==region&&LOWER.has(muscleRegion(m.key))===lower)];
 const shared=kind==='origin'||kind==='insertion'?SHARED[kind].filter(g=>g.includes(muscle.key)).flat():[];
 const used=new Set(kind==='nerve'?[...nerveFamilies(answer),...ALSO_SUPPLIED[muscle.key]??[]]:[]),result:string[]=[];
 for(const m of ranked){
  const text=label(m,kind);
  if(text===answer||result.includes(text)||!options.includes(text)||shared.includes(m.key))continue;
  if(kind==='nerve'){const families=nerveFamilies(text);if(families.some(f=>used.has(f)))continue;families.forEach(f=>used.add(f));}
  result.push(text);
 }
 return result;
}

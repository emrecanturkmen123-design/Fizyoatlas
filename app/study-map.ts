import {FACE_MUSCLES} from './face-muscle-data';
import {PELVIC_FLOOR} from './more-muscle-data';
import {FOOT_LATER,HAND_LATER,NECK_LATER} from './neck-limb-muscle-data';
import {HAND_MUSCLES} from './hand-muscle-data';
export const STUDY_REGIONS={all:'Tüm bölgeler',shoulder:'Omuz ve gövde',elbow:'Dirsek, önkol ve el',hip:'Kalça',knee:'Diz ve uyluk',ankle:'Ayak bileği ve ayak',spine:'Omurga, boyun ve karın',face:'Yüz ve çene'} as const;
const regions:Record<string,string[]>={
 shoulder:['levator scapulae','pectoralis minor','trapezius','rhomboid major','rhomboid minor','deltoid','supraspinatus','infraspinatus','subscapularis','teres minor','teres major','serratus anterior','pectoralis major','latissimus dorsi','coracobrachialis'],
 elbow:[...HAND_MUSCLES.map(m=>m.key),'biceps brachii','brachialis','brachioradialis','triceps brachii','anconeus','pronator teres','pronator quadratus','supinator','flexor carpi radialis','palmaris longus','flexor carpi ulnaris','extensor carpi radialis longus','extensor carpi radialis brevis','adductor pollicis','lumbricals','dorsal interossei','palmar interossei',...HAND_LATER],
 ankle:['extensor digitorum longus','flexor digitorum longus','flexor hallucis longus','extensor hallucis longus','soleus','gastrocnemius','tibialis anterior','tibialis posterior','fibularis longus','fibularis brevis','lumbrical','plantar interosseous','dorsal interosseous','extensor digitorum brevis','extensor hallucis brevis',...FOOT_LATER],
 hip:['gluteus maximus','gluteus medius','gluteus minimus','iliacus','psoas major','adductor longus','adductor magnus','adductor brevis','gracilis','pectineus','sartorius','tensor fasciae latae','piriformis','obturator internus','obturator externus','gemellus superior','gemellus inferior','quadratus femoris','psoas minor',...PELVIC_FLOOR,'external anal sphincter'],
 face:[...FACE_MUSCLES.map(m=>m.key),'buccinator'],
 spine:['iliocostalis','longissimus','spinalis','semispinalis capitis','splenius capitis','sternocleidomastoid','scalenus anterior','scalenus medius','rectus abdominis','external oblique','internal oblique','transversus abdominis','quadratus lumborum','multifidus','diaphragm','external intercostal','internal intercostal','innermost intercostal',...NECK_LATER]
};
export function muscleRegion(key:string){return (Object.entries(regions).find(([,keys])=>keys.includes(key))?.[0]??'knee') as Exclude<keyof typeof STUDY_REGIONS,'all'>;}

import {HAND_MUSCLES} from './hand-muscle-data';
export const STUDY_REGIONS={all:'Tüm bölgeler',shoulder:'Omuz ve gövde',elbow:'Dirsek, önkol ve el',hip:'Kalça',knee:'Diz ve uyluk',ankle:'Ayak bileği ve ayak',spine:'Omurga, boyun ve karın'} as const;
const regions:Record<string,string[]>={
 shoulder:['levator scapulae','pectoralis minor','trapezius','rhomboid major','rhomboid minor','deltoid','supraspinatus','infraspinatus','subscapularis','teres minor','teres major','serratus anterior','pectoralis major','latissimus dorsi','coracobrachialis'],
 elbow:[...HAND_MUSCLES.map(m=>m.key),'biceps brachii','brachialis','brachioradialis','triceps brachii','anconeus','pronator teres','pronator quadratus','supinator','flexor carpi radialis','palmaris longus','flexor carpi ulnaris','extensor carpi radialis longus','extensor carpi radialis brevis'],
 ankle:['extensor digitorum longus','flexor digitorum longus','flexor hallucis longus','extensor hallucis longus','soleus','gastrocnemius','tibialis anterior','tibialis posterior','fibularis longus','fibularis brevis'],
 hip:['gluteus maximus','gluteus medius','gluteus minimus','iliacus','psoas major','adductor longus','adductor magnus','adductor brevis','gracilis','pectineus','sartorius','tensor fasciae latae','piriformis'],
 spine:['iliocostalis','longissimus','spinalis','semispinalis capitis','splenius capitis','sternocleidomastoid','scalenus anterior','scalenus medius','rectus abdominis','external oblique','internal oblique','transversus abdominis','quadratus lumborum','multifidus','diaphragm']
};
export function muscleRegion(key:string){return (Object.entries(regions).find(([,keys])=>keys.includes(key))?.[0]??'knee') as Exclude<keyof typeof STUDY_REGIONS,'all'>;}

import {HAND_MOVES} from './hand-motion';
import {LOWER_MOVES} from './lower-motion';
import {SHOULDER_MOVES} from './shoulder';
import {ELBOW_MOVES} from './elbow-motion';
import {KNEE_MOVES} from './knee-motion';
import {muscleFor} from './education-data';
import type {RegionalCourseId} from './regional-course-content';
const studyLinks:Record<string,{lesson:'regional-course';id:RegionalCourseId;stop:number;label:string}[]>={
 trapezius:[{lesson:'regional-course',id:'shoulder-foundations',stop:3,label:'Omuz dersi · Skapula hareketi'}],
 'rhomboid major':[{lesson:'regional-course',id:'shoulder-foundations',stop:3,label:'Omuz dersi · Skapula hareketi'}],
 'rhomboid minor':[{lesson:'regional-course',id:'shoulder-foundations',stop:3,label:'Omuz dersi · Skapula hareketi'}],
 'levator scapulae':[{lesson:'regional-course',id:'shoulder-foundations',stop:3,label:'Omuz dersi · Skapula hareketi'}],
 'pectoralis minor':[{lesson:'regional-course',id:'shoulder-foundations',stop:3,label:'Omuz dersi · Skapula hareketi'}],
 'serratus anterior':[{lesson:'regional-course',id:'shoulder-foundations',stop:3,label:'Omuz dersi · Skapula ve serratus anterior'}],
 'flexor carpi radialis':[{lesson:'regional-course',id:'hand-foundations',stop:3,label:'El bileği dersi · Fleksiyon ve radial deviasyon'}],
 'flexor carpi ulnaris':[{lesson:'regional-course',id:'hand-foundations',stop:4,label:'El bileği dersi · Fleksiyon ve ulnar deviasyon'}],
 'extensor carpi radialis longus':[{lesson:'regional-course',id:'hand-foundations',stop:5,label:'El bileği dersi · Ekstansiyon ve radial deviasyon (ECRL)'}],
 'extensor carpi radialis brevis':[{lesson:'regional-course',id:'hand-foundations',stop:6,label:'El bileği dersi · Ekstansiyon ve radial deviasyon (ECRB)'}],
};
const movementLinks:Record<string,({lesson:'hip'|'knee'|'ankle';id:string;label:string}|{lesson:'hand';id:(typeof HAND_MOVES)[number]['id'];label:string})[]>={
 'palmaris longus':[{lesson:'hand',id:'wrist-flexion',label:'El/parmak · El bileği fleksiyonu bağlamı'}],
 'obturator internus':[{lesson:'hip',id:'external',label:'Kalça · Dış rotasyon bağlamı'}],
 'obturator externus':[{lesson:'hip',id:'external',label:'Kalça · Dış rotasyon bağlamı'}],
 'gemellus superior':[{lesson:'hip',id:'external',label:'Kalça · Dış rotasyon bağlamı'}],
 'gemellus inferior':[{lesson:'hip',id:'external',label:'Kalça · Dış rotasyon bağlamı'}],
 'quadratus femoris':[{lesson:'hip',id:'external',label:'Kalça · Dış rotasyon bağlamı'}],
 'abductor pollicis longus':[{lesson:'hand',id:'thumb-extension',label:'El/parmak · Başparmak ekstansiyonu bağlamı'}],
 'flexor pollicis brevis':[{lesson:'hand',id:'thumb-flexion',label:'El/parmak · Başparmak fleksiyonu bağlamı'}],
 'opponens digiti minimi':[{lesson:'hand',id:'thumb-opposition',label:'El/parmak · Başparmak opozisyonu bağlamı'}],
 'extensor indicis':[{lesson:'hand',id:'finger-extension',label:'El/parmak · Parmakları açma bağlamı'}],
 'extensor digiti minimi':[{lesson:'hand',id:'finger-extension',label:'El/parmak · Parmakları açma bağlamı'}],
 'abductor digiti minimi':[{lesson:'hand',id:'mcp-flexion',label:'El/parmak · MCP fleksiyonu bağlamı'}],
 'flexor digiti minimi brevis':[{lesson:'hand',id:'mcp-flexion',label:'El/parmak · MCP fleksiyonu bağlamı'}],
 'fibularis tertius':[{lesson:'ankle',id:'dorsiflexion',label:'Ayak bileği · Dorsifleksiyon bağlamı'}],
 'plantaris':[{lesson:'ankle',id:'plantarflexion',label:'Ayak bileği · Plantar fleksiyon bağlamı'},{lesson:'knee',id:'flexion',label:'Diz · Fleksiyon bağlamı'}],
 'adductor pollicis':[{lesson:'hand',id:'thumb-opposition',label:'El/parmak · Başparmak opozisyonu bağlamı'}],
 lumbricals:[{lesson:'hand',id:'mcp-flexion',label:'El/parmak · MCP fleksiyonu bağlamı'},{lesson:'hand',id:'finger-extension',label:'El/parmak · Parmakları açma bağlamı'}],
 'dorsal interossei':[{lesson:'hand',id:'mcp-flexion',label:'El/parmak · MCP fleksiyonu bağlamı'}],
 'palmar interossei':[{lesson:'hand',id:'mcp-flexion',label:'El/parmak · MCP fleksiyonu bağlamı'}],
 'psoas major':[{lesson:'hip',id:'flexion',label:'Kalça · Fleksiyon bağlamı'}],
 piriformis:[{lesson:'hip',id:'external',label:'Kalça · Dış rotasyon bağlamı'}],
 'tensor fasciae latae':[{lesson:'hip',id:'abduction',label:'Kalça · Abdüksiyon bağlamı'}],
 'adductor magnus':[{lesson:'hip',id:'adduction',label:'Kalça · Addüksiyon bağlamı'}],
 'adductor brevis':[{lesson:'hip',id:'adduction',label:'Kalça · Addüksiyon bağlamı'}],
 pectineus:[{lesson:'hip',id:'adduction',label:'Kalça · Addüksiyon bağlamı'}],
 gracilis:[{lesson:'hip',id:'adduction',label:'Kalça · Addüksiyon bağlamı'},{lesson:'knee',id:'flexion',label:'Diz · Fleksiyon bağlamı'}],
 sartorius:[{lesson:'hip',id:'flexion',label:'Kalça · Fleksiyon bağlamı'},{lesson:'knee',id:'flexion',label:'Diz · Fleksiyon bağlamı'}],
 'extensor digitorum longus':[{lesson:'ankle',id:'dorsiflexion',label:'Ayak bileği · Dorsifleksiyon bağlamı'}],
 'flexor digitorum longus':[{lesson:'ankle',id:'plantarflexion',label:'Ayak bileği · Plantar fleksiyon bağlamı'}],
 'flexor hallucis longus':[{lesson:'ankle',id:'plantarflexion',label:'Ayak bileği · Plantar fleksiyon bağlamı'}],
 popliteus:[{lesson:'knee',id:'flexion',label:'Diz · Fleksiyon bağlamı'}],
};
export function muscleLessons(name:string){const key=muscleFor(name)?.key;if(!key)return [];return [
 ...HAND_MOVES.filter(m=>(m.keys as readonly string[]).includes(key)).map(m=>({lesson:'hand' as const,id:m.id,label:'El/parmak · '+m.name})),
 ...LOWER_MOVES.filter(m=>(m.keys as readonly string[]).includes(key)).map(m=>({lesson:m.joint,id:m.id,label:(m.joint==='hip'?'Kalça':'Ayak bileği')+' · '+m.name})),
 ...SHOULDER_MOVES.filter(m=>m.muscles.some(x=>x[0]===key)).map(m=>({lesson:'shoulder' as const,id:m.id,label:'Omuz · '+m.name})),
 ...ELBOW_MOVES.filter(m=>(m.keys as readonly string[]).includes(key)).map(m=>({lesson:'elbow' as const,id:m.id,label:'Dirsek/önkol · '+m.name})),
 ...KNEE_MOVES.filter(m=>(m.keys as readonly string[]).includes(key)).map(m=>({lesson:'knee' as const,id:m.id,label:'Diz · '+m.name})),
 ...(movementLinks[key]??[]),
 ...(studyLinks[key]??[])
 ];}
export type MuscleLesson=ReturnType<typeof muscleLessons>[number];

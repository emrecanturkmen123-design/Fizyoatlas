import {boneByKey,boneTitle} from './bone-index';
import {anatomyLabel} from './anatomy-label';
import {CASE_JOURNEYS} from './case-journeys';
import {levels,sensoryLevels,tests} from './clinical-model';
import {clinicalStructure} from './clinical-structures';
import {muscleFor} from './education-data';
import {MUSCLE_GROUPS} from './attachments';
import {NERVES} from './innervation';
import {regionalCourse} from './regional-course-content';
import type {WorkspaceRoute} from './workspace-route';

export const HOME_TITLE='Fizyo Atlas — 3D Kas Anatomisi';
const SECTIONS:Record<WorkspaceRoute['lesson'],string>={study:'Atlas',latissimus:'Atlas',spine:'Omurga bölgeleri',movements:'Hareketler',shoulder:'Omuz hareketleri',elbow:'Dirsek hareketleri',hip:'Kalça hareketleri',knee:'Diz hareketleri',ankle:'Ayak bileği hareketleri',hand:'El ve parmak hareketleri',gait:'Yürüyüş evreleri',
 clinical:'Klinik testler',reflexes:'Refleksler','nerve-cards':'Sinir kartları','spine-topic':'Omurga konusu',measures:'Ölçüm',lab:'Karşılaştırma',tendons:'Karşılaştırma',courses:'Öğren',posture:'Postür',breathing:'Solunum','regional-course':'Bölge dersi','knee-course':'Diz dersi',
 practice:'Kendini sına',quiz:'Test',flashcards:'Bilgi kartları',cases:'Vakalar','neuro-exam':'Nörolojik uygulama',osce:'Uygulama sınavı',learning:'Çalışmalarım',notebook:'Çalışma defterim'};

/** The open card, test, case or course; questions never put their answer here. `concept` is the name of a model part. */
function subject(route:WorkspaceRoute,concept?:string){
 if(route.lesson==='clinical'){
  if(route.clinicalMode==='dermatomes'||route.clinicalMode==='myotomes'){
   const dermatome=route.clinicalMode==='dermatomes',level=(dermatome?sensoryLevels:levels).find(x=>x.id===route.clinicalLevel);
   return (level?level.id+' ':'')+(dermatome?'Dermatom':'Miyotom');
  }
  return tests.find(x=>x.id===route.clinicalTest)?.title;
 }
 if(route.lesson==='cases')return CASE_JOURNEYS.find(x=>x.id===route.caseId)?.title;
 if(route.lesson==='regional-course'&&route.courseId)return regionalCourse(route.courseId)?.title;
 if(route.lesson==='lab')return route.labMode==='neuro'?'Kök mü, sinir mi?':undefined;
 if(route.lesson==='quiz')return route.mode==='exam'?'Süreli sınav':undefined;
 if(route.muscle)return muscleFor(route.muscle)?.name??MUSCLE_GROUPS[route.muscle as keyof typeof MUSCLE_GROUPS]?.name;
 if(route.nerve)return NERVES.find(x=>x.id===route.nerve)?.name;
 if(route.lesson==='study'&&route.structure)return clinicalStructure(route.structure)?.name;
 if(route.lesson==='study'&&route.bone){const bone=boneByKey(route.bone);return bone&&boneTitle(bone);}
 return route.concept&&concept?anatomyLabel(concept):undefined;
}
export function pageTitle(route:WorkspaceRoute,concept?:string){
 const name=subject(route,concept);
 if(!name&&route.lesson==='study')return HOME_TITLE;
 return (name??SECTIONS[route.lesson])+' · Fizyo Atlas';
}

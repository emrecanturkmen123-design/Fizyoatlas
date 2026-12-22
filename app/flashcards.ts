import {MUSCLES} from './education-data';
import {NERVES} from './innervation';
import {CLINICAL_STRUCTURES} from './clinical-structures';
import {LIGAMENT_INFO} from './ligament-data';
import {muscleRegion,type STUDY_REGIONS} from './study-map';

/** Memory cards built from the atlas cards' own text; nothing is written here.
 *  A card is answered "Bildim" or "Bilemedim" and joins the same review plan as questions. */
export const CARD_DECKS={muscle:'Kaslar',nerve:'Sinirler',ligament:'Bağlar'} as const;
export type CardDeck=keyof typeof CARD_DECKS;
export const CARD_KNOWN='Bildim',CARD_UNKNOWN='Bilemedim';
export const CARD_CHOICES=[CARD_KNOWN,CARD_UNKNOWN];
type StudyRegion=Exclude<keyof typeof STUDY_REGIONS,'all'>;
export interface Flashcard {id:string;deck:CardDeck;name:string;subtitle?:string;fields:{label:string;text:string}[];source:string;region:StudyRegion}

const muscleName=(key:string)=>MUSCLES.find(m=>m.key===key)?.name;
const LIGAMENT_REGION:Record<string,StudyRegion>={'Diz':'knee','Ayak bileği':'ankle','Omuz':'shoulder','Dirsek, önkol ve el':'elbow','Pelvis ve kalça':'hip','Omurga':'spine'};

export const FLASHCARDS:readonly Flashcard[]=[
 ...MUSCLES.map((m):Flashcard=>({id:'card:muscle:'+m.key,deck:'muscle',name:m.name,subtitle:m.tr,source:m.source,region:muscleRegion(m.key),
  fields:[{label:'Origo',text:m.origin},{label:'İnsertio',text:m.insertion},{label:'İnnervasyon',text:m.nerve},{label:'Aksiyon',text:m.action}]})),
 ...NERVES.flatMap((n):Flashcard[]=>{const names=n.muscles.flatMap(k=>muscleName(k)??[]);if(!names.length)return[];
  return [{id:'card:nerve:'+n.id,deck:'nerve',name:n.name,source:n.source,region:muscleRegion(n.muscles.find(k=>muscleName(k))!),
   fields:[{label:n.indirect?'Dalları aracılığıyla ulaştığı kaslar':'Uyardığı kaslar (atlastaki kartlar)',text:names.join(', ')},...n.note?[{label:'Not',text:n.note}]:[]]}];}),
 ...CLINICAL_STRUCTURES.flatMap((s):Flashcard[]=>{const info=LIGAMENT_INFO[s.key],region=LIGAMENT_REGION[s.region];if(!info||!region||!/bağ/i.test(s.kind))return[];
  return [{id:'card:ligament:'+s.key,deck:'ligament',name:s.name,subtitle:s.kind+' · '+s.region,source:info.sources[0].url,region,
   fields:[{label:'Yapışma yerleri',text:info.attachment},{label:'Görevi',text:info.action}]}];}),
];
const BY_ID=new Map(FLASHCARDS.map(c=>[c.id,c]));
export const flashcard=(id:string)=>BY_ID.get(id);
export const isCardId=(id:string)=>id.startsWith('card:');

import {QUESTION_IDS,questionDefinition} from './learning-data';
import {muscleRegion} from './study-map';
import {questionTopic,type Topic} from './study-topics';
import type {Region} from './case-schema';
export interface IndexedQuestion {id:string;topic:Exclude<Topic,'all'>;region:Region}
let index:IndexedQuestion[]|undefined;
/** Topic and region of every question, in question order. They never change, so counting and
 * choosing questions reads this list instead of building all questions with their options again. */
export function questionIndex(){return index??=QUESTION_IDS.flatMap(id=>{const q=questionDefinition(id);return q?[{id,topic:questionTopic(q.kind),region:('region'in q&&q.region?q.region:muscleRegion(q.m.key)) as Region}]:[];});}

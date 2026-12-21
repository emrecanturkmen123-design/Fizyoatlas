import type {Concept} from './anatomy';
import {normalizeSearch,querySearch,type SearchIndex} from './anatomy-search';
import {destinationTerms,workspaceSearch,type WorkspaceSearchResult} from './workspace-search';

/** Words of the search index, and neighbouring word pairs written together ("diz kapağı" → "dizkapagi"). */
interface Vocabulary{words:Map<string,number>;joined:Map<string,string>}
const vocabularies=new WeakMap<SearchIndex,Vocabulary>();
function vocabulary(index:SearchIndex){
 let value=vocabularies.get(index);if(value)return value;
 value={words:new Map(),joined:new Map()};
 for(const term of [...index.flatMap(e=>e.terms),...destinationTerms]){
  const words=term.split(' ').filter(Boolean);
  words.forEach((word,i)=>{value!.words.set(word,(value!.words.get(word)??0)+1);if(i)value!.joined.set(words[i-1]+word,words[i-1]+' '+word);});
 }
 vocabularies.set(index,value);return value;
}
// Everyday forms whose stem changes ("omuz" → "omzu").
const STEMS:Record<string,string>={omzu:'omuz',omzum:'omuz',omzun:'omuz',omza:'omuz'};

/** Edits between two words; two swapped neighbouring letters count as one. Stops caring above `limit`. */
export function editDistance(a:string,b:string,limit:number){
 if(Math.abs(a.length-b.length)>limit)return limit+1;
 let before:number[]=[],previous=Array.from({length:b.length+1},(_,j)=>j);
 for(let i=1;i<=a.length;i++){
  const row=[i];
  for(let j=1;j<=b.length;j++){
   row[j]=Math.min(previous[j]+1,row[j-1]+1,previous[j-1]+(a[i-1]===b[j-1]?0:1));
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])row[j]=Math.min(row[j],before[j-2]+1);
  }
  if(Math.min(...row)>limit)return limit+1;
  before=previous;previous=row;
 }
 return previous[b.length];
}
/** The closest known word, or undefined. Short words are left alone: one letter there is often another word. */
function nearest(token:string,words:Map<string,number>){
 if(token.length<5||/\d/.test(token))return;
 const limit=token.length>=9?2:1;let best:string|undefined,distance=limit+1,uses=0;
 for(const [word,count] of words){
  if(word.length<5||word[0]!==token[0])continue;
  const d=editDistance(token,word,limit);
  if(d<distance||d===distance&&d<=limit&&count>uses){best=word;distance=d;uses=count;}
 }
 return best;
}

/** Search as typed. Only when that finds nothing: words written together are split, then small typing errors are corrected.
 * `corrected` is the query that was used instead, set only when a word was replaced by a similar one. */
export function searchWithCorrection(index:SearchIndex,query:string):{results:WorkspaceSearchResult[];corrected?:string}{
 const run=(text:string)=>workspaceSearch(text,text.trim()?querySearch(index,text):[] as Concept[]);
 const results=run(query),tokens=normalizeSearch(query).split(' ').filter(Boolean);
 if(results.length||!tokens.length)return {results};
 const {words,joined}=vocabulary(index),known=[...words.keys()],pairs=[...joined.keys()];let guessed=false;
 const rewritten=tokens.map(token=>{
  if(known.some(word=>word.startsWith(token)))return token;
  if(STEMS[token])return STEMS[token];
  const pair=token.length>=5?pairs.find(p=>p===token)??pairs.find(p=>p.startsWith(token)):undefined;if(pair)return joined.get(pair)!;
  const word=nearest(token,words);if(word)guessed=true;
  return word??token;
 }).join(' ');
 const found=run(rewritten);
 return found.length&&guessed?{results:found,corrected:rewritten}:{results:found};
}

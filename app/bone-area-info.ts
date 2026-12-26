/** What a painted area does. `muscles` are muscle card keys; the bone card lists them too. The other fields are plain text. */
export interface AreaInfo {name:string;tr:string;about:string;muscles?:string[];muscleNote?:string;ligaments?:string;joint?:string;touch?:string;clinical?:string}
export type AreaTexts=Record<string,{areas:Record<string,AreaInfo>;sources:[string,string][]}>;
export const sp=(id:string,title:string):[string,string]=>[`StatPearls · ${title}`,`https://www.ncbi.nlm.nih.gov/books/${id}/`];
/** Short form of the lists: name, Turkish name, what it is for, and the rest. */
export const at=(name:string,tr:string,about:string,rest:Omit<AreaInfo,'name'|'tr'|'about'>={}):AreaInfo=>({name,tr,about,...rest});

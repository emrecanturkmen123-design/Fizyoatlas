import type {Atlas,Part} from './anatomy';
import {BONE_AREA_FILES} from './bone-area-files';
import {bonePartSide} from './bone-index';
/** Named areas painted on the surface of a bone. The texts are in bone-area-data.ts, which loads with the card.
 * `look` is the direction from the bone to the eye that shows the area, for the right bone; the left one is mirrored.
 * The order of `areas` is the order of the values in the file (scripts/build-bone-areas.py). */
export interface BoneArea {key:string;color:string;look:[number,number,number]}
/** `files` names the painted parts of the model. In a group of similar bones one part stands for the others. */
export interface BoneAreaSet {step:number;files:Record<string,string>;look:[number,number,number];areas:BoneArea[]}
export interface BoneAreaState {parts:string[];bone:string;active?:string}
/** Neighbours in a list are painted in colours that stay apart, also for most colour-blind readers next to the name. */
const COLORS=['#d8403f','#f29a1f','#8a55c8','#1f86d1','#e3c51d','#3fa34d','#ee7fae','#2fb3ac','#8a5a2b','#3949a8','#5f6b7a','#9ccc33'];
const SCAPULA:Pick<BoneAreaSet,'look'|'areas'>={look:[-.45,.28,-.85],areas:[
 {key:'acromion',color:'#d8403f',look:[-.55,.55,-.62]},
 {key:'coracoid',color:'#f29a1f',look:[-.15,.42,.9]},
 {key:'spine',color:'#8a55c8',look:[-.35,.42,-.84]},
 {key:'glenoid',color:'#1f86d1',look:[-.82,.08,.57]},
 {key:'inferior-angle',color:'#e3c51d',look:[-.5,.05,-.86]},
 {key:'supraspinous',color:'#3fa34d',look:[-.22,.78,-.58]},
 {key:'infraspinous',color:'#ee7fae',look:[-.51,.05,-.86]},
 {key:'subscapular',color:'#2fb3ac',look:[.51,-.05,.86]},
]};
export const BONE_AREAS:Record<string,BoneAreaSet>=Object.fromEntries(Object.entries(BONE_AREA_FILES).map(([key,{step,files,look,areas}])=>[key,look&&areas?{step,files,look,areas:areas.map(([key,look],i)=>({key,color:COLORS[i]!,look}))}:{step,files,...SCAPULA}]));
export const boneAreas=(bone?:string)=>bone===undefined||!Object.hasOwn(BONE_AREAS,bone)?undefined:BONE_AREAS[bone];
/** The painted parts of one side; bones on the midline have no side. */
export const areaParts=(atlas:Atlas,bone:string,side?:'left'|'right')=>{const files=boneAreas(bone)?.files;return files?atlas.parts.filter(p=>p.system==='skeletal'&&Object.hasOwn(files,p.name)&&(!bonePartSide(p.name)||bonePartSide(p.name)===side)):[];};
/** The painted view needs exactly the painted bone of one side. */
export function boneAreaState(atlas:Atlas,bone:string|undefined,selected:string[],active?:string):BoneAreaState|undefined{
 if(!bone||!selected.length||!boneAreas(bone))return;
 const parts=areaParts(atlas,bone,bonePartSide(atlas.parts.find(p=>p.id===selected[0])?.name??'')).map(p=>p.id);
 return parts.length===selected.length&&parts.every(id=>selected.includes(id))?{parts,bone,active}:undefined;
}
export function areaLook(state:BoneAreaState,part:Pick<Part,'name'>):[number,number,number]{
 const set=BONE_AREAS[state.bone]!,[x,y,z]=set.areas.find(a=>a.key===state.active)?.look??set.look;
 return [bonePartSide(part.name)==='left'?-x:x,y,z];
}

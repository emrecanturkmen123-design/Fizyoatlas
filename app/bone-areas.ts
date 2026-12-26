import type {Atlas,Part} from './anatomy';
/** Named areas painted on the surface of a bone. The texts are in bone-area-data.ts, which loads with the card.
 * `look` is the direction from the bone to the eye that shows the area, for the right bone; the left one is mirrored.
 * The order of `areas` is the order of the values in the file (scripts/build-bone-areas.py). */
export interface BoneArea {key:string;color:string;look:[number,number,number]}
export interface BoneAreaSet {files:{right:string;left:string};look:[number,number,number];areas:BoneArea[]}
export interface BoneAreaState {part:string;bone:string;active?:string}
export const BONE_AREAS:Record<string,BoneAreaSet>={
 scapula:{files:{right:'scapula-right.978b3a4bff.bin',left:'scapula-left.1c41edd9fa.bin'},look:[-.45,.28,-.85],areas:[
  {key:'acromion',color:'#d8403f',look:[-.55,.55,-.62]},
  {key:'coracoid',color:'#f29a1f',look:[-.15,.42,.9]},
  {key:'spine',color:'#8a55c8',look:[-.35,.42,-.84]},
  {key:'glenoid',color:'#1f86d1',look:[-.82,.08,.57]},
  {key:'inferior-angle',color:'#e3c51d',look:[-.5,.05,-.86]},
  {key:'supraspinous',color:'#3fa34d',look:[-.22,.78,-.58]},
  {key:'infraspinous',color:'#ee7fae',look:[-.51,.05,-.86]},
  {key:'subscapular',color:'#2fb3ac',look:[.51,-.05,.86]},
 ]},
};
export const boneAreas=(bone?:string)=>bone===undefined||!Object.hasOwn(BONE_AREAS,bone)?undefined:BONE_AREAS[bone];
export const areaSide=(part:Pick<Part,'name'>)=>/^left /i.test(part.name)?'left' as const:'right' as const;
/** The painted view needs one bone of one side. */
export function boneAreaState(atlas:Atlas,bone:string|undefined,selected:string[],active?:string):BoneAreaState|undefined{
 if(!bone||selected.length!==1||!boneAreas(bone)||!atlas.parts.some(p=>p.id===selected[0]))return;
 return {part:selected[0]!,bone,active};
}
export function areaLook(state:BoneAreaState,part:Pick<Part,'name'>):[number,number,number]{
 const set=BONE_AREAS[state.bone]!,[x,y,z]=set.areas.find(a=>a.key===state.active)?.look??set.look;
 return [areaSide(part)==='left'?-x:x,y,z];
}

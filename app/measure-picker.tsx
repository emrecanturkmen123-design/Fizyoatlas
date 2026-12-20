import {workspaceHash} from './workspace-route';

/** `value` is the `karsilastir` part of the page address, so every choice is a link of its own. */
export interface MeasureOption {value:string;label:string}
export interface MeasureOptionGroup {label:string;options:MeasureOption[]}

const open=(compare:string)=>{location.hash=workspaceHash({lesson:'measures',compare});};
const option=({value,label}:MeasureOption)=><option key={value} value={value}>{label}</option>;

/** Region and measurement selects shared by goniometry, manual muscle testing and spine measurements. */
export function MeasurePicker({regions,region,itemLabel,items,item}:{regions:MeasureOption[];region:string;itemLabel:string;items:MeasureOptionGroup[];item?:string}){
 const groups=items.filter(group=>group.options.length>0);
 return <div className="measure-picker" role="group" aria-label="Ölçüm seçimi">
  <label>Bölge<select value={region} onChange={event=>open(event.target.value)}>{regions.map(option)}</select></label>
  <label>{itemLabel}{groups.length>0?
   <select value={item} onChange={event=>open(event.target.value)}>{groups.length===1?groups[0].options.map(option):
    groups.map(group=><optgroup key={group.label} label={group.label}>{group.options.map(option)}</optgroup>)}</select>:
   <select disabled value=""><option value="">Önce bölge seç</option></select>}</label>
 </div>;
}

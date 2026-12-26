import {openLayers} from './back-layers';
import {parseWorkspaceRoute,routeIdentity,workspaceHash,type WorkspaceRoute} from './workspace-route';

// layer: how many windows or menus lie open over the page (see back-layers.ts); such a step has the page's own trail.
type Entry={hash:string;trail:string[];layer?:number};
type Browser={location:{hash:string};history:{state:unknown;pushState:(state:unknown,title:string,url:string)=>void;replaceState:(state:unknown,title:string,url:string)=>void;back:()=>void;go?:(steps:number)=>void};dispatchEvent:(event:Event)=>boolean};
const key='fizyoNavigation';
function entry(state:unknown):Entry|undefined{
 const value=(state as Record<string,unknown>|null)?.[key] as Entry|undefined;
 return value&&typeof value.hash==='string'&&value.hash.startsWith('#')&&Array.isArray(value.trail)&&value.trail.length<=80&&value.trail.every(h=>typeof h==='string'&&h.startsWith('#'))?value:undefined;
}
// A camera or a selector is an adjustment to the current page, not another page.
export function navigationIdentity(route:WorkspaceRoute){
 if(route.lesson==='clinical')return workspaceHash({lesson:'clinical',clinicalMode:route.clinicalMode,region:route.region,clinicalTest:route.clinicalTest});
 if(route.lesson==='lab')return 'lab';
 if(route.lesson==='study')return workspaceHash({lesson:'study',tab:route.tab,region:route.region,concept:route.concept,muscle:route.muscle,nerve:route.nerve,bone:route.bone,structure:route.structure});
 if(['shoulder','elbow','knee','hip','ankle','gait','hand'].includes(route.lesson)){const {motionMuscles,motionLayers,tendons,handDigit,...page}=route;return routeIdentity(page);}
 return routeIdentity(route);
}
export function parentWorkspaceRoute(route:WorkspaceRoute):WorkspaceRoute|undefined{
 if(route.lesson==='study'){
  if(route.concept||route.muscle||route.nerve||route.bone||route.structure)return {lesson:'study',tab:route.tab,region:route.region};
  if(route.tab&&route.tab!=='muscles'||route.region&&route.region!=='all')return {lesson:'study'};
  return;
 }
 if(route.lesson==='clinical'){
  if(route.clinicalTest)return {lesson:'clinical',clinicalMode:'tests',region:route.region};
  if(route.region)return {lesson:'clinical',clinicalMode:'tests'};
  if(route.clinicalMode&&route.clinicalMode!=='tests')return {lesson:'clinical'};
 }
 if(route.lesson==='cases'&&route.caseId)return {lesson:'cases',mode:route.mode};
 if(route.lesson==='measures'||route.lesson==='reflexes'||route.lesson==='nerve-cards')return {lesson:'clinical'};
 if(route.lesson==='lab'&&route.labMode==='neuro')return {lesson:'clinical'};
 if(route.lesson==='lab'||route.lesson==='tendons'||route.lesson==='spine'||route.lesson==='clinical')return {lesson:'study'};
 if(['shoulder','elbow','knee','hip','ankle','gait','hand'].includes(route.lesson)){
  if(route.muscle||route.concept){const {muscle,concept,isolate,attachment,trace,...movement}=route;return movement;}
  return {lesson:'movements'};
 }
 if(route.lesson==='posture'||route.lesson==='breathing'||route.lesson==='spine-topic'||route.lesson==='knee-course'||route.lesson==='regional-course')return {lesson:'courses'};
 if(route.lesson==='movements'||route.lesson==='practice'||route.lesson==='courses')return {lesson:'study'};
 return {lesson:'practice'};
}
export class WorkspaceHistory{
 private observed?:Entry;
 constructor(private browser:Browser){}
 private save(value:Entry,replace:boolean){
  const state=this.browser.history.state;
  this.browser.history[replace?'replaceState':'pushState']({...((state&&typeof state==='object')?state:{}),[key]:value},'',value.hash);
  this.observed=value;
 }
 adopt(eventType?:string){
  const current=entry(this.browser.history.state),hash=this.browser.location.hash||'#atlas';
  if(current?.hash===hash){this.observed=current;return;}
  // Native hash links create their own history entry; mark it without adding one.
  // Browsers announce that entry with popstate first and hashchange second, so either event may arrive here.
  const trail=eventType&&this.observed&&this.observed.hash!==hash?[...this.observed.trail,this.observed.hash].slice(-80):[];
  this.save({hash,trail},true);
 }
 private here(){const current=entry(this.browser.history.state);return current?.hash===(this.browser.location.hash||'#atlas')?current:undefined;}
 get hasPrevious(){const current=this.here();return !!current&&(current.trail.length>0||!!current.layer);}
 // Going back is asynchronous. A page opened meanwhile waits, or it would be written over the step being left.
 private leaving=false;private timer?:ReturnType<typeof setTimeout>;private waiting?:()=>void;private echo?:string;
 private leave(steps:number){
  this.leaving=true;const from=this.here();let tries=0;
  // Only a safety net: on a slow phone the step may still be under way, so look before giving up on it.
  const check=()=>{this.timer=this.here()?.layer===from?.layer&&this.here()?.trail.length===from?.trail.length&&++tries<8?setTimeout(check,600):undefined;if(!this.timer)this.arrive();};
  clearTimeout(this.timer);this.timer=setTimeout(check,600);
  if(steps>1&&this.browser.history.go)this.browser.history.go(-steps);else this.browser.history.back();
 }
 private arrive(){if(!this.leaving)return;this.leaving=false;clearTimeout(this.timer);const next=this.waiting;this.waiting=undefined;next?.();this.syncLayers();}
 /** One history step for each open window: add the missing ones, take back those closed by their own button. */
 syncLayers(){
  if(this.leaving)return;const current=this.here();if(!current)return;
  const have=current.layer??0,want=openLayers().length;
  if(have>want){this.leave(have-want);return;}
  for(let layer=have+1;layer<=want;layer++)this.save({...current,layer},false);
 }
 /** True when the step only opened or closed a window; the page under it stays as it is. */
 handleLayer(eventType:string){
  // The hashchange that follows a window's step must not load the page again, which would reset its settings.
  if(eventType==='hashchange'&&this.echo===this.browser.location.hash){this.echo=undefined;return true;}
  if(eventType==='popstate')this.echo=undefined;
  const current=this.here(),before=this.observed;if(!current)return false;
  const depth=current.layer??0,had=before?.layer??0,samePage=!!before&&before.trail.length===current.trail.length&&before.trail.every((hash,i)=>hash===current.trail[i]);
  // A step whose window is gone (reached with forward, or from a page opened over it) is no place to stop.
  const open=openLayers();if(depth>open.length){this.leaving=false;this.leave(depth-open.length);return true;}
  if(!samePage||depth===had){this.arrive();return false;}
  // Adjustments made while the window was open belong to the page.
  if(before.hash!==current.hash)this.save({...current,hash:before.hash},true);else this.observed=current;
  this.echo=before.hash;
  const closing=open.slice(depth).reverse();closing.forEach(layer=>{layer.closing=true;});
  this.arrive();closing.forEach(layer=>layer.close());
  // A window that refused to close (it is saving) gets its step back.
  if(closing.length)setTimeout(()=>{closing.forEach(layer=>{layer.closing=false;});this.syncLayers();},400);
  return true;
 }
 write(hash:string,replace=false){
  if(this.leaving){this.waiting=()=>this.write(hash,replace);return;}
  const current=entry(this.browser.history.state)??{hash:this.browser.location.hash||'#atlas',trail:[]};
  if(replace){this.save({...current,hash},true);return;}
  // A page opened from a window takes the window's step.
  this.save({hash,trail:[...current.trail,current.hash].slice(-80)},!!current.layer);
 }
 restore(hash:string){this.write(hash,true);this.browser.dispatchEvent(new Event('popstate'));}
 open(hash:string){this.write(hash);this.browser.dispatchEvent(new Event('popstate'));}
 /** Windows open right now, both on the screen and in the history. */
 get openWindows(){return Math.min(openLayers().length,this.here()?.layer??0);}
 /** past: also leave the windows open over the page. */
 back(route:WorkspaceRoute,past=false){
  if(this.leaving)return;const current=this.here(),layer=current?.layer??0;
  // Pressing the arrow can also close the window by itself; leave() keeps that from becoming a second step back.
  if(layer&&!past){this.leave(1);return;}
  if(current?.trail.length){if(layer)this.leave(layer+1);else this.browser.history.back();return;}
  const parent=parentWorkspaceRoute(route);if(parent)this.restore(workspaceHash(parent));
 }
}

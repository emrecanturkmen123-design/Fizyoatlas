import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react';
import {PANEL_LAYOUT_EVENT} from './panel-widths';

/* Phone sheet: closed leaves only the grip and the title, small keeps the model large, half shares the screen, big is for reading. */
export type SheetSize='closed'|'small'|'half'|'big';
const ORDER:SheetSize[]=['closed','small','half','big'];
type Snaps=Record<SheetSize,number>;
/** Questions have to stay readable, so those screens start at half. */
export const restingSize=(panel:string|null):SheetSize=>panel==='quiz'||panel==='cases'?'half':'small';
export const stepSize=(size:SheetSize,up:boolean):SheetSize=>ORDER[Math.max(0,Math.min(ORDER.length-1,ORDER.indexOf(size)+(up?1:-1)))];
/* A flick (px/ms) always moves on to a further size. */
const FLICK=.3;
/** Where a released sheet rests: the nearest size to where the finger was throwing it (px, px/ms). */
export const nearestSize=(height:number,velocity:number,snaps:Snaps):SheetSize=>{
 const aim=height+velocity*160;
 const near=(goal:number,from:SheetSize[])=>from.reduce((best,size)=>Math.abs(snaps[size]-goal)<Math.abs(snaps[best]-goal)?size:best);
 const onward=ORDER.filter(size=>velocity>0?snaps[size]>height:snaps[size]<height);
 return Math.abs(velocity)>FLICK&&onward.length?near(aim,onward):near(aim,ORDER);
};
/** Past the last size the sheet still gives a few pixels, then holds. */
const give=(beyond:number)=>14*(1-Math.exp(-beyond/90));
export const resist=(height:number,snaps:Snaps)=>height<snaps.closed?snaps.closed-give(snaps.closed-height):height>snaps.big?snaps.big+give(height-snaps.big):height;

/* The live height is written straight onto the three moving elements, so a drag re-renders and restyles nothing else. */
const element=(selector:string)=>{const found=document.querySelector<HTMLElement>(selector);return found?.getClientRects().length?found:null;};
const layout=()=>document.querySelector<HTMLElement>('.workspace-layout');
const wear=(main:HTMLElement,size:SheetSize)=>{main.dataset.mobileSheet=size;main.dataset.mobileExpanded=String(size==='big');};
const sheet=()=>element('.detail-sheet:not([data-ending-style])')??element('.workspace-layout>:is(.study-panel,.learning-panel,.shoulder-panel)');
const riders=()=>[element('.mobile-sheet-grip'),element('.mobile-reading-button')];
const FREE=['height','max-height','top'];
const reframe=()=>window.dispatchEvent(new Event(PANEL_LAYOUT_EVENT));
const motion={
 frame:0,key:'',sizes:null as Snaps|null,target:null as HTMLElement|null,rest:0,height:0,
 /** Size the sheet is travelling to, and the one the page still believes in. */
 goal:null as SheetSize|null,kept:null as SheetSize|null,
 /** Visible height now, moving or not. */
 current(){return this.target?this.height:sheet()?.getBoundingClientRect().height??0;},
 /** Height of every size, read from the stylesheet itself. */
 snaps():Snaps|null{
  const main=layout(),panel=sheet();if(!main||!panel)return null;
  const key=[innerWidth,innerHeight,panel.className].join();if(key===this.key&&this.sizes)return this.sizes;
  const worn=main.dataset.mobileSheet as SheetSize,inline=panel.style.cssText,result={} as Snaps;
  FREE.forEach(name=>panel.style.removeProperty(name));
  for(const size of ORDER){wear(main,size);result[size]=panel.getBoundingClientRect().height;}
  wear(main,worn);panel.style.cssText=inline;
  this.key=key;return this.sizes=result;
 },
 place(height:number){
  const panel=this.target;if(!panel)return;
  this.height=height;
  panel.style.setProperty('height',`${height}px`,'important');
  riders().forEach(rider=>rider?.style.setProperty('translate',`0 ${this.rest-height}px`));
  reframe();
 },
 /** Takes over the panel; the caller then places it. */
 hold(){
  cancelAnimationFrame(this.frame);
  if(this.target?.isConnected)return true;
  const panel=this.target=sheet();if(!panel)return false;
  this.rest=this.height=panel.getBoundingClientRect().height;
  panel.style.setProperty('height',`${this.rest}px`,'important');panel.style.setProperty('max-height','none','important');panel.style.setProperty('top','auto','important');
  document.documentElement.dataset.sheetMoving='';
  return true;
 },
 clear(){
  if(!this.target&&!this.kept)return;
  cancelAnimationFrame(this.frame);
  const main=layout();if(main&&this.kept)wear(main,this.kept);
  FREE.forEach(name=>this.target?.style.removeProperty(name));
  riders().forEach(rider=>rider?.style.removeProperty('translate'));
  this.target=this.goal=this.kept=null;delete document.documentElement.dataset.sheetMoving;
 },
 /** Springs from where the finger left it to a size. The page itself only updates (done) once the sheet rests, so slow phones do not stall mid-way. */
 settle(size:SheetSize,velocity:number,done:()=>void){
  const main=layout(),snaps=this.snaps(),still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!main||!snaps||still||!this.hold()){this.clear();done();reframe();return;}
  const goal=snaps[size],from=this.height,stiffness=.017,offset=from-goal,pull=velocity+stiffness*offset;
  // The throw carries on, but the sheet neither shoots past its place nor swings far away from it.
  const push=offset&&pull*offset<0?0:Math.sign(pull)*Math.min(Math.abs(pull),stiffness*Math.abs(offset)+.4);
  this.kept??=main.dataset.mobileSheet as SheetSize;this.goal=size;this.rest=goal;wear(main,size);
  let began=0;
  const step=(now:number)=>{
   began||=now-16;
   const time=now-began,left=(offset+push*time)*Math.exp(-stiffness*time);
   if(!this.target?.isConnected){this.clear();return;}
   if(time>900||time>120&&Math.abs(left)<.4){this.kept=null;this.clear();done();reframe();return;}
   this.place(goal+left);this.frame=requestAnimationFrame(step);
  };
  this.place(from);this.frame=requestAnimationFrame(step);
 },
};

export function useMobileSheet(panel:string|null,card:boolean,itemId?:string){
 const [size,setSize]=useState<SheetSize>(()=>restingSize(panel));
 const list=useRef<Record<string,SheetSize>>({}),mounted=useRef(false),cardOpen=useRef(false),key=panel??'';
 useEffect(()=>{
  motion.clear();
  // A card opens small so the structure is seen; closing it gives each list its own size back.
  // A card pulled down stays down while other structures are tapped on the model.
  const stay=card&&cardOpen.current;cardOpen.current=card;
  setSize(now=>card?stay&&now==='closed'?'closed':'small':list.current[key]??restingSize(panel));
 },[panel,key,card,itemId]);
 useEffect(()=>{
  if(!mounted.current){mounted.current=true;return;}
  reframe();
 },[size]);
 useEffect(()=>()=>motion.clear(),[]);
 const change=(next:SheetSize,velocity=0)=>{
  if(!card)list.current[key]=next==='big'?'half':next;
  motion.settle(next,velocity,()=>setSize(next));
 };
 return [size,change] as const;
}

interface Grab {y:number;height:number;snaps:Snaps|null;moving:boolean;trail:{y:number;time:number}[]}
export function MobileSheetGrip({size:shown,onChange}:{size:SheetSize;onChange:(size:SheetSize,velocity?:number)=>void}){
 const now=()=>motion.goal??shown;
 const grab=useRef<Grab|null>(null),swiped=useRef(false),frame=useRef(0);
 const down=(e:PointerEvent<HTMLButtonElement>)=>{
  if(e.button!==0||grab.current)return;
  swiped.current=false;e.currentTarget.setPointerCapture(e.pointerId);cancelAnimationFrame(motion.frame);
  grab.current={y:e.clientY,height:motion.current(),snaps:motion.snaps(),moving:false,trail:[{y:e.clientY,time:e.timeStamp}]};
 };
 const move=(e:PointerEvent<HTMLButtonElement>)=>{
  const held=grab.current;if(!held?.snaps)return;
  if(!held.moving){
   if(Math.abs(e.clientY-held.y)<5)return;
   if(!motion.hold())return;
   held.moving=true;held.y+=Math.sign(e.clientY-held.y)*5;
  }
  held.trail.push({y:e.clientY,time:e.timeStamp});if(held.trail.length>12)held.trail.shift();
  cancelAnimationFrame(frame.current);const height=resist(held.height+held.y-e.clientY,held.snaps);
  frame.current=requestAnimationFrame(()=>motion.place(height));
 };
 const release=(e:PointerEvent<HTMLButtonElement>,cancelled=false)=>{
  const held=grab.current;grab.current=null;if(!held)return;
  cancelAnimationFrame(frame.current);
  if(!held.moving||!held.snaps){if(cancelled&&motion.target)onChange(now());return;}
  // Set for the click that may follow this gesture, never for a later tap.
  swiped.current=true;setTimeout(()=>{swiped.current=false;},0);
  const height=resist(held.height+held.y-(cancelled?held.trail.at(-1)!.y:e.clientY),held.snaps);motion.place(height);
  if(cancelled){onChange(now());return;}
  // Speed of the last moves; a finger that rested before letting go throws nothing.
  const last=held.trail.at(-1)!,first=held.trail.find(point=>last.time-point.time<90)!,span=e.timeStamp-last.time<60?last.time-first.time:0;
  const velocity=span>8?Math.max(-4,Math.min(4,(first.y-last.y)/span)):0;
  onChange(nearestSize(height,velocity,held.snaps),velocity);
 };
 const arrows=(e:KeyboardEvent)=>{if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;e.preventDefault();onChange(stepSize(now(),e.key==='ArrowUp'));};
 useEffect(()=>()=>cancelAnimationFrame(frame.current),[]);
 return <button type="button" className="mobile-sheet-grip" aria-expanded={shown!=='closed'} aria-label={shown==='closed'?'Paneli aç':shown==='small'?'Paneli büyüt':'Paneli küçült, modeli büyüt'} onPointerDown={down} onPointerMove={move} onPointerUp={release} onPointerCancel={e=>release(e,true)} onContextMenu={e=>e.preventDefault()} onKeyDown={arrows} onClick={()=>{if(swiped.current){swiped.current=false;return;}const size=now();onChange(size==='closed'||size==='half'?'small':'half');}}><i aria-hidden="true"/></button>;
}

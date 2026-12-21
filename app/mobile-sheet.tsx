import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {PANEL_LAYOUT_EVENT} from './panel-widths';

/* Phone sheet: small keeps the model large, half shares the screen, big is for reading. */
export type SheetSize='small'|'half'|'big';
const ORDER:SheetSize[]=['small','half','big'];
/** Questions have to stay readable, so those screens start at half. */
export const restingSize=(panel:string|null):SheetSize=>panel==='quiz'||panel==='cases'?'half':'small';
export const stepSize=(size:SheetSize,up:boolean):SheetSize=>ORDER[Math.max(0,Math.min(2,ORDER.indexOf(size)+(up?1:-1)))];

export function useMobileSheet(panel:string|null,card:boolean,itemId?:string){
 const [size,setSize]=useState<SheetSize>(()=>restingSize(panel));
 const list=useRef<Record<string,SheetSize>>({}),mounted=useRef(false),key=panel??'';
 useEffect(()=>{
  // A card opens small so the structure is seen; closing it gives each list its own size back.
  setSize(card?'small':list.current[key]??restingSize(panel));
 },[panel,key,card,itemId]);
 useEffect(()=>{
  if(!mounted.current){mounted.current=true;return;}
  window.dispatchEvent(new Event(PANEL_LAYOUT_EVENT));
 },[size]);
 const change=(next:SheetSize)=>{if(!card)list.current[key]=next==='big'?'half':next;setSize(next);};
 return [size,change] as const;
}

export function MobileSheetGrip({size,onChange}:{size:SheetSize;onChange:(size:SheetSize)=>void}){
 const start=useRef<number|null>(null),swiped=useRef(false);
 const down=(e:PointerEvent<HTMLButtonElement>)=>{start.current=e.clientY;swiped.current=false;e.currentTarget.setPointerCapture(e.pointerId);};
 const up=(e:PointerEvent<HTMLButtonElement>)=>{
  const moved=start.current===null?0:e.clientY-start.current;start.current=null;
  if(Math.abs(moved)<20)return;
  swiped.current=true;onChange(stepSize(size,moved<0));
 };
 return <button type="button" className="mobile-sheet-grip" aria-expanded={size!=='small'} aria-label={size==='small'?'Paneli büyüt':'Paneli küçült, modeli büyüt'} onPointerDown={down} onPointerUp={up} onPointerCancel={()=>{start.current=null;}} onClick={()=>{if(swiped.current){swiped.current=false;return;}onChange(size==='half'?'small':'half');}}><i aria-hidden="true"/></button>;
}

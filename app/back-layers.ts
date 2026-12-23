import {useEffect,useRef} from 'react';
// Windows and menus that lie over a page, in the order they were opened. WorkspaceHistory gives each one its own step, so
// the back button of the browser or phone closes the top one before it leaves the page.
// closing: back has asked it to close, the screen has not followed yet.
export type BackLayer={close:()=>void;closing?:boolean};
export const backLayers:BackLayer[]=[];
export const openLayers=()=>backLayers.filter(layer=>!layer.closing);
const listeners=new Set<()=>void>();let waiting=false;
function changed(){
 // One window may close while another opens in the same update; look at the result only.
 if(waiting)return;waiting=true;queueMicrotask(()=>{waiting=false;listeners.forEach(listener=>listener());});
}
export function watchBackLayers(listener:()=>void){listeners.add(listener);changed();return()=>{listeners.delete(listener);};}
export function useBackLayer(open:boolean,close:()=>void){
 const latest=useRef(close);useEffect(()=>{latest.current=close;});
 useEffect(()=>{
  if(!open)return;const layer:BackLayer={close:()=>latest.current()};backLayers.push(layer);changed();
  return()=>{backLayers.splice(backLayers.indexOf(layer),1);changed();};
 },[open]);
}

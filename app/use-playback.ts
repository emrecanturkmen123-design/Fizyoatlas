import {useEffect,useRef} from 'react';
/** Advances a playing motion on every screen refresh. `rate` is progress points per second, so the
 *  length of a playback does not depend on how fast the device can draw. A hidden tab pauses. */
export function usePlayback(active:boolean,rate:number,onAdvance:(delta:number)=>void){
 const advance=useRef(onAdvance);advance.current=onAdvance;
 useEffect(()=>{
  if(!active)return;
  let frame=0,last=0;
  const tick=(now:number)=>{
   if(last&&!document.hidden)advance.current(playbackDelta(now-last,rate));
   last=now;frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);
  return()=>cancelAnimationFrame(frame);
 },[active,rate]);
}
/** Slow frames catch up; only a long pause (another tab, a sleeping device) is cut short. */
export function playbackDelta(milliseconds:number,rate:number){return Math.min(Math.max(milliseconds,0),250)/1000*rate;}

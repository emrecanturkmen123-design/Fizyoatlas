import {Component,createElement,lazy,type ComponentProps,type ComponentType,type ReactNode} from 'react';

// After a release an open tab still asks for the previous build's hashed files.
// Reload once to pick up the new build; if that cannot help, show a message instead of a blank page.
const KEY='atlas-chunk-reload';
// The hashed file name changes with every build, so each build may trigger one reload at most.
const BUILD=import.meta.url;

type Reason='unsaved'|'unreachable'|'repeated';
export class ChunkLoadError extends Error{
 reason:Reason;
 constructor(reason:Reason,cause:unknown){super('Page part could not be loaded: '+reason,{cause});this.reason=reason;}
}

// Hooks holding unsaved edits already cancel `beforeunload`; ask them without leaving the page.
function hasUnsavedWork(){return !window.dispatchEvent(new Event('beforeunload',{cancelable:true}));}

// False when this build was already refreshed once, or when the guard cannot be stored.
function claimReload(){
 try{
  const saved:unknown=JSON.parse(sessionStorage.getItem(KEY)??'[]'),builds=Array.isArray(saved)?saved:[];
  if(builds.includes(BUILD))return false;
  sessionStorage.setItem(KEY,JSON.stringify([...builds,BUILD].slice(-20)));
  return true;
 }catch{return false;}
}

async function siteReachable(){
 try{return (await fetch('/',{method:'HEAD',cache:'no-store',signal:AbortSignal.timeout(8000)})).ok;}catch{return false;}
}

async function recover():Promise<Reason|'reloading'>{
 // Reloading offline would replace a working atlas with the browser's error page.
 if(!await siteReachable())return 'unreachable';
 // Let a save that is already on its way finish first.
 for(let i=0;hasUnsavedWork();i++){
  if(i===12)return 'unsaved';
  await new Promise(resolve=>setTimeout(resolve,250));
 }
 if(!claimReload())return 'repeated';
 location.reload();
 return 'reloading';
}

let recovery:Promise<Reason|'reloading'>|undefined;
export async function loadChunk<T>(load:()=>Promise<T>):Promise<T>{
 try{return await load();}catch(cause){
  // Parts that fail together share one decision.
  recovery??=recover();
  const result=await recovery;
  // Keep the loading text on screen until the browser leaves the page.
  if(result==='reloading')return new Promise<T>(()=>{});
  recovery=undefined;
  console.error(cause);
  throw new ChunkLoadError(result,cause);
 }
}

const MESSAGES:Record<Reason,string>={
 unsaved:'Kaydedilmemiş çalışman olduğu için sayfa kendiliğinden yenilenmedi. Önce kaydını tamamla, sonra sayfayı yenile.',
 unreachable:'Siteye ulaşılamadı. İnternet bağlantını kontrol et, sonra sayfayı yenile.',
 repeated:'Site güncellenmiş olabilir. Sayfayı yenile; sorun sürerse biraz sonra yeniden dene.',
};

class ChunkBoundary extends Component<{children:ReactNode},{error:unknown}>{
 state:{error:unknown}={error:null};
 static getDerivedStateFromError(error:unknown){return {error};}
 render(){
  const {error}=this.state;
  if(!error)return this.props.children;
  if(!(error instanceof ChunkLoadError))throw error;
  return <div className="loading error glass chunk-error" role="alert"><strong>Bu bölüm yüklenemedi</strong><p>{MESSAGES[error.reason]}</p><button type="button" onClick={()=>location.reload()}>Sayfayı yenile</button></div>;
 }
}

// Drop-in for React.lazy. The boundary sits around each part, so the rest of the page and its drafts stay mounted.
export function lazyPart<T extends ComponentType<any>>(load:()=>Promise<{default:T}>){
 const Part=lazy(()=>loadChunk(load)) as ComponentType<ComponentProps<T>>;
 return function LazyPart(props:ComponentProps<T>){return <ChunkBoundary>{createElement(Part,props)}</ChunkBoundary>;};
}

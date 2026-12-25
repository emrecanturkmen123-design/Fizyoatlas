import {useSyncExternalStore} from 'react';
// Giriş yokken /api/* GET istekleri 401 döner ve tarayıcı bunu konsola kırmızı hata olarak yazar.
// Önce hafif /api/session ucundan (her zaman 200) oturumu öğrenir; misafirse isteği hiç atmaz,
// çağıranın zaten beklediği 401 yanıtını yerelde üretir. Girişli kullanıcıda istek aynen gider.
let probe:{at:number;guest:Promise<boolean>}|null=null;
const TTL=10_000;
/** Sunucuda hangi giriş hazır? Google anahtarları tanımlı değilse sunucu bunu hiç bildirmez ve giriş bağlantıları gizli kalır. */
export type LoginProvider='google'|'access';
let login:LoginProvider|undefined;
const listeners=new Set<()=>void>(),currentLogin=()=>login;
function setLogin(value:unknown){const next=value==='google'||value==='access'?value:undefined;if(next===login)return;login=next;listeners.forEach(f=>f());}
export const useLogin=()=>useSyncExternalStore(f=>{listeners.add(f);return()=>{listeners.delete(f);};},currentLogin,currentLogin);
function isGuest(){
 const now=Date.now();
 if(probe&&now-probe.at<TTL)return probe.guest;
 const guest=fetch('/api/session',{cache:'no-store',signal:AbortSignal.timeout(3000)}).then(async r=>{if(!r.ok)return false;const session=await r.json() as {authenticated?:boolean;login?:unknown};setLogin(session.login);return session.authenticated===false;}).catch(()=>false);
 const entry={at:now,guest};probe=entry;
 void guest.then(g=>{if(!g&&probe===entry)probe=null;});
 return guest;
}
export async function apiGet(url:string,init?:RequestInit):Promise<Response>{
 if(await isGuest())return new Response('{"authenticated":false}',{status:401,headers:{'Content-Type':'application/json'}});
 return fetch(url,init);
}

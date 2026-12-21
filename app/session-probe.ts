// Giriş yokken /api/* GET istekleri 401 döner ve tarayıcı bunu konsola kırmızı hata olarak yazar.
// Önce hafif /api/session ucundan (her zaman 200) oturumu öğrenir; misafirse isteği hiç atmaz,
// çağıranın zaten beklediği 401 yanıtını yerelde üretir. Girişli kullanıcıda istek aynen gider.
let probe:{at:number;guest:Promise<boolean>}|null=null;
const TTL=10_000;
function isGuest(){
 const now=Date.now();
 if(probe&&now-probe.at<TTL)return probe.guest;
 const guest=fetch('/api/session',{cache:'no-store',signal:AbortSignal.timeout(3000)}).then(async r=>r.ok?(await r.json() as {authenticated?:boolean}).authenticated===false:false).catch(()=>false);
 const entry={at:now,guest};probe=entry;
 void guest.then(g=>{if(!g&&probe===entry)probe=null;});
 return guest;
}
export async function apiGet(url:string,init?:RequestInit):Promise<Response>{
 if(await isGuest())return new Response('{"authenticated":false}',{status:401,headers:{'Content-Type':'application/json'}});
 return fetch(url,init);
}

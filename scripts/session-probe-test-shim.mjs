// Eski kontroller, /api/* isteklerini sahte bir fetch ile karşılar. Oturum yoklaması (/api/session)
// bu sahtelere karışmasın diye "belirsiz" yanıtlanır; sayfa o durumda veri isteğini normal atar.
let impl=globalThis.fetch;
Object.defineProperty(globalThis,'fetch',{configurable:true,get:()=>(url,init)=>String(url)==='/api/session'?Promise.resolve(Response.json({authenticated:null})):impl(url,init),set:value=>{impl=value;}});

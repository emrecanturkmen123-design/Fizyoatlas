/** Plain HTML shell shared by the generated study pages, the privacy page and the worker's 404/500 pages. */
export const escapeHtml=(s:unknown)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const STYLE='body{margin:0;background:#f2f3f3;color:#283b43;font:17px/1.65 system-ui,sans-serif}header{background:#fff;color:#283b43;border-bottom:1px solid #dce3e6;padding:20px max(24px,calc((100vw - 800px)/2))}header a{color:inherit;text-decoration:none;font-weight:650}main{max-width:800px;margin:48px auto;padding:0 24px 64px}h1{font-size:clamp(28px,4vw,44px);line-height:1.2;letter-spacing:-.03em}h2{font-size:23px;margin-top:36px}p{max-width:70ch}a{color:#164e5d;text-underline-offset:4px}a:focus-visible{outline:3px solid #b85716;outline-offset:4px}dl>div{padding:16px 0;border-bottom:1px solid #dce3e6}dt{font-weight:650}dd{margin:6px 0 0}.action{display:inline-block;margin:20px 8px 0 0;background:#164e5d;color:#fff;padding:12px 18px;text-decoration:none;border-radius:7px}.scope{color:#52646c;font-size:15px}ul{padding-left:22px}li{padding:6px 0}footer{border-top:1px solid #dce3e6;margin-top:36px;padding-top:20px;font-size:14px}@media print{header,.action{display:none}body{background:#fff}main{margin:0;max-width:none}a{color:inherit}a[href^="https"]::after{content:" (" attr(href) ")";font-size:10px;overflow-wrap:anywhere}}';
/** `head` and `content` are trusted HTML; callers escape their own values. */
export function sitePage({title,head='',content}:{title:string;head?:string;content:string}){
 return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)} · Fizyo Atlas</title>${head}<style>${STYLE}</style></head><body><header><a href="/">Fizyo Atlas</a> · <a href="/ogren/">Bilgi sayfaları</a></header><main>${content}<footer>Fizyoterapi öğrenimi için hazırlanmıştır. Hasta anatomisi veya klinik karar aracı değildir. <a href="/ATTRIBUTION.md">Model kaynakları ve lisanslar</a> · <a href="/gizlilik/">Gizlilik</a></footer></main></body></html>`;
}

const HEADERS={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"};
const NOINDEX='<meta name="robots" content="noindex">';
/** Never cacheable: `_headers` marks hashed folders immutable, also for names that do not exist. */
export function notFoundResponse(request:Request){
 const last=new URL(request.url).pathname.split('/').pop()??'',body=request.method!=='HEAD';
 // A missing script, model or picture gets a short text; a person who opens an address gets a page.
 if(/\.(?!html?$)[a-z0-9]+$/i.test(last)&&!request.headers.get('Accept')?.includes('text/html'))
  return new Response(body?'Dosya bulunamadı.':null,{status:404,headers:{...HEADERS,'Content-Type':'text/plain; charset=utf-8'}});
 return new Response(body?sitePage({title:'Sayfa bulunamadı',head:NOINDEX,content:'<p class="scope">Hata 404</p><h1>Sayfa bulunamadı</h1><p>Bu adreste bir sayfa yok. Adres yanlış yazılmış ya da sayfa taşınmış olabilir.</p><a class="action" href="/">Atlası aç</a><a class="action" href="/ogren/">Bilgi sayfaları</a>'}):null,{status:404,headers:HEADERS});
}
export function errorResponse(request:Request,status=500){
 return new Response(request.method!=='HEAD'?sitePage({title:'Bir sorun oluştu',head:NOINDEX,content:`<p class="scope">Hata ${status}</p><h1>Sayfa şu anda açılamıyor</h1><p>Sorun sende değil, sunucuda. Biraz sonra sayfayı yenile. Bu tarayıcıdaki çalışma kayıtların bu hatadan etkilenmez.</p><a class="action" href="/">Atlası aç</a>`}):null,{status,headers:HEADERS});
}

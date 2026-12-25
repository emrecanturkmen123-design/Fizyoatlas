import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';
import worker from '../server/worker.ts';import {privacyContent,PRIVACY_CONTACT,PRIVACY_CONTROLLER} from '../server/privacy-page.ts';import {ISSUES_URL} from '../app/report-link.tsx';import {GOOGLE,SESSION_SECONDS,FLOW_SECONDS} from '../server/google-auth.ts';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
// Like Cloudflare: a miss is a 404 that still carries the folder's `_headers` rule.
const long='public, max-age=31536000, immutable',files={'/':'<html>atlas','/assets/index-abc.js':'js'};
const ASSETS={async fetch(r){const p=new URL(r.url).pathname;return new Response(files[p]??'miss',{status:p in files?200:404,headers:p.startsWith('/assets/')?{'Cache-Control':long}:{}});}};
const get=(path,init={},env={ASSETS})=>worker.fetch(new Request('https://atlas.test'+path,init),env);
for(const path of ['/','/assets/index-abc.js']){const r=await get(path);assert.equal(r.status,200);assert.equal(await r.text(),files[path]);}
assert.equal((await get('/assets/index-abc.js')).headers.get('Cache-Control'),long);
for(const path of ['/assets/index-old.js','/models/atlas-1.bin','/models/packed/x-1.bin.gz','/learn/yok.webp']){const r=await get(path);assert.equal(r.status,404,path);assert.equal(r.headers.get('Cache-Control'),'no-store',path);assert.match(r.headers.get('Content-Type'),/^text\/plain/);assert.equal(await r.text(),'Dosya bulunamadı.');}
for(const [path,headers] of [['/olmayan-sayfa',{}],['/kas/yok/',{}],['/eski.html',{}],['/assets/index-old.js',{Accept:'text/html,*/*'}]]){const r=await get(path,{headers});assert.equal(r.status,404);assert.equal(r.headers.get('Cache-Control'),'no-store');const html=await r.text();assert(html.includes('<html lang="tr">')&&html.includes('<h1>Sayfa bulunamadı</h1>')&&html.includes('href="/"')&&html.includes('noindex'));}
const head=await get('/olmayan-sayfa',{method:'HEAD'});assert.equal(head.status,404);assert.equal(await head.text(),'');
// 500 and 503 pages; the API keeps answering JSON.
const log=console.error;console.error=()=>{};
const broken={get ASSETS(){return {fetch(){throw Error('boom');}};}};
for(const [env,status] of [[broken,500],[{ASSETS:{fetch:async()=>new Response('x',{status:502})}},502],[{},503]]){const r=await get('/',{},env);assert.equal(r.status,status);assert.equal(r.headers.get('Cache-Control'),'no-store');const html=await r.text();assert(html.includes('Sayfa şu anda açılamıyor')&&!html.includes('boom'));}
const api=await get('/api/session',{},{get AUTH_PROVIDER(){throw Error('boom');}});assert.equal(api.status,500);assert.match((await api.json()).error,/Sunucuda bir sorun/);console.error=log;
assert.equal((await get('/api/yok')).status,404);assert.match((await get('/api/yok')).headers.get('Content-Type'),/json/);
// Host settings that make the above true: misses must reach the worker.
const wrangler=read('wrangler.jsonc');assert(wrangler.includes('"not_found_handling": "none"'));assert(read('scripts/build-full.mjs').includes("not_found_handling:'none'"));
assert.match(read('public/_headers'),/^\/assets\/\*\n  Cache-Control: public, max-age=31536000, immutable$/m);
// Privacy text against the code it describes.
const shown=privacyContent();
assert(shown.includes('hesap gerekmez')&&shown.includes('Giriş düğmesini görmüyorsan hesapla giriş kapalıdır')&&shown.includes('“Hesap verilerin”'));assert(read('app/account-data.tsx').includes('<h3>Hesap verilerin</h3>'));
for(const text of [shown]){assert(text.includes('chatgpt.site')&&text.includes(ISSUES_URL)&&text.includes('Cloudflare')&&text.includes('Türkiye dışındaki'));assert(text.includes(PRIVACY_CONTROLLER)&&text.includes('mailto:'+PRIVACY_CONTACT));assert((text.match(/[\w.+-]+@[\w-]+\.\w+/g)??[]).every(found=>found==='fizyoatlas.iletisim@gmail.com'),'only the site contact address is published');}
assert(shown.includes('onda biri')&&wrangler.includes('"head_sampling_rate": 0.1'));assert(shown.includes('son 1000 deneme')&&read('app/use-learning.ts').includes('.slice(0,1000)'));assert(shown.includes('Soru kayıtlarını sıfırla')&&read('app/learning-reset.tsx').includes('>Soru kayıtlarını sıfırla<'));
const app=readdirSync(new URL('../app/',import.meta.url)).filter(f=>/\.tsx?$/.test(f)).map(f=>read('app/'+f)).join('\n')+read('web/index.html')+read('web/main.tsx');
// Only the sign-in writes cookies: two of them, as long-lived as the page says.
const google=read('server/google-auth.ts');assert(shown.includes(`en çok ${FLOW_SECONDS/60} dakika`)&&shown.includes(`en çok ${SESSION_SECONDS/86400} gün`)&&shown.includes('izleme ya da reklam çerezi yoktur'));assert.equal((google.match(/_COOKIE='/g)??[]).length,2);
for(const f of readdirSync(new URL('../server/',import.meta.url)).filter(f=>!['google-auth.ts','worker.ts'].includes(f)))assert(!/set-cookie/i.test(read('server/'+f)),f+' writes no cookie');
assert(google.includes("scope:'openid email'")&&!/payload\.(email|name|picture)/.test(google)&&shown.includes('E-posta adresin kaydedilmez'));assert(Object.values(GOOGLE).flat().every(v=>/^(https:\/\/)?[a-z0-9.]+\.(google|googleapis)\.com/.test(v)));
assert(!/document\.cookie|sendBeacon|googletagmanager|google-analytics|<script[^>]+src="https?:/.test(app),'no cookies, trackers or third-party scripts');assert(!/fetch\(\s*['"`]https?:/.test(app),'the app only calls its own server');
assert(!/email/i.test(read('db/schema.ts')),'no e-mail column');assert(read('server/auth.ts').includes('chatgpt.site')&&read('server/auth.ts').includes('href="/gizlilik/"'));
assert(read('app/about-content.tsx').includes('href="/gizlilik/"')&&read('server/site-page.ts').includes('href="/gizlilik/"')&&read('scripts/build-study-pages.mjs').includes("write('/gizlilik/'"));
console.log('PASS: real uncached 404 for files and pages, Turkish 404/500/503 pages, JSON API errors, host settings, privacy text matches code.');

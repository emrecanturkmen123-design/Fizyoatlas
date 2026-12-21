import assert from 'node:assert/strict';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const guestFetch=(session)=>{const calls=[];globalThis.fetch=async(url,init)=>{calls.push(String(url));if(String(url)==='/api/session')return Response.json({authenticated:session});return Response.json({authenticated:true,progress:[]});};return calls;};

// 5. Giriş yokken /api/* GET istekleri hiç atılmaz (konsolda 401 görünmez); girişliyken aynen gider.
{const probe=await import('../app/session-probe.ts?guest');
 let calls=guestFetch(false);
 const [a,b]=await Promise.all([probe.apiGet('/api/learning',{cache:'no-store'}),probe.apiGet('/api/cases',{cache:'no-store'})]);
 assert.equal(a.status,401);assert.equal(b.status,401);assert.deepEqual(await a.json(),{authenticated:false});
 assert.deepEqual(calls,['/api/session'],'misafirde yalnız oturum yoklaması atılır, tek kez');
 const account=await import('../app/session-probe.ts?account');
 calls=guestFetch(true);
 const c=await account.apiGet('/api/notebook',{cache:'no-store'});
 assert.equal(c.status,200);assert.deepEqual(calls,['/api/session','/api/notebook'],'girişlide istek aynen gider');
 const broken=await import('../app/session-probe.ts?broken');
 calls=[];globalThis.fetch=async url=>{calls.push(String(url));if(String(url)==='/api/session')throw Error('ağ');return Response.json({ok:1});};
 assert.equal((await broken.apiGet('/api/courses')).status,200,'yoklama başarısızsa istek yine atılır');}
for(const [file,url] of [['use-learning','/api/learning'],['use-notebook','/api/notebook'],['use-case-progress','/api/cases'],['use-course-overview','/api/courses'],['use-knee-course','/api/courses'],['use-regional-course','/api/courses'],['use-quiz-session','/api/quiz-sessions']]){
 const src=read('app/'+file+'.ts');
 assert(src.includes("from './session-probe'"),file+' oturum yoklamasını kullanır');
 assert(!new RegExp("fetch\\(['\"]"+url.replaceAll('/','\\/')+"['\"?][^)]*\\{\\s*cache:\\s*['\"]no-store").test(src.replace(/apiGet\(/g,'')),file+': GET doğrudan fetch ile atılmaz');
 assert(src.includes('401'),file+' 401 yanıtını (yerel misafir yanıtı da dahil) hâlâ karşılar');}
const worker=(await import('../server/worker.ts')).default;
{const r=await worker.fetch(new Request('https://x.test/api/session'),{});assert.equal(r.status,200);assert.deepEqual(await r.json(),{authenticated:false});
 const r2=await worker.fetch(new Request('https://x.test/api/session',{headers:{'oai-authenticated-user-id':'u1','oai-authenticated-user-email':'a@b.test'}}),{});assert.deepEqual(await r2.json(),{authenticated:true});
 assert.equal((await worker.fetch(new Request('https://x.test/api/learning'),{})).status,401,'veri uçları misafire 401 vermeye devam eder');}

// 6. Tanıtım yalnız ana sayfaya gelene gösterilir.
{const tour=read('app/first-visit-tour.tsx');
 assert(/isHomeHash\(window\.location\.hash\)&&!tourSeen\(\)\)\{markTourSeen\(\);onOpenChange\(true\)/.test(tour),'tanıtım yalnız ana sayfada açılır ve o zaman "görüldü" yazılır');
 const {isHomeHash}=await import('../app/first-visit-tour.tsx');
 for(const h of ['','#','#atlas'])assert(isHomeHash(h),h+' ana sayfadır');
 for(const h of ['#test?mod=exam','#olcum','#omuz?hareket=flexion&konum=60','#atlas?kas=x','#klinik-testler','#calismalarim'])assert(!isHomeHash(h),h+' derin bağlantıdır');
 assert(read('app/about-content.tsx').includes('onTour'),'ⓘ içindeki "Tanıtımı yeniden göster" yerinde');}

// 7. Çalışmalarım sayaçları: kart yanıtları soru denemesine katılmaz, ayrı satırda görünür.
{const panel=read('app/learning-panel.tsx');
 assert(/questionHistory=history\.filter\(h=>!isCardId\(h\.questionId\)\)/.test(panel)&&/cardHistory=history\.filter\(h=>isCardId\(h\.questionId\)\)/.test(panel));
 assert(/week=questionHistory\.filter/.test(panel)&&/cardWeek=cardHistory\.filter/.test(panel),'7 günlük sayaçlar ayrı');
 assert(panel.includes('son 7 günde soru denemesi')&&panel.includes('son 7 günde kart turu yanıtı'));
 assert(panel.includes('${questionHistory.length} soru denemesi')&&panel.includes('${cardHistory.length} kart yanıtı'),'geçmiş başlığı ikisini ayrı sayar');
 assert(panel.includes('history.slice(0,30)'),'geçmiş listesi kart yanıtlarını da göstermeye devam eder');}

// 8. Arama satırları ayırt edilebilir; sonuçlar ve sıra değişmez.
{const {buildSearchIndex,querySearch}=await import('../app/anatomy-search.ts');
 const {workspaceSearch,searchRowName,searchRowDetails}=await import('../app/workspace-search.ts');
 const index=buildSearchIndex(JSON.parse(fs.readFileSync('public/models/atlas.json')));
 let total=0;
 for(const q of ['biseps','triseps','deltoid','sol','sag','bag','tendon','gluteus','femoris','quadriceps','supraspinatus','fibular','median','ulnar','patella','menisk','omuz','diz','sinir','kas','test','vaka']){
  const results=workspaceSearch(q,querySearch(index,q)),details=searchRowDetails(results);
  assert.equal(details.size,results.length,q+': her sonuca bir ek bilgi');
  const rows=results.map(c=>searchRowName(c)+'|'+details.get(c));
  assert.equal(new Set(rows).size,rows.length,q+': satırlar birbirinden ayırt edilebilir');total+=rows.length;
  assert.deepEqual(results.map(c=>c.id),workspaceSearch(q,querySearch(index,q)).map(c=>c.id),q+': sıra kararlı');}
 assert(total>300);
 const bi=workspaceSearch('biseps',querySearch(index,'biseps')),d=searchRowDetails(bi);
 assert(bi.map(c=>searchRowName(c)+'|'+d.get(c)).some(r=>r.includes('uzun baş'))&&bi.some(c=>d.get(c)?.startsWith('Kas kartı')),'biseps: baş ve kart ayrımı görünür');
 const page=read('app/page.tsx');assert(page.includes('searchRowDetails(results)')&&page.includes('resultDetails.get(c)'),'sayfa ek bilgiyi gösterir');}
console.log('bugfix pass 2 ok');

import assert from 'node:assert/strict';import fs from 'node:fs';import React from 'react';import {create,act} from 'react-test-renderer';
import {buildSearchIndex} from '../app/anatomy-search.ts';import {searchWithCorrection,editDistance} from '../app/search-correction.ts';
import {pageTitle,HOME_TITLE} from '../app/page-title.ts';import {parseWorkspaceRoute} from '../app/workspace-route.ts';
import {MODEL_FINDINGS} from '../app/model-finding.ts';import {requiredChunks} from '../app/model-demand.ts';import {decodeModelResponse} from '../app/model-download.ts';
import AppErrorBoundary from '../app/app-error.tsx';import {licenseText} from './licenses.mjs';import {authResponse} from '../server/auth.ts';
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json')),index=buildSearchIndex(atlas),names=q=>searchWithCorrection(index,q).results.map(r=>r.name).join('|');
// Joined words, everyday forms and spelling variants find the same content without a "did you mean".
for(const [q,name] of [['öncapraz','çapraz'],['dizkapağı','patella'],['ayakbileği','Ayak'],['omzu','Neer'],['goniyometri','Gonyometri'],['medyan sinir','medianus'],['kuadriceps','uadriceps'],['sternokleidomastoideus','sternocleido']]){assert(names(q).toLowerCase().includes(name.toLowerCase()),q);assert.equal(searchWithCorrection(index,q).corrected,undefined,q);}
// Golfer's elbow leads to the two muscles whose cards give the medial epicondyle as origin.
for(const q of ['golfçü dirseği','golfcu dirsegi','medial epikondilit'])for(const name of ['pronator teres','flexor carpi radialis'])assert(names(q).toLowerCase().includes(name),q+' '+name);
// Typing errors name the word that was used instead.
for(const [q,word] of [['trapeziuz','trapezius'],['deltiod','deltoid'],['bicpes','biceps'],['latisimus','latissimus'],['hamstiring','hamstring'],['glutes','gluteus']]){const r=searchWithCorrection(index,q);assert(r.results.length,q);assert.equal(r.corrected,word);}
// Words without content stay empty instead of showing something unrelated; working searches are not touched.
assert.equal(searchWithCorrection(index,'solunum').results.length,2,'the breathing topic and the diaphragm card');for(const name of ['Solunum','Diaphragma'])assert(names('solunum').includes(name),name);
for(const q of ['postür','lordoz'])assert.equal(searchWithCorrection(index,q).results[0]?.name,'Postür',q);
assert.equal(searchWithCorrection(index,'berg').results[0]?.name,'Berg denge ölçeği');
for(const q of ['merhaba','bilinmeyenxyz',''])assert.equal(searchWithCorrection(index,q).results.length,0,q);
assert.equal(searchWithCorrection(index,'öçb').corrected,undefined);assert.equal(editDistance('bicpes','biceps',2),1);assert.equal(editDistance('abc','abcdef',2),3);
// Titles name the open card; a question never gives its answer away.
const title=hash=>pageTitle(parseWorkspaceRoute(hash));
assert.equal(title(''),HOME_TITLE);assert(fs.readFileSync('web/index.html','utf8').includes('<title>'+HOME_TITLE+'</title>'));
for(const [hash,text] of [['#atlas?kas=biceps brachii','M. biceps brachii'],['#dermatom?kok=L5','L5 kök düzeyi'],['#klinik-testler','Klinik testler'],['#ogren','Öğren'],['#test','Test'],['#test?bul=calcaneal tendon','Test'],['#sinama','Kendini sına'],['#bilgi-kartlari','Bilgi kartları'],['#ezber-kartlari','Bilgi kartları']])assert.equal(title(hash),text+' · Fizyo Atlas');
// Prompts keep abbreviations and dotted Latin capitals.
const prompts=MODEL_FINDINGS.map(q=>q.prompt).join('\n');assert(prompts.includes('ön çapraz bağ · ÖÇB yapısını')&&prompts.includes('infraspinatus tendonu'));assert(!/öçb|ınfra/.test(prompts));
// The skeleton downloads first; the set of files is bones and muscles, plus the one with the linea alba.
const ids=requiredChunks(atlas,{visible:['skeletal','muscular'],selected:[],explode:0,isolate:false,rotate:false,reset:0,view:'front'}),bone=new Set(atlas.parts.filter(p=>p.system==='skeletal').map(p=>p.chunk));
assert.equal(ids.findIndex(i=>!bone.has(i)),bone.size);assert.deepEqual([...ids].sort(),[...new Set(atlas.parts.filter(p=>['skeletal','muscular'].includes(p.system)||p.name==='Linea alba').map(p=>p.chunk))].sort());
// Browsers without DecompressionStream read the packed files too: the raw ones are not published.
const chunk=atlas.chunks.reduce((a,b)=>a.gzipBytes<b.gzipBytes?a:b),native=globalThis.DecompressionStream;globalThis.DecompressionStream=undefined;
try{assert.equal((await decodeModelResponse(new Response(fs.readFileSync('public'+chunk.gzip)),chunk.bytes,true)).byteLength,chunk.bytes);}finally{globalThis.DecompressionStream=native;}
// An interface error shows a message with a way out.
const error=console.error;console.error=()=>{};let root;function Broken(){throw Error('render');}
await act(async()=>{root=create(React.createElement(AppErrorBoundary,null,React.createElement(Broken)));});console.error=error;
assert.equal(root.root.findByProps({role:'alert'}).type,'main');assert.deepEqual(root.root.findAllByType('button').map(b=>b.children[0]),['Sayfayı yenile','Ana sayfayı aç']);
// Sharing tags, icons and the page without JavaScript.
const html=fs.readFileSync('web/index.html','utf8');for(const tag of ['rel="canonical"','property="og:image"','name="twitter:card"','apple-touch-icon','<noscript>'])assert(html.includes(tag),tag);
for(const file of ['og.png','favicon.ico','apple-touch-icon.png'])assert(fs.existsSync('public/'+file),file);
assert(/^react 19/m.test(licenseText([process.cwd()+'/node_modules/react/index.js']))&&/SIL Open Font/i.test(licenseText([])));
// A failed sign-in gives a readable page with a way back.
const denied=await authResponse(new Request('https://atlas.test/auth/login'),{AUTH_PROVIDER:'cloudflare',ACCESS_TEAM_DOMAIN:'https://x.cloudflareaccess.com',ACCESS_AUD:'a'}),page=await denied.text();assert.equal(denied.status,401);assert(page.startsWith('<!doctype html>')&&page.includes('Atlasa dön'));
console.log('PASS: search corrections, page titles, prompts, download order, unzip fallback, error screen, sharing tags, licences and sign-in error page.');

import assert from 'node:assert/strict';
import fs from 'node:fs';
import React,{Suspense} from 'react';
import {act,create} from 'react-test-renderer';
import {lazyPart,loadChunk,ChunkLoadError} from '../app/chunk-recovery.tsx';
import {useNotebookDrafts} from '../app/use-notebook-drafts.ts';

globalThis.IS_REACT_ACT_ENVIRONMENT=true;
function storage(){const data=new Map();return {fail:false,getItem:k=>data.get(k)??null,setItem(k,v){if(this.fail)throw Error('quota');data.set(k,v);},removeItem:k=>data.delete(k),clear:()=>data.clear()};}
globalThis.window=new EventTarget();globalThis.localStorage=storage();globalThis.sessionStorage=storage();
let reloads=0,online=true;globalThis.location={reload:()=>reloads++};
globalThis.fetch=async()=>{if(!online)throw TypeError('offline');return new Response(null,{status:200});};
// React and the loader both log the original failure; keep the report readable.
console.error=()=>{};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const stale=()=>Promise.reject(new TypeError('Failed to fetch dynamically imported module'));
const reason=async()=>{try{await loadChunk(stale);}catch(e){assert(e instanceof ChunkLoadError);return e.reason;}};
const text=n=>n==null?'':typeof n==='string'?n:Array.isArray(n)?n.map(text).join(' '):text(n.children);

// Offline: the working page stays, no reload, and the single attempt is not used up.
online=false;assert.equal(await reason(),'unreachable');assert.equal(reloads,0);online=true;

// Without a stored guard a reload could loop, so none happens.
sessionStorage.fail=true;assert.equal(await reason(),'repeated');assert.equal(reloads,0);sessionStorage.fail=false;

// Unsaved work blocks the reload; the page around the failed part keeps its state.
let drafts;const Broken=lazyPart(stale);
function Page(){drafts=useNotebookDrafts([]);return React.createElement('main',null,'Atlas',React.createElement(Suspense,{fallback:'Yükleniyor'},React.createElement(Broken)));}
localStorage.fail=true;let root;
await act(async()=>{root=create(React.createElement(Page));});
await act(async()=>drafts.setDraft({id:'note-1',title:'A',note:'Kaydedilmeyen not',collection:'',hash:'#omuz',updatedAt:0,archived:false}));assert(drafts.error);
assert.match(text(root.toJSON()),/Yükleniyor/);
await act(()=>wait(3400));
assert.equal(reloads,0,'a failed draft write blocks the automatic reload');
assert.match(text(root.toJSON()),/Atlas.*Bu bölüm yüklenemedi.*Kaydedilmemiş çalışman.*Sayfayı yenile/);
assert.equal(drafts.draft.note,'Kaydedilmeyen not','the draft survives the failed part');
localStorage.fail=false;await act(async()=>drafts.retry());assert(!drafts.error);
root.root.findByType('button').props.onClick();assert.equal(reloads,1,'the button reloads');reloads=0;await act(async()=>root.unmount());

// A save already on its way delays the reload instead of blocking it.
let saving=true;const warn=e=>{if(saving)e.preventDefault();};window.addEventListener('beforeunload',warn);setTimeout(()=>{saving=false;},300);
// Two parts fail together: one reload, and the loading text stays until the page leaves.
const A=lazyPart(stale),B=lazyPart(stale);
await act(async()=>{root=create(React.createElement(Suspense,{fallback:'Yükleniyor'},React.createElement(A),React.createElement(B)));});
assert.equal(reloads,0);await act(()=>wait(700));assert.equal(reloads,1);assert.equal(text(root.toJSON()),'Yükleniyor');
await act(async()=>root.unmount());window.removeEventListener('beforeunload',warn);

// A reloaded page is a fresh module with the same tab storage. Its URL stands for the build.
const builds=()=>JSON.parse(sessionStorage.getItem('atlas-chunk-reload'));assert.equal(builds().length,1);
let fresh=await import('../app/chunk-recovery.tsx?build=2.tsx');
void fresh.loadChunk(stale);await wait(50);assert.equal(reloads,2,'a newer build may refresh once more');assert.equal(builds().length,2);
// Same build again after the reload: message, no loop. (Another URL gives a fresh module; record it as already refreshed.)
fresh=await import('../app/chunk-recovery.tsx?build=3.tsx');sessionStorage.setItem('atlas-chunk-reload',JSON.stringify([...builds(),new URL('../app/chunk-recovery.tsx?build=3.tsx',import.meta.url).href]));
const C=fresh.lazyPart(stale);await act(async()=>{root=create(React.createElement(Suspense,{fallback:'Yükleniyor'},React.createElement(C)));});await act(()=>wait(50));
assert.equal(reloads,2,'no reload loop');assert.match(text(root.toJSON()),/Bu bölüm yüklenemedi.*Sayfayı yenile/);await act(async()=>root.unmount());

// Ordinary parts render, and their own errors are not mistaken for a missing file.
const Fine=lazyPart(async()=>({default:({name})=>'Merhaba '+name}));
await act(async()=>{root=create(React.createElement(Suspense,{fallback:'Yükleniyor'},React.createElement(Fine,{name:'omuz'})));});assert.equal(text(root.toJSON()),'Merhaba omuz');await act(async()=>root.unmount());
const Buggy=lazyPart(async()=>({default:()=>{throw Error('render hatası');}}));
await assert.rejects(async()=>{await act(async()=>{create(React.createElement(Suspense,{fallback:''},React.createElement(Buggy)));});},/render hatası/);

// Every page part goes through the recovery path.
for(const f of fs.readdirSync('app').filter(f=>f.endsWith('.tsx')&&f!=='chunk-recovery.tsx')){
 const source=fs.readFileSync('app/'+f,'utf8');
 assert(!/import\s*\{[^}]*\blazy\b[^}]*\}\s*from\s*['"]react['"]/.test(source),f+' must use lazyPart instead of React.lazy');
 assert(!/await import\(/.test(source),f+' must wrap dynamic imports in loadChunk');
}
console.log('PASS: a missing page part reloads once per build, waits for running saves, never reloads offline or over unsaved work, and otherwise shows a Turkish message with a reload button while the rest of the page and its drafts stay mounted.');

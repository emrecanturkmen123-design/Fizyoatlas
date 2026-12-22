import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
import React from 'react';
import {create,act} from 'react-test-renderer';
import {Button} from '../components/ui/button.tsx';
import {MUSCLES} from '../app/education-data.ts';
import {muscleLessons} from '../app/muscle-lessons.ts';
import {muscleRegion} from '../app/study-map.ts';
import {NERVES,nerveParts,targetParts} from '../app/innervation.ts';
import {FOOT_LATER} from '../app/neck-limb-muscle-data.ts';
import {parseWorkspaceRoute,workspaceHash} from '../app/workspace-route.ts';
import {parseRegionalCourse,regionalDraftKey} from '../app/regional-course-data.ts';
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json'));
// There is no trunk, neck or face movement lesson yet; those cards must not link to an unrelated one.
// The movement views have no toe motion, so the short foot muscles do not claim one.
const NO_MOVEMENT_VIEW=['lumbrical','plantar interosseous','dorsal interosseous','extensor digitorum brevis','extensor hallucis brevis','psoas minor','pubococcygeus','puborectalis','iliococcygeus','coccygeus','external anal sphincter',...FOOT_LATER.filter(k=>k!=='fibularis tertius'&&k!=='plantaris')];
for(const m of MUSCLES)assert.equal(muscleLessons(m.key).length>0,!['spine','face'].includes(muscleRegion(m.key))&&!NO_MOVEMENT_VIEW.includes(m.key),m.key+' has a learning path');
const source=JSON.parse(fs.readFileSync('public/models/pectoral-nerves-source.json'));
assert.equal(source.parts.length,4);assert(source.verifiedBoneEnvelopeRmsMm<5);
const data=fs.readFileSync('public'+atlas.chunks[atlas.parts.find(p=>p.id===source.parts[0].id).chunk].url);
assert.equal(crypto.createHash('sha256').update(data).digest('hex'),source.sha256);
for(const r of source.parts){
 const p=atlas.parts.find(p=>p.id===r.id);assert.equal(p.system,'nervous');assert(p.indexCount>0&&p.vertexCount>0);
 for(const [field,size,hash] of [['positions',p.vertexCount*12,'positionsSHA256'],['normals',p.vertexCount*6,'normalsSHA256'],['indices',p.indexCount*4,'indicesSHA256']])assert.equal(crypto.createHash('sha256').update(data.subarray(p[field],p[field]+size)).digest('hex'),r[hash]);
 for(let i=0;i<p.vertexCount*3;i++)assert(Number.isFinite(data.readFloatLE(p.positions+i*4)));
 for(let i=0;i<p.indexCount;i++)assert(data.readUInt32LE(p.indices+i*4)<p.vertexCount);
}
for(const id of ['lateral-pectoral','medial-pectoral'])for(const side of ['left','right'])assert.equal(nerveParts(atlas,NERVES.find(n=>n.id===id),side).length,1);
const old=JSON.parse(execFileSync('git',['show','HEAD:public/models/atlas.json'],{maxBuffer:30*1024*1024}));
// Levator scapulae was catalogued as bone, the septum and the upper cartilages of the nose as airway, and the source swapped the sides of flexor pollicis brevis; only these labels may differ.
// The right half of the external anal sphincter was catalogued as a superficial perineal muscle. The sets of small hand muscles became single muscles.
const labels={FJ1450:{name:'External anal sphincter',conceptId:'FMA21930'},FJ2556:{system:'skeletal'},FJ2557:{system:'skeletal'},FJ2558:{system:'skeletal'},FJ1532:{system:'muscular'},FJ1532M:{system:'muscular'},FJ1469:{name:'Right flexor pollicis brevis',conceptId:'FMA37388'},FJ1469M:{name:'Left flexor pollicis brevis',conceptId:'FMA37389'}};
const relabelled=old.parts.filter(p=>!/^FJ15(?:09|10|11)M?$/.test(p.id)).map(p=>({...p,...labels[p.id]}));
// Hand muscles lie on the side they are named after (right is negative x).
for(const p of atlas.parts)if(p.system==='muscular'&&/pollicis|interosse|lumbrical|digiti minimi/.test(p.name)){const x=p.bounds[0][0]+p.bounds[1][0];if(/\b(left|right)\b/i.test(p.name))assert.equal(/\bright\b/i.test(p.name),x<0,p.name+' is on its own side');}
assert.deepEqual(atlas.parts.slice(0,relabelled.length),relabelled,'all existing geometry descriptors unchanged');
// Only the download copy may change; validate-model-pack.mjs compares it with the source.
const sources=list=>list.map(({url,bytes})=>({url,bytes}));
assert.deepEqual(sources(atlas.chunks.slice(0,old.chunks.length)),sources(old.chunks),'all existing chunks unchanged');
for(const chunk of old.chunks)assert.deepEqual(fs.readFileSync('public'+chunk.url),execFileSync('git',['show','HEAD:public'+chunk.url],{maxBuffer:30*1024*1024}));
const tests=['serratus anterior','gluteus minimus','tibialis posterior','fibularis longus','fibularis brevis','flexor carpi radialis','flexor carpi ulnaris','extensor carpi radialis longus','extensor carpi radialis brevis'];
function browser(hash){
 const events=new EventTarget(),entries=[{hash,state:{other:'preserved'}}];let index=0,backs=0;
 const location={get hash(){return entries[index].hash;},set hash(h){entries.splice(index+1);entries.push({hash:h,state:null});index++;events.dispatchEvent(new Event('hashchange'));},get href(){return 'https://atlas.test/'+this.hash;}};
 const navigate=delta=>{if(index+delta<0||index+delta>=entries.length)return;index+=delta;events.dispatchEvent(new Event('popstate'));events.dispatchEvent(new Event('hashchange'));};
 const history={get state(){return entries[index].state;},replaceState(state,title,h){entries[index]={hash:h,state};},pushState(state,title,h){entries.splice(index+1);entries.push({hash:h,state});index++;},back(){backs++;navigate(-1);},forward(){navigate(1);}};
 return {location,history,addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events),dispatchEvent:events.dispatchEvent.bind(events),matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),get entries(){return entries;},get backs(){return backs;}};
}
registerHooks({load(url,context,next){if(url.endsWith('.css'))return {format:'module',shortCircuit:true,source:'export default {};'};if(url.endsWith('/app/scene.tsx'))return {format:'module',shortCircuit:true,source:'export default function Scene(props){globalThis.sceneProps=props;return null;}'};
 if(url.endsWith('/components/ui/sheet.tsx'))return {format:'module',shortCircuit:true,source:`import React from 'react';export function Sheet({open,children}){return open?children:null;}export const SheetContent=React.forwardRef(({children},ref)=>React.createElement('section',{ref},children));export const SheetTitle=React.forwardRef(({children},ref)=>React.createElement('h2',{ref},children));export function SheetDescription({children}){return React.createElement('p',{},children);}`};return next(url,context);}});
globalThis.document={activeElement:null,addEventListener(){},removeEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},getElementById(){return null;}};
globalThis.HTMLInputElement=class{};globalThis.HTMLTextAreaElement=class{};
globalThis.requestAnimationFrame=f=>setTimeout(f,0);globalThis.cancelAnimationFrame=clearTimeout;globalThis.ResizeObserver=class{observe(){}disconnect(){}};
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}};globalThis.localStorage=storage();globalThis.sessionStorage=storage();
globalThis.fetch=async url=>url.startsWith('/models/')?new Response(fs.readFileSync('public'+url)):new Response('{}',{status:401});

const {default:Home}=await import('../app/page.tsx');
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
let root,app;
const text=n=>typeof n==='string'?n:Array.isArray(n)?n.map(text).join(''):n?.props?text(n.props.children):n?.children?text(n.children):'';
const settle=async()=>{for(let i=0;i<5;i++)await act(async()=>{await new Promise(r=>setTimeout(r,20));});};
const buttons=()=>root.root.findAllByType(Button);
const sideSelect=()=>root.root.findAll(n=>n.type==='select'&&n.props['aria-label']==='Kas grubunun tarafı')[0];
const button=label=>buttons().find(b=>text(b).replace(/^\d+\.\s*/, '').startsWith(label));
const click=async label=>{assert(button(label),label);await act(async()=>button(label).props.onClick());await settle();};
const mount=async hash=>{app=browser(hash);globalThis.window=app;globalThis.location=app.location;globalThis.history=app.history;await act(async()=>{root=create(React.createElement(Home));});await settle();};
const scene=()=>globalThis.sceneProps.state;

for(const key of tests){
 const initial=workspaceHash({lesson:'study',muscle:key,side:'left'}),link=muscleLessons(key)[0];
 await mount(initial);await click('Hareketini incele');
 let route=parseWorkspaceRoute(app.location.hash);assert.equal(route.lesson,link.lesson);assert.equal(route.side,'left');
 if(link.lesson==='regional-course'){
  assert.equal(route.courseId,link.id);assert.equal(route.courseStep,'motion');assert.equal(route.courseMotion,link.stop);
  const saved=parseRegionalCourse(JSON.parse(localStorage.getItem(regionalDraftKey(link.id))));assert(saved);assert.equal(saved.motionStop,link.stop);assert.equal(saved.side,'left');assert.equal(saved.checks.length,3);
 }else assert.equal(route.motion,link.id);
 const deepLink=app.location.hash;
 await act(async()=>buttons().find(b=>b.props['aria-label']==='Önceki bölüme dön').props.onClick());await settle();assert.equal(parseWorkspaceRoute(app.location.hash).muscle,key);
 await act(async()=>app.history.forward());await settle();assert.equal(app.location.hash,deepLink);
 await act(async()=>root.unmount());await act(async()=>{root=create(React.createElement(Home));});await settle();assert.equal(app.location.hash,deepLink);await act(async()=>root.unmount());
}
await mount(workspaceHash({lesson:'study',tab:'nerves',nerve:'inferior-gluteal',side:'left'}));
assert.deepEqual(new Set(scene().selected),new Set(targetParts(atlas,NERVES.find(n=>n.id==='inferior-gluteal'),'left').map(p=>p.id)));
assert(scene().selected.length);assert(!scene().visible.includes('nervous'));
await act(async()=>root.unmount());
assert.equal(parseWorkspaceRoute('#bolge-dersi?kurs=hand-foundations&durak=999').courseMotion,undefined);
assert.equal(parseWorkspaceRoute('#bolge-dersi?kurs=hand-foundations&durak=-1').courseMotion,undefined);
console.log('PASS: all limb muscle cards have learning paths; nine actual Home links preserve side, stop, refresh/back/forward; four source nerves, array hashes and unchanged previous chunks; honest inferior gluteal muscle fallback. GPU and visual device rendering are not tested.');

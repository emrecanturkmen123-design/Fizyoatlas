import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import {create,act} from 'react-test-renderer';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {POSTURES,POSTURE_SOURCES} from '../app/posture-data.ts';
import {PostureFigure,postureBody} from '../app/posture-figure.tsx';
import PostureStudy from '../app/posture-study.tsx';
import {BREATH_PHASES,BREATHING_SOURCES,LUNG_CAPACITIES,LUNG_VOLUMES,litres,VOLUME_ORDER} from '../app/breathing-data.ts';
import {BreathingFigure,LungVolumeFigure} from '../app/breathing-figure.tsx';
import BreathingStudy from '../app/breathing-study.tsx';
import {workspaceSearch} from '../app/workspace-search.ts';
import {parseWorkspaceRoute,workspaceHash} from '../app/workspace-route.ts';
import {pageTitle} from '../app/page-title.ts';
import {spineMeasure} from '../app/spine-measures-data.ts';
import {muscleFor} from '../app/education-data.ts';
import {NERVES} from '../app/innervation.ts';
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const h=React.createElement;
// Every posture has its text and a separate drawing with all 24 vertebrae.
assert.deepEqual(POSTURES.map(x=>x.id),['reference','kyphosis-lordosis','flat-back','sway-back','forward-head']);
const pictures=POSTURES.map(x=>{for(const key of ['name','sees','curves','check'])assert(x[key].trim(),x.id+' '+key);
 const svg=render(h(PostureFigure,{id:x.id}));assert(!/NaN|undefined/.test(svg),x.id);assert.equal((svg.match(/<rect/g)??[]).length,24,x.id);
 for(const mark of x.marks)for(const word of mark.text.split(' '))assert(svg.includes(word),x.id+' '+word);return svg;});
assert.equal(new Set(pictures).size,5);
// The reference drawing agrees with the plumb-line text; the others differ in the described direction.
const PLUMB=150,b=Object.fromEntries(POSTURES.map(x=>[x.id,postureBody(x.id)])),ref=b.reference;
assert(Math.abs(ref.ear[0]-PLUMB)<4&&Math.abs(ref.shoulder[0]-PLUMB)<4,'ear and shoulder on the line');
assert(ref.hip[0]>PLUMB&&ref.knee[0]<PLUMB&&ref.ankle[0]<PLUMB,'line behind the hip, before the knee and ankle');
const bend=(id,region)=>{const s=b[id].spine.filter(p=>p.region===region);return s.at(-1).lean-s[0].lean;};
for(const [id,region,more] of [['kyphosis-lordosis','thoracic',true],['kyphosis-lordosis','lumbar',true],['flat-back','lumbar',false],['flat-back','thoracic',false],['sway-back','thoracic',true]])assert.equal(Math.abs(bend(id,region))>Math.abs(bend('reference',region)),more,id+' '+region);
assert(b['kyphosis-lordosis'].turn>0&&b['flat-back'].turn<0,'pelvic tilt');
assert(b['sway-back'].hip[0]-PLUMB>12&&b['sway-back'].shoulder[0]<b['sway-back'].hip[0]-8,'pelvis forwards, upper trunk behind it');
assert(b['forward-head'].ear[0]-b['forward-head'].shoulder[0]>8,'ear before the shoulder');
// Volumes add up as in the source table, and phases hold what the spirogram shows.
assert.deepEqual(VOLUME_ORDER.map(id=>LUNG_VOLUMES[id].litres),[1.2,1.2,.5,3.1]);
assert.deepEqual(Object.fromEntries(LUNG_CAPACITIES.map(c=>[c.short,litres(c.parts)])),{VC:4.8,IC:3.6,FRC:2.4,TLC:6});
assert.deepEqual(BREATH_PHASES.map(p=>[p.id,litres(p.holds)]),[['rest',2.4],['quiet',2.9],['deep',6],['forced',1.2]]);
for(const id of [...VOLUME_ORDER,...LUNG_CAPACITIES.map(c=>c.id)]){const svg=render(h(LungVolumeFigure,{selected:id}));assert(!/NaN|undefined/.test(svg),id);assert(svg.includes('>'+(LUNG_VOLUMES[id]?.short??LUNG_CAPACITIES.find(c=>c.id===id).short)+'<'),id);}
// Quiet breathing out uses no muscle; only contracting muscles are marked, in both views.
assert.deepEqual(BREATH_PHASES[0].active,[]);assert(!BREATH_PHASES[3].active.includes('diaphragm')&&BREATH_PHASES[1].active.includes('scalenes'));
const domes={};for(const view of ['front','side'])for(const p of BREATH_PHASES){const svg=render(h(BreathingFigure,{phase:p.id,view}));assert(!/NaN|undefined/.test(svg),p.id);assert.equal((svg.match(/breath-label/g)??[]).length,p.active.length,view+p.id);assert.equal(/is-active breath-dome/.test(svg),p.active.includes('diaphragm'));if(view==='front')domes[p.id]=Number(svg.match(/breath-dome" d="M\S+ \S+ C\S+ \S+ \S+ \S+ \S+ (\S+)/)[1]);}
assert(domes.forced<domes.rest&&domes.rest<domes.quiet&&domes.quiet<domes.deep,'the diaphragm goes down as air comes in');
// Sources, numbers and links.
for(const list of [POSTURE_SOURCES,BREATHING_SOURCES]){assert.equal(new Set(list.map(s=>s.url)).size,list.length);for(const s of list)assert(/^https:\/\//.test(s.url)&&s.label,s.url);}
const posture=fs.readFileSync('app/posture-study.tsx','utf8'),breathing=fs.readFileSync('app/breathing-study.tsx','utf8');
for(const text of ['%65','%66','0,16','41 derleme'])assert(posture.includes(text),text);for(const text of ['12–18','73 çalışma','4,2 litre','112'])assert(breathing.includes(text),text);
assert(spineMeasure('omurga-wall')&&spineMeasure('omurga-chest')&&muscleFor('diaphragm')&&NERVES.some(n=>n.id==='phrenic'));
// Address, title, search and the Öğren page.
for(const [lesson,hash,title,words] of [['posture','#postur','Postür',['postür','duruş','çekül','kifoz','lordoz']],['breathing','#solunum','Solunum',['solunum','nefes','vital kapasite','tidal hacim']]]){
 assert.equal(workspaceHash({lesson}),hash);assert.equal(parseWorkspaceRoute(hash).lesson,lesson);assert.equal(pageTitle({lesson}),title+' · Fizyo Atlas');
 for(const q of words)assert(workspaceSearch(q,[]).some(r=>r.route?.lesson===lesson),q);
 assert(fs.readFileSync('app/course-catalog.tsx','utf8').includes(`route={{lesson:'${lesson}'}}`),lesson);
}
// Controls change the text and the drawing together.
let root;await act(async()=>{root=create(h(PostureStudy));});
const button=name=>root.root.findAllByType('button').find(x=>x.children.includes(name)),json=()=>JSON.stringify(root.toJSON());
assert(button('Önceki duruş').props.disabled);await act(async()=>button('Sonraki duruş').props.onClick());assert(json().includes(POSTURES[1].sees));
await act(async()=>root.root.findByType('select').props.onChange({target:{value:'4'}}));assert(button('Sonraki duruş').props.disabled&&json().includes(POSTURES[4].curves));
await act(async()=>{root=create(h(BreathingStudy));});
await act(async()=>button('Derin nefes alma').props.onClick());assert(json().includes(BREATH_PHASES[2].muscles)&&button('Derin nefes alma').props['aria-pressed']);
await act(async()=>button('Yandan').props.onClick());assert(button('Yandan').props['aria-pressed']&&json().includes('yandan görünüm'));
await act(async()=>root.root.findByType('select').props.onChange({target:{value:'vc'}}));assert(json().includes('ERV 1,2 L + TV 0,5 L + IRV 3,1 L')&&json().includes('4,8 L'));
console.log('PASS: Posture and breathing topics match their sources, drawings, volumes, addresses, search and controls.');

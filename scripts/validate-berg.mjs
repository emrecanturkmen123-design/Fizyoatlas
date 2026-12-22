import assert from 'node:assert/strict';
import {existsSync,readdirSync,readFileSync} from 'node:fs';
import React from 'react';
import {create,act} from 'react-test-renderer';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {BERG_CHANGE,BERG_ITEMS,BERG_MAX,BERG_SOURCES,bergChange} from '../app/berg-data.ts';
import {BergFigure,hasBergFigure} from '../app/berg-figure.tsx';
import {markAt} from '../app/atlas-figure.tsx';
import {MeasureStudy} from '../app/measurement-study.tsx';
import {workspaceSearch} from '../app/workspace-search.ts';
import {parseWorkspaceRoute,workspaceHash} from '../app/workspace-route.ts';
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
// 14 items of 4 points, each with its own drawing inside the frame.
assert.equal(BERG_ITEMS.length,14);assert.equal(BERG_ITEMS.length*4,BERG_MAX);assert.equal(new Set(BERG_ITEMS.map(x=>x.id)).size,14);
const folder='public/measurements/egzersiz/',used=new Set();
const pictures=BERG_ITEMS.map(x=>{for(const key of ['name','task','full','note'])assert(x[key].trim(),x.id+' '+key);assert(hasBergFigure(x.id),x.id);
 const svg=render(React.createElement(BergFigure,{id:x.id}));assert(!/NaN|undefined/.test(svg),x.id);assert(!x.mark||svg.includes('>'+x.mark+'<'),x.id);
 assert(!/berg-(?:near|far|trunk|head)/.test(svg),x.id+' has a stick figure');
 const files=[...svg.matchAll(/href="\/measurements\/egzersiz\/([^"]+)"/g)].map(m=>m[1]);assert(files.includes(`berg-${x.id}.svg`),x.id);for(const file of files){used.add(file);assert(existsSync(folder+file),file);assert(!/NaN|undefined/.test(readFileSync(folder+file,'utf8')),file);}
 for(const [,d] of svg.matchAll(/class="(?:study-motion[^"]*|study-baseline|berg-ruler)" d="([^"]+)"/g))for(const [,a,b] of d.matchAll(/([-\d.]+) ([-\d.]+)/g))assert(+a>=0&&+a<=360&&+b>=0&&+b<=250,`${x.id}: ${a} ${b}`);
 return svg.replace(/aria-label="[^"]*"/,'').replace(/<text.*?<\/text>/g,'');});
assert.equal(new Set(pictures).size,14);
assert.deepEqual(readdirSync(folder).filter(f=>/^(berg|feet)-/.test(f)&&!used.has(f)),[],'unused pictures');
// The reach on the ruler is 25 cm at the scale of the body (128 units to the metre).
const [from]=markAt('berg-reach','start'),[to]=markAt('berg-reach','tip');assert(Math.abs((to-from)/128-.25)<.012,`reach ${(to-from)/128}`);
// Limits written on the drawing are the ones in the full-score text.
for(const x of BERG_ITEMS.filter(x=>x.mark&&x.id!=='transfer'))for(const n of x.mark.match(/\d+/g))assert(x.full.includes(n),x.id+' '+n);
// Only the full score is described; the graded steps stay in the official form.
assert(!/\b[0-3] puan/.test(JSON.stringify(BERG_ITEMS)));
// Change limits cover every score once.
let next=0;for(const band of BERG_CHANGE){assert.equal(band.from,next);next=band.to+1;}assert.equal(next,BERG_MAX+1);
for(const [a,b,points,real] of [[20,25,5,true],[24,28,5,false],[25,31,7,false],[34,41,7,true],[44,49,5,true],[45,48,4,false],[56,52,4,true]]){const r=bergChange(a,b);assert.deepEqual([r.points,r.real],[points,real],`${a} ${b}`);}
for(const [a,b] of [[57,40],[-1,3],[NaN,4],[40.5,44]])assert.equal(bergChange(a,b),undefined);
for(const s of BERG_SOURCES)assert(/^https:\/\//.test(s.url)&&s.label,s.url);assert.equal(new Set(BERG_SOURCES.map(s=>s.url)).size,BERG_SOURCES.length);
// Address, search and the other functional tests.
const route={lesson:'measures',compare:'berg'};assert.deepEqual(parseWorkspaceRoute(workspaceHash(route)),route);
for(const q of ['berg','BBS','denge ölçeği','düşme riski'])assert(workspaceSearch(q,[]).some(r=>r.route?.compare==='berg'),q);
const page=render(React.createElement(MeasureStudy,{variant:'berg'}));assert(page.includes('Berg denge ölçeği')&&page.includes('resmî formdan')&&!page.includes('Eksen')&&!page.includes('Kayıt alıştırması'));
for(const id of ['tug','sts'])assert(render(React.createElement(MeasureStudy,{variant:id})).includes('karsilastir=berg'),id);assert(!render(React.createElement(MeasureStudy,{variant:'mmt'})).includes('karsilastir=berg'));
// The list and the step buttons move through the same item.
let root;await act(async()=>{root=create(React.createElement(MeasureStudy,{variant:'berg'}));});
const select=()=>root.root.findByType('select'),button=name=>root.root.findAllByType('button').find(b=>b.children.includes(name));
assert(button('Önceki madde').props.disabled);await act(async()=>button('Sonraki madde').props.onClick());assert.equal(select().props.value,1);
await act(async()=>select().props.onChange({target:{value:'13'}}));assert(button('Sonraki madde').props.disabled&&!button('Önceki madde').props.disabled);
assert(JSON.stringify(root.toJSON()).includes(BERG_ITEMS[13].full));
console.log('PASS: Berg balance scale has 14 summarised and drawn items, sourced change limits, search, address and item controls.');

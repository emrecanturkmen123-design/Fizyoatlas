import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {GONIOMETRY,GONIOMETRY_SOURCES,goniometryVariant} from '../app/goniometry-data.ts';
import {calculation,compareWithReference,REFERENCE,REFERENCE_AGES,referenceRange,SPINE_MEASURES,spineMeasure,spineMeasureVariant} from '../app/spine-measures-data.ts';
import {hasMeasureDrawing,SpineMeasureDrawing} from '../app/spine-measure-drawing.tsx';
import {SCENES} from '../app/goniometer-scenes.ts';
import {MeasureStudy} from '../app/measurement-study.tsx';
import {muscleFor} from '../app/education-data.ts';
import {workspaceSearch} from '../app/workspace-search.ts';
import {parseWorkspaceRoute,workspaceHash} from '../app/workspace-route.ts';
assert.equal(new Set(SPINE_MEASURES.map(m=>m.id)).size,6);
for(const m of SPINE_MEASURES){
 for(const key of ['equipment','position','landmarks','steps','record','avoid'])assert(m[key]?.trim(),m.id+' '+key);
 assert(m.expected||m.reference,m.id+' needs a comparison');for(const s of m.sources)assert(GONIOMETRY_SOURCES[s],m.id+' '+s);
 const route={lesson:'measures',compare:spineMeasureVariant(m.id)};assert.deepEqual(parseWorkspaceRoute(workspaceHash(route)),route);assert.equal(spineMeasure(route.compare),m);
 const page=render(React.createElement(MeasureStudy,{variant:route.compare}));assert(page.includes(m.title)&&page.includes('Hesaplama alıştırması')&&page.includes('aria-current="page"')&&!page.includes('Sabit kol'),m.id);assert(page.includes('<option value="'+route.compare+'" selected="">'),m.id+' is not the selected option');
 assert(hasMeasureDrawing(m.id));const pictures=m.phases.map((phaseName,phase)=>render(React.createElement(SpineMeasureDrawing,{id:m.id,title:m.title,phase,phaseName})));
 assert.equal(new Set(pictures.map(p=>p.replace(/aria-label="[^"]*"/,''))).size,m.phases.length,m.id+' phases look the same');
 for(const svg of pictures){assert(!/NaN|undefined/.test(svg),m.id);for(const [,x,y] of svg.matchAll(/ c?x1?="([-\d.]+)" c?y1?="([-\d.]+)"/g))assert(x>=0&&x<=360&&y>=0&&y<=250,`${m.id}: ${x} ${y}`);}
 for(let i=0;i<300;i++){const q=calculation(m.id);assert(q.prompt&&q.how&&q.answer>0&&q.answer<60&&!/NaN|undefined/.test(q.prompt+q.how),m.id+' '+q.prompt);assert(Math.abs(q.answer*10-Math.round(q.answer*10))<1e-6);}
}
for(const key of Object.keys(REFERENCE)){assert.equal(REFERENCE[key].rows.length,REFERENCE_AGES.length);
 REFERENCE[key].rows.forEach((row,i)=>{assert.equal(row.length,7);row.forEach((v,j)=>{assert(!j||v>row[j-1],`${key} ${i}`);assert(!i||v<=REFERENCE[key].rows[i-1][j],`${key}: mobility must not rise with age`);});});}
assert.deepEqual(referenceRange('lateral-fingertip',45),{unit:'cm',label:'Lateral spinal fleksiyon',low:13.2,median:19.1,high:25});
assert.equal(compareWithReference('schober',65,2.8),'below');assert.equal(compareWithReference('schober',65,2.9),'within');assert.equal(compareWithReference('schober',25,7.5),'above');assert.equal(compareWithReference('schober',25,NaN),undefined);
// Every listed muscle must have a card that names the movement.
const words={flexion:/fleksiyon/i,extension:/ekstansiyon/i,lateral:/lateral fleksiyon/i,rotation:/rotasyon|döndür/i};
for(const m of GONIOMETRY.filter(m=>m.joint==='neck'||m.joint==='trunk')){const kind=m.id.split('-')[1];assert(m.muscles.length,m.id);for(const key of m.muscles)assert(words[kind].test(muscleFor(key).action),`${m.id}: ${key} card does not mention it`);
 const page=render(React.createElement(MeasureStudy,{variant:goniometryVariant(m.id)}));assert(page.includes('Hareketi yapan kaslar')&&page.includes('38 CFR 4.71a')&&page.includes('Gonyometre dışı ölçümler'),m.id);assert.equal(page.includes('Yaşa göre sağlıklı aralık'),m.id==='neck-rotation');}
for(const [query,compare] of [['schober','omurga-schober'],['boyun rotasyonu','rom-neck-rotation'],['inklinometre','omurga-inclinometer'],['gövde fleksiyonu','rom-trunk-flexion']])assert(workspaceSearch(query,[]).some(r=>r.route?.compare===compare),query);
// The numbers written on the pictures agree with each other, and the model under every picture is there.
const picture=(id,phase,clear=0)=>render(React.createElement(SpineMeasureDrawing,{id,title:id,phase,phaseName:'x',clear}));
const lengths=(id,phase)=>[...picture(id,phase).matchAll(/>(\d+,\d) cm</g)].map(m=>Number(m[1].replace(',','.')));
for(const [id,start] of [['schober',10],['schober-15',15]]){assert.deepEqual(lengths(id,0),[start]);const gain=lengths(id,1)[0]-start;assert(gain>2.9&&gain<8,`${id} flexion ${gain}`);}
const range=referenceRange('schober',25),gain=lengths('schober',1)[0]-10;assert(gain>=range.low&&gain<=range.high);assert(lengths('schober-15',2)[0]<15&&lengths('schober-15',2)[0]>11.5);
{const [tragus,occiput]=lengths('wall',0);assert.equal(occiput,0);assert(Math.abs(tragus-11.2)<=2.4,`tragus ${tragus}`);const far=lengths('wall',1);assert(far[0]>tragus&&far[1]>0&&far[0]>far[1]);}
{const drop=lengths('lateral-fingertip',0)[0]-lengths('lateral-fingertip',1)[0],r=referenceRange('lateral-fingertip',25);assert(drop>=r.low&&drop<=r.high,`fingertip ${drop}`);}
for(const phase of [1,2]){const text=picture('inclinometer',phase).replace(/<!-- -->/g,''),[,t12,s1,lumbar]=text.match(/Lomber hareket: (\d+)° − (\d+)° = (\d+)°/).map(Number);assert.equal(t12-s1,lumbar);assert(text.includes(`S1 ${s1}°`)&&text.includes(`T12 ${t12}°`));}
for(const m of SPINE_MEASURES)m.phases.forEach((_,phase)=>{assert(!picture(m.id,phase).includes('<image'),m.id+' loads the model too early');const model=picture(m.id,phase,1),[,scene]=model.match(/measurements\/([\w-]+)\.webp/);
 assert(existsSync(`public/measurements/${scene}.webp`),scene);assert.equal(model.split('<image').length-1,SCENES[scene].pieces.filter(p=>p[2]>0).length,`${m.id} ${phase}`);assert(!/NaN|undefined/.test(model));});
console.log('PASS: 8 spine movements and 6 tape, wall and inclinometer measurements have sourced steps, age ranges, drawings, muscle links and correct practice results.');

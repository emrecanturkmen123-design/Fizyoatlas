import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {GRADE_LABELS,gradingRound,mmtVariant,MMT_REGIONS,MMT_SOURCES,MUSCLE_TESTS,muscleTest,POSTURES,techniqueRound,testsForMuscle} from '../app/muscle-testing-data.ts';
import {hasTestDrawing,MuscleTestDrawing,testHasHands,testHasRoom} from '../app/muscle-test-drawing.tsx';
import {TEST_MARKS} from '../app/muscle-test-scenes.ts';
import {MeasureStudy} from '../app/measurement-study.tsx';
import {GONIOMETRY} from '../app/goniometry-data.ts';
import {MUSCLES} from '../app/education-data.ts';
import {workspaceSearch} from '../app/workspace-search.ts';
import {parseWorkspaceRoute,workspaceHash} from '../app/workspace-route.ts';
/** Tests whose text asks for no second hand, or needs both hands for the resistance. */
const NO_HOLD=new Set(['scapular-elevation','shoulder-horizontal-adduction','thumb-opposition','hip-sartorius','ankle-plantarflexion']);
const ids=new Set(MUSCLE_TESTS.map(t=>t.id)),cards=new Set(MUSCLES.map(m=>m.key));
assert.equal(ids.size,MUSCLE_TESTS.length);assert(MUSCLE_TESTS.length>=42);
for(const region of Object.keys(MMT_REGIONS))assert(MUSCLE_TESTS.some(t=>t.region===region),region);
for(const t of MUSCLE_TESTS){
 for(const key of ['position','action','stabilize','resist','weak','palpate','avoid'])assert(t[key]?.trim(),t.id+' '+key);
 assert(t.muscles.length||t.others,t.id);assert(t.postures.length&&new Set(t.postures).size===t.postures.length);
 for(const key of t.muscles)assert(cards.has(key),`${t.id}: no card for ${key}`);
 assert(t.sources.length);for(const s of t.sources)assert(MMT_SOURCES[s].url.startsWith('https://'),s);
 if(t.gonio)assert(GONIOMETRY.some(m=>m.id===t.gonio),t.id+' '+t.gonio);
 const route={lesson:'measures',compare:mmtVariant(t.id)};assert.deepEqual(parseWorkspaceRoute(workspaceHash(route)),route);assert.equal(muscleTest(route.compare),t);
 assert(hasTestDrawing(t.id),t.id);
 const svg=render(React.createElement(MuscleTestDrawing,{id:t.id,title:t.title}));assert(!/NaN|undefined/.test(svg),t.id);assert(svg.includes('study-force"'),t.id+' has no resistance arrow');
 const marks=TEST_MARKS[t.id],hands=testHasHands(t.id),[patient,examiner,bones]=['-kisi.webp','-el.webp','.webp'].map(end=>`measurements/kas/${t.id}${end}`),model=render(React.createElement(MuscleTestDrawing,{id:t.id,title:t.title,clear:1}));
 for(const file of hands?[patient,examiner,bones]:[patient,bones])assert(existsSync('public/'+file),file);
 const room=`measurements/kas/${t.id}-oda.webp`;assert.equal(svg.includes(room),testHasRoom(t.id),t.id+' room');assert.equal(existsSync('public/'+room),testHasRoom(t.id),room);
 assert(svg.includes(patient)&&!svg.includes(bones),t.id+' shows the model before it is asked for');assert(!model.includes(patient)&&model.includes(bones),t.id+' model view');for(const view of [svg,model])assert.equal(view.includes(examiner),hands,t.id+' examiner');
 assert.equal(marks.hold.length>0,!NO_HOLD.has(t.id),t.id+' stabilising hand');
 for(const [x,y] of [...marks.force.flat(),...marks.hold])assert(x>=0&&x<=360&&y>=0&&y<=250,`${t.id}: ${x} ${y} leaves the picture`);
 for(const line of marks.force){let length=0;for(let i=1;i<line.length;i++)length+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);assert(length>20,t.id+' has a short arrow');}
 for(const [part,x0,y0,x1,y1] of marks.parts??[])if(x1>-6&&y1>-6&&x0<366&&y0<256)assert(x0>=-2&&y0>=-2&&x1<=362&&y1<=252,`${t.id}: ${part} is cut by the frame (${x0} ${y0} ${x1} ${y1})`);
 if(/birbirinden uzaklaştır/.test(t.resist)){const [a,b]=marks.force,gap=end=>Math.hypot(a.at(end)[0]-b.at(end)[0],a.at(end)[1]-b.at(end)[1]);assert(gap(-1)>gap(0)+20,t.id+' resistance must pull apart');}
 if(/aşağı|yere doğru/.test(t.resist))assert(marks.force.some(line=>line.at(-1)[1]-line[0][1]>10),t.id+' resistance must point down');
 const page=render(React.createElement(MeasureStudy,{variant:route.compare}));
 assert(page.includes(t.title)&&page.includes('Derece 2')&&page.includes('aria-current="page"')&&!page.includes('Sabit kol'),t.id);assert(page.includes('<option value="'+route.compare+'" selected="">'),t.id+' is not the selected option');
 assert.equal((page.match(/Genel uygulama bilgisi; bağlantılı/g)??[]).length,t.general?.length??0,t.id+' general labels');
}
const start=render(React.createElement(MeasureStudy,{variant:'mmt'}));for(const title of ['Kas kuvveti dereceleri','Testin sırası','Derecelendirme alıştırması'])assert(start.includes(title),title);assert.equal(GRADE_LABELS.length,6);
for(let seed=1;seed<200;seed++){
 const grades=gradingRound(seed);assert.deepEqual(grades.map(q=>q.answer).sort(),['0','1','2','3','4','5']);assert.equal(new Set(grades.map(q=>q.id.split(':')[0])).size,6);
 for(const region of [undefined,...Object.keys(MMT_REGIONS)]){
  const round=techniqueRound(seed,region);assert.equal(round.length,5);assert.equal(new Set(round.map(q=>q.id)).size,5);assert.deepEqual(round,techniqueRound(seed,region));
  for(const q of round){
   assert.equal(new Set(q.choices).size,4,q.id);assert(q.choices.includes(q.answer));
   const [id,kind]=q.id.split(':'),test=MUSCLE_TESTS.find(t=>t.id===id);
   if(kind==='posture')for(const p of test.postures.slice(1))assert(!q.choices.includes(POSTURES[p]),`${id}: an accepted position is offered as wrong`);
  }
 }
}
assert(testsForMuscle('gluteus medius')[0].id==='hip-abduction');
for(const [query,id] of [['MMT gluteus medius','hip-abduction'],['kas testi diz ekstansiyonu','knee-extension'],['manuel kas testi serratus','serratus']])assert(workspaceSearch(query,[]).some(r=>r.route?.compare===mmtVariant(id)),query);
assert.equal(workspaceSearch('Manuel kas testi',[])[0].route.compare,'mmt');
const {PrincipleFigure}=await import('../app/principle-figure.tsx');
for(const [index,files] of [['dinlenme-oda','dinlenme'],['dinlenme-soluk','ekstansiyon-oda','ekstansiyon'],['ekstansiyon-oda','ekstansiyon','el']].entries()){const drawn=[...render(React.createElement(PrincipleFigure,{index,label:'Adım'})).matchAll(/measurements\/ilkeler\/([a-z-]+)\.webp/g)].map(m=>m[1]);assert.deepEqual([...drawn].sort(),[...files].sort(),`principles step ${index}`);for(const f of files)assert(existsSync(`public/measurements/ilkeler/${f}.webp`),f);}
console.log(`PASS: ${MUSCLE_TESTS.length} manual muscle tests have sourced positions, resistance, drawings, card links, saved addresses and fair practice questions.`);

import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {CASE_JOURNEYS} from '../app/case-journeys.ts';import {CASE_EXERCISES} from '../app/case-exercises.ts';import ExerciseDemo from '../app/exercise-demo.tsx';import {ExerciseFigure,exerciseDrawings} from '../app/exercise-figure.tsx';import {ACROSS,keepDrawing,markAt} from '../app/atlas-figure.tsx';import {ATLAS_SHEETS} from '../app/atlas-figure-sheets.ts';import {ATLAS_FIGURES} from '../app/atlas-figure-scenes.ts';import {existsSync,readdirSync,readFileSync} from 'node:fs';import {MeasureDiagram} from '../app/measurement-diagram.tsx';import {create,act} from 'react-test-renderer';import {LOWER_MOVES} from '../app/lower-motion.ts';import {SHOULDER_MOVES} from '../app/shoulder.ts';import {ELBOW_MOVES} from '../app/elbow-motion.ts';import {KNEE_MOVES} from '../app/knee-motion.ts';
for(const c of CASE_JOURNEYS){const e=CASE_EXERCISES[c.id];assert(e);assert.equal(e.steps.length,3);assert(e.quality&&e.regress&&e.progress&&e.note&&e.source.startsWith('https://'));if(e.motion)assert((e.motion.joint==='shoulder'?SHOULDER_MOVES:e.motion.joint==='elbow'?ELBOW_MOVES:e.motion.joint==='knee'?KNEE_MOVES:LOWER_MOVES).some(m=>m.id===e.motion.id));const html=renderToStaticMarkup(React.createElement(ExerciseDemo,{caseId:c.id}));assert(html.includes('role="img"'));assert(html.includes('Bir tekrar oynat'));assert(html.includes('1. Hazırlık'));assert(html.includes(e.title));}
// Without its drawing a figure says that it is on the way; it never shows an empty room.
for(const exercise of Object.values(CASE_EXERCISES)){const svg=renderToStaticMarkup(React.createElement(ExerciseFigure,{exercise,t:0,phase:0}));assert(svg.includes('Çizim hazırlanıyor')&&svg.includes('aria-busy="true"'),exercise.id);}
// The pictures come from the 3D atlas: one sheet with every moment of the movement, and the room it happens in.
const folder='public/measurements/egzersiz/',used=new Set(),moving=[...new Set(Object.values(CASE_EXERCISES).flatMap(exerciseDrawings))];
const size=file=>{const b=readFileSync(file);assert.equal(b.toString('latin1',8,12)+b.toString('latin1',12,16),'WEBPVP8X',file);return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];};
for(const name of moving){const {keys,marks,back}=ATLAS_FIGURES[name],[x,y,w,h,n]=ATLAS_SHEETS[name];used.add(name+'.webp');keepDrawing(name);
 assert(keys.length>5&&keys[0]===0&&keys.at(-1)===1&&keys.every((k,i)=>!i||k>keys[i-1]),name);assert.equal(marks.length,keys.length,name);
 assert(n>=17,name+' moments');assert(x>=0&&y>=0&&w>40&&h>40&&x+w<=360&&y+h<=250,name+' leaves the picture');
 const [W,H]=size(`${folder}${name}.webp`),px=W/w/ACROSS;assert(px>=2&&Number.isInteger(px)&&H===h*px*Math.ceil(n/ACROSS),`${name} sheet ${W} x ${H}`);
 assert.equal(existsSync(`${folder}${name}-oda.webp`),back.length>0,name+' room');if(back.length)used.add(name+'-oda.webp');
}
// Arrows, leads and marks stay in the picture, and the three stages differ.
function inside(svg,name){assert(!/NaN|undefined|Infinity/.test(svg),name);assert(!/berg-(?:near|far|trunk|head)|study-limb/.test(svg),name+' has a stick figure');
 for(const [,cls,d] of svg.matchAll(/class="(study-motion[^"]*|figure-lead|figure-band|figure-stick|study-baseline)" d="([^"]+)"/g))for(const [,x,y] of d.matchAll(/([-\d.]+) ([-\d.]+)/g))assert(+x>=0&&+x<=360&&+y>=0&&+y<=250,`${name} ${cls}: ${x} ${y}`);
 for(const [,x,y] of svg.matchAll(/<text[^>]* x="([-\d.]+)" y="([-\d.]+)"/g))assert(+x>=0&&+x<=360&&+y>=10&&+y<=248,`${name} label ${x} ${y}`);}
const drawn=new Map(),plain=svg=>svg.replace(/aria-label="[^"]*"/,'').replace(/_?[A-Za-z]*R_[A-Za-z0-9_]*/g,'');
for(const [caseId,exercise] of Object.entries(CASE_EXERCISES)){
 const draw=(t,phase)=>renderToStaticMarkup(React.createElement(ExerciseFigure,{exercise,t,phase}));
 const stages=[draw(0,0),draw(1,1),draw(0,2)];assert.equal(new Set(stages.map(plain)).size,3,caseId);
 stages.forEach((svg,i)=>{assert(svg.includes(exercise.steps[i].slice(0,20)),caseId);assert.equal(svg.includes('figure-ghost'),i>0,caseId);assert(/<text/.test(svg)&&svg.includes(`${exerciseDrawings(exercise)[0]}.webp`)&&!svg.includes('hazırlanıyor'),caseId);});assert(stages[1].includes('study-motion')||exercise.kind==='typing',caseId);
 drawn.set(exercise.kind+exercise.id,stages[1]);
 for(let i=0;i<=20;i+=2)for(const phase of [1,2])inside(draw(i/20,phase),`${caseId} ${i} ${phase}`);
}
// What must keep still keeps still, and what must move moves.
const way=(name,mark)=>{const p=Array.from({length:21},(_,i)=>markAt(name,mark,i/20));return Math.max(...p.map(q=>Math.hypot(q[0]-p[0][0],q[1]-p[0][1])));};
for(const [name,still,moves] of [['knee','knee','heel'],['hip','left','foot'],['elbow','elbow','hand'],['external','elbow','hand'],['assisted','elbow','hand'],['wrist','wrist','hand'],['glide','wrist','dip'],['glide','mcp','dip']]){/* From above the point of the elbow turns about 2.5 cm around the upper arm (300 units to the metre). */assert(way(name,still)<(name==='external'||name==='assisted'?9:4),`${name} ${still} ${way(name,still)}`);assert(way(name,moves)>18,`${name} ${moves} ${way(name,moves)}`);}
// What only one case has must be on its drawing.
for(const [id,part] of [['cue-walk','figure-cue'],['foot-clearance','takılmaz'],['assisted-external','figure-stick'],['external','figure-band']])for(const [key,svg] of drawn)assert.equal(svg.includes(part),key.endsWith(id)&&(id!=='external'||!key.includes('assisted')),`${key} ${part}`);
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
for(const kind of ['tug','sts']){let root;await act(async()=>{root=create(React.createElement(MeasureDiagram,{kind}));});const seen=new Set();
 for(let i=0;i<4;i++){const {FunctionalFigure}=await import('../app/functional-figure.tsx'),svg=renderToStaticMarkup(React.createElement(FunctionalFigure,root.root.findByType(FunctionalFigure).props));inside(svg,kind+i);seen.add(svg.replace(/aria-label="[^"]*"/,''));for(const [,file] of svg.matchAll(/href="\/measurements\/egzersiz\/([^"]+)"/g)){used.add(file);assert(existsSync(folder+file),file);}assert(svg.includes('<image'),kind+i);assert.equal(svg.includes('figure-ghost'),kind==='tug'?i===0||i===3:i===1||i===2,kind+i);assert.equal(svg.includes('3 m işaret'),kind==='tug',kind+i);if(kind==='sts')assert.equal(svg.includes('5 tekrar bitti'),i===3);assert.equal(svg.includes('Süre başlar'),i===0,kind+i);assert.equal(svg.includes('Süre durur'),i===3,kind+i);const next=root.root.findAllByType('button')[1];assert.equal(!!next.props.disabled,i===3);if(i<3)await act(async()=>next.props.onClick());}
 assert.equal(seen.size,4,kind);}
assert.deepEqual(readdirSync(folder).filter(f=>!used.has(f)&&!/^(berg|feet)-/.test(f)),[],'unused pictures');
console.log(`PASS: all ${CASE_JOURNEYS.length} cases have staged exercises drawn from the 3D atlas in ${moving.length} moving pictures, both timed tests have four stages; cases have valid model movement links, quality/regression/progression and sources.`);

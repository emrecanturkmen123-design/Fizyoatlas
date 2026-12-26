import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {GONIOMETRY,GONIOMETRY_JOINTS,GONIOMETRY_SOURCES,goniometryMove,goniometryVariant,placementRound,readingOk} from '../app/goniometry-data.ts';
import {GoniometerDrawing,hasDrawing} from '../app/goniometer.tsx';
import {RIGS,carry,near,pictureOf} from '../app/goniometer-rig.tsx';
import {SCENES} from '../app/goniometer-scenes.ts';
import {SHEETS} from '../app/goniometer-sheets.ts';
import {FRAMES} from '../app/goniometer-frames.ts';
import {muscleFor} from '../app/education-data.ts';
import {MeasureStudy} from '../app/measurement-study.tsx';
import {parseWorkspaceRoute,workspaceHash} from '../app/workspace-route.ts';
assert.equal(new Set(GONIOMETRY.map(m=>m.id)).size,29);
for(const joint of Object.keys(GONIOMETRY_JOINTS))assert(GONIOMETRY.some(m=>m.joint===joint),joint);
for(const m of GONIOMETRY){
 for(const key of ['position','axis','fixed','moving','action','avoid'])assert(m[key]?.trim(),m.id+' '+key);
 assert(m.expected>0&&m.expected<=180);assert.equal(m.table!==undefined,m.sources.includes('table'),m.id);assert(m.sources.includes(m.expectedFrom??'protocol'),m.id);for(const key of m.muscles??[])assert(muscleFor(key),m.id+' '+key);assert.equal(!!m.cdc,m.sources.includes('cdc'),m.id);
 for(const s of m.sources)assert(GONIOMETRY_SOURCES[s].url.startsWith('https://'));
 const route={lesson:'measures',compare:goniometryVariant(m.id)};assert.deepEqual(parseWorkspaceRoute(workspaceHash(route)),route);assert.equal(goniometryMove(route.compare),m);
 assert(hasDrawing(m.id),m.id);
 for(const angle of [0,m.expected/2,m.expected]){
  const svg=render(React.createElement(GoniometerDrawing,{move:m,angle}));assert(!/NaN|undefined/.test(svg),m.id);
  const arms=[...svg.matchAll(/study-goniometer-arm"[^>]*x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g)].map(x=>x.slice(1).map(Number));assert.equal(arms.length,2);
  for(const [,,x,y] of arms)assert(x>=0&&x<=360&&y>=0&&y<=250,`${m.id} ${angle}: arm leaves the picture`);
  // The drawn arms must actually enclose the stated angle.
  const dir=([a,b,c,d])=>Math.atan2(d-b,c-a)*180/Math.PI,between=Math.abs(((dir(arms[1])-dir(arms[0]))%360+540)%360-180);
  const rest=m.start?90:['shoulder-flexion','shoulder-extension','shoulder-abduction','shoulder-internal','shoulder-external','forearm-pronation','forearm-supination','hip-internal','hip-external'].includes(m.id)?0:180;
  const want=rest===0?angle:rest===180?180-angle:undefined;if(want!==undefined)assert(Math.abs(between-want)<.01,`${m.id} ${angle}: ${between}`);else assert(Math.abs(Math.abs(between-90)-angle)<.01,m.id);
  assert(!render(React.createElement(GoniometerDrawing,{move:m,angle:7,showAngle:false})).includes('gösterilen açı'));
 }
 const page=render(React.createElement(MeasureStudy,{variant:route.compare}));assert(page.includes(m.title)&&page.includes('0–'+m.expected+'°')&&page.includes('aria-current="page"'),m.id);assert(page.includes('<option value="'+route.compare+'" selected="">'),m.id+' is not the selected option');
}
// Scene → bone landmark of the moving arm and the bone picture it belongs to.
const landmarks={'shoulder-extension':['mark',1],'shoulder-abduction':['mark',3],'shoulder-rotation':['mark',2],elbow:['mark',2],'wrist-side':['mark',1],'wrist-top':['mark',1],'hip-flexion':['mark',2],'hip-extension':['mark',2],knee:['mark',3],'hip-abduction':['mark',1],'hip-adduction':['mark',1],'hip-rotation':['mark',3],'neck-side':['nose',8],'neck-back':['occiput',0],'neck-top':['nose',1],'trunk-side':['axilla',9],'trunk-back':['c7',15]};
for(const m of GONIOMETRY.filter(m=>m.id!=='shoulder-flexion')){
 const rig=RIGS[m.id],scene=SCENES[rig.scene];assert(fs.existsSync(`public/measurements/${rig.scene}.webp`),rig.scene);
 // Either the layers of the scene bend, or every angle has a picture near it on which the bone landmark still lies where the bone is.
 const frames=FRAMES[m.id];if(!frames){assert.equal(SHEETS[rig.scene].length,scene.skins.length,rig.scene+' layers');SHEETS[rig.scene].forEach((_,i)=>assert(fs.existsSync(`public/measurements/aci/${rig.scene}-${i}.webp`),`${rig.scene} ${i}`));}
 else{const at=Object.keys(frames).map(Number);assert(at.includes(0)&&at.includes(m.expected),m.id+' first and last picture');
  // A limb that does not move in the pictures lies in the same place at the first and the last angle; only a forearm turns on the spot.
  if(rig.scene!=='forearm')assert.notDeepEqual(frames[0],frames[m.expected],m.id+': the pictures do not move');
  for(const a of at)assert(fs.existsSync(`public/measurements/aci/${m.id}_${a}.webp`),`${m.id} ${a}`);
  const mark=landmarks[rig.scene];for(let angle=0;angle<=m.expected;angle++){const {at:shown}=near(m.id,angle),picture=pictureOf(m.id,angle);assert(Math.abs(shown-angle)<=5,`${m.id} ${angle}: no picture near it`);for(const s of picture.sheets)assert(fs.existsSync('public'+s.src),s.src);if(!mark)continue;
   const place=a=>{const [chain,depth]=rig.pose(a).pieces[mark[1]];return carry(chain,scene.points[mark[0]],depth);},way=picture.chains.at(-1),was=place(shown),now=typeof way==='function'?way(was):was,[x,y]=place(angle);assert(Math.hypot(now[0]-x,now[1]-y)<1.5,`${m.id} ${angle}: the skin leaves the bone by ${Math.hypot(now[0]-x,now[1]-y).toFixed(2)}`);}}
 for(let angle=0;angle<=m.expected;angle+=5){const pose=rig.pose(angle);assert.equal(pose.skins.length,scene.skins.length,m.id);assert.equal(pose.pieces.length,scene.pieces.length,m.id);
  const mark=landmarks[rig.scene];if(!mark)continue; // the moving arm lies parallel to the segment instead
  const [chain,depth]=pose.pieces[mark[1]],[x,y]=carry(chain,scene.points[mark[0]],depth),off=Math.atan2(y-pose.axis[1],x-pose.axis[0])*180/Math.PI-pose.zero-pose.sign*angle;
  assert(Math.abs(((off%360)+540)%360-180)<.01,`${m.id} ${angle}: the bone landmark leaves the moving arm`);}
}
for(const joint of [undefined,...Object.keys(GONIOMETRY_JOINTS)])for(let seed=1;seed<60;seed++){const round=placementRound(seed,joint);assert.equal(round.length,5);assert.equal(new Set(round.map(q=>q.id)).size,5);if(joint)assert(round.filter(q=>goniometryMove(goniometryVariant(q.move)).joint===joint).length>=3);assert.deepEqual(round,placementRound(seed,joint));
 for(const q of round){const asked=GONIOMETRY.find(m=>m.id===q.move);for(const text of asked.accept??[])assert(!q.choices.includes(text),q.id+': accepted placement offered as wrong');if(q.id.endsWith(':fixed')&&/yere dik/i.test(q.answer))assert.equal(q.choices.filter(text=>/yere dik/i.test(text)).length,1,q.id);assert.equal(new Set(q.choices).size,4,q.id);assert(q.choices.includes(q.answer));}}
assert(readingOk(45,50)&&!readingOk(44,50)&&!readingOk(NaN,50));
for(const id of ['mmt','tug','sts'])assert(!render(React.createElement(MeasureStudy,{variant:id})).includes('Eksen'));
console.log(`PASS: ${GONIOMETRY.length} goniometry movements have sourced placement, matching drawn angles, saved addresses and practice questions.`);

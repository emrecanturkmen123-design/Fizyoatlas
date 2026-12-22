import assert from 'node:assert/strict';
import {existsSync,readdirSync,readFileSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {hasSpecialTestDrawing,SpecialTestDrawing} from '../app/special-test-drawing.tsx';
import {SPECIAL_TEST_SCENES} from '../app/special-test-scenes.ts';
import {SPECIAL_TEST_GROUPS} from '../app/special-test-groups.ts';
import {clinicalTestIllustrations} from '../app/clinical-test-illustration-data.ts';
import ClinicalTestIllustration from '../app/clinical-test-illustration.tsx';
const tests=JSON.parse(readFileSync('app/clinical-reference.json','utf8')).tests,grouped=new Set(Object.values(SPECIAL_TEST_GROUPS).flat().map(item=>item.id)),known=new Set(tests.flatMap(t=>SPECIAL_TEST_GROUPS[t.id]?.map(item=>item.id)??[t.id])),ids=Object.keys(SPECIAL_TEST_SCENES),used=new Set();
assert.deepEqual([...ids].sort(),[...known].filter(id=>id!=='homans').sort(),'every test but homans, which has no manoeuvre to draw, needs a drawing');
for(const id of ids){
 assert(known.has(id)&&hasSpecialTestDrawing(id),id);
 const scene=SPECIAL_TEST_SCENES[id],draw=step=>render(React.createElement(SpecialTestDrawing,{testId:id,title:id,step})),full=draw(),first=draw(0);
 assert(!/NaN|undefined/.test(full),id);
 for(const [end,on] of [['',true],['-el',scene.hand],['-soluk',scene.faint]]){const file=`measurements/ozel-test/${id}${end}.svg`;assert.equal(full.includes(file),on,file);if(on){used.add(`${id}${end}.svg`);assert(existsSync('public/'+file),file);assert(!/NaN|undefined/.test(readFileSync('public/'+file,'utf8')),file);}}
 assert(!first.includes('-el.svg')&&!first.includes('-soluk.svg')&&!first.includes('special-test-arrow'),id+' position step shows a later step');
 for(const [x,y] of [...scene.move.flat(),...scene.press.flat(),...(scene.spot?[scene.spot]:[]),...(scene.rule??[])])assert(x>=0&&x<=360&&y>=0&&y<=250,`${id}: ${x} ${y} leaves the picture`);
 for(const path of [...scene.move,...scene.press]){let length=0;for(let i=1;i<path.length;i++)length+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);assert(length>20,id+' has a short arrow');}
 if(grouped.has(id))continue;
 const card=render(React.createElement(ClinicalTestIllustration,{testId:id,title:id}));assert(card.includes(`ozel-test/${id}.svg`)&&card.includes('Basit şema')===Object.hasOwn(clinicalTestIllustrations,id),id+' card');
}
for(const [id,items] of Object.entries(SPECIAL_TEST_GROUPS)){
 assert(tests.some(t=>t.id===id),id);
 const card=render(React.createElement(ClinicalTestIllustration,{testId:id,title:id}));
 assert(card.includes(`ozel-test/${items[0].id}.svg`)&&items.every(item=>card.includes(item.name)),id+' card offers every test of the group');
}
// The texts speak of both arms (Jobe) and of the contracting thigh of the examined, nearer leg (Clarke).
const [left,right]=SPECIAL_TEST_SCENES.jobe.press.map(path=>path[1][0]).sort((x,y)=>x-y);assert(SPECIAL_TEST_SCENES.jobe.press.length===2&&Math.abs(left+right-360)<4,'jobe resists both arms alike');
assert(SPECIAL_TEST_SCENES.clarke.move[0].every(([,y])=>y>105),'clarke arrow lies on the nearer thigh');
assert.deepEqual(readdirSync('public/measurements/ozel-test').filter(f=>f.endsWith('.svg')&&!used.has(f)),[],'unused pictures');
console.log(`PASS: ${ids.length} special tests have drawings from the 3D atlas, staged steps and the simple scheme; the Homans safety card keeps the scheme alone.`);

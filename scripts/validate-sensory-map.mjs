// Klinik > Omurga > Duyu haritası: the drawing has no gaps, every name stands on its own area, and every area has its card.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {areaPath,BACK_NERVES,BACK_ROOTS,FRONT_NERVES,FRONT_ROOTS,labelPoints,solePaths,SOLE_NERVES,SOLE_ROOTS} from '../app/sensory-figure-areas.ts';
import {FIGURE_BODY} from '../app/sensory-figure-body.ts';
import {faceOf,SensoryFigure} from '../app/sensory-figure.tsx';
import {FROM_BEHIND,MAP_ROOTS,MAP_SOURCES,rootText,SENSORY_LOOK,SKIN_NERVES} from '../app/sensory-map-data.ts';
import {SpineSkin} from '../app/spine-skin.tsx';
import {CUTANEOUS_IDS} from '../app/cutaneous-surface.ts';
import {LOOKALIKES} from '../app/spine-clinic-data.ts';

/** Polygons of a path of M, L, C and Z. */
const flat=d=>d.split(/(?=M)/).map(part=>{const out=[];let at=[0,0];for(const [,c,rest] of part.matchAll(/([MLCZ])([^MLCZ]*)/g)){const v=(rest.match(/-?\d*\.?\d+/g)??[]).map(Number);
 if(c==='C')for(let i=0;i<v.length;i+=6){const [a,b,p,q,x,y]=v.slice(i,i+6);for(let t=1;t<=8;t++){const s=t/8,r=1-s;out.push([r**3*at[0]+3*r*r*s*a+3*r*s*s*p+s**3*x,r**3*at[1]+3*r*r*s*b+3*r*s*s*q+s**3*y]);}at=[x,y];}
 else for(let i=0;i<v.length;i+=2){at=[v[i],v[i+1]];out.push(at);}}
 out.box=[0,1].map(k=>[Math.min(...out.map(p=>p[k])),Math.max(...out.map(p=>p[k]))]);return out;}).filter(p=>p.length);
const inside=(polys,x,y)=>{let w=0;for(const p of polys)if(x>=p.box[0][0]&&x<=p.box[0][1]&&y>=p.box[1][0]&&y<=p.box[1][1])for(let i=0,j=p.length-1;i<p.length;j=i++){const [ax,ay]=p[j],[bx,by]=p[i];if(ay<=y!==by<=y){const side=(bx-ax)*(y-ay)-(x-ax)*(by-ay);if(by>ay&&side>0)w++;else if(by<ay&&side<0)w--;}}return w!==0;};
const far=(polys,x,y)=>Math.min(...polys.flatMap(p=>p.map(([a,b])=>Math.hypot(a-x,b-y))));

const views={'kök ön':['on',FRONT_ROOTS],'kök arka':['arka',BACK_ROOTS],'sinir ön':['on',FRONT_NERVES],'sinir arka':['arka',BACK_NERVES],'kök taban':['taban',SOLE_ROOTS],'sinir taban':['taban',SOLE_NERVES]};
for(const [name,[face,areas]] of Object.entries(views)){
 const body=flat(face==='taban'?solePaths(1).outline:FIGURE_BODY[face].outline),shapes=areas.flatMap(a=>(a.middle||face==='taban'?[1]:[1,-1]).map(s=>[a.id,flat(areaPath(a,s))]));
 const top=(x,y)=>shapes.findLast(([,p])=>inside(p,x,y))?.[0];
 // No bare skin, and both halves alike.
 const edges=shapes.flatMap(s=>s[1]);let seen=0;for(let y=8;y<350;y+=2)for(let x=30.4;x<180;x+=1.7)if(inside(body,x,y)){seen++;const id=top(x,y);assert.ok(id,`${name}: boş yer ${x} ${y}`);if(face!=='taban'&&x<104&&top(210-x,y)!==id&&inside(body,210-x,y)&&far(edges,x,y)>.9)assert.fail(`${name}: iki yan farklı ${x} ${y}`);}
 assert.ok(seen>(face==='taban'?150:4000),name+' '+seen);
 // Every name is on its own colour.
 for(const a of areas)for(const [x,y] of a.spot?[a.spot]:a.point?[a.point]:face==='taban'?labelPoints(a).slice(0,1):labelPoints(a)){assert.ok(inside(body,x,y),`${name}: ${a.id} etiketi gövdenin dışında`);assert.equal(top(x,y),a.id,`${name}: ${a.id} etiketi başka alanda`);}
 for(const id of new Set(areas.map(a=>a.id)))assert.ok(shapes.some(s=>s[0]===id),id);
}
// The whole body: C2 to S5 with the face, and every skin nerve, each with a colour, a text and a place on the map.
const all=(...lists)=>new Set(lists.flat().map(a=>a.id)),roots=all(FRONT_ROOTS,BACK_ROOTS,SOLE_ROOTS),nerves=all(FRONT_NERVES,BACK_NERVES,SOLE_NERVES);
assert.deepEqual([...roots].sort(),[...MAP_ROOTS].sort());assert.equal(roots.size,32);
assert.deepEqual([...nerves].sort(),Object.keys(SKIN_NERVES).sort());assert.ok(CUTANEOUS_IDS.every(id=>nerves.has(id)),'every nerve of the 3D leg');
for(const id of ['S1','S2','S3','S4','S5'])assert.ok(BACK_ROOTS.some(a=>a.id===id),id+' behind');
for(const id of roots)assert.ok(rootText(id).area,id);
for(const [id,n] of Object.entries(SKIN_NERVES))assert.ok(n.name&&n.short&&n.roots&&n.area&&/^#[0-9a-f]{6}$/.test(n.color),id);
for(const id of FROM_BEHIND)assert.ok([...BACK_ROOTS,...BACK_NERVES].some(a=>a.id===id),id);
assert.deepEqual([faceOf('kok',['S4']),faceOf('kok',['L3']),faceOf('sinir',['clunial']),faceOf('sinir',['median'])],['arka','on','arka','on']);
for(const list of Object.values(MAP_SOURCES))for(const [,url] of list)assert.ok(url.startsWith('https://'),url);
assert.ok(!/fizyoterapist onaylı|kurs/i.test(fs.readFileSync('app/sensory-map-data.ts','utf8')));

// The page: both maps, both sides, the card of an area, the old links and the pairs that are easily mixed up.
const page=(view,area,face)=>render(React.createElement(SpineSkin,{view,area,face,onOpen(){}})),text=html=>html.replace(/<[^>]+>/g,' ');
for(const mode of ['kok','sinir'])for(const face of ['on','arka']){
 const html=render(React.createElement(SensoryFigure,{mode,face,look:SENSORY_LOOK[mode],box:[0,0,210,352],label:'Harita',onPick(){}}));
 assert.ok(!/undefined|NaN/.test(html),mode+face);assert.match(html,/role="img" aria-label="Harita"/);
}
assert.match(text(page('kok','L4')),/L4 dermatomu[\s\S]*Anahtar nokta[\s\S]*L4 omuru/);assert.match(page('kok','S2'),/aria-pressed="true"[^>]*>Arka/);
assert.match(text(page('kok','S4–5')),/S4 dermatomu/);assert.match(text(page('sinir','sural')),/N\. suralis[\s\S]*Sinir kartı/);assert.match(text(page('sinir','median')),/N\. medianus[\s\S]*C6–T1/);
assert.doesNotMatch(page('kok'),/sensory-card/);assert.doesNotMatch(page('kok','yok'),/sensory-card/);
for(const l of LOOKALIKES){const html=page('ikisi',l.id);assert.equal(html.match(/class="sensory-figure"/g).length,2,l.id);assert.ok(text(html).includes(l.rootSign)&&text(html).includes(l.nerveSign),l.id);}
console.log(`PASS: sensory map without gaps on both sides and the sole, ${roots.size} root and ${nerves.size} nerve areas with names on their own colour, cards, old links and four look-alike pairs.`);

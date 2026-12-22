import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MUSCLES,elementsFor,muscleFor} from '../app/education-data.ts';
import {ADDED_MUSCLES,ADDED_ROOTS,ADDED_NOTES,MIDLINE_MUSCLES,NO_MOTOR_ROOTS} from '../app/trunk-muscle-data.ts';
import {APPROXIMATE_MUSCLES,MORE_MUSCLES,MORE_NOTES} from '../app/more-muscle-data.ts';
import {CHEWING_MUSCLES,FACE_MUSCLES,FACIAL_MUSCLES,NO_BONE_ATTACHMENT} from '../app/face-muscle-data.ts';
import {ATTACHMENTS,attachmentTargets} from '../app/attachments.ts';
import {muscleReview} from '../app/muscle-review.ts';
import {NERVES,nervesForMuscle,onSide,sideOf,sidedName,targetParts} from '../app/innervation.ts';
import {muscleRegion} from '../app/study-map.ts';
import {muscleCamera} from '../app/study-camera.ts';
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json'));
assert.equal(new Set(MUSCLES.map(m=>m.key)).size,MUSCLES.length,'one card per muscle');
assert.equal(new Set(NERVES.map(n=>n.id)).size,NERVES.length,'one entry per nerve');
for(const m of MUSCLES)for(const name of [m.name,'Right '+m.name,m.key])assert.equal(muscleFor(name)?.key,m.key,name+' opens its own card');
for(const key of Object.keys({...ADDED_ROOTS,...ADDED_NOTES}))assert(ADDED_MUSCLES.some(m=>m.key===key),key);
for(const m of ADDED_MUSCLES){
 const ids=elementsFor(atlas,[m.key]),parts=atlas.parts.filter(p=>ids.includes(p.id));
 for(const side of ['left','right'])assert(parts.some(p=>onSide(p.name,side)),m.key+' has a '+side+' surface');
 assert.equal(parts.every(p=>!sideOf(p.name)),MIDLINE_MUSCLES.has(m.key),m.key+' is unpaired only when declared');
 for(const p of parts)assert.equal(muscleFor(p.name)?.key,m.key,p.name);
 const review=muscleReview(m.key);assert(review.roots&&review.source===m.source&&review.sourceLabel);
 if(NO_MOTOR_ROOTS.has(m.key))assert.equal(review.motorRoots,undefined,m.key+' claims no single motor root');
 assert(nervesForMuscle(m.key).length,m.key);assert(muscleCamera(parts),m.key);
 const spec=ATTACHMENTS[m.key];assert.equal(!spec,NO_BONE_ATTACHMENT.includes(m.key),m.key+' has a bone marker unless it touches no bone');if(!spec)continue;
 for(const side of ['left','right'])for(const mode of ['origin','insertion'])assert.equal(attachmentTargets(atlas,{key:m.key,side,mode}).length,spec[mode].length,m.key+side+mode);
}
// Markers are approximate, but each must sit beside its own muscle and on its own side.
const points=p=>{const b=fs.readFileSync('public'+atlas.chunks[p.chunk].url);return Array.from({length:p.vertexCount},(_,i)=>[0,4,8].map(o=>b.readFloatLE(p.positions+i*12+o)));};
for(const m of ADDED_MUSCLES.filter(m=>ATTACHMENTS[m.key]))for(const side of ['left','right']){
 const surface=atlas.parts.filter(p=>elementsFor(atlas,[m.key]).includes(p.id)&&onSide(p.name,side)).flatMap(points);
 for(const t of attachmentTargets(atlas,{key:m.key,side,mode:'both'})){const gap=surface.reduce((best,v)=>Math.min(best,Math.hypot(...v.map((x,i)=>x-t.seed[i]))),9);assert(gap<.02,`${m.key} ${side} ${t.label}: ${(gap*100).toFixed(1)} cm`);}
}
assert.equal(ADDED_MUSCLES.filter(m=>muscleRegion(m.key)==='spine').length,38);
// The unpaired diaphragm is never lost to a side filter and is never called left or right.
for(const side of ['left','right',undefined])assert.deepEqual(targetParts(atlas,NERVES.find(n=>n.id==='phrenic'),side).map(p=>p.name),['Diaphragm']);
assert.equal(sidedName('Diaphragma','left'),'Diaphragma');assert.equal(sidedName('M. soleus','left'),'Left M. soleus');
// The intercostal layers are packaged without a side in their names, so both halves stay together.
for(const side of ['left','right',undefined])assert.equal(targetParts(atlas,NERVES.find(n=>n.id==='intercostal'),side).length,6);
// The hand set and the single foot muscles never open each other's card.
assert.equal(muscleFor('First lumbrical of left hand').key,'lumbricals');assert.equal(muscleFor('Second dorsal interosseous of right hand').key,'dorsal interossei');assert.equal(muscleFor('Third palmar interosseous of right hand').key,'palmar interossei');assert.equal(muscleFor('First lumbrical of left foot').key,'lumbrical');
assert.deepEqual([elementsFor(atlas,['lumbricals']).length,elementsFor(atlas,['lumbrical']).length,elementsFor(atlas,['plantar interosseous']).length,elementsFor(atlas,['adductor pollicis']).length],[8,8,6,4]);
// Seventeen muscles of expression answer to the facial nerve, four chewing muscles to the mandibular nerve.
assert.deepEqual([FACE_MUSCLES.length,FACIAL_MUSCLES.length,CHEWING_MUSCLES.length],[21,17,4]);
// A surface this project drew itself must say so, in the list and on the card.
const drawn=[...new Set(atlas.parts.filter(p=>p.id.startsWith('ZA-approximate-')).map(p=>muscleFor(p.name).key))].sort();assert.deepEqual(drawn,[...APPROXIMATE_MUSCLES].sort());
for(const key of drawn){assert(MORE_MUSCLES.find(m=>m.key===key).tr.includes('yaklaşık çizim'),key);assert(MORE_NOTES[key].includes('Yaklaşık çizim'),key);}
assert(fs.readFileSync('app/muscle-information.tsx','utf8').includes('APPROXIMATE_MUSCLES.includes(muscle.key)'),'the card shows the label');
for(const m of FACE_MUSCLES){assert.equal(muscleRegion(m.key),'face');assert.deepEqual(nervesForMuscle(m.key).map(n=>n.id),[FACIAL_MUSCLES.includes(m.key)?'facial':'mandibular']);}
assert.deepEqual(elementsFor(atlas,['levator labii superioris']).length,2,'the nasal muscle keeps its own card');
assert.deepEqual(['occipitofrontalis','orbicularis oculi','masseter','lateral pterygoid','dorsal interosseous'].map(k=>elementsFor(atlas,[k]).length),[4,4,4,4,8]);
assert.equal(muscleFor('First dorsal interosseous of left foot').key,'dorsal interosseous');
assert(!onSide('Left soleus','right')&&!onSide('Spinalis','right')&&onSide('Diaphragm','right'));
console.log(`PASS: ${ADDED_MUSCLES.length} trunk, neck, limb and small muscle cards have surfaces for both sides, sources, nerves, cameras and attachment markers.`);

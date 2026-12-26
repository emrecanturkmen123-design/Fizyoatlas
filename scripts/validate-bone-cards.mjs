// Every part of the skeleton must open a filled bone card, from the list, the search and the model.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const [{BONES,BONE_GROUPS,boneFor,boneParts,bonePaired,bonePartLabel,boneStartSide,boneTitle,bonesIn},{BONE_INFO},{MUSCLES,muscleFor},{ATTACHMENTS},{clinicalStructure},{buildSearchIndex,querySearch},{parseWorkspaceRoute,workspaceHash},{STUDY_REGIONS},{default:BoneCard},{default:AtlasIndex},{pageTitle},{navigationIdentity,parentWorkspaceRoute}]=await Promise.all(['bone-index.ts','bone-data.ts','education-data.ts','attachments.ts','clinical-structures.ts','anatomy-search.ts','workspace-route.ts','study-map.ts','bone-card.tsx','atlas-index.tsx','page-title.ts','workspace-history.ts'].map(f=>import('../app/'+f)));
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json','utf8')),skeleton=atlas.parts.filter(p=>p.system==='skeletal'),muscles=new Set(MUSCLES.map(m=>m.key));
assert.ok(skeleton.length>=284,'the skeleton lost parts');

// 1 · every part of the skeleton belongs to exactly one card, and every listed part exists.
for(const p of skeleton){
 assert.equal(BONES.filter(b=>boneParts(atlas,b.key).includes(p)).length,1,p.name+': needs exactly one bone card');
 assert.equal(bonesIn([p])[0],boneFor(p.name),p.name+': tapping it opens no card');
 assert.ok(bonePartLabel(p.name),p.name+': no Turkish label');
}
const names=new Set(skeleton.flatMap(p=>boneFor(p.name).parts.filter(n=>boneParts(atlas,boneFor(p.name).key).some(x=>x.name.toLowerCase().replace(/\b(left|right) /,'')===n))));
for(const b of BONES)for(const n of b.parts)assert.ok(names.has(n),`${b.key}: "${n}" is not in the model`);

// 2 · every card is complete, readable and sourced.
assert.deepEqual(Object.keys(BONE_INFO).sort(),BONES.map(b=>b.key).sort());
const long=(text,min,where)=>assert.ok(text?.trim().length>=min&&/[.!?’]$/.test(text.trim()),where+': missing or unfinished text');
for(const b of BONES){
 const i=BONE_INFO[b.key];
 assert.ok(b.name&&b.tr&&BONE_GROUPS.includes(b.group)&&b.regions.length&&b.regions.every(r=>r in STUDY_REGIONS),b.key+': name, group or region');
 for(const field of ['about','touch','clinical'])long(i[field],20,b.key+' · '+field);
 assert.ok(i.landmarks.length&&i.joints.length,b.key+': landmarks and joints');
 for(const [name,meaning] of i.landmarks){assert.ok(name,b.key);long(meaning,10,b.key+' · '+name);}
 for(const pair of i.joints)assert.ok(pair.every(Boolean),b.key+': joint');
 for(const list of [i.origins,i.insertions]){assert.equal(new Set(list).size,list.length,b.key+': repeated muscle');for(const key of list)assert.ok(muscles.has(key),`${b.key}: no muscle card "${key}"`);}
 assert.ok(i.origins.length||i.insertions.length||i.muscleNote,b.key+': says nothing about muscles');
 assert.ok(i.sources.length&&i.sources.every(([label,url])=>label&&/^https:\/\//.test(url)),b.key+': sources');
 assert.doesNotMatch(JSON.stringify(i),/fizyoterapist onaylı|kesin tanı/i);
 // A name that also matched a muscle or a ligament would open the wrong card.
 for(const side of ['','Left ','Right '])assert.ok(!muscleFor(side+boneTitle(b))&&!clinicalStructure(side+boneTitle(b)),b.key+': name collides with another card');
}
// The muscle lists agree with the origin and insertion marks drawn on the model.
for(const [key,mark] of Object.entries(ATTACHMENTS))if(muscles.has(key))for(const [from,to] of [['origin','origins'],['insertion','insertions']])for(const {bone} of mark[from]){const card=boneFor(bone.replace('{side} ',''));if(card)assert.ok(BONE_INFO[card.key][to].includes(key),`${card.key}: ${key} (${from}) is marked on the model but not on the card`);}

// 3 · list, card, search and address.
const list=renderToStaticMarkup(createElement(AtlasIndex,{ready:true,atlas,activeTab:'bones',selectedKey:'femur',onBone(){},onMuscle(){},onNerve(){},onSpine(){}}));
for(const g of BONE_GROUPS)assert.ok(list.includes(`<h3>${g}</h3>`),g+': group missing from the list');
for(const b of BONES)assert.ok(list.includes(`<span>${b.name}<small>${b.tr}</small></span>`),b.key+': missing from the list');
assert.match(list,/aria-pressed="true"[^>]*><span>Femur/);
const index=buildSearchIndex(atlas);
for(const b of BONES){
 const html=renderToStaticMarkup(createElement(BoneCard,{bone:b,onMuscle(){}}));
 assert.ok(html.includes(b.tr)&&html.includes('Önemli noktalar')&&html.includes('Klinik not')&&html.includes('Tutunan kaslar')&&!html.includes('undefined'),b.key+': card');
 for(const word of [b.name,b.tr])assert.ok(querySearch(index,word).slice(0,5).some(c=>c.id==='bone:'+b.key),`search "${word}" does not reach ${b.key}`);
 const side=boneStartSide(atlas,b.key),route={lesson:'study',tab:'bones',bone:b.key,...(side==='both'?{}:{side})};
 assert.deepEqual(parseWorkspaceRoute(workspaceHash(route)),route,b.key+': address');
 assert.ok(pageTitle(route).startsWith(b.name),b.key+': browser title');
 assert.ok(navigationIdentity(route)!==navigationIdentity({lesson:'study',tab:'bones'})&&parentWorkspaceRoute(route)?.tab==='bones',b.key+': back button');
 if(bonePaired(atlas,b.key)){const [l,r]=['left','right'].map(s=>boneParts(atlas,b.key,s));assert.ok(l.length&&r.length&&(l.length<boneParts(atlas,b.key).length),b.key+': sides');}
}
for(const [query,key] of [['skafoid','scaphoid'],['topuk kemiği','calcaneus'],['köprücük','clavicle'],['c5 omuru','cervical vertebrae'],['5. metakarp','metacarpal bones'],['kaburga','true ribs'],['diz kapağı','patella']])assert.ok(querySearch(index,query).some(c=>c.id==='bone:'+key),query);
const page=fs.readFileSync('app/page.tsx','utf8');
assert.match(page,/href="#atlas\?tur=bones">Kemikler/);assert.match(page,/bones=\{bones\}/);assert.match(page,/c\.id\.startsWith\('bone:'\)/);assert.match(page,/route\.bone&&boneByKey\(route\.bone\)/);
console.log(`Bone cards: ${BONES.length} cards cover all ${skeleton.length} skeletal parts; texts, muscle links, search and addresses hold.`);

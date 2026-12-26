// Every part of the skeleton must open a filled bone card, from the list, the search and the model.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const [{BONES,BONE_GROUPS,boneByKey,boneFor,boneParts,bonePaired,bonePartLabel,boneStartSide,boneTitle,bonesIn},{BONE_INFO},{MUSCLES,muscleFor},{ATTACHMENTS},{clinicalStructure},{buildSearchIndex,querySearch},{parseWorkspaceRoute,workspaceHash},{STUDY_REGIONS},{default:BoneCard},{default:AtlasIndex},{pageTitle},{navigationIdentity,parentWorkspaceRoute}]=await Promise.all(['bone-index.ts','bone-data.ts','education-data.ts','attachments.ts','clinical-structures.ts','anatomy-search.ts','workspace-route.ts','study-map.ts','bone-card.tsx','atlas-index.tsx','page-title.ts','workspace-history.ts'].map(f=>import('../app/'+f)));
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

// 4 · painted areas: the files belong to this model in both download formats, and every area has a text.
const [{BONE_AREAS,areaLook,areaParts,boneAreaState},{BONE_AREA_INFO},{AREA_SLOTS,areaIndex,areaSurface,areaValues},{unpackModel}]=await Promise.all(['bone-areas.ts','bone-area-data.ts','bone-area-overlay.ts','model-pack.ts'].map(f=>import('../app/'+f)));
const zlib=await import('node:zlib'),buffer=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),chunks=new Map();
const chunkOf=i=>{if(!chunks.has(i)){const c=atlas.chunks[i];chunks.set(i,[buffer(fs.readFileSync('public'+c.url)),unpackModel(buffer(zlib.gunzipSync(fs.readFileSync('public'+c.gzip))))]);}return chunks.get(i);};
assert.deepEqual(fs.readdirSync('public/models/bone-areas').sort(),Object.values(BONE_AREAS).flatMap(s=>Object.values(s.files)).sort());
assert.deepEqual(Object.keys(BONE_AREA_INFO).sort(),Object.keys(BONE_AREAS).sort());
let areaCount=0;
for(const [key,set] of Object.entries(BONE_AREAS)){
 const {areas,sources}=BONE_AREA_INFO[key],keys=set.areas.map(a=>a.key),info=BONE_INFO[key],card=boneByKey(key);areaCount+=keys.length;
 assert.deepEqual(Object.keys(areas).sort(),[...keys].sort(),key+': an area without text');assert.ok(keys.length<=AREA_SLOTS);
 assert.equal(new Set(set.areas.map(a=>a.color)).size,keys.length,key+': two areas share a colour');assert.ok(set.areas.every(a=>/^#[0-9a-f]{6}$/.test(a.color)));
 assert.equal(new Set(Object.values(areas).map(a=>a.name)).size,keys.length,key+': two areas share a name');
 assert.ok(sources.length&&sources.every(([label,url])=>label&&/^https:\/\//.test(url)),key+': area sources');
 assert.equal(new Set(sources.map(s=>s[1])).size,sources.length,key+': a source twice');
 for(const [id,a] of Object.entries(areas)){
  const where=key+' '+id;assert.ok(a.name&&a.tr,where);long(a.about,30,where+' · about');for(const field of ['muscleNote','touch','ligaments','joint','clinical'])if(a[field])long(a[field],10,where+' · '+field);
  assert.ok(a.muscleNote||a.ligaments||a.joint||a.touch||a.clinical,where+': nothing is attached, joined or felt');assert.ok(!a.muscles?.length||a.muscleNote,where+': muscles without a sentence');
  for(const m of a.muscles??[])assert.ok(info.origins.includes(m)||info.insertions.includes(m),`${where}: the bone card does not list "${m}"`);
 }
 for(const side of bonePaired(atlas,key)?['right','left']:[undefined]){
  const parts=areaParts(atlas,key,side),painted=set.areas.map(()=>[]);assert.ok(parts.length,`${key} ${side}: no painted part`);let bare=0,all=0;
  for(const part of parts){
   const [raw,packed]=chunkOf(part.chunk),file='public/models/bone-areas/'+set.files[part.name],data=new Int8Array(buffer(zlib.gunzipSync(fs.readFileSync(file))));assert.ok(fs.statSync(file).size<60_000,file+' is too heavy');
   const surface=b=>areaSurface(new Float32Array(b,part.positions,part.vertexCount*3),new Int16Array(b,part.normals,part.vertexCount*3),new Uint32Array(b,part.indices,part.indexCount),set.step);
   const model=surface(raw),small=surface(packed),values=areaValues(model.order,data,keys.length);assert.ok(model.order.length<16_000,part.name+' is too fine for a phone');
   // The page only ever sees the packed model: its points must be the points the script painted.
   const points=({position,order})=>order.map(i=>[0,1,2].map(k=>Math.round(position[i*3+k]*1e7)).join());assert.deepEqual(points(small),points(model),`${part.name}: the areas move on the compressed model`);
   const edge=(set.step+.02)/1000;for(let t=0;t<model.index.length;t++){const a=model.index[t],b=model.index[t%3===2?t-2:t+1];assert.ok(Math.hypot(...[0,1,2].map(k=>model.position[a*3+k]-model.position[b*3+k]))<=edge,part.name+': an edge is too long');}
   for(let i=0;i<model.order.length;i++){all++;const f=areaIndex(values,[i],[1]);if(f<0)bare++;else painted[f].push([...model.normal.subarray(i*3,i*3+3)]);}
  }
  const ids=parts.map(p=>p.id);
  set.areas.forEach((a,k)=>{
   const inside=painted[k],where=`${key} ${side??''} ${a.key}`;assert.ok(inside.length>=40,where+': hardly painted');
   const look=areaLook(boneAreaState(atlas,key,ids,a.key),parts[0]),length=Math.hypot(...look),seen=inside.filter(n=>n.reduce((sum,x,i)=>sum+x*look[i],0)/length>.2).length/inside.length;
   assert.ok(seen>.3,`${where}: the camera looks at its back (${seen.toFixed(2)})`);
  });
  // These bones are named region by region (body, wings, ramus...), so hardly anything of them stays bare.
  assert.ok(['sternum','sphenoid bone','mandible'].includes(key)||bare>all*.04,`${key}: unmarked bone must stay visible (${(bare/all).toFixed(2)})`);
  assert.equal(boneAreaState(atlas,key,ids.slice(1)),undefined);assert.equal(boneAreaState(atlas,key,[...ids,'x']),undefined);
 }
 const html=renderToStaticMarkup(createElement(BoneCard,{bone:card,onMuscle(){},areas:{active:keys[0],alone:true,onArea(){},onAlone(){}}}));
 for(const a of Object.values(areas))assert.ok(html.includes(a.name)&&html.includes(a.tr));assert.ok(html.includes(areas[keys[0]].about)&&html.includes('Tüm modelde göster'));
 const route={lesson:'study',tab:'bones',bone:key,area:keys[1],...(bonePaired(atlas,key)&&{side:'right'}),isolate:true};assert.deepEqual(parseWorkspaceRoute(workspaceHash(route)),route);
 assert.equal(navigationIdentity(route),navigationIdentity({...route,area:keys[2]}),'another area is not another page');
}
console.log(`Bone cards: ${BONES.length} cards cover all ${skeleton.length} skeletal parts; texts, muscle links, search and addresses hold. Painted: ${areaCount} areas on ${Object.keys(BONE_AREAS).length} cards.`);

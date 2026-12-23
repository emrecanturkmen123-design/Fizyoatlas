// Öğren > Omurga, Klinik > Nöroloji > Sinir kartları and the level cards of the Atlas: links, texts and models.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {dermatomeAt} from '../app/dermatome-surface.ts';
import {myotomeMuscles} from '../app/myotome-muscles.ts';
import {splitSkin} from '../app/skin-map.ts';
import {discParts} from '../app/spine-disc.tsx';
import {spineMeshes} from '../app/spine-models.ts';
import {decodeModelResponse} from '../app/model-download.ts';
import {curveParts} from '../app/spine-curves.tsx';
import {bend,curveAngles,curveChain,curvePose,CURVE_LEVELS} from '../app/spine-curve.ts';
import {cutaneousAt,CUTANEOUS_IDS} from '../app/cutaneous-surface.ts';
import {NERVES,targetParts} from '../app/innervation.ts';
import {CURVE_IDS,CURVE_TEXTS,CUTANEOUS,DISC_FORMS,DISC_LEVELS,LOOKALIKES,LUMBAR,RED_FLAGS,ROOT_AREAS} from '../app/spine-clinic-data.ts';
import {nerveMuscles} from '../app/spine-nerves.tsx';
import {NERVE_CARDS,NERVE_GROUPS} from '../app/spine-nerve-data.ts';
import {LEVEL_TESTS,rootExit,SPINE_CARDS,SPINE_LEVELS,vertebraName} from '../app/spine-level-data.ts';
import {vertebraLabel} from '../app/spine.ts';
import {tests} from '../app/clinical-model.ts';
import {mapNerveAt} from '../app/sensory-figure-areas.ts';
import {chosen,parseMapState,parseSpineVariant,spineVariant,SPINE_PAGES} from '../app/spine-clinic-route.ts';
import {parseWorkspaceRoute,workspaceHash} from '../app/workspace-route.ts';
import {workspaceSearch} from '../app/workspace-search.ts';

const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json','utf8'));
const mesh=part=>{const b=fs.readFileSync('public'+atlas.chunks[part.chunk].url),a=b.buffer.slice(b.byteOffset,b.byteOffset+b.length);return {part,positions:new Float32Array(a,part.positions,part.vertexCount*3),normals:new Int16Array(a,part.normals,part.vertexCount*3),indices:new Uint32Array(a,part.indices,part.indexCount)};};
const size=m=>{let sum=0;const p=m.positions;for(let i=0;i<m.indices.length;i+=3){const [a,b,c]=[0,1,2].map(k=>m.indices[i+k]*3),u=[0,1,2].map(k=>p[b+k]-p[a+k]),v=[0,1,2].map(k=>p[c+k]-p[a+k]);sum+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;}return sum;};

// Links.
for(const {id} of SPINE_PAGES){
 const route=parseWorkspaceRoute(workspaceHash({lesson:'spine-topic',compare:spineVariant(id,'x')}));
 assert.deepEqual([route.lesson,parseSpineVariant(route.compare)],['spine-topic',{page:id,rest:['x']}]);
 // The old links of Klinik > Omurga open the same thing at its new place.
 assert.deepEqual(parseWorkspaceRoute('#omurga-klinik?karsilastir='+spineVariant(id,'x')),route,'old link of '+id);
}
assert.equal(parseWorkspaceRoute('#omurga-klinik').lesson,'spine-topic');
for(const c of NERVE_CARDS)for(const link of ['#omurga-klinik?karsilastir=sinir.'+c.id,workspaceHash({lesson:'nerve-cards',compare:c.id})])assert.deepEqual(parseWorkspaceRoute(link),{lesson:'nerve-cards',compare:c.id},link);
assert.equal(parseWorkspaceRoute('#omurga-klinik?karsilastir=sinir').lesson,'nerve-cards');
for(const [old,level,state] of [['duyu',undefined,{mode:'kok'}],['duyu.kok.L4','L4',{mode:'kok'}],['duyu.kok.S4','S4–5',{mode:'kok'}],['duyu.kok.S2.arka','S2',{mode:'kok',frame:'arka'}],['duyu.sinir.sural',undefined,{mode:'sinir',area:'sural'}],['duyu.sinir.sural.arka',undefined,{mode:'sinir',area:'sural',frame:'arka'}],['duyu.ikisi.l5-fibular',undefined,{mode:'ikisi',area:'l5-fibular'}]]){
 const route=parseWorkspaceRoute('#omurga-klinik?karsilastir='+old),clean=o=>JSON.parse(JSON.stringify(o));
 assert.deepEqual([route.lesson,route.clinicalMode],['clinical','dermatomes'],old);if(level)assert.equal(route.clinicalLevel,level,old);
 assert.deepEqual(clean(parseMapState(route.compare)),state,old);assert.deepEqual(parseWorkspaceRoute(workspaceHash(route)),route,old+' stays in the link');
}
assert.equal(parseSpineVariant(undefined).page,'disk');assert.equal(chosen('yok',LUMBAR),'L1');
assert.equal(parseWorkspaceRoute('#omurga').lesson,'spine','the older spine page keeps its link');

// The painted skin is the whole skin, divided.
const skin=mesh(atlas.parts.find(p=>p.name==='Skin')),areas=splitSkin(skin,dermatomeAt),whole=size(skin),sum=[...areas.values()].reduce((a,m)=>a+size(m),0);
assert.ok(Math.abs(sum/whole-1)<1e-3,'no skin is lost');
for(const [name,m] of areas){assert.ok(m.part.vertexCount*3===m.positions.length&&Math.max(...m.indices.slice(0,900))<m.part.vertexCount,name);}

// Level cards.
for(const level of LUMBAR){
 const card=SPINE_CARDS[level];assert.ok(size(areas.get(level))>.005,level+' area');
 assert.ok(card.where&&card.area&&card.reflex&&card.caution&&card.sources.length>=2,level);
 const own=myotomeMuscles(atlas,level,'right');assert.ok(own.length>0,level);assert.equal(own.some(m=>m.primary),level!=='L1',level+' key muscle');
}
// Level cards of Atlas > Omurgayı incele: one for every vertebra, found by search, by its own link and by the old Klinik link.
assert.equal(SPINE_LEVELS.length,24);
for(const level of SPINE_LEVELS){
 const card=SPINE_CARDS[level],part=atlas.parts.find(p=>vertebraLabel(p)?.code===level);
 assert.equal(part?.name,vertebraName(level),level+' in the model');
 assert.ok(card.where&&card.area&&card.reflex&&card.caution&&card.sources.length,level+' card');
 assert.ok(card.tests.every(t=>LEVEL_TESTS[t]&&tests.some(x=>x.id===t)),level+' tests');
 assert.match(rootExit(level),level[0]==='C'?/üst|arasından/:/altındaki/);
 assert.ok(level==='C1'||size(areas.get(level))>0,level+' skin area');
 for(const old of ['seviye.'+level,'seviye.'+level+'.yer'])assert.deepEqual(parseWorkspaceRoute('#omurga-klinik?karsilastir='+old),{lesson:'spine',concept:level});
 assert.deepEqual(parseWorkspaceRoute(workspaceHash({lesson:'spine',concept:level})),{lesson:'spine',concept:level});
 assert.ok(workspaceSearch(level+' omuru',[]).some(r=>r.route?.lesson==='spine'&&r.route.concept===level),level+' search');
}
const text=['app/spine-clinic-data.ts','app/spine-level-data.ts'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
assert.ok(!/fizyoterapist onaylı|kurs/i.test(text));
for(const [,url] of text.matchAll(/'(https?:[^']+)'/g))assert.ok(url.startsWith('https://'),url);

// Models made in Blender: only the published files exist, they decode, and every picture has its parts.
const table=JSON.parse(fs.readFileSync('app/spine-parts.json','utf8')),load=async name=>{const e=table[name],file=fs.readFileSync('public'+e.url);assert.equal(file.length,e.gzipBytes);return spineMeshes(name,await decodeModelResponse(new Response(file),e.bytes,true));};
assert.deepEqual(fs.readdirSync('public/models/omurga').sort(),Object.values(table).map(e=>e.url.split('/').at(-1)).sort());
const disc=await load('disk');
for(const m of disc){let bad=0;for(const v of m.positions)if(!Number.isFinite(v))bad++;assert.ok(!bad&&m.indices.length>0,m.info.name);}
for(const level of DISC_LEVELS)for(const form of DISC_FORMS)for(const view of ['kesit','tam']){
 const p=discParts(disc,level,form,view),kinds=k=>p.nerves.filter(n=>n.kind===k),at=[level,form,view].join(' ');
 assert.equal(p.bones.length,view==='kesit'?1:3,at);assert.equal(kinds('sac').length,1,at);
 const names=kinds('root').map(n=>n.root+n.side);assert.equal(new Set(names).size,names.length,at+' each root once');
 assert.ok(names.includes(p.root+'sol')&&names.includes(p.root+'sag'),at);
 assert.equal(kinds('root').some(n=>n.form===form&&n.root===p.root&&n.side==='sol'),true,at+' own root');
 assert.ok(p.disc.some(d=>d.kind==='annulus'&&d.level===level&&d.form===form),at);
}
// The drawn displacement grows from bulge to extrusion, always to the back and to the left.
const back=(level,form)=>{const l=table.disk.levels[level],c=l.center,a=l.axes[2];let most=0,side=0;for(const m of disc.filter(m=>m.info.level===level&&m.info.form===form&&m.info.view!=='tam'&&['annulus','nucleus'].includes(m.info.kind)&&!/parca/.test(m.info.name)))for(let i=0;i<m.positions.length;i+=3){const d=(m.positions[i]-c[0])*a[0]+(m.positions[i+1]-c[1])*a[1]+(m.positions[i+2]-c[2])*a[2];if(d>most){most=d;side=m.positions[i];}}return [most,side];};
for(const level of DISC_LEVELS){const [n,t,p,e]=['normal','tasma','protruzyon','ekstruzyon'].map(f=>back(level,f));assert.ok(n[0]<t[0]&&t[0]<p[0]&&p[0]<e[0],level+' '+[n,t,p,e].map(x=>x[0].toFixed(4)));assert.ok(p[1]>.002&&e[1]>.002,level+' left');}
assert.ok(RED_FLAGS[0].signs.some(([n])=>n==='Kauda equina')&&workspaceSearch('bel fıtığı',[]).some(r=>r.route?.lesson==='spine-topic'&&r.route.compare==='disk'));

// Curves: the site repeats Blender's poses, and the angles on the page are the ones set there.
const {pelvis,bones,discs}=curveParts(atlas);assert.equal(pelvis.length,4);assert.equal(bones.length,24);assert.ok(bones.every(Boolean)&&discs.every((d,i)=>d||i===23));
const still=curveAngles(curveChain('kifoz',0));assert.ok(still.torakal<4&&still.lomber<6,'the spine starts straight from behind');
for(const id of CURVE_IDS){
 const pose=curvePose(id),chain=curveChain(id,1),a=curveAngles(chain),t=CURVE_TEXTS[id];
 pose.check.slice(0,3).flat().forEach((v,i)=>assert.ok(Math.abs(v-chain.at(-1)[i])<2e-4,id+' matches Blender'));
 for(const k of Object.keys(pose.angles))assert.ok(Math.abs(pose.angles[k]-a[k])<1,id+' '+k);
 assert.ok(t.rows.length>=4&&t.sources.length>=2,id);
}
const [k,l,s]=CURVE_IDS.map(id=>curveAngles(curveChain(id,1)));
assert.ok(k.kifoz>60&&l.lordoz>65&&s.torakal>=30&&s.lomber>=30);
// Neighbours stay together: a disc still touches both vertebrae in the strongest pose.
const get=id=>mesh(atlas.parts.find(p=>p.id===id)),near=(m,n)=>{let best=9;for(let i=0;i<m.length;i+=9)for(let j=0;j<n.length;j+=9)best=Math.min(best,Math.hypot(m[i]-n[j],m[i+1]-n[j+1],m[i+2]-n[j+2]));return best;};
for(const id of CURVE_IDS){const chain=curveChain(id,1);for(const i of [3,8,13]){const d=bend(get(discs[i]),chain[i],chain[i+1],i).positions;for(const n of [i,i-1]){const gap=near(d,bend(get(bones[n]),chain[n+1]).positions);assert.ok(gap<.004,[id,CURVE_LEVELS[i],gap].join(' '));}}}

// Skin map: every nerve and root has an area on both legs, neighbours are where they belong, and the arms and trunk stay plain.
{
 const surface=mesh(atlas.parts.find(p=>p.name==='Skin')),skin=surface.positions;
 const nerve=splitSkin(surface,cutaneousAt),root=splitSkin(surface,dermatomeAt);
 for(const id of CUTANEOUS_IDS){const m=nerve.get(id);assert.ok(m&&m.indices.length>900,id);assert.ok(m.part.bounds[0][0]<0&&m.part.bounds[1][0]>0,id+' on both legs');assert.ok(CUTANEOUS[id].area&&CUTANEOUS[id].roots,id);}
 for(const r of ROOT_AREAS)assert.ok(root.get(r)?.indices.length>300,r);
 assert.equal(new Set(Object.values(CUTANEOUS).map(c=>c.color)).size,CUTANEOUS_IDS.length,'one colour for each nerve');
 for(const [x,y,z,want] of [[-.13,.65,0,'lateral-femoral-cutaneous'],[-.085,.65,.07,'femoral'],[-.03,.65,-.01,'obturator'],[-.085,.6,-.09,'posterior-femoral-cutaneous'],[-.03,.3,-.04,'saphenous'],[-.13,.35,-.03,'lateral-sural'],[-.12,.18,-.01,'superficial-fibular'],[-.127,.04,.118,'deep-fibular'],[-.06,.005,-.08,'calcaneal'],[-.09,.005,.05,'medial-plantar'],[-.145,.005,.05,'lateral-plantar'],[-.25,.8,0,''],[0,1.2,.1,'']])for(const s of [1,-1])assert.equal(cutaneousAt(x*s,y,z),want,[x*s,y,z].join(' '));
 for(const l of LOOKALIKES){assert.ok(ROOT_AREAS.includes(l.root)&&l.areas.every(a=>CUTANEOUS[a]),l.id);
  // The compared areas really meet on the skin, else the question would make no sense.
  let both=0;for(let i=0;i<skin.length;i+=3)if(dermatomeAt(skin[i],skin[i+1],skin[i+2])===l.root&&l.areas.includes(cutaneousAt(skin[i],skin[i+1],skin[i+2])))both++;assert.ok(both>40,l.id+' '+both);}
 // The 3D cards take their borders from the drawn map: away from the foot both give the same nerve.
 let seen=0;for(let i=0;i<skin.length;i+=30){const [x,y,z]=[skin[i],skin[i+1],skin[i+2]],id=cutaneousAt(x,y,z);if(y<.12||!id)continue;seen++;assert.ok([mapNerveAt('on',x,y,z),mapNerveAt('arka',x,y,z)].includes(id),[id,x,y,z].join(' '));}assert.ok(seen>300,'points on the leg '+seen);
 const l5=myotomeMuscles(atlas,'L5','right').map(m=>m.name).join();assert.match(l5,/tibialis posterior/);assert.match(l5,/gluteus medius/);
 const fib=targetParts(atlas,NERVES.find(n=>n.id==='common-fibular'),'right').map(p=>p.name).join();assert.doesNotMatch(fib,/tibialis posterior|gluteus medius/);
}

// Nerve cards: every muscle that is painted exists, every drawn nerve lies in the body beside the bones, and nothing is drawn without a source.
{
 const nerves=await load('sinir'),drawn=nerves.map(n=>n.info.name).sort(),missing=new Set();
 assert.deepEqual(NERVE_CARDS.filter(c=>c.drawn!==false).map(c=>c.id).sort(),drawn,'a card for each nerve of the model');
 assert.deepEqual(NERVE_CARDS.filter(c=>c.drawn===false).map(c=>c.id),['inferior-gluteal']);
 const skin=mesh(atlas.parts.find(p=>p.name==='Skin')).positions,sole=[];for(let i=0;i<skin.length;i+=3)if(skin[i]<0&&skin[i+1]<.12)sole.push(i);
 for(const c of NERVE_CARDS){
  for(const [label,names] of [...c.muscles,...c.branch??[]])if(!atlas.parts.some(p=>p.system==='muscular'&&names.test(p.name)))missing.add(label);
  const {own}=nerveMuscles(atlas,c);assert.ok(own.every(p=>!/left/i.test(p.name)),c.id);assert.equal(!!c.muscles.length,!!own.length,c.id);assert.ok(own.length||c.motor,c.id+' motor text');
  assert.ok(c.roots&&c.skin&&c.test&&c.loss&&c.sources.length>=2&&NERVE_GROUPS.includes(c.group),c.id);
  assert.ok(c.areas.every(a=>CUTANEOUS[a])&&(c.areas.length>0||/yoktur/.test(c.skin)),c.id);
  assert.ok(workspaceSearch(c.name,[]).some(r=>r.route?.lesson==='nerve-cards'&&r.route.compare===c.id),c.id+' can be found');
 }
 assert.deepEqual([...missing],[],'every muscle of the nerve cards is in the atlas');
 for(const c of Object.values(CUTANEOUS))if(c.card)assert.ok(NERVE_CARDS.some(n=>n.id===c.card),c.card);
 for(const n of nerves){const p=n.positions,[low,high]=n.part.bounds;assert.ok(high[0]<0&&low[0]>-.2&&low[1]>0&&high[1]<1.2,n.info.name+' right side');
  // In the foot no nerve point lies below the sole.
  for(let i=0;i<p.length;i+=30)if(p[i+1]<.06){let floor=9;for(const s of sole){const d=Math.hypot(skin[s]-p[i],skin[s+2]-p[i+2]);if(d<.025)floor=Math.min(floor,skin[s+1]);}assert.ok(p[i+1]>floor-.002,n.info.name+' under the sole');}}
 // A nerve and the root cards agree: the main muscles of the femoral nerve are painted by L2-L4.
 const named=l=>myotomeMuscles(atlas,l,'right').flatMap(m=>m.parts.map(p=>p.name));for(const p of nerveMuscles(atlas,NERVE_CARDS.find(c=>c.id==='femoral')).own)assert.ok(['L2','L3','L4'].some(l=>named(l).includes(p.name)),p.name);
}
console.log('PASS: spine topic, nerve card and old spine links, painted skin, twenty-four level cards with old links, disc models, spine curves, skin map, nineteen nerve cards.');

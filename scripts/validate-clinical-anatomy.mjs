import {tendonParts} from '../app/tendon-model.ts';
import fs from 'node:fs';import assert from 'node:assert/strict';import {CLINICAL_STRUCTURES,clinicalStructure} from '../app/clinical-structures.ts';import {buildSearchIndex,querySearch} from '../app/anatomy-search.ts';import {muscleFor} from '../app/education-data.ts';import {CASE_JOURNEYS,journeyTargets} from '../app/case-journeys.ts';
const atlas=JSON.parse(fs.readFileSync('public/models/atlas.json')),meta=JSON.parse(fs.readFileSync('public/models/clinical-source.json'));assert.equal(meta.parts.length,16);
for(const item of CLINICAL_STRUCTURES){const parts=['right','left'].flatMap(side=>tendonParts(atlas,item.key,side));assert.equal(new Set(parts).size,item.midline?1:2,item.key);assert.equal(parts.length,2,item.key);for(const p of parts){assert.equal(p.system,'connective');assert(clinicalStructure(p.name));assert.equal(muscleFor(p.name),undefined);assert(p.indexCount>=96);assert(p.bounds[1][1]-p.bounds[0][1]<(item.midline?.8:.4));}}
for(const c of CASE_JOURNEYS.filter(c=>['ankle-sprain','rotator-cuff','acl-rehab','achilles'].includes(c.id))){const ids=journeyTargets(atlas,c);assert(ids.length>0);assert(ids.every(id=>atlas.parts.some(p=>p.id===id&&p.system==='connective'&&/\bright\b/i.test(p.name)&&clinicalStructure(p.name))));}
const search=buildSearchIndex(atlas);for(const query of ['öçb','aşil tendonu','atfl','cfl','ptfl','supraspinatus tendon tutunması'])assert(querySearch(search,query).some(c=>c.elements.some(id=>atlas.parts.some(p=>p.id===id&&p.system==='connective'&&clinicalStructure(p.name)))),query);
for(const fit of Object.values(meta.localRegistration))assert(fit.envelopeRmsMm<6,'registration residual too large');
const footprints=meta.parts.filter(p=>p.sourceSelection.includes('footprint'));assert.equal(footprints.length,6);assert(footprints.every(p=>p.name.includes('insertion surface')));
console.log('PASS: 16 clinical surfaces + 2 Achilles + 2 extracted patellar surfaces, 10 modelled structures, Turkish search aliases, direct case targets, explicit footprint limits, local envelope residual <6 mm.');

const { clinicalTestIllustrations } = await import('../app/clinical-test-illustration-data.ts');
const { tests, levels } = JSON.parse(fs.readFileSync('app/clinical-reference.json', 'utf8'));
const { SPECIAL_TEST_SCENES } = await import('../app/special-test-scenes.ts');
const { SPECIAL_TEST_GROUPS } = await import('../app/special-test-groups.ts');
// Tests added after the atlas drawings have no simple scheme; their atlas drawings are required instead.
const atlasOnly = ['passive_lumbar_extension', 'si_cluster'], schemed = tests.filter(test => !atlasOnly.includes(test.id));
assert(atlasOnly.every(id => (SPECIAL_TEST_GROUPS[id]?.map(item => item.id) ?? [id]).every(item => SPECIAL_TEST_SCENES[item])));
assert.deepEqual(Object.keys(clinicalTestIllustrations).sort(), schemed.map(test => test.id).sort());

for (const test of schemed) {
  const illustration = clinicalTestIllustrations[test.id];
  assert(illustration.caption.trim() && illustration.drawing.length > 0, test.id);
}
assert(!clinicalTestIllustrations.homans.drawing.some(item => item.kind === 'hand' || item.kind === 'arrow'));
console.log(`PASS: ${schemed.length} test-specific schemes, including the Homans safety card, and ${atlasOnly.length} cards with atlas drawings alone.`);

const { MAP_ROOTS } = await import('../app/sensory-map-data.ts');
const { levelOfArea } = await import('../app/spine-clinic-route.ts');
const sensoryIds = [...levels.map(level => level.id), 'V1', 'V2', 'V3'];
assert.deepEqual([...new Set(MAP_ROOTS.map(levelOfArea))].sort(), sensoryIds.sort());
console.log(`PASS: the areas of the sensory map cover all ${sensoryIds.length} dermatomes and trigeminal areas.`);

const { myotomeMuscles } = await import('../app/myotome-muscles.ts');
for (const side of ['left', 'right']) {
  for (const level of levels) {
    const muscles = myotomeMuscles(atlas, level.id, side);
    assert(muscles.length > 0, `Missing modeled muscles for ${level.id} (${side})`);
    assert.equal(muscles.some(muscle => muscle.primary), Boolean(level.motor), level.id);
    assert(muscles.every(muscle => muscle.innervation.every(entry => entry.nerve && entry.roots)), level.id);
  }
  const biceps = myotomeMuscles(atlas, 'C5', side).find(muscle => muscle.key === 'biceps brachii');
  assert.deepEqual(biceps.innervation, [{ nerve: 'N. musculocutaneus', roots: 'C5–C6' }]);
}
const { ALSO_CHECKED } = await import('../app/myotome-also.ts');
for (const [level, items] of Object.entries(ALSO_CHECKED)) for (const item of items) {
  const muscle = myotomeMuscles(atlas, level, 'right').find(entry => entry.key === item.muscle);
  assert(muscle && !muscle.primary, `${level}: ${item.muscle} shares the root and is not a key muscle`);
}
// A muscle card and the myotome page give one root range.
const { innervationRoots } = await import('../app/myotome-muscles.ts');
const { muscleReview } = await import('../app/muscle-review.ts');
for (const level of levels) for (const muscle of myotomeMuscles(atlas, level.id, 'right')) {
  const roots = muscleReview(muscle.key).motorRoots;
  if (roots) assert.deepEqual([...new Set(muscle.innervation.flatMap(entry => innervationRoots(entry.roots)))], innervationRoots(roots), muscle.key);
}
assert(tests.every(test => test.id === 'homans' ? !test.positiveMeaning : Boolean(test.positiveMeaning)));
console.log('PASS: both sides of all 28 motor levels, C5 biceps innervation, and clinical test interpretations.');

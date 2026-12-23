import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levels } from '../app/clinical-model.ts';
import { muscleReview } from '../app/muscle-review.ts';
import { MUSCLES } from '../app/education-data.ts';
import { innervationRoots, keyMuscles, myotomeMuscles } from '../app/myotome-muscles.ts';
import { ALSO_CHECKED, alsoSources } from '../app/root-level-data.ts';
import { motorChecks } from '../app/clinical-learning-questions.ts';

const atlas = JSON.parse(readFileSync('public/models/atlas.json'));
const keyLevels = levels.filter(level => level.motor).map(level => level.id);
// The ten ISNCSCI key levels keep their key muscles; the extra row never repeats or replaces them.
assert.deepEqual(Object.keys(keyMuscles), keyLevels);
assert.deepEqual(Object.keys(ALSO_CHECKED), keyLevels, 'every key level says what else is looked at');
for (const level of keyLevels) {
  const muscles = myotomeMuscles(atlas, level, 'right');
  assert.deepEqual(muscles.filter(m => m.primary).map(m => m.key).sort(), [...keyMuscles[level]].sort(), level);
  assert(alsoSources(level).length, level + ' names its sources');
  for (const item of ALSO_CHECKED[level]) for (const key of item.keys) {
    const muscle = muscles.find(m => m.key === key);
    assert(muscle?.also && !muscle.primary && muscle.parts.length, `${level}: ${key} is on the model and is not a key muscle`);
    assert(innervationRoots(muscleReview(key).motorRoots).includes(level), `${level}: ${key} takes fibres from this level`);
  }
}
// The card, the root list and the myotome page give one range.
const rootsOnCard = key => MUSCLES.find(m => m.key === key).nerve.match(/[CTLS]\d(?:–[CTLS]\d)?$/)[0];
for (const [key, roots] of [['supraspinatus', 'C4–C6'], ['flexor digitorum longus', 'L5–S3'], ['pubococcygeus', 'S2–S4'], ['puborectalis', 'S2–S4'], ['iliococcygeus', 'S2–S4']]) {
  assert.equal(rootsOnCard(key), roots, key); assert.equal(muscleReview(key).motorRoots, roots, key); assert(muscleReview(key).note, key + ' tells how sources differ');
}
assert.equal(muscleReview('flexor hallucis longus').motorRoots, 'S2–S3');
assert.match(muscleReview('extensor carpi radialis brevis').note, /ISNCSCI.*C6/);
assert.deepEqual([...new Set(motorChecks.map(m => m.root))].sort(), [...keyLevels].sort(), 'every key level is asked');
console.log('Root levels: key muscles, extra movements, one root range per muscle and ten questions agree.');

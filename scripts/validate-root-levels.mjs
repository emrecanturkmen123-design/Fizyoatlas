import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ClinicalReference from '../app/clinical-reference.tsx';
import { clinicalPresentation, defaultClinical, levels, sensoryLevels } from '../app/clinical-model.ts';
import { LIMB_ROOTS, OTHER_ROOTS, ROOT_CARDS, rootSources } from '../app/root-card-data.ts';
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

// The root page: every root shows what it feels; the old dermatome and myotome addresses open the same page.
const presentation = (mode, levelId) => ({ ...defaultClinical, mode, levelId, side: 'left' });
const page = (mode, levelId, map) => {
  const value = presentation(mode, levelId), model = clinicalPresentation(atlas, value);
  return renderToStaticMarkup(createElement(ClinicalReference, { value, onChange() {}, parts: model.parts, muscles: model.muscles, hasPin: !!model.focusPin, onPickLevel() {}, map, onMap() {} }));
};
for (const { id } of sensoryLevels) for (const mode of id.startsWith('V') ? ['dermatomes'] : ['dermatomes', 'myotomes']) {
  const html = page(mode, id), has = title => html.includes(`<h4>${title}</h4>`), card = ROOT_CARDS[id];
  assert(!/undefined|NaN/.test(html), `${mode} ${id}`);
  assert(has('Hisseder') && html.includes('dermatom-figuru') && html.includes('Etiketli figür'), id);
  assert.equal(has('Hareket ettirir') && has('Refleks'), !id.startsWith('V'), id);
  assert.equal(has('Günlük hayatta'), !!card?.daily, id); assert.equal(has('Etkilenirse'), !!card?.affected, id);
  assert.match(html, /aria-pressed="true"[^>]*>Sol</); assert.match(html, />Sağ</);
}
for (const id of keyLevels) {
  const html = page('dermatomes', id), card = ROOT_CARDS[id];
  assert(card.daily && card.affected && card.sources.length, id + ' has sourced everyday and affected texts');
  assert(html.includes('Klinikte ayrıca bakılır') && html.includes('ile farkı') && html.includes('Kendini dene'), id);
  for (const [, url] of rootSources(id)) assert(html.includes(url.replaceAll('&', '&amp;')), `${id}: ${url} is listed`);
}
assert.match(page('dermatomes', 'V1'), /Kaynağı/); assert.match(page('dermatomes', 'S4–5'), /S4–S5 sinir kökleri/); assert.match(page('dermatomes', 'L4'), /L4 omuru/);
assert.match(page('dermatomes', 'T5'), /ISNCSCI bu düzey için anahtar motor testi tanımlamaz/);
const listed = [...LIMB_ROOTS, ...OTHER_ROOTS].flatMap(group => group.levels);
assert.deepEqual([...listed].sort(), sensoryLevels.map(level => level.id).sort(), 'every root has one button');
console.log('Root levels: key muscles, extra movements, one root range per muscle and ten questions agree; every root opens on one page.');

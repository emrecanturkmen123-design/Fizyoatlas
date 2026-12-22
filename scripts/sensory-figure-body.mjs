/** Makes app/sensory-figure-body.ts: the outline and the few face, back and foot lines of the big sensory map,
 * taken from the figures that were drawn from the skin of the atlas (public/measurements/dermatom-*.svg). Run: node scripts/sensory-figure-body.mjs */
import fs from 'node:fs';
const max = a => Math.max(...a), min = a => Math.min(...a), dOf = t => t.match(/ d="([^"]*)"/)?.[1] ?? '';
const keep = (d, f) => d.split(/(?=M)/).filter(q => { const v = q.match(/-?[\d.]+/g)?.map(Number) ?? []; return v.length && f(v.filter((_, i) => i % 2), v.filter((_, i) => i % 2 === 0)); }).join('');
const read = (name, soft, fine) => {
  const tags = fs.readFileSync(`public/measurements/${name}.svg`, 'utf8').match(/<path [^>]*>/g), pick = (o, f) => tags.filter(t => o.test(t)).map(t => keep(dOf(t), f));
  return { outline: dOf(tags.find(t => dOf(t))), soft: pick(/opacity="\.(2|24|3)"/, soft), fine: pick(/opacity="\.75"/, fine).join('') };
};
const body = {
  on: read('dermatom-on', Y => min(Y) < 54 && max(Y) < 75, Y => max(Y) < 60 || min(Y) > 330),
  arka: read('dermatom-arka', () => false, Y => min(Y) > 330),
};
fs.writeFileSync('app/sensory-figure-body.ts', `/** Made by scripts/sensory-figure-body.mjs; do not edit by hand. Lines of the body on the big sensory map, 210 × 352. */\nexport const FIGURE_BODY = ${JSON.stringify(body)} as const;\n`);

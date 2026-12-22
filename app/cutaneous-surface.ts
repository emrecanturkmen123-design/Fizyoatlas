/**
 * Approximate skin areas of the peripheral nerves of the lower limb, drawn on the atlas skin.
 * Both legs are the mirror of each other. Borders are teaching borders: neighbours overlap and people differ.
 */
export const CUTANEOUS_IDS = ['iliohypogastric', 'ilioinguinal', 'genitofemoral', 'lateral-femoral-cutaneous', 'femoral', 'obturator', 'saphenous', 'clunial', 'posterior-femoral-cutaneous', 'pudendal', 'lateral-sural', 'sural', 'superficial-fibular', 'deep-fibular', 'calcaneal', 'medial-plantar', 'lateral-plantar'] as const;
export type CutaneousId = (typeof CUTANEOUS_IDS)[number];

// Middle of the right leg (distance from the midline, depth) at a height.
const AXIS = [[.12, .075, -.036], [.2, .08, -.04], [.3, .081, -.048], [.4, .083, -.041], [.45, .08, -.03], [.5, .075, -.013], [.6, .085, -.012], [.7, .085, -.01], [.78, .086, -.003], [.9, .083, -.03]];
// Inner and outer edge of the foot at a depth.
const FOOT = [[-.09, .04, .085], [-.03, .036, .129], [.03, .058, .164], [.07, .071, .174], [.11, .087, .17]];
function along(table: readonly number[][], at: number) {
  const i = table.findIndex(row => row[0] >= at);
  if (i < 1) return i ? table[table.length - 1].slice(1) : table[0].slice(1);
  const a = table[i - 1], b = table[i], t = (at - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** The nerve of a skin point, or '' above the lower limb and on the arms. */
export function cutaneousAt(x: number, y: number, z: number): CutaneousId | '' {
  x = Math.abs(x);
  if (y > .724 && x > .184 || y > 1.02) return '';
  if (y < .075) {
    const [inner, outer] = along(FOOT, z), across = (x - inner) / (outer - inner);
    if (y < .016) return z < -.045 ? 'calcaneal' : across < .66 ? 'medial-plantar' : 'lateral-plantar';
    if (z < -.05) return across < .5 ? 'calcaneal' : 'sural';
    if (Math.hypot((x - .127) / .013, (z - .118) / .034) < 1) return 'deep-fibular';
    if (across > .84) return 'sural';
    return across < .16 && z < .06 ? 'saphenous' : 'superficial-fibular';
  }
  const [cx, cz] = along(AXIS, y), turn = Math.atan2(x - cx, z - cz) * 180 / Math.PI; // 0 front, 90 outer, -90 inner side
  const back = Math.abs(turn) > 125;
  if (y < .47) {
    if (back && y > .39) return 'posterior-femoral-cutaneous';
    if (turn > -150 && turn < 8) return 'saphenous';
    if (turn >= 8 && turn < 125) return y > .27 ? 'lateral-sural' : 'superficial-fibular';
    return 'sural';
  }
  const groin = .865 + .85 * x;
  if (!back && y > groin && turn < 60) return x < .062 && y < .935 ? 'iliohypogastric' : '';
  if (turn >= 60 && turn <= 125 && y > .9) return 'iliohypogastric';
  if (x < .022 && y > .77 && z < -.005 && z > -.075) return 'pudendal';
  if (back && y > .8) return 'clunial';
  if (y > .765 && turn < -20 && turn > -125) return 'ilioinguinal';
  if (!back && turn < 25 && x < .1 && y > groin - .062) return 'genitofemoral';
  if (back) return 'posterior-femoral-cutaneous';
  if (turn >= 25) return y > .5 ? 'lateral-femoral-cutaneous' : 'lateral-sural';
  return y > .56 && y < .765 && turn < -55 ? 'obturator' : 'femoral';
}

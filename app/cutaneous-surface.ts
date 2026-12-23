import { mapNerveAt } from './sensory-figure-areas';

/**
 * Approximate skin areas of the peripheral nerves of the lower limb on the 3D atlas skin.
 * The borders are those of the drawn sensory map (sensory-figure-areas.ts), projected onto the skin.
 * Both legs are the mirror of each other. Borders are teaching borders: neighbours overlap and people differ.
 */
export const CUTANEOUS_IDS = ['iliohypogastric', 'ilioinguinal', 'genitofemoral', 'lateral-femoral-cutaneous', 'femoral', 'obturator', 'saphenous', 'clunial', 'posterior-femoral-cutaneous', 'pudendal', 'lateral-sural', 'medial-sural', 'sural', 'superficial-fibular', 'deep-fibular', 'calcaneal', 'medial-plantar', 'lateral-plantar'] as const;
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

const known = new Set<string>(CUTANEOUS_IDS);
const lowerLimb = (id: string) => known.has(id) ? id as CutaneousId : '';

/** The nerve of a skin point, or '' above the lower limb and on the arms. */
export function cutaneousAt(x: number, y: number, z: number): CutaneousId | '' {
  x = Math.abs(x);
  if (y > .724 && x > .184 || y > 1.02) return '';
  if (y < .016) return lowerLimb(mapNerveAt('taban', x, y, z));
  if (y < .075 && z >= -.05) {
    // The toes hide most of the foot from in front, so its outer edge and the first web space follow the foot itself.
    const [inner, outer] = along(FOOT, z);
    if (Math.hypot((x - .127) / .013, (z - .118) / .034) < 1) return 'deep-fibular';
    if ((x - inner) / (outer - inner) > .84) return 'sural';
    return mapNerveAt('on', x, y, z) === 'saphenous' ? 'saphenous' : 'superficial-fibular';
  }
  const [cx, cz] = along(AXIS, y), front = Math.abs(Math.atan2(x - cx, z - cz)) < Math.PI / 2;
  return lowerLimb(mapNerveAt(front ? 'on' : 'arka', x, y, z));
}

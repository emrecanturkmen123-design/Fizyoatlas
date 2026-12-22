/** Hand-drawn areas of the big sensory map on the atlas body figure (public/measurements/duyu-*.svg, 210 × 352).
 * Every area is a smooth closed curve that reaches past the outline of the body, which clips it. Later areas lie over
 * earlier ones, so two neighbours always share one border. Points are given for the right half of the drawing. */
export type Point = readonly [number, number];
export type SensoryArea = {
  id: string;
  /** Border inside the body, then the way around it outside. */ edge: readonly Point[]; around: readonly Point[];
  /** Crosses the midline: one symmetric shape. Otherwise it is drawn on both sides. */ middle?: true;
  label: readonly Point[]; /** A narrow area has its label beside the body, with a line to this point. */ point?: Point;
};
const up: readonly Point[] = [[178, 0], [105, 0]];
/** Down the gap between the arm and the hip. */
const gap: readonly Point[] = [[178, 215], [143.4, 215], [142.6, 176], [138.4, 150], [135.8, 130]];
const above = (id: string, edge: readonly Point[], ...label: Point[]): SensoryArea => ({ id, edge, around: [[178, edge[edge.length - 1][1]], ...up], middle: true, label });

export const FRONT_ROOTS: readonly SensoryArea[] = [
  // Legs, from the foot upwards. Neither leg may reach past the midline, or it would lie over the other one.
  { id: 'L5', edge: [[105, 200]], around: [[105, 352], [178, 352], [178, 200]], label: [[126.5, 292]] },
  { id: 'S1', edge: [[127.4, 308], [123.8, 318], [123.4, 327], [126.8, 333.6], [131.6, 338], [135, 341.6], [136, 344], [136, 350]], around: [[150, 350], [150, 308]], label: [[138.4, 328]], point: [126.4, 331.4] },
  { id: 'L4', edge: [[138, 243], [131, 254], [126.6, 266], [123.6, 281], [121.2, 297], [119.4, 312], [118.6, 325], [117.8, 336], [116.6, 350]], around: [[105, 350], [105, 200], [140, 200]], label: [[115.6, 284]] },
  above('L3', [[105, 266], [110, 262], [115.6, 256], [121, 246], [127, 235], [133, 226], [140, 219]], [115.6, 238]),
  above('L2', [[105, 226], [110, 223.4], [117, 217], [124, 208], [131, 200], [140, 193]], [119, 199]),
  above('L1', [[105, 199], [109.6, 196], [116, 188.6], [123, 180.4], [130, 173.6], [140, 167]], [120, 172]),
  // Trunk, from the groin upwards.
  above('T12', [[105, 170], [112, 168.8], [120, 164.6], [128, 158.8], [140, 150]], [105, 163.6]),
  above('T11', [[105, 155.6], [113, 154.8], [122, 151.4], [130, 147], [140, 141.6]], [105, 151]),
  above('T10', [[105, 145], [114, 144.2], [123, 141.4], [131, 137.8], [140, 133.6]], [105, 140.6]),
  above('T9', [[105, 134.8], [114, 134.2], [123, 132], [131, 129], [140, 125.6]], [105, 131.2]),
  above('T8', [[105, 126.2], [114, 125.8], [123, 124], [131, 121.4], [140, 118.6]], [105, 122.8]),
  above('T7', [[105, 118], [114, 117.8], [123, 116.4], [131, 114.2], [140, 112]], [105, 114.6]),
  above('T6', [[105, 110], [114, 110], [123, 109.2], [131, 107.8], [140, 106.4]], [105, 106.8]),
  above('T5', [[105, 102.6], [114, 103], [123, 102.8], [131, 102], [140, 101]], [105, 99.4]),
  above('T4', [[105, 95.6], [114, 96.2], [123, 96.8], [131, 97], [140, 97]], [105, 92.4]),
  above('T3', [[105, 88.8], [114, 89.4], [123, 90.6], [131, 92.4], [140, 95]], [105, 85.8]),
  // Arm. The inner side belongs to T2 and T1, the outer side to C5 and C6.
  { id: 'T2', edge: [[105, 82.4], [114, 83], [122, 84.4], [129, 87.2], [133.8, 92], [136.2, 99], [136, 107], [134.9, 116], [135.2, 124]], around: [...[...gap].reverse(), [178, 60], [105, 60]], middle: true, label: [[140.4, 108]] },
  { id: 'T1', edge: [[135, 121], [138.6, 124.6], [143, 125.4], [147, 123.4], [150, 119]], around: [[178, 119], ...gap], label: [[143.6, 139]] },
  { id: 'C8', edge: [[139, 161.6], [143.4, 164], [147.4, 163.2], [151, 158.6], [154, 152]], around: [[178, 152], [178, 215], [143.4, 215], [142.6, 176]], label: [[150.9, 187.2]] },
  { id: 'C7', edge: [[155.6, 215], [155, 203], [154.9, 193], [154.3, 186], [152.7, 175], [151.2, 164], [152, 156], [154, 148]], around: [[178, 148], [178, 215]], label: [[158.7, 187.4]] },
  { id: 'C6', edge: [[166.6, 196], [163.8, 187], [160, 181.4], [156.6, 174], [154, 163], [152, 151], [150, 139], [148, 128]], around: [[178, 128], [178, 196]], label: [[155.9, 149.6]] },
  { id: 'C5', edge: [[164, 139.6], [158, 142.4], [153.4, 141.4], [149.6, 136], [146.8, 127], [144.4, 116], [142.2, 104], [138.8, 93], [133.6, 85], [127, 80]], around: [[127, 60], [178, 60], [178, 139.6]], label: [[147.6, 101]] },
  // Shoulder, neck and head.
  above('C4', [[105, 78.6], [113, 79], [121, 80.4], [129, 82.4], [136.4, 82.6], [143.4, 79.6], [149, 74.6], [154, 68]], [121, 73.4]),
  above('C3', [[105, 71.4], [111, 70.4], [117, 67], [122.4, 62], [127, 55]], [105, 67.4]),
  above('C2', [[105, 63], [110, 62], [114.6, 58.8], [118.4, 54], [122, 48]], [105, 60.6]),
  above('V3', [[105, 56.2], [109, 55.8], [112.4, 52.8], [115.6, 49], [118, 45.6], [122, 43]], [105, 53.4]),
  above('V2', [[105, 48.6], [109, 48], [112.6, 44.4], [115.2, 38.6], [117.6, 32], [122, 26]], [110.4, 42.4]),
  above('V1', [[105, 43.8], [107, 42], [107.8, 38], [110.8, 35], [114.4, 33.6], [117.4, 28.6], [122, 22]], [105, 24]),
  // Genital area: S2 and S3 in front (Kenhub, Dermatomes). The perineum (S4) cannot be seen from the front.
  { id: 'S3', edge: [[105, 176.4], [109.2, 177.8], [111.8, 181.6], [112.2, 186.4], [110.6, 191.4], [107.8, 195.6], [105, 199.4]], around: [], middle: true, label: [[105, 191.8]] },
  { id: 'S2', edge: [[105, 176.4], [109.2, 177.8], [111.8, 181.6], [112.2, 186.4]], around: [[110.6, 186.9], [108.8, 187.2], [107, 187.4], [105, 187.5]], middle: true, label: [[105, 182.2]] },
];

const WIDTH = 210, n = (v: number) => +v.toFixed(2), turn = ([x, y]: Point): Point => [WIDTH - x, y];
/** A Catmull-Rom curve through the points, as cubic Béziers. */
function curve(points: readonly Point[]) {
  let d = '';
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i - 1] ?? points[i], b = points[i], c = points[i + 1], e = points[i + 2] ?? c;
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return d;
}
const lines = (points: readonly Point[]) => points.map(p => `L${n(p[0])} ${n(p[1])}`).join('');
/** Outline of an area; `side` 1 is the right half of the drawing, −1 the left. */
export function areaPath(area: SensoryArea, side: 1 | -1 = 1) {
  if (area.middle) {
    const whole = [...area.edge.map(turn).reverse(), ...area.edge.slice(area.edge[0][0] === 105 ? 1 : 0)];
    return `M${whole[0][0]} ${whole[0][1]}${curve(whole)}${lines(area.around)}${lines(area.around.map(turn).reverse())}Z`;
  }
  const at = side === 1 ? (p: Point) => p : turn, edge = area.edge.map(at);
  return `M${edge[0][0]} ${edge[0][1]}${curve(edge)}${lines(area.around.map(at))}Z`;
}
export const labelPoints = (area: SensoryArea): Point[] => area.label.flatMap(p => p[0] === 105 ? [p] : [p, turn(p)]);

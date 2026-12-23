/** Hand-drawn areas of the big sensory map on the atlas body figure (public/measurements/duyu-*.svg, 210 × 352).
 * Every area is a smooth closed curve that reaches past the outline of the body, which clips it. Later areas lie over
 * earlier ones, so two neighbours always share one border. Points are given for the right half of the drawing. */
export type Point = readonly [number, number];
export type SensoryArea = {
  id: string;
  /** Border inside the body, then the way around it outside. */ edge: readonly Point[]; around: readonly Point[];
  /** Crosses the midline: one symmetric shape. Otherwise it is drawn on both sides. */ middle?: true;
  /** The edge alone is the whole border, closed smoothly. */ loop?: true;
  label: readonly Point[]; /** A narrow area has its label beside the body, with a line to this point. */ point?: Point;
  /** One name for this area and its neighbours, written above them; `point` is then a place inside the area. */ text?: string;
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
  { id: 'T2', edge: [[105, 82.4], [114, 83], [122, 84.4], [129, 87.2], [133.8, 92], [136.2, 99], [136, 107], [134.9, 116], [135.2, 124]], around: [...[...gap].reverse(), [178, 60], [105, 60]], middle: true, label: [[139.9, 115]] },
  { id: 'T1', edge: [[135, 121], [138.6, 124.6], [143, 125.4], [147, 123.4], [150, 119]], around: [[178, 119], ...gap], label: [[143.6, 139]] },
  { id: 'C8', edge: [[139, 161.6], [143.4, 164], [147.4, 163.2], [151, 158.6], [154, 152]], around: [[178, 152], [178, 215], [143.4, 215], [142.6, 176]], label: [[150.9, 187.2]] },
  { id: 'C7', edge: [[155.6, 215], [155, 203], [154.9, 193], [154.3, 186], [152.7, 175], [151.2, 164], [152, 156], [154, 148]], around: [[178, 148], [178, 215]], label: [[158.7, 187.4]] },
  { id: 'C6', edge: [[166.6, 196], [163.8, 187], [160, 181.4], [156.6, 174], [154, 163], [152, 151], [150, 139], [148, 128]], around: [[178, 128], [178, 196]], label: [[155.5, 149.6]] },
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

/** An oval on the midline. */
const oval = (id: string, y: number, rx: number, ry: number, ...label: Point[]): SensoryArea => ({
  id, loop: true, middle: true, around: [], label, edge: Array.from({ length: 12 }, (_, i): Point => [105 + rx * Math.sin(i * Math.PI / 6), y - ry * Math.cos(i * Math.PI / 6)]),
});
/** Back of the body. At the outline every area meets its own colour of the front. */
export const BACK_ROOTS: readonly SensoryArea[] = [
  // Buttock and leg: the lumbar bands slant from the spine down and out and leave over the side of the hip, a little higher than
  // their borders in front. L5 goes on as a narrow strip on the outer side. S1 widens from the sacrum down the thigh.
  { id: 'S1', edge: [[105, 160]], around: [[178, 160], [178, 352]], middle: true, label: [[120.8, 282], [122.8, 226]] },
  { id: 'S2', edge: [[105, 165], [108.6, 170], [112.2, 179], [114.8, 191], [116.8, 204], [118, 218], [118.2, 234], [117.6, 250], [117.6, 265], [116.6, 276], [114.4, 287], [110.6, 296], [105, 300]], around: [], middle: true, label: [[112.4, 209]] },
  { id: 'L3', edge: [[105, 206], [107.8, 214], [110.2, 226], [111.4, 239], [111.8, 251], [112.6, 262], [112.6, 272], [105, 276]], around: [], label: [[105, 239]], point: [110, 241] },
  { id: 'L4', edge: [[105, 268], [109.4, 266], [112.8, 269], [113.8, 279], [114.2, 291], [115.2, 304], [116.6, 316], [116.8, 325], [114.6, 332.6], [110.6, 336], [105, 337]], around: [], label: [[105, 299]], point: [112.6, 301] },
  above('L5', [[105, 167.6], [109, 169.2], [113.8, 176.6], [118.6, 189.6], [123, 204.6], [126.8, 219], [128.4, 233], [127.8, 248], [126.6, 262], [126, 277], [125.4, 291], [125, 302], [127.4, 311]], [105, 165.3], [128.7, 268]),
  above('L4', [[105, 162.6], [109.8, 164], [115.6, 170.6], [121.8, 183], [127.4, 197], [132.4, 208.4], [142, 217]], [105, 160.2]),
  above('L3', [[105, 157.6], [110.4, 158.8], [117, 164], [124, 174.6], [130.6, 187], [135.4, 195], [142, 201]], [105, 155.2]),
  above('L2', [[105, 152.4], [111, 153.2], [118.6, 157.2], [126.6, 165.6], [133, 174.6], [142, 185]], [105, 149.9]),
  above('L1', [[105, 147], [112.4, 147.6], [121, 150.4], [129, 155.4], [135, 160.4], [141, 165.6]], [105, 144]),
  // Trunk: every band comes a little down on its way from the spine to the side.
  above('T12', [[105, 141], [114, 141.6], [123, 144], [131, 147.8], [140, 153]], [105, 137.7]),
  above('T11', [[105, 134.4], [114, 135], [123, 137.2], [131, 140.6], [140, 145.4]], [105, 131.1]),
  above('T10', [[105, 127.8], [114, 128.4], [123, 130.4], [131, 133.4], [140, 137.4]], [105, 124.6]),
  above('T9', [[105, 121.4], [114, 122], [123, 123.8], [131, 126.2], [140, 129.6]], [105, 118.3]),
  above('T8', [[105, 115.2], [114, 115.6], [123, 117.2], [131, 119.4], [140, 122]], [105, 112.1]),
  above('T7', [[105, 109], [114, 109.4], [123, 110.8], [131, 112.6], [140, 115]], [105, 106]),
  above('T6', [[105, 103], [114, 103.4], [123, 104.4], [131, 106], [140, 108]], [105, 100.1]),
  above('T5', [[105, 97.2], [114, 97.6], [123, 98.6], [131, 100], [140, 102]], [105, 94.3]),
  above('T4', [[105, 91.4], [114, 91.8], [123, 92.8], [131, 94.4], [140, 96]], [105, 88.6]),
  above('T3', [[105, 85.8], [114, 86.2], [123, 87.4], [131, 89.4], [140, 92]], [105, 83.1]),
  { id: 'T2', edge: [[105, 80.4], [114, 80.8], [122, 82.2], [129, 85.6], [133.6, 91.4], [135.8, 99], [135.8, 107], [134.9, 116], [135.2, 124]], around: [...[...gap].reverse(), [178, 60], [105, 60]], middle: true, label: [[139.6, 114], [105, 77.4]] },
  // Arm: C7 runs down the middle of the back of the forearm to the index and middle finger.
  { id: 'T1', edge: [[135, 121], [138.6, 124.6], [143, 125.4], [147, 123.4], [150, 119]], around: [[178, 119], ...gap], label: [[143, 136]] },
  { id: 'C8', edge: [[139, 161.6], [143.4, 164], [147.4, 163.2], [151, 158.6], [154, 152]], around: [[178, 152], [178, 215], [143.4, 215], [142.6, 176]], label: [[150.6, 183]] },
  { id: 'C7', edge: [[155.6, 215], [155.4, 203], [155.2, 193], [153.8, 184], [151.4, 173], [148.8, 161], [147.4, 149], [147.8, 138], [150, 128]], around: [[178, 128], [178, 215]], label: [[152.8, 158]] },
  { id: 'C6', edge: [[166.6, 196], [163.8, 187], [160.8, 181.4], [158.6, 174], [157, 163], [155.6, 151], [154, 140], [152, 128]], around: [[178, 128], [178, 196]], label: [[164.2, 179.6]] },
  { id: 'C5', edge: [[164, 138.6], [158, 141.4], [152.6, 140.8], [148.8, 136], [146.4, 127], [144.4, 116], [142.2, 104], [138.8, 93], [133.6, 84.6], [127, 77.6], [122, 73]], around: [[122, 60], [178, 60], [178, 138.6]], label: [[147.4, 101]] },
  above('C4', [[105, 72.4], [113, 73], [121, 75], [129, 78.6], [136.4, 80.8], [143.4, 79.2], [149, 74.6], [154, 68]], [105, 68], [128, 70.4]),
  above('C3', [[105, 62], [111, 62], [117, 60.2], [122, 56.6], [127, 52]], [105, 57.6]),
  above('C2', [[105, 51.6], [110, 51.6], [115, 52.4], [122, 54]], [105, 37]),
  above('V1', [[105, 18.6], [111, 19.6], [117, 23], [123, 28]], [105, 14.8]),
  // Below the coccyx S3, S4 and S5 are one small plain oval with one name; two thin lines divide it from above downwards.
  { ...oval('S3', 187, 4.6, 6.6, [105, 176.4]), text: 'S3–S5', point: [105, 182.6] },
  { id: 'S4', edge: [[105, 193.6], [107.8, 192.2], [109, 190.4], [109.6, 187], [109.3, 184.8]], around: [[105, 184.8]], middle: true, label: [] },
  { id: 'S5', edge: [[105, 193.6], [107.8, 192.2], [109, 190.4], [109.3, 189.2]], around: [[105, 189.2]], middle: true, label: [] },
];

/** The right sole from below, traced on the skin of the atlas; drawn beside the legs of the back view. */
const SOLE_AT: Point = [154.6, 311], SOLE_TURN = 17 * Math.PI / 180;
/** From the pixels of the traced picture (3500 for a metre, seen as the left sole) to the figure. */
const sole = ([px, py]: Point): Point => {
  const x = (284 - px) * .0557, y = (py - 588) * .0557, c = Math.cos(SOLE_TURN), s = Math.sin(SOLE_TURN);
  return [+(SOLE_AT[0] + x * c - y * s).toFixed(2), +(SOLE_AT[1] + x * s + y * c).toFixed(2)];
};
const SOLE: readonly Point[] = ([[147, 1012], [90, 1006], [55, 975], [40, 930], [38, 890], [46, 830], [62, 740], [78, 665], [96, 605], [120, 550], [145, 495], [163, 440], [176, 380], [208, 326], [240, 268], [262, 224], [284, 190], [306, 169], [332, 163], [356, 172], [377, 194], [402, 190], [422, 203], [435, 226], [456, 234], [471, 254], [477, 280], [496, 295], [506, 317], [510, 343], [525, 364], [527, 386], [517, 424], [502, 465], [496, 522], [482, 562], [445, 632], [418, 676], [388, 740], [348, 804], [298, 872], [238, 938], [204, 976], [176, 1002]] as Point[]).map(sole);
const TOES: readonly (readonly Point[])[] = ([[[377, 194], [366, 240], [352, 285], [332, 318]], [[435, 226], [418, 270], [404, 316], [398, 340]], [[477, 280], [458, 320], [446, 356], [440, 378]], [[510, 343], [486, 376], [470, 412], [462, 436]]] as Point[][]).map(l => l.map(sole));
const inSole = (id: string, edge: Point[], ...label: Point[]): SensoryArea => ({ id, edge: edge.map(sole), around: [], loop: true, label: label.map(sole) });
const whole: Point[] = [[-40, 60], [300, 40], [600, 200], [640, 600], [420, 1000], [150, 1100], [-60, 1020], [-60, 500]];
export const SOLE_ROOTS: readonly SensoryArea[] = [
  inSole('S1', whole, [130, 900]),
  inSole('L5', [[300, 60], [430, 130], [478, 270], [452, 400], [410, 520], [352, 620], [270, 700], [170, 730], [60, 700], [40, 560], [160, 250]], [334, 330]),
  inSole('L4', [[90, 300], [186, 344], [262, 420], [276, 520], [246, 620], [200, 700], [130, 752], [0, 740], [0, 400]], [168, 596]),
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
const closed = (points: readonly Point[]) => { const l = points.length, all = Array.from({ length: l + 3 }, (_, i) => points[(i + l - 1) % l]); let d = '';
  for (let i = 1; i <= l; i++) { const [a, b, c, e] = [all[i - 1], all[i], all[i + 1], all[i + 2] ?? all[2]]; d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`; }
  return `M${points[0][0]} ${points[0][1]}${d}Z`; };
const lines = (points: readonly Point[]) => points.map(p => `L${n(p[0])} ${n(p[1])}`).join('');
/** Outline of an area; `side` 1 is the right half of the drawing, −1 the left. */
export function areaPath(area: SensoryArea, side: 1 | -1 = 1) {
  if (area.middle && area.loop) return closed(area.edge);
  if (area.middle) {
    const whole = [...area.edge.map(turn).reverse(), ...area.edge.slice(area.edge[0][0] === 105 ? 1 : 0)];
    return `M${whole[0][0]} ${whole[0][1]}${curve(whole)}${lines(area.around)}${lines(area.around.map(turn).reverse())}Z`;
  }
  const at = side === 1 ? (p: Point) => p : turn, edge = area.edge.map(at);
  if (area.loop) return closed(edge);
  return `M${edge[0][0]} ${edge[0][1]}${curve(edge)}${lines(area.around.map(at))}Z`;
}
export const labelPoints = (area: SensoryArea): Point[] => area.label.flatMap(p => p[0] === 105 ? [p] : [p, turn(p)]);
/** Outline of a sole and the lines between its toes. */
export const solePaths = (side: 1 | -1) => { const at = side === 1 ? (p: Point) => p : turn; return { outline: closed(SOLE.map(at)), toes: TOES.map(l => { const q = l.map(at); return `M${q[0][0]} ${q[0][1]}${curve(q)}`; }).join('') }; };

/** An area of a skin nerve. `spot` is a point inside it; the name stands beside the body (`at`, −1 on the left half) or, without `at`, on the spot. */
export type NerveArea = Omit<SensoryArea, 'label'> & { spot: Point; at?: readonly [number, number, (1 | -1)?]; text?: string };
const nerve = (id: string, spot: Point, edge: readonly Point[], around: readonly Point[] = [], rest: Partial<NerveArea> = {}): NerveArea => ({ id, spot, edge, around, ...rest });
/** Everything above a border that crosses the midline. */
const over = (id: string, spot: Point, edge: readonly Point[], rest: Partial<NerveArea> = {}) => nerve(id, spot, edge, [[178, edge[edge.length - 1][1]], ...up], { middle: true, ...rest });
const right = (from: number, to: number): Point[] => [[178, from], [178, to]];
const arm: readonly Point[] = [...[...gap].reverse(), [178, 60], [127, 60]];

export const FRONT_NERVES: readonly NerveArea[] = [
  nerve('superficial-fibular', [124, 310], [[105, 250]], [[105, 352], [178, 352], [178, 250]], { at: [138, 306] }),
  nerve('lateral-sural', [127, 274], [[105, 292], [115, 291], [125, 294], [140, 300]], [[178, 300], [178, 245], [105, 245]], { at: [142, 272] }),
  nerve('saphenous', [115, 290], [[122, 244], [122.8, 256], [122.8, 270], [121.8, 284], [120.2, 298], [118.8, 312], [118.6, 324], [120.4, 333], [123.4, 340], [124, 350]], [[105, 350], [105, 244]], { at: [142, 290, -1] }),
  nerve('femoral', [119.6, 222], [[105, 246], [112, 250], [119, 252.6], [126, 252], [132, 249], [140, 247]], [[178, 247], [178, 160], [105, 160]], { at: [146, 236, -1] }),
  nerve('lateral-femoral-cutaneous', [131, 212], [[124, 168], [126, 182], [126.2, 198], [125.6, 214], [125.6, 229], [127.4, 241], [131, 248], [138, 251]], right(251, 168), { at: [146, 226] }),
  nerve('obturator', [111, 221], [[105, 206], [110, 205.6], [114, 210], [115.4, 219], [114.2, 229], [110.6, 236.6], [105, 239]], [], { at: [146, 220, -1] }),
  nerve('genitofemoral', [121, 176], [[107, 178], [112, 170], [120, 162], [128, 155], [133.4, 158], [132.6, 168], [128.4, 176.6], [121.4, 184], [113.6, 188.6], [108.6, 187]], [], { loop: true, at: [176, 206] }),
  nerve('ilioinguinal', [111.4, 194], [[105, 174], [109.4, 176.4], [113.4, 181.6], [115, 189], [113.6, 197], [110, 203.6], [105, 207]], [], { middle: true, at: [176, 206, -1] }),
  // Arm and hand.
  over('intercostal-lateral', [126.6, 128], [[105, 176], [109, 175], [114, 171.4], [120, 166.4], [127, 160.6], [133, 155.6], [140, 150]], { at: [164, 128, -1] }),
  nerve('intercostal-anterior', [105, 118], [[105, 174], [111, 173], [116.6, 167.6], [119.6, 158], [119.4, 144], [119.6, 128], [120.4, 110], [121.6, 94], [122, 80]], [[122, 60], [105, 60]], { middle: true, text: 'İnterkostal\nön dallar' }),
  nerve('iliohypogastric', [105, 169.6], [[105, 162.6], [110.6, 163.2], [115, 165.2], [116.2, 168], [113.4, 171.6], [109.4, 174.4], [105, 175.8]], [], { middle: true, at: [168, 159, -1] }),
  nerve('iliohypogastric', [134.4, 163], [[141, 149], [134.4, 152.4], [131, 159], [131.4, 167], [135, 173], [141, 176]], right(176, 149), { at: [168, 159, -1] }),
  nerve('medial-arm', [139.6, 112], [[127, 80], [131.4, 87], [135, 94], [136.4, 101], [136, 108], [134.9, 116], [135.2, 124]], arm, { at: [162, 108, -1] }),
  nerve('medial-forearm', [145, 146], [[135, 124], [139, 127.4], [144, 128.4], [149, 126], [154, 121]], [[178, 121], ...gap], { at: [168, 144, -1] }),
  nerve('lateral-forearm', [156, 154], [[149.4, 118], [150.6, 130], [151.6, 142], [152.8, 154], [154.2, 165], [155, 176]], right(176, 118), { at: [168, 152] }),
  nerve('median', [159.6, 184], [[142, 172.6], [148, 174], [154, 173.4], [160, 171.4], [166, 168]], [...right(168, 215), [142, 215]], { at: [176, 184] }),
  nerve('ulnar', [149.8, 184], [[153.2, 215], [153.1, 204], [153.2, 196], [153.8, 188], [153.6, 180], [152.6, 173.6], [148, 174], [142, 172.6]], [[142.6, 215]], { at: [176, 184, -1] }),
  nerve('radial-arm', [153, 124], [[163, 136], [157, 138.6], [152.4, 136.6], [149, 129], [146.8, 119], [145, 108], [143.6, 98]], right(98, 136), { at: [164, 124] }),
  nerve('axillary', [148.6, 96], [[163, 104], [157, 107.6], [150, 108], [144.6, 103.6], [140.6, 96], [136.4, 88.4], [131.6, 83], [127, 79]], [[127, 60], ...right(60, 104)], { at: [160, 94] }),
  // Trunk, neck and head.
  over('supraclavicular', [132, 74], [[105, 80], [113, 80.4], [121, 81.6], [129, 83], [136.4, 82.8], [143.4, 79.6], [149, 74.6], [154, 68]], { at: [150, 62] }),
  over('transverse-cervical', [105, 64.6], [[105, 71], [111, 70], [116.6, 66], [121, 60.6], [127, 55]], { at: [134, 56, -1] }),
  over('V3', [105, 53.2], [[105, 56.2], [109, 55.8], [112.4, 52.8], [115.6, 49], [118, 45.6], [122, 43]], { text: 'V3' }),
  nerve('great-auricular', [115.7, 50.6], [[121, 41], [116.6, 44], [114.6, 48.6], [114.6, 53], [116.8, 57.4], [122, 60]], [[130, 60], [130, 41]], { at: [134, 46] }),
  over('V2', [111, 42.4], [[105, 48.6], [109, 48], [112.6, 44.4], [115.2, 38.6], [117.6, 32], [122, 26]], { text: 'V2' }),
  over('V1', [105, 24], [[105, 43.8], [107, 42], [107.8, 38], [110.8, 35], [114.4, 33.6], [117.4, 28.6], [122, 22]], { text: 'V1' }),
  nerve('pudendal', [105, 189], [[105, 181.4], [108.2, 182.6], [109.8, 186], [109.4, 190.4], [107.6, 194.6], [105, 198.6]], [], { middle: true, at: [176, 214] }),
  nerve('deep-fibular', [130.2, 342.8], [[128.2, 350], [128.4, 342.6], [130.2, 339.2], [132, 342.6], [132.2, 350]], [], { at: [142, 326] }),
  nerve('sural', [137, 343.6], [[133.4, 337], [135.6, 341], [136, 344.6], [135.8, 350]], [[150, 350], [150, 337]], { at: [146, 340] }),
];

export const BACK_NERVES: readonly NerveArea[] = [
  nerve('medial-sural', [118.6, 286], [[105, 240]], [[105, 352], [178, 352], [178, 240]], { at: [146, 270, -1] }),
  // Only the lower third of the leg, behind and outside, and the outer edge of the foot.
  nerve('sural', [124.6, 316], [[140, 293], [131, 297.4], [125.4, 302.6], [121.8, 309.6], [120, 318], [118.8, 326], [118, 332]], [[118, 352], [178, 352], [178, 293]], { at: [146, 316, -1] }),
  nerve('lateral-sural', [126.8, 270], [[123, 244], [122.4, 258], [122.8, 270], [124.4, 281], [127, 290], [133, 296]], right(296, 244), { at: [142, 268] }),
  nerve('saphenous', [112, 292], [[113.6, 244], [114.4, 260], [114.6, 274], [114.6, 288], [115.6, 302], [116.8, 314], [116.8, 324], [114.6, 331], [105, 334]], [[105, 244]], { at: [146, 292, -1] }),
  nerve('calcaneal', [114.6, 339.6], [[105, 331.6], [112, 330.6], [117.4, 333], [119.6, 339], [119.2, 350]], [[105, 350]], { at: [146, 338, -1] }),
  nerve('posterior-femoral-cutaneous', [118, 224], [[105, 247], [110, 249], [112.4, 256], [113.8, 264], [118.2, 268.6], [122.2, 262.6], [123.2, 255], [126, 249.4], [132, 246.8], [140, 245.4]], [[178, 245], [178, 160], [105, 160]], { middle: true, at: [146, 236, -1] }),
  nerve('obturator', [108.6, 220], [[105, 204], [108.6, 206], [110.8, 214], [111.4, 223], [110.4, 231], [105, 237]], [], { at: [146, 220, -1] }),
  nerve('lateral-femoral-cutaneous', [133.6, 208], [[141, 176], [133, 181], [130.6, 194], [130.4, 208], [129.4, 222], [128, 234], [127.6, 244], [135, 250]], right(250, 176), { at: [146, 224] }),
  over('clunial', [120, 176], [[105, 196], [111, 196.4], [118, 195.6], [125, 192.6], [131, 187], [135.4, 179], [140, 170]], { at: [176, 208] }),
  nerve('iliohypogastric', [135, 165], [[141, 150], [135.6, 153.6], [132.4, 160], [132.4, 168], [135.4, 174.6], [141, 178]], right(178, 150), { at: [168, 159, -1] }),
  nerve('pudendal', [105, 187], [[105, 177.6], [108.8, 180], [110.8, 185.4], [110, 191], [107.6, 196], [105, 199.4]], [], { middle: true, at: [176, 208, -1] }),
  over('intercostal-lateral', [127.4, 118], [[105, 151], [113, 151], [121, 150], [129, 148.4], [140, 147]], { at: [164, 128, -1] }),
  nerve('medial-arm', [138.4, 114], [[127, 80], [131.4, 87], [134.6, 93], [135.8, 100], [135.6, 108], [134.9, 116], [135.2, 124]], arm, { at: [162, 108, -1] }),
  nerve('medial-forearm', [144, 148], [[135, 126], [139, 131], [143.6, 134.6], [149, 134], [154, 130]], [[178, 130], ...gap], { at: [168, 144, -1] }),
  nerve('posterior-forearm', [152.4, 156], [[146.4, 126], [146.8, 138], [148, 150], [149.8, 161], [151.6, 171], [152.6, 178]], right(178, 126), { at: [168, 158] }),
  nerve('lateral-forearm', [157.8, 146], [[153.6, 126], [154.6, 140], [156, 152], [157.8, 163], [159.4, 171], [160.4, 178]], right(178, 126), { at: [168, 144] }),
  nerve('superficial-radial', [159.4, 183], [[142, 173], [149, 174.4], [155, 174], [160, 172.6], [167, 170]], [...right(170, 215), [142, 215]], { at: [176, 178] }),
  nerve('ulnar', [149.8, 184], [[153.2, 215], [153.1, 204], [153.2, 196], [153.8, 188], [153.6, 180], [152.6, 174.2], [148, 174.4], [142, 173]], [[142.6, 215]], { at: [176, 184, -1] }),
  nerve('median', [159, 201.6], [[153.2, 215], [153.2, 199.4], [157, 198.6], [162, 198], [170, 196]], right(196, 215), { at: [176, 196] }),
  nerve('median', [168.4, 189], [[166.6, 184.6], [171, 183], [174, 188], [172, 193.4], [167.6, 193], [166, 189]], [], { loop: true, at: [176, 196] }),
  nerve('radial-arm', [147.4, 122], [[163, 137], [157, 139.4], [150, 139.4], [144.6, 135], [141.4, 127], [140, 118], [140, 108], [140.6, 98]], right(98, 137), { at: [164, 124] }),
  nerve('axillary', [146.8, 95], [[163, 104], [157, 107.6], [150, 108.4], [144, 105], [139.6, 98], [135.6, 90], [131, 84], [126, 79]], [[127, 60], ...right(60, 104)], { at: [160, 94] }),
  nerve('supraclavicular', [134, 70.6], [[109, 54], [112, 63], [116.6, 71], [122.6, 77], [131, 80], [140, 80], [147.6, 77.6], [154, 70]], [[178, 60], [178, 40], [109, 40]], { at: [150, 62] }),
  nerve('dorsal-rami', [105, 112], [[105, 152], [113, 151.8], [118.6, 148], [120.4, 138], [121, 124], [121.6, 108], [122, 94], [120.6, 80], [116, 70], [112.6, 62], [111, 52]], [[111, 40], [105, 40]], { middle: true, text: 'Spinal sinir\narka dalları' }),
  nerve('lesser-occipital', [117.2, 34], [[122, 18], [116.6, 27], [114.8, 36], [113.6, 43], [111.6, 48], [112.4, 54], [117, 57.4], [122, 57.4]], [[130, 57], [130, 18]], { at: [134, 34] }),
  nerve('great-auricular', [116.2, 48.6], [[122, 41], [117.4, 42.6], [115.4, 46], [115.4, 51], [117.2, 55], [122, 57]], [[130, 57], [130, 41]], { at: [134, 48, -1] }),
  over('greater-occipital', [105, 34], [[105, 46.6], [110, 46], [113.2, 42.6], [114.8, 36], [116.6, 27.6], [122, 18]], { at: [134, 24, -1] }),
  over('V1', [105, 14.8], [[105, 18.6], [111, 19.6], [117, 23], [123, 28]], { text: 'V1' }),
];
export const SOLE_NERVES: readonly NerveArea[] = [
  { ...inSole('medial-plantar', whole), spot: sole([300, 430]), at: [176, 294] },
  { ...inSole('lateral-plantar', [[500, 240], [470, 330], [436, 420], [396, 530], [350, 630], [300, 712], [240, 800], [420, 900], [680, 640], [660, 250], [560, 180]]), spot: sole([430, 580]), at: [176, 310] },
  { ...inSole('calcaneal', [[-20, 800], [70, 780], [160, 786], [240, 816], [330, 880], [300, 1080], [100, 1110], [-60, 1000]]), spot: sole([130, 900]), at: [176, 329] },
];

/** Points on a smooth border, close enough together to test which side of it a place is. */
function sampled(area: NerveArea | SensoryArea): Point[] {
  const p = area.edge, l = p.length, at = (i: number) => area.loop ? p[(i + l) % l] : p[Math.max(0, Math.min(l - 1, i))], out: Point[] = [];
  for (let i = 0; i < (area.loop ? l : l - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 6; k++) {
      const t = k / 6, s = 1 - t, mix = (n: 0 | 1) => s ** 3 * b[n] + 3 * s * s * t * (b[n] + (c[n] - a[n]) / 6) + 3 * s * t * t * (c[n] - (e[n] - b[n]) / 6) + t ** 3 * c[n];
      out.push([mix(0), mix(1)]);
    }
  }
  return area.loop ? out : [...out, p[l - 1], ...area.around];
}
const inside = (line: readonly Point[], x: number, y: number) => {
  let hit = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [ax, ay] = line[i], [bx, by] = line[j];
    if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};
type Border = { id: string; line: Point[]; left: number; right: number; top: number; bottom: number };
const border = (a: NerveArea): Border => {
  const line = sampled(a), xs = line.map(p => p[0]), ys = line.map(p => p[1]);
  return { id: a.id, line, left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};
const borders = new Map<readonly NerveArea[], Border[]>();
function areaOn(list: readonly NerveArea[], [x, y]: Point): string {
  let known = borders.get(list);
  if (!known) borders.set(list, known = list.map(border).reverse());
  return known.find(b => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom && inside(b.line, x, y))?.id ?? '';
}
/** The skin nerve that the map shows at a point of the atlas skin (metres; the drawing is the body seen from in front or behind). */
export function mapNerveAt(face: 'on' | 'arka' | 'taban', x: number, y: number, z: number): string {
  if (face === 'taban') return areaOn(SOLE_NERVES, sole([(Math.abs(x) - .025) * 3500, 1080 - (z + .115) * 3500]));
  return areaOn(face === 'on' ? FRONT_NERVES : BACK_NERVES, [105 + Math.abs(x) * 195, 10.7 + (1.7195 - y) * 195]);
}

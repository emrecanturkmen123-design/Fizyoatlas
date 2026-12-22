import type { RenderMesh } from './finding-render';
import data from './spine-poses.json' with { type: 'json' };

/** Poses of the spine set in Blender by scripts/spine/curves.py: one rotation vector for the joint under each vertebra. */
export type CurveId = 'kifoz' | 'lordoz' | 'skolyoz';
type Matrix = readonly number[]; // 3 rows of 4
export const CURVE_LEVELS: readonly string[] = data.levels, CURVE_VERTEBRAE: readonly string[] = data.vertebrae, CURVE_DISCS: readonly (string | null)[] = data.discs;
const pivots = data.pivots, normals = data.normals, poses = data.poses as unknown as Record<CurveId, { base: number[]; turns: number[][]; check: number[][]; angles: Record<string, number> }>;
export const curvePose = (id: CurveId) => poses[id];

/** Turn by a rotation vector about a point. */
function about(r: readonly number[], c: readonly number[]): Matrix {
  const angle = Math.hypot(...r);
  if (angle < 1e-9) return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  const [x, y, z] = r.map(v => v / angle), s = Math.sin(angle), k = Math.cos(angle), t = 1 - k;
  const m = [[t * x * x + k, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + k, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + k]];
  return m.flatMap((row, i) => [...row, c[i] - row[0] * c[0] - row[1] * c[1] - row[2] * c[2]]);
}
const times = (a: Matrix, b: Matrix): Matrix => [0, 1, 2].flatMap(i => [0, 1, 2, 3].map(j => a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0)));

/** Movement of the pelvis (first) and of every vertebra from L5 to C1 at 0–1 of the pose. */
export function curveChain(id: CurveId, amount: number): Matrix[] {
  const pose = poses[id], out = [about(pose.base.map(v => v * amount), data.hip)];
  pose.turns.forEach((turn, i) => out.push(times(out[i], about(turn.map(v => v * amount), pivots[i]))));
  return out;
}

/** Degrees between the discs named after the vertebra above them; `axis` 2 from the side, 0 from the front. */
export function cobb(chain: readonly Matrix[], upper: string, lower: string, axis: 0 | 2) {
  const lean = (level: string) => {
    const i = CURVE_LEVELS.indexOf(level), n = normals[i], sum = [0, 1, 2].map(k => [i, i + 1].reduce((s, j) => s + chain[j][k * 4] * n[0] + chain[j][k * 4 + 1] * n[1] + chain[j][k * 4 + 2] * n[2], 0));
    return Math.atan2(sum[axis], sum[1]) * 180 / Math.PI;
  };
  return lean(upper) - lean(lower);
}
const widest = (chain: readonly Matrix[], uppers: string[], lowers: string[]) => Math.max(...uppers.flatMap(a => lowers.map(b => Math.abs(cobb(chain, a, b, 0)))));
export const curveAngles = (chain: readonly Matrix[]) => ({
  kifoz: cobb(chain, 'T3', 'T12', 2), lordoz: -cobb(chain, 'T12', 'L5', 2),
  torakal: widest(chain, ['T3', 'T4', 'T5', 'T6'], ['T10', 'T11', 'T12', 'L1']), lomber: widest(chain, ['T11', 'T12', 'L1'], ['L3', 'L4', 'L5']),
});

/** A posed copy. With two movements (a disc) the surface goes over from the lower to the upper one. */
export function bend(mesh: RenderMesh, lower: Matrix, upper?: Matrix, level?: number): RenderMesh {
  const { positions: p, normals: n } = mesh, positions = new Float32Array(p.length), out = new Int16Array(n.length), c = level === undefined ? p : pivots[level], up = level === undefined ? p : normals[level];
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) {
    const share = upper ? Math.max(0, Math.min(1, .5 + ((p[i] - c[0]) * up[0] + (p[i + 1] - c[1]) * up[1] + (p[i + 2] - c[2]) * up[2]) / .008)) : 0;
    for (let k = 0; k < 3; k++) {
      const row = k * 4, move = (m: Matrix, w: number) => m[row] * p[i] + m[row + 1] * p[i + 1] + m[row + 2] * p[i + 2] + m[row + 3] * w, turn = (m: Matrix) => m[row] * n[i] + m[row + 1] * n[i + 1] + m[row + 2] * n[i + 2];
      const v = share ? move(lower, 1) * (1 - share) + move(upper!, 1) * share : move(lower, 1);
      positions[i + k] = v;
      out[i + k] = share ? turn(lower) * (1 - share) + turn(upper!) * share : turn(lower);
      low[k] = Math.min(low[k], v); high[k] = Math.max(high[k], v);
    }
  }
  return { ...mesh, part: { ...mesh.part, bounds: [low, high] }, positions, normals: out };
}
/** Middle of a vertebra's joint after the pose, for labels. */
export const curvePoint = (chain: readonly Matrix[], level: string, offset: readonly number[] = [0, 0, 0]) => {
  const i = CURVE_LEVELS.indexOf(level), q = pivots[i].map((v, k) => v + offset[k]), m = chain[i + 1];
  return [0, 1, 2].map(k => m[k * 4] * q[0] + m[k * 4 + 1] * q[1] + m[k * 4 + 2] * q[2] + m[k * 4 + 3]);
};

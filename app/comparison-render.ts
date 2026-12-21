import {
  contactShadow,
  layer,
  raster,
  rgb,
  thicken,
  type Layer,
  type RenderMesh,
  type Rgb,
  type View3,
} from "./finding-render";
import type { ComparisonFrame } from "./comparison-options";

/** Degrees, in the same direction as the saved links. */
export type ComparisonCamera = { yaw: number; pitch: number; zoom: number };
export type ComparisonItem = {
  mesh: RenderMesh;
  color: string;
  /** Belongs to the structure but not to the compared zone. */
  muted?: boolean;
};

const BONE = "#e9e2d0",
  MUSCLE = "#deb8b1",
  NERVE = "#eebe3c",
  SOFT = "#d8cdbb";
export const contextColor = (system: string) =>
  ({ skeletal: BONE, muscular: MUSCLE, nervous: NERVE })[system] ?? SOFT;

const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** Pixels per metre at which the frame fits from every side at this tilt. */
export function pixelsPerMetre(frame: ComparisonFrame, pitch: number, width: number, height: number) {
  const cos = Math.abs(Math.cos(rad(pitch))),
    sin = Math.abs(Math.sin(rad(pitch)));
  return Math.min(
    (width * 0.42) / Math.max(frame.radius, 0.034),
    (height * 0.42) / Math.max(frame.half * cos + frame.radius * sin, 0.048),
  );
}

export function comparisonView(
  center: readonly number[],
  camera: ComparisonCamera,
  fit: number,
): View3 {
  const cos = Math.cos(rad(-camera.yaw)),
    sin = Math.sin(rad(-camera.yaw));
  return {
    cos,
    sin,
    fit: fit * camera.zoom,
    cx: cos * center[0] - sin * center[2],
    cy: center[1],
    cz: sin * center[0] + cos * center[2],
    tiltCos: Math.cos(rad(camera.pitch)),
    tiltSin: Math.sin(rad(camera.pitch)),
  };
}

/** Where a point of the body lands in the picture. */
export function projectPoint(p: readonly number[], view: View3, width: number, height: number) {
  const { cos, sin, fit, cx, cy, cz = 0, tiltCos = 1, tiltSin = 0 } = view,
    y = p[1] - cy,
    z = sin * p[0] + cos * p[2] - cz;
  return [
    width / 2 + (cos * p[0] - sin * p[2] - cx) * fit,
    height / 2 - (tiltCos * y - tiltSin * z) * fit,
  ] as const;
}

/** The part of a surface between two heights, and the rest of it. */
export function splitByHeight(mesh: RenderMesh, low: number, high: number): [RenderMesh, RenderMesh] {
  const positions = [...mesh.positions],
    normals = [...mesh.normals];
  const cut = (a: number, b: number, at: number) => {
    const f = (at - positions[a * 3 + 1]) / (positions[b * 3 + 1] - positions[a * 3 + 1]);
    for (const list of [positions, normals]) for (let k = 0; k < 3; k++) list.push(list[a * 3 + k] + (list[b * 3 + k] - list[a * 3 + k]) * f);
    return positions.length / 3 - 1;
  };
  /** Divides a convex polygon at a height: [below, above]. */
  const divide = (polygon: number[], at: number): [number[], number[]] => {
    const below: number[] = [],
      above: number[] = [];
    polygon.forEach((v, i) => {
      const next = polygon[(i + 1) % polygon.length],
        under = positions[v * 3 + 1] < at;
      (under ? below : above).push(v);
      if (under !== positions[next * 3 + 1] < at) {
        const edge = cut(v, next, at);
        below.push(edge);
        above.push(edge);
      }
    });
    return [below, above];
  };
  const inside: number[] = [],
    outside: number[] = [];
  const add = (list: number[], polygon: number[]) => {
    for (let i = 2; i < polygon.length; i++) list.push(polygon[0], polygon[i - 1], polygon[i]);
  };
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const [under, rest] = divide([...mesh.indices.subarray(i, i + 3)], low),
      [middle, over] = divide(rest, high);
    add(inside, middle);
    add(outside, under);
    add(outside, over);
  }
  const shared = { ...mesh, positions: new Float32Array(positions), normals: new Int16Array(normals) };
  return [
    { ...shared, indices: new Uint32Array(inside) },
    { ...shared, indices: new Uint32Array(outside) },
  ];
}

const unit = (x: number, y: number, z: number) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
const KEY = unit(-0.5, 0.72, 0.62),
  FILL = unit(0.8, -0.05, 0.5),
  HALF = unit(KEY[0], KEY[1], KEY[2] + 1);

export type ComparisonPicture = {
  width: number;
  height: number;
  /** Device pixels per CSS pixel. */
  scale: number;
  view: View3;
  context: ComparisonItem[];
  first: ComparisonItem[];
  second: ComparisonItem[];
  /** 0 shows only the first structure, 1 only the second, .5 both. */
  mix: number;
  /** Contact shadows; left out while the model turns. */
  fine: boolean;
};

/** Surroundings are opaque and fade out at the picture's edge; the compared structures stay
 * visible through them, so nothing has to be stacked as a transparent layer. */
export function paintComparison(picture: ComparisonPicture): Uint8ClampedArray<ArrayBuffer> {
  const { scale, context, first, second, mix, fine } = picture,
    w = Math.round(picture.width * scale),
    h = Math.round(picture.height * scale),
    view = { ...picture.view, fit: picture.view.fit * scale };
  const draw = (items: ComparisonItem[], thick: boolean) => {
    const target = layer(w * h);
    items.forEach((item, i) => raster(item.mesh, i, view, w, h, target));
    if (thick) thicken(target, items.map((i) => i.mesh), w, h, Math.max(1, Math.round(scale * 1.3)));
    return target;
  };
  const around = draw(context, false),
    one = draw(first, true),
    two = draw(second, true);
  let shade: Float32Array | null = null;
  if (fine) {
    const front = layer(0);
    front.depth = one.depth.map((d, i) => Math.max(d, two.depth[i]));
    shade = contactShadow(front, around, w, h, scale);
  }

  const colors = [context, first, second].map((items) => items.map((i) => rgb(i.color))),
    muted = rgb(MUSCLE),
    out = new Uint8ClampedArray(w * h * 4),
    hw = w >> 1,
    hh = h >> 1,
    reach = Math.max(1, Math.round(scale * 0.8)),
    weights = [Math.min(1, 2 * (1 - mix)), Math.min(1, 2 * mix)],
    color: Rgb = [0, 0, 0];
  const light = (base: Rgb, target: Layer, k: number, dark: number, gloss: number) => {
    const n = target.normal,
      o = k * 3,
      l = (n[o + 2] < 0 ? -1 : 1) / (Math.hypot(n[o], n[o + 1], n[o + 2]) || 1),
      x = n[o] * l,
      y = n[o + 1] * l,
      z = n[o + 2] * l,
      key = Math.max(0, KEY[0] * x + KEY[1] * y + KEY[2] * z),
      fill = Math.max(0, FILL[0] * x + FILL[1] * y + FILL[2] * z),
      rim = 1 - z,
      body = (0.54 + 0.08 * y + 0.52 * key + 0.2 * fill) * dark * (1 - 0.2 * rim * rim),
      spot = gloss * Math.max(0, HALF[0] * x + HALF[1] * y + HALF[2] * z) ** 30 * dark;
    color[0] = base[0] * body + 255 * spot;
    color[1] = base[1] * body + 252 * spot;
    color[2] = base[2] * body + 246 * spot;
  };
  // Only a real border darkens: a surface one pixel wide would otherwise be all outline.
  const edge = (target: Layer, k: number, x: number, y: number) => {
    const { id } = target,
      d = id[k],
      left = x >= reach && id[k - reach] !== d,
      right = x < w - reach && id[k + reach] !== d,
      up = y >= reach && id[k - reach * w] !== d,
      down = y < h - reach && id[k + reach * w] !== d;
    return (left && right) || (up && down)
      ? 0.15
      : Math.min(1, (+left + +right + +up + +down) * 0.6);
  };
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++, k++) {
      let r = 0,
        g = 0,
        b = 0,
        alpha = 0;
      const dark = shade
        ? shade[Math.min(hh - 1, y >> 1) * hw + Math.min(hw - 1, x >> 1)]
        : 1;
      if (around.id[k] >= 0) {
        light(colors[0][around.id[k]], around, k, dark, 0.05);
        const line = 1 - edge(around, k, x, y) * 0.2,
          near = Math.min(x / (w * 0.14), (w - 1 - x) / (w * 0.14), y / (h * 0.14), (h - 1 - y) / (h * 0.14), 1);
        r = color[0] * line;
        g = color[1] * line;
        b = color[2] * line;
        alpha = near * near * (3 - 2 * near);
      }
      const put = (target: Layer, items: ComparisonItem[], which: 1 | 2) => {
        const id = target.id[k],
          weight = weights[which - 1];
        if (id < 0 || weight <= 0) return;
        const rest = items[id].muted,
          behind = target.depth[k] < around.depth[k] - scale * 1.2;
        light(rest ? muted : colors[which][id], target, k, behind ? 1 : dark, 0.17);
        const border = edge(target, k, x, y),
          ink = 1 - border * (behind ? 0.35 : 0.5),
          cover = (behind ? 0.5 + 0.4 * border : 1) * weight * (rest && behind ? 0.3 : 1),
          sum = cover + alpha * (1 - cover);
        r = (color[0] * ink * cover + r * alpha * (1 - cover)) / sum;
        g = (color[1] * ink * cover + g * alpha * (1 - cover)) / sum;
        b = (color[2] * ink * cover + b * alpha * (1 - cover)) / sum;
        alpha = sum;
      };
      if (one.depth[k] > two.depth[k]) {
        put(two, second, 2);
        put(one, first, 1);
      } else {
        put(one, first, 1);
        put(two, second, 2);
      }
      const o = k * 4;
      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
      out[o + 3] = alpha * 255;
    }
  return out;
}

import type { Part } from "./anatomy";

/** Draws the "find the structure" model on a plain canvas: real depth, smooth normals and soft
 * shadows, without WebGL. The quiz shows it beside the main 3D scene and also when WebGL failed,
 * so it must not need a second graphics context. Every candidate is treated the same way here;
 * the requested answer is never an input unless the caller asks to reveal it. */
export type RenderMesh = {
  part: Part;
  positions: Float32Array;
  normals: Int16Array;
  indices: Uint32Array;
};
export type Camera = { yaw: number; zoom: number; pan: number };
export type Rgb = [number, number, number];
export type Layer = { depth: Float32Array; id: Int16Array; normal: Float32Array };
export type Frame = {
  width: number;
  height: number;
  /** Device pixels per CSS pixel. */
  scale: number;
  meshes: RenderMesh[];
  candidates: RenderMesh[];
  front: Layer;
  bone: Layer;
  ghost: Layer;
  shade: Float32Array | null;
};
export type Label = {
  id: string;
  index: number;
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  onBody: boolean;
};

export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
// Neighbouring numbers get clearly different hues. Orange (chosen) and green (answer) stay free.
const PALETTE = [
  "#4f8fc9",
  "#c4688a",
  "#8672c4",
  "#3fa6ad",
  "#b9a13c",
  "#6d7f9e",
  "#c98fc2",
  "#8fb7de",
  "#a5615f",
  "#5b6bc0",
  "#9aa851",
  "#8a5a8f",
];
const CHOSEN = "#e08a2e",
  ANSWER = "#1c8f6e",
  PLAIN = "#c3d3ce";
const BONE = rgb("#e6dec4"),
  MUSCLE = rgb("#b0564c");
export const candidateColor = (index: number) => PALETTE[index % PALETTE.length];
/** Dark enough for white digits. */
export const badgeColor = (hex: string) => {
  const c = rgb(hex).map((v) => Math.round(v * 0.66));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
export const CHOSEN_BADGE = "#a3560b";
export const ANSWER_BADGE = "#11654d";

export const viewYaw = (view: string, side?: string) =>
  view === "back" ? Math.PI : view === "side" ? (side === "right" ? -1 : 1) * (Math.PI / 2) : 0;

export const layer = (n: number): Layer => ({
  depth: new Float32Array(n).fill(-Infinity),
  id: new Int16Array(n).fill(-1),
  normal: new Float32Array(n * 3),
});

/** Turned coordinates of the picture's centre, the turn itself and the pixels per metre. */
export type View3 = {
  cos: number;
  sin: number;
  fit: number;
  cx: number;
  cy: number;
  /** Looking from above or below; the exam pictures stay level. */
  cz?: number;
  tiltCos?: number;
  tiltSin?: number;
};

/** CSS-pixel margins keep free columns for the numbers on both sides. */
function projection(candidates: RenderMesh[], camera: Camera, w: number, h: number, margin: number) {
  const cos = Math.cos(camera.yaw),
    sin = Math.sin(camera.yaw);
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity;
  for (const { part } of candidates)
    for (const x of [part.bounds[0][0], part.bounds[1][0]])
      for (const z of [part.bounds[0][2], part.bounds[1][2]]) {
        const u = cos * x - sin * z;
        x0 = Math.min(x0, u);
        x1 = Math.max(x1, u);
        y0 = Math.min(y0, part.bounds[0][1]);
        y1 = Math.max(y1, part.bounds[1][1]);
      }
  const fit =
    Math.min((w - margin * 2) / Math.max(x1 - x0, 0.06), (h * 0.88) / Math.max(y1 - y0, 0.08)) *
    camera.zoom;
  const cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2 + camera.pan * (y1 - y0);
  return { cos, sin, fit, cx, cy };
}

export function raster(
  mesh: RenderMesh,
  index: number,
  view: View3,
  w: number,
  h: number,
  target: Layer,
) {
  const { cos, sin, fit, cx, cy, cz = 0, tiltCos = 1, tiltSin = 0 } = view,
    n = mesh.part.vertexCount,
    p = mesh.positions,
    q = mesh.normals,
    v = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const a = i * 3,
      o = i * 6,
      x = p[a],
      y = p[a + 1] - cy,
      z = sin * x + cos * p[a + 2] - cz,
      nz = sin * q[a] + cos * q[a + 2];
    v[o] = w / 2 + (cos * x - sin * p[a + 2] - cx) * fit;
    v[o + 1] = h / 2 - (tiltCos * y - tiltSin * z) * fit;
    v[o + 2] = (tiltSin * y + tiltCos * z) * fit;
    v[o + 3] = cos * q[a] - sin * q[a + 2];
    v[o + 4] = tiltCos * q[a + 1] - tiltSin * nz;
    v[o + 5] = tiltSin * q[a + 1] + tiltCos * nz;
  }
  const { depth, id, normal } = target,
    t = mesh.indices;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 6,
      b = t[i + 1] * 6,
      c = t[i + 2] * 6;
    const ax = v[a],
      ay = v[a + 1],
      bx = v[b],
      by = v[b + 1],
      ex = v[c],
      ey = v[c + 1];
    const area = (bx - ax) * (ey - ay) - (by - ay) * (ex - ax);
    if (Math.abs(area) < 1e-9) continue;
    const left = Math.max(0, Math.ceil(Math.min(ax, bx, ex) - 0.5)),
      right = Math.min(w - 1, Math.floor(Math.max(ax, bx, ex) - 0.5)),
      top = Math.max(0, Math.ceil(Math.min(ay, by, ey) - 0.5)),
      bottom = Math.min(h - 1, Math.floor(Math.max(ay, by, ey) - 0.5));
    if (left > right || top > bottom) continue;
    const inv = 1 / area,
      dB = (ey - ay) * inv,
      dC = -(by - ay) * inv;
    for (let y = top; y <= bottom; y++) {
      const py = y + 0.5 - ay,
        px = left + 0.5 - ax;
      let wb = (px * (ey - ay) - py * (ex - ax)) * inv,
        wc = (py * (bx - ax) - px * (by - ay)) * inv;
      for (let x = left, k = y * w + left; x <= right; x++, k++, wb += dB, wc += dC) {
        const wa = 1 - wb - wc;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const z = wa * v[a + 2] + wb * v[b + 2] + wc * v[c + 2];
        if (z <= depth[k]) continue;
        depth[k] = z;
        id[k] = index;
        const o = k * 3;
        normal[o] = wa * v[a + 3] + wb * v[b + 3] + wc * v[c + 3];
        normal[o + 1] = wa * v[a + 4] + wb * v[b + 4] + wc * v[c + 4];
        normal[o + 2] = wa * v[a + 5] + wb * v[b + 5] + wc * v[c + 5];
      }
    }
  }
}

/** Nerves are thinner than a pixel at this size; give them a body that can be seen and touched. */
export function thicken(target: Layer, candidates: RenderMesh[], w: number, h: number, size: number) {
  const thin = candidates.map((m) => m.part.system === "nervous");
  if (!thin.includes(true)) return;
  const ids = target.id.slice();
  for (let y = size; y < h - size; y++)
    for (let x = size; x < w - size; x++) {
      const k = y * w + x;
      if (ids[k] < 0 || !thin[ids[k]]) continue;
      for (let dy = -size; dy <= size; dy++)
        for (let dx = -size; dx <= size; dx++) {
          const j = k + dy * w + dx;
          if (target.id[j] >= 0 || dx * dx + dy * dy > size * size) continue;
          target.id[j] = ids[k];
          target.depth[j] = target.depth[k];
          target.normal.copyWithin(j * 3, k * 3, k * 3 + 3);
        }
    }
}

/** Soft contact shadows from the depth buffer, at half resolution. */
export function contactShadow(front: Layer, bone: Layer, w: number, h: number, scale: number) {
  const hw = w >> 1,
    hh = h >> 1,
    z = new Float32Array(hw * hh),
    raw = new Float32Array(hw * hh).fill(1);
  for (let y = 0; y < hh; y++)
    for (let x = 0; x < hw; x++) {
      const k = y * 2 * w + x * 2;
      z[y * hw + x] = Math.max(front.depth[k], bone.depth[k]);
    }
  const rings = [2.5, 6, 12].map((r) => r * scale * 0.5),
    offsets: [number, number, number][] = [];
  rings.forEach((r, ring) => {
    for (let i = 0; i < 6; i++) {
      const a = ((i + ring / 3) / 6) * Math.PI * 2;
      offsets.push([Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), r * 2]);
    }
  });
  for (let y = 0; y < hh; y++)
    for (let x = 0; x < hw; x++) {
      const d = z[y * hw + x];
      if (d === -Infinity) continue;
      let hidden = 0;
      for (const [dx, dy, r] of offsets) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= hw || ny >= hh) continue;
        const rise = (z[ny * hw + nx] - d) / r;
        // A far nearer surface is a separate object, not a crease: let its shadow fade out.
        if (rise > 0.15) hidden += Math.min(1, rise) * (rise > 3 ? 3 / rise : 1);
      }
      raw[y * hw + x] = 1 - 0.62 * Math.min(1, (hidden / offsets.length) * 1.5);
    }
  const out = new Float32Array(hw * hh),
    pass = new Float32Array(hw * hh),
    blur = (from: Float32Array, to: Float32Array, step: number) => {
      for (let i = 0; i < from.length; i++) {
        let sum = 0,
          n = 0;
        for (let o = -2; o <= 2; o++) {
          const j = i + o * step;
          if (j >= 0 && j < from.length) {
            sum += from[j];
            n++;
          }
        }
        to[i] = sum / n;
      }
    };
  blur(raw, pass, 1);
  blur(pass, out, hw);
  return out;
}

export function renderFrame(
  meshes: RenderMesh[],
  candidateIds: string[],
  camera: Camera,
  cssWidth: number,
  cssHeight: number,
  scale: number,
  margin: number,
  fine: boolean,
): Frame {
  const width = Math.round(cssWidth * scale),
    height = Math.round(cssHeight * scale),
    ids = new Set(candidateIds),
    candidates = meshes.filter((m) => ids.has(m.part.id)),
    view = projection(candidates, camera, width, height, margin * scale),
    n = width * height,
    front = layer(n),
    bone = layer(n),
    ghost = layer(n);
  meshes.forEach((mesh, i) => {
    if (!ids.has(mesh.part.id))
      raster(mesh, i, view, width, height, mesh.part.system === "muscular" ? ghost : bone);
  });
  candidates.forEach((mesh, i) => raster(mesh, i, view, width, height, front));
  thicken(front, candidates, width, height, Math.round(scale));
  return {
    width,
    height,
    scale,
    meshes,
    candidates,
    front,
    bone,
    ghost,
    shade: fine ? contactShadow(front, bone, width, height, scale) : null,
  };
}

/** Structures on their own layer, so they can be shown through whatever covers them. */
export function renderAlone(frame: Frame, ids: string[], camera: Camera, margin: number): Layer {
  const { width, height, candidates } = frame,
    out = layer(width * height),
    view = projection(candidates, camera, width, height, margin * frame.scale);
  candidates.forEach((mesh, i) => {
    if (ids.includes(mesh.part.id)) raster(mesh, i, view, width, height, out);
  });
  thicken(out, candidates, width, height, Math.round(frame.scale));
  return out;
}

const unit = (x: number, y: number, z: number) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
const KEY = unit(-0.5, 0.72, 0.62),
  FILL = unit(0.8, -0.05, 0.5),
  HALF = unit(KEY[0], KEY[1], KEY[2] + 1);

export type Paint = {
  /** Number colours are for choosing; a reference picture uses plain tissue instead. */
  plain?: boolean;
  chosen?: string;
  answers?: string[];
  /** Drawn over everything else; comes from renderAlone. */
  raised?: Layer;
};

export function paintFrame(frame: Frame, paint: Paint): Uint8ClampedArray<ArrayBuffer> {
  const { width: w, height: h, scale, front, bone, ghost, shade, candidates } = frame,
    out = new Uint8ClampedArray(w * h * 4),
    answers = new Set(paint.answers),
    colors = candidates.map((m, i) =>
      rgb(
        answers.has(m.part.id)
          ? ANSWER
          : m.part.id === paint.chosen
            ? CHOSEN
            : paint.plain
              ? PLAIN
              : candidateColor(i),
      ),
    ),
    raised = paint.raised,
    reach = Math.max(1, Math.round(scale * 0.8)),
    halo = Math.max(2, Math.round(scale * 2.2)),
    hw = w >> 1,
    hh = h >> 1;
  let r = 0,
    g = 0,
    b = 0;
  const lit = (base: Rgb, normal: Float32Array, o: number, dark: number, gloss: number) => {
    let nx = normal[o],
      ny = normal[o + 1],
      nz = normal[o + 2];
    const l = (nz < 0 ? -1 : 1) / (Math.hypot(nx, ny, nz) || 1);
    nx *= l;
    ny *= l;
    nz *= l;
    const key = Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]),
      fill = Math.max(0, nx * FILL[0] + ny * FILL[1] + nz * FILL[2]),
      edge = 1 - nz,
      amount = (0.56 + 0.08 * ny + 0.5 * key + 0.2 * fill) * dark * (1 - 0.22 * edge * edge),
      shine = gloss * Math.pow(Math.max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]), 34) * dark;
    r = base[0] * amount + 255 * shine;
    g = base[1] * amount + 252 * shine;
    b = base[2] * amount + 246 * shine;
  };
  // How much of the small neighbourhood belongs to something else: a soft outline weight.
  const border = (ids: Int16Array, k: number, x: number, y: number, size: number) => {
    const own = ids[k];
    const west = x >= size && ids[k - size] !== own,
      east = x < w - size && ids[k + size] !== own,
      north = y >= size && ids[k - size * w] !== own,
      south = y < h - size && ids[k + size * w] !== own;
    // Thin cords are all border; a full outline would leave them without their colour.
    if ((west && east) || (north && south)) return 0.2;
    return Math.min(1, (+west + +east + +north + +south) * 0.6);
  };
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++, k++) {
      const o = k * 3,
        u = (x / w - 0.5) * 2,
        v = (y / h - 0.45) * 2,
        away = Math.min(1, (u * u + v * v) * 0.42);
      // Same backdrop idea as the main scene: light centre, cooler corners.
      const br = 243 - 28 * away,
        bg = 247 - 22 * away,
        bb = 249 - 18 * away;
      let cr = br,
        cg = bg,
        cb = bb;
      const dark = shade
        ? shade[Math.min(hh - 1, y >> 1) * hw + Math.min(hw - 1, x >> 1)]
        : 1;
      const isBone = bone.id[k] >= 0;
      if (isBone) {
        lit(BONE, bone.normal, o, dark, 0.05);
        const line = border(bone.id, k, x, y, reach) * 0.22;
        cr = r * (1 - line);
        cg = g * (1 - line);
        cb = b * (1 - line);
      }
      if (ghost.id[k] >= 0 && ghost.depth[k] > bone.depth[k]) {
        const nz = Math.abs(ghost.normal[o + 2]),
          l = Math.hypot(ghost.normal[o], ghost.normal[o + 1], nz) || 1,
          rim = 1 - nz / l,
          alpha = 0.1 + 0.3 * rim * rim;
        cr += (MUSCLE[0] - cr) * alpha;
        cg += (MUSCLE[1] - cg) * alpha;
        cb += (MUSCLE[2] - cb) * alpha;
      }
      // The long bones leave the picture softly instead of being cut by the frame.
      const rimY = Math.min(y, h - 1 - y) / (h * 0.1),
        fade = rimY < 1 ? rimY * rimY * (3 - 2 * rimY) : 1;
      cr = br + (cr - br) * fade;
      cg = bg + (cg - bg) * fade;
      cb = bb + (cb - bb) * fade;
      const own = front.id[k];
      if (own >= 0) {
        const behind = front.depth[k] < bone.depth[k] - scale,
          line = border(front.id, k, x, y, reach);
        lit(colors[own], front.normal, o, behind ? 1 : dark, 0.16);
        const alpha = behind ? 0.4 + 0.45 * line : 1,
          ink = behind ? 1 - 0.3 * line : 1 - 0.5 * line;
        cr += (r * ink - cr) * alpha;
        cg += (g * ink - cg) * alpha;
        cb += (b * ink - cb) * alpha;
      }
      if (raised) {
        const mine = raised.id[k];
        if (mine >= 0) {
          lit(colors[mine], raised.normal, o, 1, 0.2);
          const line = border(raised.id, k, x, y, reach) * 0.6;
          cr = r * (1 - line);
          cg = g * (1 - line);
          cb = b * (1 - line);
        } else {
          const near =
            (x >= halo && raised.id[k - halo] >= 0) ||
            (x < w - halo && raised.id[k + halo] >= 0) ||
            (y >= halo && raised.id[k - halo * w] >= 0) ||
            (y < h - halo && raised.id[k + halo * w] >= 0);
          if (near) {
            cr += (255 - cr) * 0.9;
            cg += (255 - cg) * 0.9;
            cb += (255 - cb) * 0.9;
          }
        }
      }
      const at = k * 4;
      out[at] = cr;
      out[at + 1] = cg;
      out[at + 2] = cb;
      out[at + 3] = 255;
    }
  return out;
}

const crosses = (a: Label, b: Label) => {
  const side = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) =>
    Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return (
    side(a.x, a.y, a.anchorX, a.anchorY, b.x, b.y) !==
      side(a.x, a.y, a.anchorX, a.anchorY, b.anchorX, b.anchorY) &&
    side(b.x, b.y, b.anchorX, b.anchorY, a.x, a.y) !==
      side(b.x, b.y, b.anchorX, b.anchorY, a.anchorX, a.anchorY)
  );
};

/** Places each number on its own structure when it fits there, otherwise in a side column with a
 * leader that ends on a visible point of the structure. Leaders never cross each other.
 * Structures that cannot be seen from this direction get no number. */
export function placeLabels(frame: Frame, radius: number): Label[] {
  const { width: w, height: h, scale, front, candidates } = frame,
    step = Math.max(1, Math.round(scale)),
    gw = Math.floor(w / step),
    gh = Math.floor(h / step),
    ids = new Int16Array(gw * gh),
    dist = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) ids[y * gw + x] = front.id[y * step * w + x * step];
  // Two-pass distance to the nearest pixel of another structure, for all structures at once.
  const relax = (k: number, x: number, y: number, dx: number, dy: number, cost: number) => {
    const nx = x + dx,
      ny = y + dy,
      j = ny * gw + nx,
      d = nx < 0 || ny < 0 || nx >= gw || ny >= gh || ids[j] !== ids[k] ? 0.5 : dist[j] + cost;
    if (d < dist[k]) dist[k] = d;
  };
  dist.fill(1e6);
  for (let y = 0, k = 0; y < gh; y++)
    for (let x = 0; x < gw; x++, k++) {
      relax(k, x, y, -1, 0, 1);
      relax(k, x, y, 0, -1, 1);
      relax(k, x, y, -1, -1, 1.41);
      relax(k, x, y, 1, -1, 1.41);
    }
  for (let y = gh - 1, k = gw * gh - 1; y >= 0; y--)
    for (let x = gw - 1; x >= 0; x--, k--) {
      relax(k, x, y, 1, 0, 1);
      relax(k, x, y, 0, 1, 1);
      relax(k, x, y, 1, 1, 1.41);
      relax(k, x, y, -1, 1, 1.41);
    }
  const best = candidates.map(() => ({ d: 0, k: -1, n: 0 }));
  for (let k = 0; k < ids.length; k++) {
    const own = ids[k];
    if (own < 0) continue;
    best[own].n++;
    if (dist[k] > best[own].d) {
      best[own].d = dist[k];
      best[own].k = k;
    }
  }
  const cssW = w / scale,
    cssH = h / scale,
    labels: Label[] = [],
    outside: Label[] = [];
  best.forEach((spot, index) => {
    if (spot.k < 0 || spot.n < 6) return;
    const anchorX = (spot.k % gw) * (step / scale),
      anchorY = Math.floor(spot.k / gw) * (step / scale),
      label = { id: candidates[index].part.id, index, x: anchorX, y: anchorY, anchorX, anchorY };
    if ((spot.d * step) / scale >= radius * 1.35) labels.push({ ...label, onBody: true });
    else outside.push({ ...label, onBody: false });
  });
  // Split by position, but never more than fit into one column.
  const room = Math.max(1, Math.floor((cssH - 8) / (radius * 2 + 2)));
  outside.sort((a, b) => a.anchorX - b.anchorX);
  const middle = cssW / 2;
  let split = outside.filter((l) => l.anchorX < middle).length;
  const even = Math.ceil(outside.length / 2),
    spread = Math.max(1, Math.floor(outside.length / 4));
  split = Math.min(Math.max(split, even - spread, outside.length - room), even + spread, room);
  [outside.slice(0, split), outside.slice(split)].forEach((column, right) => {
    column.sort((a, b) => a.anchorY - b.anchorY);
    const gap = radius * 2 + 4,
      low = radius + 4,
      high = cssH - radius - 4,
      pitch = Math.min(gap, (high - low) / Math.max(1, column.length - 1)),
      // A column that is too full for one line of numbers uses two, side by side.
      inner = pitch < radius * 1.75 ? radius * 2 + 3 : 0;
    column.forEach((l, i) => {
      const edge = radius + 6 + (i % 2) * inner;
      l.x = right ? cssW - edge : edge;
      l.y = Math.min(high, Math.max(low, l.anchorY));
    });
    // Keep numbers next to their structure, pushed apart just enough to stay readable.
    for (let i = 1; i < column.length; i++)
      column[i].y = Math.max(column[i].y, column[i - 1].y + pitch);
    for (let i = column.length - 1, limit = high; i >= 0; i--, limit -= pitch)
      column[i].y = Math.min(column[i].y, limit);
  });
  // Exchanging two crossing leaders always shortens the total, so this ends without crossings.
  for (let round = 0, changed = true; changed && round < 200; round++) {
    changed = false;
    for (let i = 0; i < outside.length; i++)
      for (let j = i + 1; j < outside.length; j++)
        if (crosses(outside[i], outside[j])) {
          const { x, y } = outside[i];
          outside[i].x = outside[j].x;
          outside[i].y = outside[j].y;
          outside[j].x = x;
          outside[j].y = y;
          changed = true;
        }
  }
  return [...outside, ...labels].sort((a, b) => a.index - b.index);
}

/** Number badge first, then the surface under the finger, then the nearest one within reach. */
export function pickAt(
  frame: Frame,
  labels: Label[],
  x: number,
  y: number,
  badge: number,
  reach: number,
) {
  let near = badge,
    found: string | undefined;
  for (const l of labels) {
    const d = Math.hypot(l.x - x, l.y - y);
    if (d <= near) {
      near = d;
      found = l.id;
    }
  }
  if (found) return found;
  const { width: w, height: h, scale, front, candidates } = frame,
    cx = Math.round(x * scale),
    cy = Math.round(y * scale),
    r = Math.round(reach * scale);
  let close = Infinity;
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const px = cx + dx,
        py = cy + dy,
        d = dx * dx + dy * dy;
      if (px < 0 || py < 0 || px >= w || py >= h || d > r * r || d >= close) continue;
      const own = front.id[py * w + px];
      if (own < 0) continue;
      close = d;
      found = candidates[own].part.id;
    }
  return found;
}

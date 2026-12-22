import type { RenderMesh } from './finding-render';

/** A surface with only the vertices its triangles use. */
function compact(source: RenderMesh, positions: number[], normals: number[], triangles: number[], id: string): RenderMesh {
  const place = new Map<number, number>(), p: number[] = [], n: number[] = [];
  const indices = Uint32Array.from(triangles, v => {
    let at = place.get(v);
    if (at === undefined) {
      place.set(v, at = place.size);
      for (let k = 0; k < 3; k++) { p.push(positions[v * 3 + k]); n.push(normals[v * 3 + k]); }
    }
    return at;
  });
  const bounds: [number[], number[]] = [[0, 1, 2].map(k => p.reduce((m, v, i) => i % 3 === k ? Math.min(m, v) : m, Infinity)), [0, 1, 2].map(k => p.reduce((m, v, i) => i % 3 === k ? Math.max(m, v) : m, -Infinity))];
  return { part: { ...source.part, id, vertexCount: place.size, indexCount: indices.length, bounds }, positions: new Float32Array(p), normals: new Int16Array(n), indices };
}

/**
 * Divides the skin into areas. `areaAt` names the area of a point; triangles on a border are halved
 * `rounds` times, so the painted edge does not follow the triangles of the model.
 */
export function splitSkin(skin: RenderMesh, areaAt: (x: number, y: number, z: number) => string, rounds = 3): Map<string, RenderMesh> {
  const positions = [...skin.positions], normals = [...skin.normals], areas: string[] = [], middles = new Map<string, number>(), found = new Map<string, number[]>();
  const area = (v: number) => areas[v] ??= areaAt(positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]);
  const middle = (a: number, b: number) => {
    const key = a < b ? `${a} ${b}` : `${b} ${a}`;
    let v = middles.get(key);
    if (v === undefined) {
      v = positions.length / 3;
      for (const list of [positions, normals]) for (let k = 0; k < 3; k++) list.push((list[a * 3 + k] + list[b * 3 + k]) / 2);
      middles.set(key, v);
    }
    return v;
  };
  const place = (a: number, b: number, c: number, left: number) => {
    const same = area(a) === area(b) && area(b) === area(c);
    if (same || !left) {
      const name = same || area(b) !== area(c) ? area(a) : area(b), list = found.get(name);
      if (list) list.push(a, b, c); else found.set(name, [a, b, c]);
      return;
    }
    const ab = middle(a, b), bc = middle(b, c), ca = middle(c, a);
    place(a, ab, ca, left - 1); place(ab, b, bc, left - 1); place(ca, bc, c, left - 1); place(ab, bc, ca, left - 1);
  };
  for (let i = 0; i < skin.indices.length; i += 3) place(skin.indices[i], skin.indices[i + 1], skin.indices[i + 2], rounds);
  return new Map([...found].map(([name, triangles]) => [name, compact(skin, positions, normals, triangles, `${skin.part.id}:${name}`)]));
}

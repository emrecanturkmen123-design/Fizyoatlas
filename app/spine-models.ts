import { useEffect, useState } from 'react';
import type { Part } from './anatomy';
import type { RenderMesh } from './finding-render';
import { decodeModelResponse } from './model-download';
import table from './spine-parts.json' with { type: 'json' };

export type SpineFile = 'disk' | 'sinir';
export type SpineMesh = RenderMesh & { info: { name: string; kind: string; form?: string; view?: string; level?: string; root?: string; side?: string } };
type Entry = { url: string; bytes: number; parts: (SpineMesh['info'] & { positions: number; normals: number; indices: number; vertexCount: number; indexCount: number; bounds: number[][] })[] };

/** Models made for Klinik > Omurga by scripts/spine/*.py. Each file is loaded only by the page that shows it. */
export const spineFile = (file: SpineFile) => (table as unknown as Record<SpineFile, Entry>)[file];
export function spineMeshes(file: SpineFile, buffer: ArrayBuffer): SpineMesh[] {
  return spineFile(file).parts.map(p => ({
    info: p,
    part: { id: 'spine:' + p.name, name: p.name, conceptId: '', system: p.kind === 'bone' ? 'skeletal' : 'nervous', chunk: 0, positions: p.positions, normals: p.normals, indices: p.indices, vertexCount: p.vertexCount, indexCount: p.indexCount, bounds: p.bounds as Part['bounds'] },
    positions: new Float32Array(buffer, p.positions, p.vertexCount * 3),
    normals: new Int16Array(buffer, p.normals, p.vertexCount * 3),
    indices: new Uint32Array(buffer, p.indices, p.indexCount),
  }));
}

const loaded = new Map<SpineFile, Promise<SpineMesh[]>>();
function load(file: SpineFile) {
  let task = loaded.get(file);
  if (!task) {
    const { url, bytes } = spineFile(file);
    task = fetch(url).then(r => decodeModelResponse(r, bytes, true)).then(buffer => spineMeshes(file, buffer)).catch(() => { loaded.delete(file); throw Error('Model yüklenemedi.'); });
    loaded.set(file, task);
  }
  return task;
}
export function useSpineModel(file: SpineFile) {
  const [meshes, setMeshes] = useState<SpineMesh[]>([]), [error, setError] = useState(''), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setError('');
    load(file).then(own => { if (active) setMeshes(own); }, e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [file, attempt]);
  return { meshes, error, loading: !meshes.length && !error, retry: () => setAttempt(n => n + 1) };
}

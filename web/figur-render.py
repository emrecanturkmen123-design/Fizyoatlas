"""Development only: renders a posed figure of the 3D atlas in Blender.
The JSON comes from mesh3d() of the capture tools and carries its camera, so a picture lies exactly on the marks of the drawing.
  FIGUR='{"samples":14}' Blender -b --factory-startup --python-exit-code 3 -P web/figur-render.py -- OUT PIXELS_PER_UNIT name.json …
It writes name-oda.png (room and shadow), name.png (patient) and name-el.png (hands); start.json@name.png gives the pale starting pose and
name~7.json one moment of a movement. web/figur-paket.py turns the pictures into the files of the site."""
import bpy, sys, json, base64, math, os
import numpy as np
from mathutils import Matrix, Vector
args = sys.argv[sys.argv.index('--') + 1:]
OUT, PX = args[0], float(args[1]); FILES = args[2:]
OPT = json.loads(os.environ.get('FIGUR', '{}'))
SAMPLES = OPT.get('samples', 96)

def arr(text, kind, width):
    a = np.frombuffer(base64.b64decode(text), dtype=kind)
    return a.reshape(-1, width) if width > 1 else a

def clip(P, R, D, F, by):
    """Cuts the triangles along by = 0 and keeps the positive side. D: columns carried along."""
    s = by[F] > 0; n = s.sum(1); keep = [F[n == 3]]
    P, R, D = [P], [R], [D]; count = len(by); cache = {}
    def cut(a, b):
        nonlocal count
        k = (min(a, b), max(a, b))
        if k not in cache:
            t = by[a] / (by[a] - by[b]); P.append((P[0][a] * (1 - t) + P[0][b] * t)[None]); R.append((R[0][a] * (1 - t) + R[0][b] * t)[None]); D.append((D[0][a] * (1 - t) + D[0][b] * t)[None]); cache[k] = count; count += 1
        return cache[k]
    extra = []
    for tri in F[(n == 1) | (n == 2)]:
        i = [k for k in range(3) if (by[tri[k]] > 0) == ((by[tri] > 0).sum() == 1)][0]; a, b, c = tri[i], tri[(i + 1) % 3], tri[(i + 2) % 3]
        ab, ac = cut(a, b), cut(a, c)
        if by[a] > 0: extra.append((a, ab, ac))
        else: extra += [(ab, b, c), (ab, c, ac)]
    if extra: keep.append(np.array(extra))
    return np.concatenate(P), np.concatenate(R), np.concatenate(D), np.concatenate(keep)

def weld(P, R, D, F):
    k = np.round(np.concatenate([P, R], 1) * 2e4).astype(np.int64); _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    F = inv[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    used, back = np.unique(F, return_inverse=True); first = first[used]
    return P[first], R[first], D[first], back.reshape(-1, 3)

def finer(P, F, extra):
    """One step of Loop's subdivision; `extra` columns are carried along in straight lines. Much faster here than the modifier."""
    n = len(P); e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); far = np.concatenate([F[:, 2], F[:, 0], F[:, 1]]); lo, hi = e.min(1).astype(np.int64), e.max(1); u, first, inv, c = np.unique(lo * n + hi, return_index=True, return_inverse=True, return_counts=True); inv = inv.reshape(-1); a, b = lo[first], hi[first]
    add = lambda at, v, m: np.stack([np.bincount(at, v[:, i], m) for i in range(3)], 1)
    apart = add(inv, P[far], len(u)); two = c == 2; mid = (P[a] + P[b]) / 2; mid[two] = (P[a] + P[b])[two] * .375 + apart[two] * .125
    # Old points: the mean of their neighbours pulls a little; along an open edge only the edge counts.
    deg = np.bincount(np.r_[a, b], minlength=n); ring = add(np.r_[a, b], P[np.r_[b, a]], n); k = np.maximum(deg, 1); w = (.625 - (.375 + .25 * np.cos(2 * np.pi / k)) ** 2) / k; Q = P * (1 - k * w)[:, None] + ring * w[:, None]
    r = ~two; ra, rb = a[r], b[r]; rd = np.bincount(np.r_[ra, rb], minlength=n); rr = add(np.r_[ra, rb], P[np.r_[rb, ra]], n); Q[rd == 2] = P[rd == 2] * .75 + rr[rd == 2] * .125; still = (rd > 0) & (rd != 2) | (c.max(initial=0) > 2) & np.isin(np.arange(n), np.r_[a[c > 2], b[c > 2]]); Q[still] = P[still]
    m = n + inv.reshape(3, -1).T; F = np.concatenate([np.c_[F[:, 0], m[:, 0], m[:, 2]], np.c_[F[:, 1], m[:, 1], m[:, 0]], np.c_[F[:, 2], m[:, 2], m[:, 1]], m])
    return np.concatenate([Q, mid]), F, {key: np.concatenate([v, (v[a] + v[b]) / 2]) for key, v in extra.items()}

def mesh(name, P, F, mat, attrs=None, sub=0, smooth=True):
    P, F, attrs = np.asarray(P, float), np.asarray(F), dict(attrs or {})
    if F.ndim == 2 and F.shape[1] == 3:
        for _ in range(min(sub, 1) if len(F) > 60000 else sub): P, F, attrs = finer(P, F, attrs)
        sub = 0
    m = bpy.data.meshes.new(name); m.vertices.add(len(P)); m.vertices.foreach_set('co', P.astype(np.float32).ravel()); k = F.shape[1]; m.loops.add(F.size); m.loops.foreach_set('vertex_index', F.astype(np.int32).ravel()); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32)); m.update(calc_edges=True)
    for key, a in attrs.items():
        v = a.ndim == 2; at = m.attributes.new(key, 'FLOAT_VECTOR' if v else 'FLOAT', 'POINT'); at.data.foreach_set('vector' if v else 'value', a.astype(np.float32).ravel())
    if smooth: m.shade_smooth()
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); m.materials.append(mat) if mat else None
    return o

def normals(P, F):
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); out = np.zeros_like(P)
    for i in range(3): np.add.at(out, F[:, i], n)
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)

CLOTHED = True; INNER = []; WHOLE = []; SPOT = []
def walls(d):
    """The atlas skin has two walls 2 mm apart. Learns the inner one from the whole resting body; kept beside the script's output for the next picture."""
    from mathutils.bvhtree import BVHTree
    import bmesh, hashlib
    R, F = arr(d['whole']['rest'], '<f4', 3).astype(float), arr(d['whole']['index'], '<u4', 1).reshape(-1, 3).astype(int); store = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'figur-' + hashlib.sha1(R.tobytes()).hexdigest()[:12] + '.npz')
    WHOLE[:] = [BVHTree.FromPolygons(R.tolist(), F.tolist())]
    if os.path.exists(store): z = np.load(store); R, F = z['R'], z['F']
    else:
        R, _, _, F = weld(R, R, R, F); b = bmesh.new(); vs = [b.verts.new(p) for p in R]; seen = set()
        for f in F:
            k = tuple(sorted(f))
            if k not in seen: seen.add(k); b.faces.new([vs[i] for i in f])
        bmesh.ops.recalc_face_normals(b, faces=b.faces); b.verts.index_update(); F = np.array([[v.index for v in f.verts] for f in b.faces]); b.free(); k = outer(R, F)[0]
        if k.sum() < len(F) * .3: F = F[:, ::-1].copy(); k = outer(R, F)[0]
        c = parts(F[k], len(R)); u, n = np.unique(c[F[k][:, 0]], return_counts=True); out = k & (c[F[:, 0]] == u[n.argmax()]); F = F[~out]; np.savez(store, R=R, F=F)
    INNER[:] = [BVHTree.FromPolygons(R.tolist(), F.tolist())]

def mend(R, F, body):
    """Leaves out the inner wall, turns the faces outwards and, on the trunk, closes the hole where a resting hand touched the thigh."""
    import bmesh
    m = R[F].mean(1); F = F[[INNER[0].find_nearest(Vector(q))[3] > 1e-4 for q in m]]
    b = bmesh.new(); vs = [b.verts.new(p) for p in R]; seen = set()
    for f in F:
        k = tuple(sorted(f))
        if k not in seen: seen.add(k); b.faces.new([vs[i] for i in f])
    if body: new = bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary and all(.62 < v.co.y < .96 for v in e.verts)], sides=0)['faces']; bmesh.ops.triangulate(b, faces=new)
    bmesh.ops.recalc_face_normals(b, faces=b.faces); b.verts.index_update(); F = np.array([[v.index for v in f.verts] for f in b.faces]); b.free()
    # The faces of an open piece look away from the wall behind them.
    m, n = R[F].mean(1), np.cross(R[F[:, 1]] - R[F[:, 0]], R[F[:, 2]] - R[F[:, 0]]); c = parts(F, len(R))[F[:, 0]]; out = np.zeros(len(F))
    for i in range(0, len(F), 3): q = INNER[0].find_nearest(Vector(m[i])); out[i] = np.dot(m[i] - np.array(q[0]), n[i]) if q[3] < .004 else 0
    for u in np.unique(c):
        if out[c == u].sum() < 0: F[c == u] = F[c == u][:, ::-1]
    return F

def parts(F, N):
    p = np.arange(N)
    while True:
        m = p[F].min(1); q = p.copy()
        for i in range(3): np.minimum.at(q, F[:, i], m)
        q = q[q]
        if (q == p).all(): return p
        p = q

pieces = parts
def outer(R, F):
    """The atlas skin is a shell with two walls 2 mm apart. Keeps the wall that can see out of the body in the resting pose."""
    from mathutils.bvhtree import BVHTree
    t = BVHTree.FromPolygons(R.tolist(), F.tolist()); a, b, c = R[F[:, 0]], R[F[:, 1]], R[F[:, 2]]; n = np.cross(b - a, c - a); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); m = (a + b + c) / 3
    g = np.random.default_rng(3); d = g.normal(size=(24, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); sees = np.zeros(len(F))
    for i in range(len(F)):
        o = Vector(m[i] + n[i] * 2e-4)
        for q in d:
            q = q if q @ n[i] > 0 else -q
            if t.ray_cast(o, Vector(q))[0] is None: sees[i] += 1
    # Neighbours vote, but not across the sharp turn where one wall becomes the other, so an armpit stays with its own wall.
    v = sees / len(d); e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); f = np.tile(np.arange(len(F)), 3); o = np.lexsort((e[:, 1], e[:, 0])); same = (e[o][1:] == e[o][:-1]).all(1); A, C = f[o][:-1][same], f[o][1:][same]; w = np.clip(np.einsum('ij,ij->i', n[A], n[C]), 0, 1) ** 2
    k = np.bincount(A, w, len(F)) + np.bincount(C, w, len(F)) + .02
    for _ in range(150): v = .97 * (np.bincount(A, w * v[C], len(F)) + np.bincount(C, w * v[A], len(F)) + .02 * v) / k + .03 * sees / len(d)
    return v > .1, v

def rim(F):
    e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, n = np.unique(e, axis=0, return_counts=True); return u[n == 1]

def hem(P, F, n, rounds=40):
    """Smooths an open edge along the surface; `n` keeps it from sinking in."""
    u = rim(F); two = np.bincount(u.ravel(), minlength=len(P)) == 2; P = P.copy()
    for i in range(rounds):
        s = np.zeros_like(P); np.add.at(s, u[:, 0], P[u[:, 1]]); np.add.at(s, u[:, 1], P[u[:, 0]]); d = s / 2 - P; d -= n * np.einsum('ij,ij->i', d, n)[:, None]; P[two] += .5 * d[two]
    return P

def relax(P, F, rounds, k=.5, pin=None):
    """Smooths the coarse mesh without shrinking it (Taubin)."""
    e = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); deg = np.bincount(e.ravel(), minlength=len(P)).astype(float)
    side = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); u, c = np.unique(np.sort(side, 1), axis=0, return_counts=True); rim = np.zeros(len(P), bool); rim[u[c == 1].ravel()] = True
    P = P.copy()
    for step in range(rounds * 2):
        s = np.zeros_like(P); np.add.at(s, e[:, 0], P[e[:, 1]]); np.add.at(s, e[:, 1], P[e[:, 0]]); d = s / deg[:, None] - P; d[rim] = 0
        if pin is not None: d *= pin[:, None]
        P += d * (k if step % 2 == 0 else -k * 1.04)
    return P

# ---------- materials ----------
def rgb(h, a=1.):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [a]
class Mat:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.b = next(n for n in s.t.nodes if n.type == 'BSDF_PRINCIPLED')
    def node(s, kind, **k):
        n = s.t.nodes.new(kind)
        for a, v in k.items():
            if isinstance(a, str) and a.startswith('in_'):
                key = a[3:]; key = int(key) if key.isdigit() else key; n.inputs[key].default_value = v
            else: setattr(n, a, v)
        return n
    def link(s, a, b): s.t.links.new(a, b)
    def put(s, **k):
        for a, v in k.items(): s.b.inputs[a.replace('_', ' ')].default_value = v
        return s
def skin_material(name, base, warm, dark):
    m = Mat(name); m.put(Roughness=.52); m.b.inputs['Specular IOR Level'].default_value = .32; m.b.inputs['Subsurface Weight'].default_value = .22; m.b.inputs['Subsurface Radius'].default_value = (1, .35, .18); m.b.inputs['Subsurface Scale'].default_value = .012
    rest = m.node('ShaderNodeAttribute', attribute_name='rest0'); n = m.node('ShaderNodeTexNoise', in_Scale=9., in_Detail=3.); m.link(rest.outputs['Vector'], n.inputs['Vector'])
    r = m.node('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .7; r.color_ramp.elements[0].color = rgb(warm); r.color_ramp.elements[1].color = rgb(base); m.link(n.outputs[0], r.inputs[0])
    fine = m.node('ShaderNodeTexNoise', in_Scale=420., in_Detail=2.); m.link(rest.outputs['Vector'], fine.inputs['Vector']); bump = m.node('ShaderNodeBump', in_Strength=.05, in_Distance=.001); m.link(fine.outputs[0], bump.inputs['Height']); m.link(bump.outputs[0], m.b.inputs['Normal'])
    m.link(r.outputs[0], m.b.inputs['Base Color'])
    # The inner side has a light of its own: seen through a gap in the skin it reads as a fold and not as a hole.
    side = m.node('ShaderNodeNewGeometry'); glow = m.node('ShaderNodeMath'); glow.operation = 'MULTIPLY'; glow.inputs[1].default_value = .55; m.link(side.outputs['Backfacing'], glow.inputs[0]); m.link(glow.outputs[0], m.b.inputs['Emission Strength']); m.link(r.outputs[0], m.b.inputs['Emission Color'])
    return m.m
def cloth_material(name, colour, dark, weave=900.):
    m = Mat(name); m.put(Roughness=.85); m.b.inputs['Sheen Weight'].default_value = .25; m.b.inputs['Specular IOR Level'].default_value = .2
    rest = m.node('ShaderNodeAttribute', attribute_name='rest0'); n = m.node('ShaderNodeTexNoise', in_Scale=weave, in_Detail=1.); m.link(rest.outputs['Vector'], n.inputs['Vector']); fold = m.node('ShaderNodeTexNoise', in_Scale=14., in_Detail=2.); m.link(rest.outputs['Vector'], fold.inputs['Vector'])
    b1 = m.node('ShaderNodeBump', in_Strength=.12, in_Distance=.001); m.link(n.outputs[0], b1.inputs['Height']); b2 = m.node('ShaderNodeBump', in_Strength=.35, in_Distance=.006); m.link(fold.outputs[0], b2.inputs['Height']); m.link(b1.outputs[0], b2.inputs['Normal']); m.link(b2.outputs[0], m.b.inputs['Normal'])
    # A little light of its own, so that a fold in deep shade stays cloth and does not read as a hole.
    m.b.inputs['Base Color'].default_value = m.b.inputs['Emission Color'].default_value = rgb(colour); m.b.inputs['Emission Strength'].default_value = .22
    return m.m
def plain(name, colour, rough=.5, **k):
    m = Mat(name); m.put(Roughness=rough, **k); m.b.inputs['Base Color'].default_value = rgb(colour); return m.m

SHUT = False
def lidded(name, colour, rough):
    """An eye whose upper part is the lid: without it the figure stares."""
    m = Mat(name); m.put(Roughness=rough); rest = m.node('ShaderNodeAttribute', attribute_name='rest0'); part = m.node('ShaderNodeSeparateXYZ'); m.link(rest.outputs['Vector'], part.inputs[0]); h = m.node('ShaderNodeMapRange', in_1=1.590, in_2=1.606); m.link(part.outputs['Y'], h.inputs[0])
    r = m.node('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; e = r.color_ramp.elements; e[0].position = 0; e[0].color = rgb(colour); e[1].position = .60; e[1].color = rgb('#4a3026'); x = e.new(.68); x.color = rgb('#d9a486')
    if SHUT: e[0].color = e[1].color = x.color = rgb('#d9a486'); e[1].position = .02; e.new(.10).color = rgb('#4a3026'); e.new(.24).color = rgb('#d9a486')
    m.link(h.outputs[0], r.inputs[0]); m.link(r.outputs[0], m.b.inputs['Base Color']); return m.m
def plaster():
    m = Mat('plaster'); m.put(Roughness=.9); m.b.inputs['Base Color'].default_value = rgb('#c6d1d8'); m.b.inputs['Specular IOR Level'].default_value = .1; m.b.inputs['Emission Color'].default_value = rgb('#dfe6ea'); m.b.inputs['Emission Strength'].default_value = .0; return m.m

def hair_strands(P, F, count, length, width, mat, place):
    """Short combed strands on the scalp. `place` turns the combing direction of the resting head to the posed one."""
    g = np.random.default_rng(7); a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; area = np.linalg.norm(np.cross(b - a, c - a), axis=1); t = g.choice(len(F), count, p=area / area.sum()); u, v = g.random(count), g.random(count); flip = u + v > 1; u[flip], v[flip] = 1 - u[flip], 1 - v[flip]; w = 1 - u - v
    n = normals(P, F); at = lambda q: q[F[t, 0]] * w[:, None] + q[F[t, 1]] * u[:, None] + q[F[t, 2]] * v[:, None]; root, up = at(P), at(n); up /= np.linalg.norm(up, axis=1, keepdims=True)
    comb = place @ np.array([0, -.75, .35]); comb = comb - up * (up @ comb)[:, None] + g.normal(0, .16, (count, 3)); long = length * g.uniform(.65, 1.1, count)[:, None]
    pts = np.stack([root - up * .001, root + long * (up * .3 + comb * .25), root + long * (up * .42 + comb * .62), root + long * (up * .44 + comb * 1.)], 1)
    h = bpy.data.hair_curves.new('strands'); h.add_curves([4] * count); h.attributes['position'].data.foreach_set('vector', pts.astype(np.float32).ravel()); r = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); r.data.foreach_set('value', np.tile(np.array([1, .9, .7, .25], np.float32) * width, count)); h.materials.append(mat)
    o = bpy.data.objects.new('strands', h); bpy.context.collection.objects.link(o); return o

def weld_shoulder(parts, centre, r=.19, gap=.028, thick=.010, voxel=.0025):
    """Arm, trunk and patches become one surface around the shoulder: spread by `gap`, joined, and drawn back again. Returns the parts without that ball, and the new surface."""
    import openvdb
    points, quads = [], []; n0 = 0
    for P, R, F, *_ in parts:
        F = F[(np.linalg.norm(P[F].mean(1) - centre, axis=1) < r + .035)]
        if not len(F): continue
        used, back = np.unique(F, return_inverse=True); F = back.reshape(-1, 3); Q = P[used]; n = normals(Q, F); e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); u, k, c = np.unique(np.sort(e, 1), axis=0, return_index=True, return_counts=True); open_ = e[k[c == 1]]; m = len(Q)
        points += [Q, Q - n * thick]; quads += [F + n0, F[:, ::-1] + n0 + m, np.c_[open_[:, 1], open_[:, 0], open_[:, 0] + m] + n0, np.c_[open_[:, 1], open_[:, 0] + m, open_[:, 1] + m] + n0]; n0 += 2 * m
    def solid(P, T, Q=None): return openvdb.FloatGrid.createLevelSetFromPolygons(P.astype(np.float32), triangles=T.astype(np.uint32), quads=Q if Q is not None and len(Q) else np.zeros((0, 4), np.uint32), transform=openvdb.createLinearTransform(voxelSize=voxel), halfWidth=gap / voxel + 3)
    a, t, q = solid(np.concatenate(points), np.concatenate(quads)).convertToPolygons(isovalue=gap, adaptivity=0.); b, t, q = solid(a, t, q).convertToPolygons(isovalue=-gap, adaptivity=0.)
    F = np.concatenate([np.array(t, int).reshape(-1, 3), np.array(q, int).reshape(-1, 4)[:, [0, 1, 2]], np.array(q, int).reshape(-1, 4)[:, [0, 2, 3]]]); b = np.array(b, float)
    from mathutils.kdtree import KDTree
    # Out is where the old skin says it is.
    full = [(*p[:3], p[4]) for p in parts if not p[3]]; parts = [p[:3] for p in parts if not p[3]]; P0 = np.concatenate([p[0][np.unique(p[2])] for p in parts]); R0 = np.concatenate([p[1][np.unique(p[2])] for p in parts]); near = np.linalg.norm(P0 - centre, axis=1) < r + .05; P0, R0 = P0[near], R0[near]; N0 = np.concatenate([normals(p[0], p[2])[np.unique(p[2])] for p in parts])[near]; kd = KDTree(len(P0))
    for i, q0 in enumerate(P0): kd.insert(q0, i)
    kd.balance(); idx = np.array([kd.find(q0)[1] for q0 in b]); n = normals(b, F)
    if np.median(np.einsum('ij,ij->i', n, N0[idx])[np.linalg.norm(b - P0[idx], axis=1) < .003]) < 0: F = F[:, ::-1]
    F = F[np.linalg.norm(b[F].mean(1) - centre, axis=1) < r]; used, back = np.unique(F, return_inverse=True); F = back.reshape(-1, 3); b, rest = b[used], None; b = relax(b, F, 14, .5)
    rest = np.array([(lambda f: sum(R0[i] / (q + 1e-4) for _, i, q in f) / sum(1 / (q + 1e-4) for _, i, q in f))(kd.find_n(q0, 5)) for q0 in b])
    # Towards its edge the new surface settles on the rounded old one, so that no seam shows.
    from mathutils.bvhtree import BVHTree
    trees = []
    for P, R, T in parts:
        T = T[np.linalg.norm(P[T].mean(1) - centre, axis=1) < r + .08]; used, back = np.unique(T, return_inverse=True)
        if len(used) < 4: continue
        o = mesh('tmp', relax(P, T, 2, .4)[used], back.reshape(-1, 3), None, None, 2); bpy.context.view_layer.update(); trees.append(BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    away = np.linalg.norm(b - centre, axis=1); k = np.clip((away - r + .08) / .035, 0, 1); k = k * k * (3 - 2 * k)
    for i in np.nonzero(k)[0]:
        q0 = min((t.find_nearest(b[i]) for t in trees), key=lambda h: h[3] if h[3] is not None else 9)
        if q0[3] < .009: b[i] += k[i] * (np.array(q0[0]) - b[i])
    hit = [kd.find(q0) for q0 in b]; deep = np.array([np.dot(q0 - P0[i], N0[i]) for q0, (_, i, _) in zip(b, hit)]) < -.0045; away = np.linalg.norm(b - centre, axis=1); F = F[(away < r - .008)[F].all(1)]; low = (deep[F].sum(1) > 1) & (away[F].min(1) > r - .035)
    # Only a whole strip of the inner wall goes, never single spots of the outer one.
    c = pieces(F[low], len(b))[F[low][:, 0]]; u, n = np.unique(c, return_counts=True); low[np.nonzero(low)[0][~np.isin(c, u[n > 400])]] = False; F = F[~low]; c = pieces(F, len(b))[F[:, 0]]; u, n = np.unique(c, return_counts=True); kept = []; edge = np.linalg.norm(b[F].mean(1) - centre, axis=1) > r - .05; off = {k: np.median([kd.find(q0)[2] for q0 in b[F[(c == k) & edge][::7, 0]]] or [9]) for k in u[n > 300]}
    # The joined skin is hollow: only the wall that lies on the old skin stays.
    F = F[np.isin(c, [k for k, v in off.items() if v < min(off.values()) + .003])]
    # No teeth: a triangle that hangs on by one side only goes.
    for _ in range(3): e = np.sort(np.stack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1), 2); k = e[..., 0] * len(b) + e[..., 1]; u, i, n = np.unique(k, return_inverse=True, return_counts=True); F = F[(n[i.reshape(k.shape)] == 1).sum(1) < 2]
    while True:
        many = np.bincount(rim(F).ravel(), minlength=len(b)) > 2
        if not many.any(): break
        F = F[~many[F].any(1)]
    used, back = np.unique(F, return_inverse=True); b, rest, F = b[used], rest[used], back.reshape(-1, 3)
    for P, R, F0, c in full: P, R, c, F0 = weld(*clip(P, R, c[:, None], F0, np.linalg.norm(P - centre, axis=1) - r + .004)); kept.append((P, R, F0, c[:, 0]))
    return kept, (b, rest, F)

def flesh(P, R, depth, skin, voxel=.007):
    """The rounded hull of some skin points, drawn in by `depth`."""
    import bmesh
    b = bmesh.new(); vs = [b.verts.new(q) for q in P]; h = bmesh.ops.convex_hull(b, input=vs); bmesh.ops.delete(b, geom=list({g for g in h['geom_interior'] + h['geom_unused'] if isinstance(g, bmesh.types.BMVert)}), context='VERTS'); bmesh.ops.triangulate(b, faces=b.faces); b.normal_update(); b.verts.index_update()
    Q = np.array([v.co - v.normal * depth for v in b.verts]); T = np.array([[v.index for v in f.verts] for f in b.faces]); b.free(); rest = np.repeat(R.mean(0)[None], len(Q), 0)
    o = mesh('flesh', Q, T, skin, dict(rest0=rest), 0); o.pass_index = 6 if voxel > .005 else 2; z = o.modifiers.new('v', 'REMESH'); z.mode = 'VOXEL'; z.voxel_size = voxel; z.use_smooth_shade = True; z = o.modifiers.new('s', 'SMOOTH'); z.iterations = 12

def cap(P, R, F, skin):
    """Closes the skin where a limb was cut off, with a membrane from edge to edge and, over it, the rounded hull of the cut and the skin beside it."""
    from mathutils.kdtree import KDTree
    used = np.unique(F)
    for line, loop in chains(rim(F)):
        # The opening between the legs, under the shorts, was not cut and stays as it is.
        mid = R[line].mean(0)
        if len(line) < 24 or np.ptp(P[line], 0).max() < .05 or abs(mid[0]) < .03 and .7 < mid[1] < .9: continue
        tree = KDTree(len(line)); [tree.insert(q, i) for i, q in enumerate(P[line].tolist())]; tree.balance()
        near = used[np.array([tree.find(q)[2] for q in P[used].tolist()]) < .022]; flesh(P[near], R[near], .003, skin, .004)
        Q, T = P[line], R[line]; n = len(line); rings, rests = ([X.mean(0) + (X - X.mean(0)) * (1 - k / 8) for k in range(8)] + [X.mean(0)[None]] for X in (Q, T))
        for _ in range(240):
            for k in range(1, 8): rings[k] = rings[k] * .3 + (np.roll(rings[k], 1, 0) + np.roll(rings[k], -1, 0) + rings[k - 1] + rings[k + 1]) * .175
            rings[8] = rings[7].mean(0)[None]
        V, tris, a = np.concatenate(rings), [], np.arange(n)
        for k in range(7): b = np.roll(a, -1); tris += [np.stack([a, b, b + n], 1) + k * n, np.stack([a, b + n, a + n], 1) + k * n]
        tris.append(np.stack([a + 7 * n, np.roll(a, -1) + 7 * n, np.full(n, 8 * n)], 1)); G = np.concatenate(tris); out = Q.mean(0) - P[used].mean(0)
        if np.cross(V[G[:, 1]] - V[G[:, 0]], V[G[:, 2]] - V[G[:, 0]]).sum(0) @ out < 0: G = G[:, ::-1]
        o = mesh('cap', V, G, skin, dict(rest0=np.concatenate(rests)), 0); o.pass_index = 2

def chains(e):
    """Edges in order: lists of points, and whether each closes on itself."""
    to = {}
    for a, b in e.tolist(): to.setdefault(a, []).append(b); to.setdefault(b, []).append(a)
    left, out = {tuple(sorted(x)) for x in e.tolist()}, []
    for start in sorted(to, key=lambda v: len(to[v]) == 2):
        for first in to[start]:
            if tuple(sorted((start, first))) not in left: continue
            line = [start]; at = first; left.discard(tuple(sorted((start, first))))
            while at != start:
                line.append(at); go = [q for q in to[at] if tuple(sorted((at, q))) in left]
                if len(to[at]) != 2 or not go: break
                left.discard(tuple(sorted((at, go[0])))); at = go[0]
            out.append((line, at == start))
    return out

def zipped(P, F, new, old, centre, r):
    """Joins the edge of the new shoulder (points in `new`) to the edges of the arm and the trunk around it: one skin, no seam."""
    from mathutils.kdtree import KDTree
    u = rim(F); away = np.linalg.norm(P - centre, axis=1); near = (np.abs(away - r) < .018)[u].all(1); mine = (u >= new[0]) & (u < new[1]); A = u[near & mine.all(1)]; B = u[near & ((u >= old[0]) & (u < old[1])).all(1)]
    if not len(A) or not len(B): return F
    ways = {(a, b) for f in F for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))}; lines = chains(B); where = {v: (c, k) for c, (l, _) in enumerate(lines) for k, v in enumerate(l)}; keys = list(where); kd = KDTree(len(keys)); add = []
    for i, v in enumerate(keys): kd.insert(P[v], i)
    kd.balance()
    for line, loop in chains(A):
        hit = [kd.find(P[v]) for v in line]; at = [where[keys[h[1]]] if h[2] < .020 else (-1, 0) for h in hit]; n = len(line); cuts = [i for i in range(n) if at[i][0] != at[i - 1][0]]
        if loop and not cuts: runs = [list(range(n)) + [0]]
        else:
            order = [(cuts[0] + i) % n for i in range(n)] if loop else list(range(n)); runs = [[]]
            for i in order:
                if runs[-1] and at[runs[-1][-1]][0] != at[i][0]: runs.append([])
                runs[-1].append(i)
        for run in runs:
            c = at[run[0]][0]
            if c < 0 or len(run) < 2: continue
            other, closed = lines[c]; m = len(other); k = [at[i][1] for i in run]; step = [((b - a + m / 2) % m - m / 2) if closed else b - a for a, b in zip(k, k[1:])]; way = 1 if sum(step) >= 0 else -1; far = abs(round(sum(step)))
            b = [other[(k[0] + way * i) % m] for i in range(far + 1)]; a = [line[i] for i in run]; i = j = 0; strip = []
            while i < len(a) - 1 or j < len(b) - 1:
                if j == len(b) - 1 or i < len(a) - 1 and np.linalg.norm(P[a[i + 1]] - P[b[j]]) <= np.linalg.norm(P[a[i]] - P[b[j + 1]]): strip.append((a[i], a[i + 1], b[j])); i += 1
                else: strip.append((a[i], b[j + 1], b[j])); j += 1
            add += [f[::-1] for f in strip] if (a[0], a[1]) in ways else strip
    add = np.array([f for f in add if len(set(f)) == 3], int).reshape(-1, 3); return np.concatenate([F, add])

def follow(R, P):
    """The affine move that takes the resting head to the posed one."""
    A = np.linalg.lstsq(np.c_[R, np.ones(len(R))], P, rcond=None)[0]; return lambda q: np.c_[q, np.ones(len(q))] @ A

def ear(side, skin, move, mat):
    """The atlas skin has no ears. An own simple one: rim, inner fold, hollow, the small flap in front and the lobe."""
    nr, nt = 22, 64; r = np.linspace(0, 1.12, nr)[:, None]; t = np.linspace(0, 2 * np.pi, nt, endpoint=False)[None]; y0, z0 = 1.5885, -.0205
    s, c = np.sin(t), np.cos(t); wide = .0172 * (1 - .30 * np.clip(-s, 0, 1) ** 1.3 + .06 * np.clip(s, 0, 1)); y = y0 + np.minimum(r, 1) * s * .0315; z = z0 - np.minimum(r, 1) * c * wide - .22 * (y - y0)
    g = lambda x, m, w: np.exp(-((x - m) / w) ** 2); turn = lambda a, w: np.exp((np.cos(t - a) - 1) / w ** 2)
    up = .0036 * g(r, .87, .10) * (1 - .85 * turn(np.pi * 1.5, .6)) * (1 - .55 * turn(np.pi, .45)) + .0030 * g(r, .52, .13) * np.clip(turn(.15, .95), 0, 1) - .0062 * g(np.hypot((y - y0 + .003) / .011, (z - z0 - .0035) / .0085), 0, .95) + .0046 * g(np.hypot((y - y0 + .003) / .0055, (z - z0 - .0135) / .0042), 0, 1.) + .0016 * g(np.hypot((y - y0 + .024) / .007, (z - z0 + .001) / .007), 0, 1.)
    front = z0 + .016; out = .0025 + np.clip(front - z - .22 * (y - y0), 0, None) * .52
    base = np.zeros_like(y)
    for i in range(nr):
        for j in range(nt): h = skin.ray_cast(Vector((side * .3, y[i, j], z[i, j])), Vector((-side, 0, 0)))[0]; base[i, j] = abs(h[0]) if h is not None else .066
    smooth = base.mean() * .5 + base * .5; x = smooth + out + up; x = np.where(r > 1, x - (r - 1) / .12 * np.maximum(out * .55 + .0045, x - base + .001) , x)
    Q = np.stack([side * x, np.broadcast_to(y, x.shape), np.broadcast_to(z, x.shape)], -1).reshape(-1, 3); F = []
    for i in range(nr - 1):
        for j in range(nt): a, b, c0, e = i * nt + j, i * nt + (j + 1) % nt, (i + 1) * nt + (j + 1) % nt, (i + 1) * nt + j; F += [(a, b, c0), (a, c0, e)]
    F = np.array(F)
    if side < 0: F = F[:, ::-1]
    P = move(Q); n = normals(P, F); far = move(Q + np.array([side * .01, 0, 0])) - P
    if np.einsum('ij,ij->', n, far) < 0: F = F[:, ::-1]
    o = mesh('ear', P, F, mat, dict(rest0=Q), 1); o.pass_index = 2; return o

def turned(R, P):
    """The turn that takes the resting head to the posed one."""
    a, b = R - R.mean(0), P - P.mean(0); u, _, vt = np.linalg.svd(a.T @ b); d = np.sign(np.linalg.det(vt.T @ u.T)); return vt.T @ np.diag([1, 1, d]) @ u.T

def build(path, ghost=False):
    d = json.load(open(path)); global SHUT; SHUT = bool(d.get('closed')); right, up = Vector(d['right']), Vector(d['up']); toward = right.cross(up)
    M = {k: v for k, v in dict(skin=skin_material('skin', '#e3b596', '#d79f82', '#a8593f'), hand=skin_material('hand', '#bd8a6c', '#ae7859', '#74402b'), cloth=cloth_material('cloth', '#2f7f98', '#174a5c'), sleeve=cloth_material('sleeve', '#cfdae0', '#8fa3b0'),
        hair=plain('hair', '#33221a', .55), scalp=plain('scalp', '#3c2a21', .8), brow=plain('brow', '#57402f', .8), lip=plain('lip', '#c57f6d', .42), eye=lidded('eye', '#d9cec7', .45), iris=lidded('iris', '#3d2a20', .15), wood=plain('wood', '#a9c0ca', .45), seat=cloth_material('seat', '#7d9fae', '#4d6c7a', 500.), ground=plain('ground', '#dfe9ec', .9), cue=plain('cue', '#d99a45', .5)).items()}
    from mathutils.bvhtree import BVHTree
    if ghost: M.update({k: plaster() for k in ('skin', 'hand', 'cloth', 'sleeve', 'hair', 'scalp', 'brow', 'lip', 'eye', 'iris')})
    walls(d); skins = []; LIDS = {}
    def surface(P, R, F, cloth, name, kind, p, sub=2, still=False):
        n = normals(P, F)
        if not still: P = relax(P, F, OPT.get('relax', 2), .4); n = normals(P, F)
        if kind == 'skin' and len(e := np.unique(rim(F))): ENDS.append(P[e])
        F0 = F[~(cloth[F] > .012).all(1)]; under = P - n * (np.clip((cloth - .004) / .008, 0, 1)[:, None] * .006 + (.0018 if kind == 'skin' and len(F) < 4000 else 0))
        o = mesh(name, under, F0, M[kind], dict(rest0=R), min(sub, OPT.get('sub', 2))); o.pass_index = 4 if kind == 'skin' and len(F) < 4000 else 2; o['hand'] = kind == 'hand'
        if (cloth > 0).any():
            CP, CR, CD, CF = clip(P, R, np.concatenate([n, cloth[:, None]], 1), F, cloth); CP, CR, CD, CF = weld(CP, CR, CD, CF)
            rimmed = np.bincount(rim(CF).ravel(), minlength=len(CP)) > 0; soft = relax(CP, CF, 3 if kind == 'skin' else 6, .5); soft[rimmed] = CP[rimmed]; CP = hem(soft, CF, CD[:, :3] / np.maximum(np.linalg.norm(CD[:, :3], axis=1, keepdims=True), 1e-9)) + CD[:, :3] * (.0035 if kind == 'skin' else .007)
            c = mesh(name + 'cloth', CP, CF, M['cloth' if kind == 'skin' else 'sleeve'], dict(rest0=CR), 2); s = c.modifiers.new('thick', 'SOLIDIFY'); s.thickness = .003; s.offset = -1; c['hand'] = kind == 'hand'; c.pass_index = 5
            if p.get('arm'):
                w, e = map(np.array, p['arm']); q = CP[np.unique(rim(CF))]; t = (q - w) @ (e - w); p['end'] = q[t > (t.min() + t.max()) / 2].tolist()
    for i, p in enumerate(d['pieces']):
        P, R, F = arr(p['position'], '<f4', 3).astype(float), arr(p['rest'], '<f4', 3).astype(float), arr(p['index'], '<u4', 1).reshape(-1, 3).astype(int); kind = p['kind']; name = f'{kind}{i}'
        if kind == 'box':
            lo, hi = P.min(0), P.max(0); size = hi - lo
            if size[1] > 3 * max(size[0], size[2]): lo[1] -= .014 * (lo[1] > .02); hi[1] += .014; size = hi - lo
            bpy.ops.mesh.primitive_cube_add(size=1, location=tuple((lo + hi) / 2)); o = bpy.context.object; o.scale = tuple(size); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.name = name
            floor = lo[1] < -.01 and hi[1] <= .001
            o['floor'] = bool(floor); o['room'] = p['name']; o.pass_index = 3
            b = o.modifiers.new('b', 'BEVEL'); b.width = min(.012, size.min() * .32); b.segments = 4; o.data.shade_smooth(); o.data.materials.append(M['ground'] if floor else M['cue'] if p['name'] not in ('back', 'front') else M['seat'] if size[0] > .35 and size[2] > .35 else M['wood']); continue
        keep = arr(p['keep'], '<f4', 1).astype(float) if p['keep'] else np.ones(len(P)); cloth = arr(p['cloth'], '<f4', 1).astype(float) if p['cloth'] else np.zeros(len(P))
        patch = len(P) < 5000; D = np.stack([cloth, keep], 1); P, R, D, F = weld(P, R, D, F)
        if not len(F): continue
        if kind in ('skin', 'hand'): F = mend(R, F, kind == 'skin' and len(F) > 4000)
        P, R, D, F = clip(P, R, D, F, D[:, 1]); P, R, D, F = weld(P, R, D, F)
        if kind == 'skin' and OPT.get('elbow'):
            # The skin model is open at the point of the elbow; with the hands behind the head one looks into it.
            ways = {(a_, b_) for f in F for a_, b_ in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))}
            for line, loop in chains(rim(F)):
                c_ = R[line].mean(0)
                if len(line) < 6 or abs(c_[0]) < .19 or not 1.05 < c_[1] < 1.18 or np.ptp(R[line], 0).max() > .09: continue
                k = len(P); out = P[line].mean(0) - P[(np.linalg.norm(R - c_, axis=1) < .09)].mean(0); out = out / max(np.linalg.norm(out), 1e-6); turn = (line[0], line[1]) in ways
                P, R, D = np.r_[P, (P[line].mean(0) + out * .007)[None]], np.r_[R, c_[None]], np.r_[D, D[line].mean(0)[None]]; F = np.r_[F, [(b_, a_, k) if turn else (a_, b_, k) for a_, b_ in zip(line, list(line[1:]) + [line[0]])]]
        cloth = D[:, 0]
        if not len(F): continue
        if kind == 'skin': skins.append((P, R, F, cloth, name, patch))
        elif kind == 'hand': surface(P, R, F, cloth, name, kind, p)
        else:
            if kind in ('eye', 'iris') and SHUT:
                # A closed lid is one smooth skin over the ball and the iris.
                side = np.sign(R[:, 0].mean()); LIDS.setdefault(side, []).append(R)
                if len(LIDS[side]) < 2: continue
                import bmesh
                b = bmesh.new(); vs = [b.verts.new(q) for q in np.concatenate(LIDS[side])]; h = bmesh.ops.convex_hull(b, input=vs); bmesh.ops.delete(b, geom=list({g for g in h['geom_interior'] + h['geom_unused'] if isinstance(g, bmesh.types.BMVert)}), context='VERTS'); bmesh.ops.triangulate(b, faces=b.faces); b.verts.index_update()
                R = np.array([v.co for v in b.verts]); F = np.array([[v.index for v in f.verts] for f in b.faces]); b.free(); kind = 'eye'
            if kind in ('eye', 'iris'): P = move(R + np.array([0, 0, .0028]))
            o = mesh(name, P, F, M['scalp' if kind == 'hair' else kind], dict(rest0=R), 1)
            if kind == 'eye' and SHUT: o.pass_index = 8
            if kind == 'hair':
                move = follow(R, P)
                for side in (1, -1): ear(side, WHOLE[0], move, M['skin'])
            if kind == 'hair' and not ghost: o.pass_index = 1; hair_strands(P, F, OPT.get('hair', 60000), .011, .00022, M['hair'], turned(R, P))
    if skins:
        trunk = BVHTree.FromPolygons(skins[0][0].tolist(), skins[0][2].tolist())
        for P, R, F, _, _, patch in skins[1:]:
            if not patch: continue
            # A patch of the armpit faces the way the trunk beside it does.
            m, q = P[F].mean(1), np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); c = parts(F, len(P))[F[:, 0]]; vote = np.array([np.dot(trunk.find_nearest(Vector(x))[1], y) for x, y in zip(m, q)])
            for u in np.unique(c):
                if vote[c == u].sum() < 0: F[c == u] = F[c == u][:, ::-1]
        balls = []; before = [(skins[0][0][np.unique(skins[0][2])], skins[0][1][np.unique(skins[0][2])])]
        for side in (1, -1):
            joint = np.array([side * .165, 1.375, -.02]); arms = [k for k in skins[1:] if not k[5] and len(k[2]) and np.median(k[1][np.unique(k[2])][:, 0]) * side > .1]
            if not arms: continue
            A = max(arms, key=lambda k: len(k[2])); v = np.unique(A[2]); before.append((A[0][v], A[1][v])); way = A[0][v].mean(0) - A[0][v[np.argsort(np.linalg.norm(A[1][v] - joint, axis=1))[:120]]].mean(0); BALL = OPT.get('ball', .215 if way[1] > -.6 * np.linalg.norm(way) else .19); v = v[np.argsort(np.linalg.norm(A[1][v] - joint, axis=1))[:120]]; kept, (b, rest, F) = weld_shoulder([(k[0], k[1], k[2], k[5], k[3]) for k in skins], A[0][v].mean(0), BALL, OPT.get('gap', .045))
            skins = [(*q, *k[4:]) for q, k in zip(kept, [k for k in skins if not k[5]])]; balls.append((b, rest, F, A[0][v].mean(0), BALL))
        whole = [k for k in skins if len(k[2])]
        if balls:
            sets = [k[:4] for k in whole] + [(b, rest, F, np.zeros(len(b))) for b, rest, F, *_ in balls]; at = np.cumsum([0] + [len(k[0]) for k in sets]); P, R, F, c = np.concatenate([k[0] for k in sets]), np.concatenate([k[1] for k in sets]), np.concatenate([k[2] + n for k, n in zip(sets, at)]), np.concatenate([k[3] for k in sets])
            for i, ball in enumerate(balls): F = zipped(P, F, (at[len(whole) + i], at[len(whole) + i + 1]), (0, at[len(whole)]), ball[3], ball[4])
            # What is still open there, a finger wide at most, is closed.
            for ball in balls:
                u = rim(F); u = u[(np.linalg.norm(P - ball[3], axis=1) < ball[4] + .04)[u].all(1)]; ways = {(a, b) for f in F for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))}
                for line, loop in chains(u):
                    if not loop and len(line) > 3 and np.linalg.norm(P[line[0]] - P[line[-1]]) > .02 or len(line) < 3 or np.ptp(P[line], 0).max() > .07: continue
                    k = len(P); P, R, c = np.r_[P, P[line].mean(0)[None]], np.r_[R, R[line].mean(0)[None]], np.r_[c, c[line].mean()]; turn = (line[0], line[1]) in ways; F = np.r_[F, [(b, a, k) if turn else (a, b, k) for a, b in zip(line, line[1:] + line[:1])]]
            # Splinters of the old armpit hang loose in the air.
            k = parts(F, len(P))[F[:, 0]]; u, n = np.unique(k, return_counts=True); mid_ = P[F].mean(1); near = np.min([np.linalg.norm(mid_ - ball[3], axis=1) - ball[4] for ball in balls], 0) < .06; F = F[~(np.isin(k, u[n < 600]) & near)]
            # A torn corner of the shoulder that turns its inner side to the viewer goes; the filling under it stays.
            from mathutils.bvhtree import BVHTree
            look = np.cross(d['up'], d['right']); look = look / np.linalg.norm(look)
            for _ in range(OPT.get('peel', 6)):
                e = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]) @ look; mid_ = P[F].mean(1); near = np.min([np.linalg.norm(mid_ - ball[3], axis=1) - ball[4] for ball in balls], 0) < .07
                back = np.nonzero((e > 0) & near)[0]; t = BVHTree.FromPolygons(P.tolist(), F.tolist()); away = [i for i in back if (t.ray_cast(Vector(mid_[i] - look * 5), Vector(look))[2]) == i]
                if not away: break
                F = np.delete(F, away, 0)
            if OPT.get('speck'): SPOT.extend(P[np.unique(F)][np.min([np.linalg.norm(R[np.unique(F)] - np.array([q * .165, y, -.02]), axis=1) for q in (1, -1) for y in (1.375, 1.25)], 0) < OPT['speck']])
            surface(P, R, F, c, 'body', 'skin', {})
        else:
            for P, R, F, c, nm, _ in whole: surface(P, R, F, c, nm, 'skin', {})
        if d.get('cap'):
            for P, R, F, *_ in whole: cap(P, R, F, M['skin'])
        # Flesh under the skin: a gap in a deep armpit shows a fold and not the inside of the body.
        if OPT.get('joint'):
            for side in (1, -1):
                Q, T = np.concatenate([k[0] for k in before]), np.concatenate([k[1] for k in before]); got = np.linalg.norm(T - np.array([side * .165, 1.375, -.02]), axis=1) < OPT['joint']
                if got.sum() > 60: flesh(Q[got], T[got], .004, M['skin'], .006)
        for n, (Q, T) in enumerate(before if len(before) > 1 else before * 2):
            for s_ in (1, -1):
                x_, y_ = T[:, 0] * s_, T[:, 1]; got = (x_ > (.19 if n else .035)) & (x_ < (.6 if n else .155)) & (y_ > (1.16 if n else 1.12)) & (y_ < (1.36 if n else 1.38))
                if got.sum() > 60: flesh(Q[got], T[got], (.007 if len(before) > 1 else .013) if n else .009, M[OPT.get('flesh', 'skin')])
        if OPT.get('palm'):
            # The same for a closed fist.
            for Q, T in [(k[0][np.unique(k[2])], k[1][np.unique(k[2])]) for k in whole]:
                for s_ in (1, -1):
                    got = (T[:, 0] * s_ > .215) & (T[:, 1] > OPT['palm'][0]) & (T[:, 1] < OPT['palm'][1])
                    if got.sum() > 60: flesh(Q[got], T[got], OPT['palm'][2], M[OPT.get('flesh', 'skin')], .004)
    # Shorts span the groin: without this sheet a seated figure shows a pit between the thighs.
    if skins and not OPT.get('nolap'):
        import bmesh
        P, R, c = (np.concatenate([k[i][np.unique(k[2])] for k in skins if len(k[2])]) for i in (0, 1, 3)); part = lambda lo, hi, s=0: P[(R[:, 1] > lo) & (R[:, 1] < hi) & (np.abs(R[:, 0]) < .19) & (R[:, 0] * s >= 0)]; sits = False
        for s in (1, -1):
            a, b, e = part(1.0, 1.06), part(.88, .94), part(.56, .66, s)
            if min(len(a), len(b), len(e)) > 20: u, v = b.mean(0) - a.mean(0), e.mean(0) - b.mean(0); sits = sits or u @ v < .72 * np.linalg.norm(u) * np.linalg.norm(v)
        for wide, low, high in ((.135, .66, .925), (.19, .86, 1.1)) if sits and OPT.get('lap', 1) else ():
            m = (c > .004) & (np.abs(R[:, 0]) < wide) & (R[:, 1] > low) & (R[:, 1] < high)
            if m.sum() < 50: continue
            b = bmesh.new(); vs = [b.verts.new(q) for q in P[m]]; h = bmesh.ops.convex_hull(b, input=vs); bmesh.ops.delete(b, geom=list({g for g in h['geom_interior'] + h['geom_unused'] if isinstance(g, bmesh.types.BMVert)}), context='VERTS'); bmesh.ops.triangulate(b, faces=b.faces); b.verts.index_update(); Q = np.array([v.co for v in b.verts]); T = np.array([[v.index for v in f.verts] for f in b.faces]); b.free()
            o = mesh('lap', Q, T, M['cloth'], dict(rest0=Q), 0); o.pass_index = 5; z = o.modifiers.new('v', 'REMESH'); z.mode = 'VOXEL'; z.voxel_size = .006; z.use_smooth_shade = True; z = o.modifiers.new('s', 'SMOOTH'); z.iterations = 40
    # Camera: the drawing's own frame.
    x, y, w, h = d['box']; k = d['scale']; zero = Vector(d['zero']); mid = zero + right * ((x + w / 2 - d['at'][0]) / k) - up * ((y + h / 2 - d['at'][1]) / k)
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = max(w, h) / k; cam.clip_end = 40; co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co)
    co.matrix_world = Matrix.Translation(mid + toward * 6) @ Matrix((right, up, toward)).transposed().to_4x4(); sc = bpy.context.scene; sc.camera = co
    sc.render.resolution_x = round(w * PX); sc.render.resolution_y = round(h * PX); sc.render.resolution_percentage = 100
    span = w / k
    def area(at, power, size, colour):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = power * span * span; l.size = size * span; l.color = colour; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); pos = mid + (right * at[0] + up * at[1] + toward * at[2]) * span; o.location = pos; o.rotation_euler = (mid - pos).to_track_quat('-Z', 'Y').to_euler()
    area((.1, .05, 1.5), 4, .8, (1, .98, .96)); area((-.75, .95, 1.1), 24, .55, (1, .965, .92)); area((1.1, .25, .9), 7, .9, (.88, .94, 1)); area((.7, .8, -.9), 16, .5, (1, .97, .94))
    world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True; bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.93, .95, 1, 1); bg.inputs[1].default_value = OPT.get('sky', .45)
    return d, mid, span

def settings():
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles
    if OPT.get('cpu'): c.device = 'CPU'
    else:
     try:
         pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.kernel_optimization_level = 'OFF'; pr.get_devices()  # tailor-made kernels cost more than they save here
         for x in pr.devices: x.use = True
         c.device = 'GPU'
     except Exception as e: print('CPU', e)
    sc.render.use_persistent_data = True; c.denoising_use_gpu = not OPT.get('cpu')
    c.samples = SAMPLES; c.use_denoising = True; c.max_bounces = 5; sc.render.film_transparent = True; sc.view_settings.view_transform = OPT.get('view', 'Standard'); sc.view_settings.look = 'None'; sc.view_settings.exposure = OPT.get('exposure', 0); sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'

def settle():
    """Works the modifiers out once, not again for every layer."""
    bpy.context.view_layer.update(); g = bpy.context.evaluated_depsgraph_get()
    done = [(o, bpy.data.meshes.new_from_object(o.evaluated_get(g), preserve_all_data_layers=True, depsgraph=g)) for o in bpy.data.objects if o.type == 'MESH' and o.modifiers]
    for o, m in done: o.modifiers.clear(); o.data = m

def depth_picture(path, k):
    """Distance from the camera at every pixel, at twice the size of the picture."""
    sc = bpy.context.scene; r = sc.render; m = Mat('far'); g = m.t; e = g.nodes.new('ShaderNodeEmission'); c = g.nodes.new('ShaderNodeCameraData'); who = g.nodes.new('ShaderNodeObjectInfo'); both = g.nodes.new('ShaderNodeCombineXYZ'); g.links.new(c.outputs['View Z Depth'], both.inputs[0]); g.links.new(who.outputs['Object Index'], both.inputs[1]); geo = g.nodes.new('ShaderNodeNewGeometry'); g.links.new(geo.outputs['Backfacing'], both.inputs[2]); g.links.new(both.outputs[0], e.inputs['Color']); g.links.new(e.outputs[0], next(n for n in g.nodes if n.type == 'OUTPUT_MATERIAL').inputs['Surface'])
    v = sc.view_layers[0]; old = (r.resolution_percentage, sc.cycles.samples, sc.cycles.use_denoising, sc.view_settings.view_transform, r.filter_size, r.filepath)
    v.material_override = m.m; r.resolution_percentage = 200; sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Raw'; sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = .01; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.filepath = path
    hidden = [o for o in bpy.data.objects if o.name == 'strands' or o.get('floor')]; shown = [(o, o.hide_render) for o in hidden]
    for o in hidden: o.hide_render = o.name == 'strands' or o.hide_render
    bpy.ops.render.render(write_still=True); im = bpy.data.images.load(path); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); a = a.reshape(h, w, 4); z = np.where(a[..., 3] > .5, a[..., 0], 99.); global QUIET, HAIR, HOLE, ROOM, PATCH, CLOTH, FLESH, FILL; FILL = (a[..., 3] > .5) & (a[..., 1] == 6); QUIET = (a[..., 3] > .5) & (a[..., 1] == 8)
    for _ in range(4): QUIET = QUIET | np.roll(QUIET, 1, 0) | np.roll(QUIET, -1, 0) | np.roll(QUIET, 1, 1) | np.roll(QUIET, -1, 1)
    CLOTH = (a[..., 3] > .5) & (a[..., 1] == 5); FLESH = (a[..., 3] > .5) & (a[..., 1] == 2); PATCH = (a[..., 3] > .5) & (a[..., 1] == 4); ROOM = (a[..., 3] > .5) & (a[..., 1] == 3); HAIR = (a[..., 3] > .5) & (a[..., 1] == 1); HOLE = (a[..., 3] > .5) & ((a[..., 1] == 2) | (a[..., 1] == 4)) & (a[..., 2] > .5)
    for o, h0 in shown: o.hide_render = h0
    v.material_override = None; r.resolution_percentage, sc.cycles.samples, sc.cycles.use_denoising, sc.view_settings.view_transform = old[:4]; sc.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'; sc.cycles.filter_width = 1.5; return z

def outline(z, metre, weight):
    """A line on the nearer side of every step in depth: full at the rim, thinner between parts of the body."""
    def near(z, r):
        z = np.pad(z, r, 'edge'); out = np.full(z.shape, -99., np.float32)
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                if dx * dx + dy * dy <= r * r + .5: out = np.maximum(out, np.roll(np.roll(z, dy, 0), dx, 1))
        return out[r:-r, r:-r]
    solid = z < 90; rim = max(1, round(weight * 2)); inner = max(1, round(weight * 1.3)); slope = .004 + 5 * metre * inner
    a = solid & (near(z, rim) > 90); step = near(np.where(solid, z, -99.), inner) - z; b = solid & (step > slope); f = np.clip((step - slope) / .03, .35, 1)
    # Hair draws its own edge.
    line = np.where(HAIR | QUIET & ~a, 0., np.where(a, 1., np.where(b, f * np.where(CLOTH, .4, 1), 0.))).astype(np.float32); h, w = line.shape; return line.reshape(h // 2, 2, w // 2, 2).mean((1, 3))

def developed(path):
    """The render in linear light, with highlights rolled off so that lit skin stays skin and does not turn yellow."""
    a = pixels(path); al = a[..., 3:]; c = np.maximum(a[..., :3] / np.maximum(al, 1e-4), 0); m = c.max(-1, keepdims=True); k = .50; c = c * np.where(m > k, (k + (1 - k) * (1 - np.exp(-(m - k) / (1 - k)))) / np.maximum(m, 1e-6), 1); c = np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-8) ** (1 / 2.4) - .055); return np.concatenate([np.clip(c, 0, 1), np.clip(al, 0, 1)], -1).astype(np.float32)
def pixels(path):
    im = bpy.data.images.load(path, check_existing=False); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)
def save(path, a):
    h, w = a.shape[:2]; im = bpy.data.images.new('out', w, h, alpha=True); im.pixels.foreach_set(np.clip(a, 0, 1).astype(np.float32).ravel()); im.filepath_raw = path; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
INK = np.array([int('6b3a2b'[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
def inked(a, l, ink=INK):
    l = l[..., None] * .8; out = a.copy(); out[..., :3] = a[..., :3] * (1 - l) + ink * l; out[..., 3:] = np.maximum(a[..., 3:], l); return out

half = lambda m: m.reshape(m.shape[0] // 2, 2, m.shape[1] // 2, 2).mean((1, 3))
def heal(a, z):
    """Where a narrow gap between two skin parts shows the inside of the body, the skin around it closes over, a little darker, as a crease."""
    def grown(m, r):
        for _ in range(r): m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
        return m
    def joined(m, seed):
        """The parts of the mask that hang together with the seed."""
        def along(m, s): k = np.cumsum(~np.pad(m, ((0, 0), (1, 0))), 1)[:, 1:] + np.arange(m.shape[0])[:, None] * (m.shape[1] + 2); return m & (np.bincount(k[s], minlength=k.max() + 1) > 0)[k]
        seed = seed & m; n = -1
        while seed.sum() != n: n = seed.sum(); seed = along(m, seed); seed = along(m.T, seed.T).T
        return seed
    def fill(v, m, lend=None):
        if not m.any(): return v
        """The masked part takes the mean of what lies round it, from coarse to fine. Cloth lends no colour to the skin beside it."""
        cloth = (CLOTH if m.shape == CLOTH.shape else half(CLOTH) > 0) if lend is None else ~lend; ys, xs = np.nonzero(grown(m, 3)); box = (slice(max(ys.min() - 40, 0), ys.max() + 41), slice(max(xs.min() - 40, 0), xs.max() + 41)); q, hole = v[box].astype(np.float32), m[box]; w = (~hole & ~cloth[box]).astype(np.float32)
        steps = [(q * w[..., None], w)]
        while max(steps[-1][1].shape) > 2:
            a, b = steps[-1]; pad = (b.shape[0] % 2, b.shape[1] % 2); a, b = np.pad(a, ((0, pad[0]), (0, pad[1]), (0, 0))), np.pad(b, ((0, pad[0]), (0, pad[1]))); four = lambda x: x[::2, ::2] + x[1::2, ::2] + x[::2, 1::2] + x[1::2, 1::2]
            a, b = four(a), four(b); k = np.maximum(b, 1); steps.append((a / k[..., None], b / k))
        out = steps[-1][0] / np.maximum(steps[-1][1], 1e-6)[..., None]
        for a, b in steps[-2::-1]:
            up = np.repeat(np.repeat(out, 2, 0), 2, 1); up = np.pad(up, ((1, 1), (1, 1), (0, 0)), 'edge'); up = (up[:-2, 1:-1] + up[2:, 1:-1] + up[1:-1, :-2] + up[1:-1, 2:] + 2 * up[1:-1, 1:-1]) / 6; up = up[:b.shape[0], :b.shape[1]]; out = a + up * (1 - np.minimum(b, 1))[..., None]
        q = np.where(hole[..., None], out, q); v = v.copy()
        for _ in range(8): q = np.where(hole[..., None], (np.roll(q, 1, 0) + np.roll(q, -1, 0) + np.roll(q, 1, 1) + np.roll(q, -1, 1)) / 4, q)
        v[box] = q; return v
    global HOLE, QUIET, FILL, FLESH, PATCH
    for x, y, w, h, far in OPT.get('cut', []) if CLOTHED else []:
        # A torn end of the far shoulder that looks out past the chest is taken away: everything there that lies more than `far` metres behind the plane through the origin that faces the camera.
        H, W = z.shape; yy, xx = np.mgrid[0:H, 0:W]; u, v = xx / (2 * PX) + BOX[0], (H - yy) / (2 * PX) + BOX[1]; there = ((u - x) / w) ** 2 + ((v - y) / h) ** 2 < 1
        eye = np.array(bpy.context.scene.camera.matrix_world); gone = there & (z < 90) & (z > eye[:3, 3] @ eye[:3, 2] + far)
        z = np.where(gone, 99., z); HOLE, FLESH, PATCH, FILL, QUIET = (m & ~gone for m in (HOLE, FLESH, PATCH, FILL, QUIET)); a = np.concatenate([a[..., :3], (a[..., 3] * (1 - half(gone)))[..., None]], -1)
    # The patch under a gap lies in the shade of the arm: the same crease.
    dim = lambda k: np.repeat(np.repeat(a[..., :3].mean(-1) < k, 2, 0), 2, 1); deep = PATCH & dim(.47); HOLE = (HOLE | deep) & ~CLOTH
    # A slot at a hem keeps its place and its colour, only not black.
    for m, floor in ((CLOTH, (.13, .36, .45)), (FLESH, (.50, .31, .24))):
        if CLOTHED: k = np.clip(1 - a[..., :3].mean(-1) / (np.mean(floor) * 1.15), 0, 1) * half(m) * (a[..., 3] > .9); k = k[..., None]; a = np.concatenate([a[..., :3] * (1 - k) + np.array(floor, np.float32) * k, a[..., 3:]], -1)
    # Skin that shows through the cloth as a spot, with cloth all round it, takes the colour of the cloth.
    if CLOTHED and CLOTH.any():
        whole = grown(CLOTH, round(2 * PX * 2)); whole = ~grown(~whole, round(2 * PX * 2)); spot = whole & FLESH & ~CLOTH; leak = spot & grown(~whole & ~CLOTH, 1)
        for _ in range(round(8 * PX)): leak = spot & grown(leak, 1)
        # A hand that rests on the trousers stands out from them by more than its skin: it is no spot, nor is anything that hangs on it.
        if spot.any():
            level = fill(z[..., None], whole & ~CLOTH, CLOTH)[..., 0]; leak = joined(spot, leak | spot & (level - z > .012))
        spot &= ~leak
        if spot.any():
            low = grown(half(spot) > 0, 3); a = fill(a, low, (half(CLOTH) > .9) & ~low); big = grown(spot, 4) & (z < 90); z = fill(z[..., None], big, CLOTH & ~big)[..., 0]
    # The filling under an armpit takes the colour and the depth of the trunk beside it: one skin, without a seam. The arm in front of it lends nothing and keeps its edge.
    if SPOT and CLOTHED:
        # Round a turned shoulder: crumbs at the rim go, slits close, and a dark speck in the skin is smoothed over like the filling.
        cam = bpy.context.scene.camera; eye = np.array(cam.matrix_world.inverted()); q = np.array(SPOT) @ eye[:3, :3].T + eye[:3, 3]; H, W = z.shape; m = cam.data.ortho_scale / max(H, W); x = np.round(q[:, 0] / m + W / 2).astype(int); y = np.round(H / 2 + q[:, 1] / m).astype(int); k = (x >= 0) & (x < W) & (y >= 0) & (y < H); there = np.zeros(z.shape, bool)
        there[y[k], x[k]] = np.abs(z[y[k], x[k]] + q[k, 2]) < .04; there = ~grown(~grown(there, 12), 6); solid = z < 90; one = 2 * PX
        r = round(.5 * one); crumb = there & solid & ~grown(~grown(~solid, r), r); r = round(.8 * one); rim_ = np.zeros(z.shape, bool); rim_[[0, -1]] = True; rim_[:, [0, -1]] = True; near = grown(there, 6); air = ~solid | crumb; shut = near & ~solid & ~grown(~grown(solid, r), r) | near & air & ~joined(air, air & (rim_ | ~near)); crumb = crumb & ~shut
        # A small window in the armpit, up to six units wide, closes as well; a long gap between a hanging arm and the trunk stays.
        pane = air & ~joined(air, air & rim_); pane &= ~joined(pane, pane & ~grown(~pane, round(3 * one))); pane &= ~joined(pane, pane & ~grown(there, round(8 * one))); shut = shut | joined(pane, pane & near); crumb = crumb & ~shut
        if OPT.get('even'):
            # The outline itself runs smooth there: notches fill and corners round off.
            soft = (solid & ~crumb | shut).astype(np.float32); r = round(OPT['even'] * one)
            for _ in range(3):
                for ax in (0, 1): q = np.cumsum(np.pad(soft, [(r + 1, r) if k == ax else (0, 0) for k in (0, 1)], 'edge'), ax, dtype=np.float64); soft = ((q[2 * r + 1:] - q[:-2 * r - 1]) if ax == 0 else (q[:, 2 * r + 1:] - q[:, :-2 * r - 1])).astype(np.float32) / (2 * r + 1)
            round_ = grown(there, round(2 * one)) & ~HAIR & ~CLOTH; crumb = (crumb | round_ & solid & (soft < .5)) & ~(soft >= .5); shut = (shut | round_ & ~solid & (soft >= .5)) & ~crumb
        z = np.where(crumb, 99., z); HOLE, FLESH, PATCH, FILL, QUIET = (m_ & ~crumb for m_ in (HOLE, FLESH, PATCH, FILL, QUIET)); a = np.concatenate([a[..., :3], (a[..., 3] * (1 - half(crumb)))[..., None]], -1)
        if shut.any():
            z = np.where(shut, fill(np.where(z < 90, z, 0)[..., None], shut, (z < 90) & ~shut)[..., 0], z); low = grown(half(shut) > 0, 1); a = fill(a, low, (a[..., 3] > .98) & ~low); FLESH = FLESH | shut
        tone = a[..., :3].mean(-1); r = round(2 * PX); up = tone.copy()
        for _ in range(r): up = np.maximum.reduce([up, np.roll(up, 1, 0), np.roll(up, -1, 0), np.roll(up, 1, 1), np.roll(up, -1, 1)])
        for _ in range(r): up = np.minimum.reduce([up, np.roll(up, 1, 0), np.roll(up, -1, 0), np.roll(up, 1, 1), np.roll(up, -1, 1)])
        dark = np.repeat(np.repeat((up - tone > .09) & (a[..., 3] > .98), 2, 0), 2, 1) & there & (z < 90) & ~CLOTH & ~HAIR; dark = grown(dark, 3) & (z < 90) & ~CLOTH & ~HAIR; FLESH = FLESH | dark; FILL = FILL | dark; HOLE = HOLE & ~dark
        if dark.any(): z = fill(z[..., None], dark, FLESH & ~dark & (z < 90))[..., 0]
        QUIET = QUIET | (grown(shut | dark | crumb, 5) | there & bool(OPT.get('hush'))) & ~grown(z >= 90, 3)
    for x, y, w, h in OPT.get('iron', []) if CLOTHED else []:
        # A small flaw, given in drawing units, is smoothed over like the filling.
        H, W = z.shape; yy, xx = np.mgrid[0:H, 0:W]; u, v = xx / (2 * PX) + BOX[0], (H - yy) / (2 * PX) + BOX[1]; FILL = FILL | FLESH & (((u - x) / w) ** 2 + ((v - y) / h) ** 2 < 1)
    if CLOTHED and FILL.any() and OPT.get('blend', 1):
        r = round(3 * PX * 2); reach = FILL.copy(); deep = np.where(FILL, z, 0.).astype(np.float32); n = FILL.astype(np.float32)
        for _ in range(r):
            k = sum(np.roll(n, *t) for t in ((1, 0), (-1, 0), (1, 1), (-1, 1))); q = sum(np.roll(deep * n, *t) for t in ((1, 0), (-1, 0), (1, 1), (-1, 1))); new = (n == 0) & (k > 0) & FLESH; deep = np.where(new, q / np.maximum(k, 1), deep); n = np.where(new, 1, n)
        lend = (n > 0) & ~FILL & FLESH & (np.abs(z - deep) < .02) & ~HOLE
        if lend.any():
            big = grown(FILL, 3) & (FILL | lend); QUIET = QUIET | big
            low = grown(half(FILL) > 0, 2) & ((half(FILL) > 0) | (half(lend) > .9)); a = fill(a, low, (half(lend) > .9) & ~low); HOLE = HOLE & ~big
    if OPT.get('palm'):
        # A closed fist has no window: a slit between the thumb and the hand closes too.
        solid = z < 90; r = round(1.4 * PX * 2); shut = ~grown(~grown(solid, r), r) & ~solid; HOLE = HOLE | shut | FLESH & dim(.52); QUIET = QUIET | grown(HOLE & FLESH, 6) & FLESH
        if shut.any(): z = fill(np.where(solid, z, 0)[..., None], grown(shut, 2) & (solid | shut))[..., 0]; z[~(solid | shut)] = 1e3; low = grown(half(shut) > 0, 1); a = np.concatenate([a[..., :3], np.where(low, 1, a[..., 3])[..., None]], -1)
    if not HOLE.any(): return a, z
    big = grown(HOLE, 3); h, w = z.shape; small = grown(HOLE.reshape(h // 2, 2, w // 2, 2).any((1, 3)), 3); small &= (a[..., 3] > .98) & ~(half(CLOTH) > 0)
    out = fill(a, small); d = small.astype(np.float32)
    for _ in range(4): d = (d + np.roll(d, 1, 0) + np.roll(d, -1, 0) + np.roll(d, 1, 1) + np.roll(d, -1, 1)) / 5
    out[..., :3] *= (1 - .07 * d * small)[..., None]; return out, fill(z[..., None], big & (z < 90) & ~CLOTH)[..., 0]

def picture(name, seen, there, metre, ink=INK, weight=1.):
    """Renders the objects that `seen` picks; those of `there` only throw their shadow and their light."""
    sc = bpy.context.scene
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVES'): o.hide_render = not (seen(o) or there(o)); o.visible_camera = bool(seen(o))
    sc.cycles.samples = SAMPLES if '-oda' not in name else max(8, SAMPLES // 3); sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; png = os.path.join(OUT, name + '-ham.exr'); sc.render.filepath = png; bpy.ops.render.render(write_still=True); say('render ' + name); z = depth_picture(png[:-4] + '-z.exr', PX); os.remove(png[:-4] + '-z.exr'); say('depth'); a = developed(png); os.remove(png); a, z = heal(a, z); say('heal'); full = inked(a, outline(z, metre, OPT.get('line', 1) * PX * .42 * weight), ink); say('line'); return a, z, full

HAND = lambda o: bool(o.get('hand'))

import time
T0 = [time.time()]
def say(what):
    if OPT.get('time'): print('TIME', what, round(time.time() - T0[0], 1), os.popen(f'top -l 1 -pid {os.getpid()} -stats mem | tail -1').read().strip(), flush=True)
    T0[0] = time.time()

def merged(d, layer, z, below):
    """A limb that lies on the body as a layer of its own runs out softly where it was cut off, inside the circles round the joint.
    The distance to the cut is measured in space, so a hand in front of it keeps its full colour. Where no body lies below, there is nothing to run out on."""
    from mathutils.kdtree import KDTree
    right, up = np.array(d['right']), np.array(d['up']); ends = np.concatenate(ENDS); q = ends - np.array(d['zero']); h, w = layer.shape[:2]; k = d['scale'] * PX
    eye = np.array(bpy.context.scene.camera.matrix_world.inverted()); deep = -(ends @ eye[:3, :3].T + eye[:3, 3])[:, 2] * k; z = np.minimum(np.minimum(z[::2, ::2], z[1::2, ::2]), np.minimum(z[::2, 1::2], z[1::2, 1::2]))
    for _ in range(2): z = np.minimum.reduce([z, np.roll(z, 1, 0), np.roll(z, -1, 0), np.roll(z, 1, 1), np.roll(z, -1, 1)])
    p = np.stack([(d['at'][0] + q @ right * d['scale'] - d['box'][0]) * PX, h - (d['at'][1] - q @ up * d['scale'] - d['box'][1]) * PX, deep], 1); yy, xx = np.mgrid[0:h, 0:w]; soft = np.ones((h, w), np.float32)
    tree = KDTree(len(p)); [tree.insert(x, i) for i, x in enumerate(p.tolist())]; tree.balance()
    for x, y, r in d['open'] if OPT.get('melt', 1) else ():
        c = np.array([(x - d['box'][0]) * PX, h - (y - d['box'][1]) * PX]); m = (np.hypot(xx - c[0], yy - c[1]) < r * PX * 1.6) & (layer[..., 3] > 0)
        f = np.array([tree.find(o)[2] for o in zip(xx[m].tolist(), yy[m].tolist(), (z[m] * k).tolist())]) / (r * PX * OPT.get('melt', .5)); f = np.clip((f - .12) / .88, 0, 1); soft[m] = np.minimum(soft[m], f * f * (3 - 2 * f))
    if below:
        ground = np.max([pixels(f)[..., 3] for f in below], 0); soft = np.where(ground > .9, soft, 1)
        # A torn scrap that shows its inner side lets the body through.
        torn = half(HOLE) > 0
        for _ in range(3): torn = torn | np.roll(torn, 1, 0) | np.roll(torn, -1, 0) | np.roll(torn, 1, 1) | np.roll(torn, -1, 1)
        soft = np.where(torn & (ground > .9), 0, soft)
    out = layer.copy(); out[..., 3] *= soft; return out

def whose(d, z, on):
    """For every place of the drawing the examiner's hand that is seen there, measured in space, so that a sleeve never fades the fingers of the other hand."""
    from mathutils.kdtree import KDTree
    hands = [i for i, p in enumerate(d['pieces']) if p.get('arm')]; out = np.full(on.shape, hands[0])
    if len(hands) < 2: return out
    right, up = np.array(d['right']), np.array(d['up']); eye = np.array(bpy.context.scene.camera.matrix_world.inverted()); h = on.shape[0]; k = d['scale'] * PX; ys, xs = np.nonzero(on)
    z = np.minimum(np.minimum(z[::2, ::2], z[1::2, ::2]), np.minimum(z[::2, 1::2], z[1::2, 1::2]))[ys, xs] * k; far = []
    for i in hands:
        q = arr(d['pieces'][i]['position'], '<f4', 3).astype(float)[arr(d['pieces'][i]['keep'], '<f4', 1) > 0]; deep = -(q @ eye[:3, :3].T + eye[:3, 3])[:, 2] * k; q = q - np.array(d['zero'])
        pts = np.stack([(d['at'][0] + q @ right * d['scale'] - d['box'][0]) * PX, h - (d['at'][1] - q @ up * d['scale'] - d['box'][1]) * PX, deep], 1); tree = KDTree(len(pts)); [tree.insert(x, j) for j, x in enumerate(pts.tolist())]; tree.balance()
        far.append([tree.find(o)[2] for o in zip(xs.tolist(), ys.tolist(), z.tolist())])
    out[ys, xs] = np.array(hands)[np.argmin(far, 0)]; return out
def dropped(a):
    """A finger or a sleeve that pokes through the patient far from its hand, given in drawing units, is left out."""
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; u, v = xx / PX + BOX[0], (H - yy) / PX + BOX[1]
    for x, y, w, h in OPT.get('drop', []): a[((u - x) / w) ** 2 + ((v - y) / h) ** 2 < 1] = 0
    return a
def over(a, b, full, near, fade=1., ink=(.25, .1, .07)):
    """What `b` adds to `a`. Where it does not cover what lies under it, it leaves only its shadow."""
    lum = lambda q: q[..., :3] @ np.array([.3, .6, .1], np.float32); shade = np.clip(1 - lum(b) / np.maximum(lum(a), .02), 0, .7) * (a[..., 3] > .98); shade = np.maximum(shade - .025, 0)
    out = full.copy(); cover = np.clip(near, 0, 1); out[..., 3] = full[..., 3] * cover * fade; s0 = shade * (1 - cover) * fade; al = out[..., 3] + s0; out[..., :3] = (full[..., :3] * out[..., 3:] + np.array(ink) * s0[..., None]) / np.maximum(al, 1e-4)[..., None]; out[..., 3] = al; return out

ENDS, EMPTY = [], {}
# Touches for single pictures: iron = ellipses [x, y, rx, ry] to smooth over, joint = radius of a filling over the shoulder joint, lap = 0: no lap under the shorts, ball = size of the smooth joint at the shoulder (a big one reaches the throat), drop = ellipses of the hand layer to leave out, cut = ellipses in which what lies far behind goes, melt = how far a limb layer runs out softly.
TOUCH = {
    # Every angle of a goniometer movement, move_angle.json.
    'hip-abduction_': {'lap': 0},
    'hip-adduction_': {'lap': 0},
    'shoulder-abduction_': {'ball': 0.21, 'speck': 0.24, 'hush': 1, 'even': 1.6},
    'shoulder-abduction_90': {'iron': [[234, 184, 4, 9], [139, 139, 24, 10], [163, 156, 9, 10]]},
    'shoulder-abduction_100': {'iron': [[234, 184, 4, 9], [161.5, 151, 9, 11], [163.5, 156, 8, 9], [146, 139, 10, 7]]},
    'shoulder-abduction_110': {'iron': [[234, 184, 4, 9], [161.5, 151, 9, 11], [163.5, 156, 8, 9], [146, 139, 10, 7]]},
    'shoulder-abduction_120': {'iron': [[234, 184, 4, 9], [161.5, 151, 9, 11], [163.5, 156, 8, 9], [146, 139, 10, 7]]},
    'shoulder-abduction_130': {'iron': [[234, 184, 4, 9], [158, 151, 13, 13], [168, 158, 9, 12]]},
    'shoulder-abduction_140': {'iron': [[234, 184, 4, 9], [161.5, 151, 9, 11], [163.5, 156, 8, 9]]},
    'shoulder-abduction_150': {'iron': [[234, 184, 4, 9], [161.5, 151, 9, 11], [163.5, 156, 8, 9]]},
    'shoulder-abduction_160': {'iron': [[234, 184, 4, 9], [161.5, 151, 9, 11], [163.5, 156, 8, 9]]},
    'shoulder-abduction_170': {'iron': [[234, 184, 4, 9], [161.5, 151, 9, 11], [163.5, 156, 8, 9]]},
    'shoulder-abduction_180': {'iron': [[234, 184, 4, 9], [161.5, 151, 9, 11], [163.5, 156, 8, 9]]},
    'shoulder-abduction_0': {'iron': [[234, 184, 4, 9]]},
    'shoulder-abduction_5': {'iron': [[234, 184, 4, 9], [171.5, 186, 4, 14]]},
    'shoulder-abduction_10': {'iron': [[234, 184, 4, 9], [170, 175, 5, 10]]},
    'shoulder-abduction_15': {'iron': [[234, 184, 4, 9], [169, 173, 6, 9]]},
    'shoulder-abduction_20': {'iron': [[234, 184, 4, 9], [169, 171, 7, 9]]},
    'shoulder-abduction_30': {'iron': [[234, 184, 4, 9]]},
    'shoulder-abduction_40': {'iron': [[234, 184, 4, 9]]},
    'shoulder-abduction_50': {'iron': [[234, 184, 4, 9]]},
    'shoulder-abduction_60': {'iron': [[234, 184, 4, 9]]},
    'shoulder-abduction_70': {'iron': [[234, 184, 4, 9]]},
    'shoulder-abduction_80': {'iron': [[234, 184, 4, 9]]},
    'shoulder-flexion_': {'ball': 0.18, 'speck': 0.24, 'even': 1.6},
    'shoulder-flexion_10': {'iron': [[170, 178.5, 5, 3]]},
    'shoulder-flexion_15': {'iron': [[170, 178.5, 5, 3]]},
    'shoulder-flexion_20': {'iron': [[196, 171, 6, 5], [173, 176, 6, 5]]},
    'shoulder-flexion_30': {'iron': [[196, 170, 6, 5], [176, 173, 7, 6], [188, 168, 12, 8]]},
    'shoulder-flexion_40': {'iron': [[184, 151, 4, 5], [196, 170, 6, 5], [176, 173, 7, 6], [188, 168, 12, 8]]},
    'shoulder-flexion_50': {'iron': [[184, 151, 4, 5], [196, 170, 6, 5], [176, 173, 7, 6], [188, 168, 12, 8]]},
    'shoulder-flexion_60': {'iron': [[184, 151, 4, 5], [196, 170, 6, 5], [176, 173, 7, 6], [188, 168, 12, 8]]},
    'shoulder-flexion_70': {'iron': [[196, 170, 6, 5], [176, 173, 7, 6], [188, 168, 12, 8]]},
    'shoulder-flexion_80': {'iron': [[196, 170, 5, 4], [184, 159, 20, 15], [169, 146, 9, 8]]},
    'shoulder-flexion_90': {'iron': [[196, 170, 5, 4], [184, 159, 20, 15], [169, 146, 9, 8]]},
    'shoulder-flexion_100': {'iron': [[196, 170, 5, 4], [184, 159, 20, 15], [169, 146, 9, 8]]},
    'shoulder-flexion_110': {'iron': [[196, 170, 5, 4], [184, 159, 20, 15], [169, 146, 9, 8]]},
    'shoulder-flexion_120': {'iron': [[196, 170, 5, 4], [184, 159, 20, 15], [169, 146, 9, 8]]},
    'shoulder-flexion_130': {'iron': [[196, 170, 5, 4], [172, 176, 4, 3], [190, 173, 4, 3], [184, 160, 20, 15], [170, 151, 12, 14]]},
    'shoulder-flexion_140': {'iron': [[196, 170, 5, 4], [172, 176, 4, 3], [190, 173, 4, 3], [184, 160, 20, 15], [170, 151, 12, 14]]},
    'shoulder-flexion_150': {'iron': [[196, 170, 5, 4], [172, 176, 4, 3], [190, 173, 4, 3], [184, 160, 20, 15], [170, 151, 12, 14]]},
    'shoulder-flexion_160': {'iron': [[196, 170, 5, 4], [172, 176, 4, 3], [190, 173, 4, 3], [184, 160, 20, 15], [170, 151, 12, 14]]},
    'shoulder-flexion_170': {'iron': [[196, 170, 5, 4], [172, 176, 4, 3], [190, 173, 4, 3], [184, 160, 20, 15], [170, 151, 12, 14]]},
    'shoulder-flexion_180': {'iron': [[196, 170, 5, 4], [170.5, 171.5, 4, 3], [163, 187, 5, 3], [184, 158, 20, 15], [172, 148, 12, 10], [165, 180, 14, 8]]},
    'shoulder-external_': {'iron': [[207, 166, 19, 14]]},
    'shoulder-internal_': {'iron': [[207, 166, 19, 14]]},
    'shoulder-extension_': {'speck': 0.2},
    'hip-extension_': {'speck': 0.2, 'iron': [[254, 169, 16, 21], [264, 148, 8, 4], [238, 160, 8, 7], [225, 172, 4, 4]]},
    'knee-flexion_': {'iron': [[33.5, 167, 4, 3]]},
    'hip-flexion_': {'iron': [[98.4, 158.5, 3, 3], [92.5, 193, 3, 3], [116, 181, 4, 3]]},
    'trunk-flexion_': {'ball': 0.21, 'speck': 0.24},
    'trunk-extension_': {'ball': 0.14, 'speck': 0.24},
    'trunk-lateral_': {'ball': 0.18, 'speck': 0.24, 'hush': 1, 'even': 1.6},
    'trunk-lateral_0': {'iron': [[143, 108, 4, 12], [148.5, 137, 4, 14], [192, 135, 4, 16], [197, 113, 4, 6], [137.5, 97, 3, 5]]},
    'trunk-lateral_10': {'iron': [[149.5, 95, 3, 4], [204, 124, 5, 12]]},
    'trunk-lateral_15': {'iron': [[157, 90, 3, 3], [173, 89, 2, 2]]},
    'trunk-lateral_20': {'iron': [[163, 90, 3, 3], [212, 87, 3, 3], [207, 134, 3, 6], [208, 122, 3, 4]]},
    'trunk-lateral_25': {'iron': [[171, 88.6, 3, 3], [204, 137, 3, 6]]},
    'trunk-rotation_': {'ball': 0.18, 'speck': 0.24, 'even': 1.6},
    'reach_': {'ball': 0.21, 'speck': 0.24},
    'stand_': {'ball': 0.16, 'speck': 0.24},
    'chest_': {'ball': 0.19, 'speck': 0.24, 'even': 2.8, 'peel': 0, 'elbow': 1, 'hush': 1, 'joint': 0.1, 'iron': [[82, 92, 19, 17], [66, 82, 7, 13], [84, 109, 13, 6], [104, 128, 7, 14], [53, 67, 8, 14], [306, 67, 8, 17], [285, 68, 6, 5], [292, 68, 4, 3], [275, 56, 3, 3], [298, 53, 4, 3], [287, 79, 3, 3], [281, 84, 3, 3], [299, 87, 7, 6], [293, 99, 6, 8], [208, 108, 9, 8], [211, 97, 7, 6], [217, 101, 5, 4], [180, 92, 13, 9], [178, 104, 3, 5], [259, 118, 12, 15], [251, 133, 7, 10], [97, 112, 6, 7], [97, 103, 5, 5], [120, 131, 4, 7], [114, 141, 4, 6], [68, 67, 6, 4]]},
    'stand_1': {'iron': [[176, 163, 5, 4], [194, 196, 8, 12]]},
    'stand_2': {'hush': 1, 'iron': [[87, 96, 9, 8], [89, 124, 9, 7], [92, 107, 9, 8], [97, 132, 6, 6], [78, 112, 2, 4]]},
    'adams': {'joint': 0.085, 'iron': [[166, 66, 4, 5], [207, 69, 4, 7]]},
    'ankle-inversion': {'drop': [[167, 181.6, 5, 4]]},
    'berg-sit': {'ball': 0.18},
    'berg-turn': {'lap': 0},
    'chest-0': {'speck': 0.24, 'iron': [[58, 45, 9, 12], [301, 42, 9, 9], [305, 54, 9, 12]]},
    'chest-1': {'melt': 0.15, 'speck': 0.24},
    'drop_arm': {'ball': 0.18},
    'elbow~13': {'ball': 0.18},
    'elbow~14': {'ball': 0.18},
    'elbow~15': {'ball': 0.18, 'iron': [[165.8, 81, 5, 3.5]]},
    'elbow~16': {'ball': 0.18, 'iron': [[168.5, 77.5, 6, 4.5], [165, 82.4, 3.6, 2.4]]},
    'forearm-1': {'melt': 0.09},
    'hawkins': {'iron': [[178.8, 97, 4.5, 7]]},
    'heel~0': {'cut': [[108.5, 62.0, 4.5, 7.0, 0.0]]},
    'heel~1': {'cut': [[108.9, 61.4, 4.7, 7.2, -0.0]]},
    'heel~2': {'cut': [[109.2, 60.8, 4.8, 7.3, -0.0]]},
    'heel~3': {'cut': [[109.6, 60.1, 5.0, 7.5, -0.0]]},
    'heel~4': {'cut': [[110.0, 59.5, 5.1, 7.6, -0.0]]},
    'heel~5': {'cut': [[110.4, 58.9, 5.3, 7.8, -0.0]]},
    'heel~6': {'cut': [[110.8, 58.2, 5.4, 7.9, -0.0]]},
    'heel~7': {'cut': [[111.1, 57.6, 5.6, 8.1, -0.06]]},
    'heel~8': {'cut': [[111.5, 57, 5.8, 8.2, -0.06]]},
    'heel~9': {'cut': [[111.9, 56.8, 5.9, 8.4, -0.06]], 'iron': [[115.0, 70.0, 2.6, 3.2], [115.4, 64.8, 3, 2.6]]},
    'heel~10': {'cut': [[112.2, 56.5, 6.1, 8.6, -0.06]], 'iron': [[115.4, 69.8, 2.6, 3.2], [115.9, 64.6, 3, 2.6]]},
    'heel~11': {'cut': [[112.6, 56.2, 6.2, 8.7, -0.06]], 'iron': [[115.8, 69.6, 2.6, 3.2], [116.4, 64.4, 3, 2.6]]},
    'heel~12': {'cut': [[113.0, 56.0, 6.4, 8.9, -0.06]], 'iron': [[116.2, 69.4, 2.6, 3.2], [116.9, 64.2, 3, 2.6]]},
    'heel~13': {'cut': [[113.4, 55.8, 6.5, 9.0, -0.06]], 'iron': [[116.7, 69.2, 2.6, 3.2], [117.5, 64.0, 3, 2.6]]},
    'heel~14': {'cut': [[113.8, 55.5, 6.7, 9.2, -0.06]], 'iron': [[117.1, 69.0, 2.6, 3.2], [118.0, 63.8, 3, 2.6]]},
    'heel~15': {'cut': [[114.1, 55.2, 6.8, 9.3, -0.06]], 'iron': [[117.5, 68.8, 2.6, 3.2], [118.5, 63.6, 3, 2.6]]},
    'heel~16': {'cut': [[114.5, 55.0, 7.0, 9.5, -0.06]], 'iron': [[117.9, 68.6, 2.6, 3.2], [119.0, 63.4, 3, 2.6]]},
    'hip~0': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~1': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~2': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~3': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~4': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~5': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~6': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~7': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~8': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~9': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~10': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~11': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~12': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~13': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~14': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~15': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip~16': {'lap': 0, 'iron': [[173, 57, 5, 9]]},
    'hip-abduction': {'iron': [[21, 137, 8, 5]]},
    'hip-adduction-0': {'lap': 0},
    'hip-extension-1': {'iron': [[256, 163, 25, 17]]},
    'hip-extension-2': {'melt': 0.4},
    'hip-rotation-1': {'melt': 0},
    'jobe': {'ball': 0.18, 'iron': [[180, 103, 9, 4.5]]},
    'knee~0': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~1': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~2': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~3': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~4': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~5': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~6': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~7': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~8': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~9': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~10': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~11': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~12': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~13': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~14': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~15': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'knee~16': {'cut': [[162.5, 62.5, 4.5, 7, 0.0]]},
    'mill': {'ball': 0.18},
    'neck-top-1': {'iron': [[153.6, 120.7, 2.6, 3.4], [206, 116.4, 3.6, 5], [140.6, 153, 3, 7], [220.4, 150, 3, 7]]},
    'neer': {'iron': [[149, 164, 5, 9]]},
    'ober': {'iron': [[287.5, 169.7, 4.5, 4]]},
    'phalen': {'iron': [[188, 86, 10, 9], [200, 119, 8, 8], [157, 65, 6, 9]]},
    'reach-0': {'iron': [[163, 82, 5, 8], [197, 82, 5, 8]]},
    'reach-1': {'melt': 0.8, 'iron': [[163, 82, 5, 8], [197, 82, 5, 8]]},
    'reach-2': {'melt': 0.8, 'iron': [[163, 82, 5, 8], [197, 82, 5, 8]]},
    'serratus': {'ball': 0.18},
    'shoulder-abduction-1': {'melt': 0.35},
    'shoulder-flexion': {'iron': [[126.5, 139, 6, 9]]},
    'shoulder-horizontal-abduction': {'drop': [[167.3, 98.8, 3.4, 1.7], [171.5, 100.8, 3.4, 1.8], [175.2, 103.2, 2.8, 2], [158, 96, 6.5, 1.6]]},
    'shoulder-rotation-1': {'melt': 0.2},
    'si_compression': {'iron': [[121.5, 138, 5, 2.8], [92, 107, 5, 5], [128.5, 143.5, 3, 3]]},
    'sitstand-arms~3': {'cut': [[153.5, 100.0, 6, 5, 0.0]], 'iron': [[145.9, 103.8, 5, 3]]},
    'sitstand-arms~4': {'cut': [[165.7, 102.5, 6, 5, 0.0]], 'iron': [[154.6, 108.3, 5, 2.6]]},
    'sitstand-arms~5': {'cut': [[171, 102.8, 6, 5, 0.0]], 'iron': [[157.6, 108.6, 5, 2.6]]},
    'sitstand-arms~6': {'cut': [[173.5, 99.5, 6, 5, 0.0]], 'iron': [[163.1, 105.8, 5, 3]]},
    'sitstand-arms~7': {'cut': [[180.2, 99.3, 6, 5, 0.0]], 'iron': [[168.9, 102, 4, 2.6]]},
    'speed': {'ball': 0.18},
    'sts-sit': {'ball': 0.18},
    'sts-stand': {'ball': 0.18},
    'talar_tilt': {'drop': [[191, 87.5, 4, 6], [84, 221, 9, 9]]},
    'trunk-back-0': {'iron': [[141.4, 122, 4, 8], [199, 119, 4, 8]]},
    'trunk-back-1': {'melt': 0.4, 'iron': [[141.4, 122, 4, 8], [199, 119, 4, 8]]},
    'trunk-back-2': {'melt': 0.4, 'iron': [[141.4, 122, 4, 8], [199, 119, 4, 8]]},
    'trunk-top-1': {'iron': [[164.5, 136.8, 2.4, 3], [194.7, 135.4, 2.4, 3]]},
}
OWN = dict(OPT)
GREY = np.array([.33, .45, .51], np.float32)
for f in FILES:
    # name.json, or start.json@main.png: the pale starting pose, kept clear of the main figure; start.json@front lies over it.
    f, _, main = f.partition('@'); OPT.clear(); OPT.update({**TOUCH.get(os.path.basename(f)[:-5].partition('_')[0] + '_', {}), **TOUCH.get(os.path.basename(f)[:-5], {}), **OWN}); ENDS.clear(); SPOT.clear(); bpy.context.scene.render.use_persistent_data = False; [bpy.data.meshes.remove(m) for m in list(bpy.data.meshes)]; [bpy.data.images.remove(m) for m in list(bpy.data.images)]; bpy.ops.wm.read_factory_settings(use_empty=True); d, mid, span = build(f, bool(main)); say('built'); settle(); settings(); CLOTHED = not main; name = os.path.basename(f)[:-5]; BOX = d['box']; metre = 1 / (d['scale'] * PX * 2); room = lambda o: o.get('room'); none = lambda o: False
    if '~' in name:
        # One moment of a movement, name~7.json: the room stands still, so each moment holds the body and its shadow only.
        still, a, z = EMPTY.get('of', ('', 0, 0)); base = name.split('~')[0]
        if still != base: a, z, full = picture(base + '-oda', lambda o: room(o), none, metre, GREY, .7); EMPTY['of'] = (base, a, z); save(os.path.join(OUT, base + '-oda.png'), full)
        b, zb, full = picture(name, lambda o: True, none, metre); h, w = z.shape; near = ((zb < z - 1e-4) | (HAIR & ~ROOM)).reshape(h // 2, 2, w // 2, 2).mean((1, 3)); diff = near.copy()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1): near = np.maximum(near, np.roll(np.roll(diff, dy, 0), dx, 1))
        hair = half(HAIR & ~ROOM) > 0
        if hair.any():
            for _ in range(round(2.5 * PX)): hair = hair | np.roll(hair, 1, 0) | np.roll(hair, -1, 0) | np.roll(hair, 1, 1) | np.roll(hair, -1, 1)
        save(os.path.join(OUT, name + '.png'), over(a, b, full, np.maximum(near, hair), 1., (.16, .22, .26))); print('DONE', f, flush=True); continue
    # Layers from back to front: the room with the shadow of the body, the body where nothing of the room hides it, the examiner's hands.
    inside = OPT.get('room', 1) and any(room(o) for o in bpy.data.objects); a, z, full = picture(name, lambda o: not HAND(o) and (inside or not room(o)), none, metre, *((GREY, .6) if main else ())); mine = half(1. - ROOM); layer = full.copy(); layer[..., 3] *= mine
    if inside:
        # The floor is not part of the depth picture: it shows wherever no body and no furniture does.
        near = HAIR.copy()
        if near.any():
            for _ in range(round(5 * PX)): near = near | np.roll(near, 1, 0) | np.roll(near, -1, 0) | np.roll(near, 1, 1) | np.roll(near, -1, 1)
        solid = half(((z < 90) | near) & ~ROOM); layer[..., 3] = np.minimum(layer[..., 3], solid)
        if not main: save(os.path.join(OUT, name + '-oda.png'), picture(name + '-oda', lambda o: room(o), lambda o: not room(o) and not HAND(o), metre, GREY, .7)[2])
    if main:
        near = pixels(main)[..., 3] > .4 if main != 'front' else np.zeros(layer.shape[:2], bool)
        for _ in range(round(1.0 * PX)): near = near | np.roll(near, 1, 0) | np.roll(near, -1, 0) | np.roll(near, 1, 1) | np.roll(near, -1, 1)
        keep = (~near).astype(np.float32)
        for _ in range(2): keep = (keep + np.roll(keep, 1, 0) + np.roll(keep, -1, 0) + np.roll(keep, 1, 1) + np.roll(keep, -1, 1)) / 5
        layer[..., 3] *= keep; save(os.path.join(OUT, name + ('' if name.endswith(('-soluk', '-yanit')) else '-soluk') + '.png'), layer); print('DONE', f, flush=True); continue
    if d.get('open') and ENDS: layer = merged(d, layer, z, [q for i in range(int(name[-1]) if name[-2] == '-' and name[-1].isdigit() else 0) if os.path.exists(q := os.path.join(OUT, f'{name[:-1]}{i}.png'))])
    save(os.path.join(OUT, name + '.png'), layer)
    if any(HAND(o) for o in bpy.data.objects):
        b, zb, full = picture(name + '-el', lambda o: True, none, metre); h, w = z.shape; diff = (zb < z - 1e-4).reshape(h // 2, 2, w // 2, 2).mean((1, 3)); near = diff.copy()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1): near = np.maximum(near, np.roll(np.roll(diff, dy, 0), dx, 1))
        fade = np.zeros(diff.shape); yy, xx = np.mgrid[0:diff.shape[0], 0:diff.shape[1]]; right, up = np.array(d['right']), np.array(d['up']); x0, y0, bw, bh = d['box']
        flat = lambda q: np.array([(d['at'][0] + (np.array(q) - d['zero']) @ right * d['scale'] - x0) * PX, diff.shape[0] - (d['at'][1] - (np.array(q) - d['zero']) @ up * d['scale'] - y0) * PX])
        own = whose(d, zb, near > 0)
        for i, p in enumerate(d['pieces']):
            if not p.get('arm'): continue
            u, v = flat(p['arm'][0]), flat(np.mean(p['end'], 0) if p.get('end') else p['arm'][1]); e = v - u; L = max(e @ e, 1.); t = ((xx - u[0]) * e[0] + (yy - u[1]) * e[1]) / L; ends = np.array([(flat(q) - u) @ e / L for q in p.get('end') or [p['arm'][1]]]).min(); k = np.clip((ends * .98 - t) / (ends * .42), 0, 1); k = k * k * (3 - 2 * k); m = own == i; fade[m] = k[m]
        save(os.path.join(OUT, name + '-el.png'), dropped(over(a, b, full, near, fade)))
    print('DONE', f, flush=True)

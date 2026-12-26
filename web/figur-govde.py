"""Development only: the body with the hands behind the head, for web/figur-render.py.
Bending the skin of the atlas this far tears it at the shoulder and the elbow. So trunk, upper arm and forearm are taken from the resting
skin as closed solids, placed by the turns of the drawing (`arms` of the JSON) and joined again as muscles join: with the two folds of the armpit."""
import numpy as np, openvdb
from mathutils import Vector
from mathutils.bvhtree import BVHTree

H = .003; LO = np.array([-.50, .90, -.24]); N = np.array([333, 287, 160]); BAND = .07; NECK = 1.505
AX = [LO[i] + (np.arange(N[i]) + .5) * H for i in range(3)]; X, Y, Z = np.meshgrid(*AX, indexing='ij', sparse=True)
KX, KY, KZ = 2 * np.pi * np.fft.fftfreq(N[0], H), 2 * np.pi * np.fft.fftfreq(N[1], H), 2 * np.pi * np.fft.rfftfreq(N[2], H); K2 = KX[:, None, None] ** 2 + KY[None, :, None] ** 2 + KZ[None, None, :] ** 2
step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
back = lambda x: np.fft.irfftn(x, N, axes=(0, 1, 2))
#: Where the arm of the resting skin leaves the trunk, as in web/olcum-cekim.ts.
SEAM = np.array([[.6, -.2], [.82, -.194], [.94, -.187], [1.02, -.169], [1.14, -.157], [1.3, -.15], [1.36, -.142], [1.46, -.128]])

chin = lambda p, z: (p[:, 1] > 1.45) & (p[:, 2] > z)

def turned(p, bend, share=1.):
    a = np.array(bend['axis'], float); a /= np.linalg.norm(a); t = np.radians(bend['deg'] * share) * np.ones(len(p)); at = np.array(bend['at']); q = p - at; c, s = np.cos(t)[:, None], np.sin(t)[:, None]
    return q * c + np.cross(a[None], q) * s + a[None] * (q @ a)[:, None] * (1 - c) + at

def samples(P, F):
    a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; n = np.cross(b - a, c - a) / 2; k = np.clip(np.ceil(np.sqrt(np.linalg.norm(n, axis=1)) * 1.6 / .0022), 1, 14).astype(int); Q, M = [], []
    for m in np.unique(k):
        g = k == m; u = [((i + 1 / 3 + t / 3) / m, (j + 1 / 3 + t / 3) / m) for i in range(m) for j in range(m) for t in (0, 1) if i + j + t < m]
        for s, t in u: Q.append(a[g] * (1 - s - t) + b[g] * s + c[g] * t); M.append(n[g] / len(u))
    return np.concatenate(Q), np.concatenate(M)

def solid(P, F):
    """A closed solid through an open piece of skin (Poisson reconstruction), as distances: negative inside."""
    Q, M = samples(P, F); at = (Q - LO) / H - .5; b = np.floor(at).astype(int); ok = ((b >= 0) & (b < N - 1)).all(1); b, f, M = b[ok], (at - b)[ok], M[ok]; V = [np.zeros(N.prod()) for _ in range(3)]
    for d in range(8):
        o = np.array([d & 1, d >> 1 & 1, d >> 2 & 1]); w = np.prod(np.where(o, f, 1 - f), 1); j = b + o; j = (j[:, 0] * N[1] + j[:, 1]) * N[2] + j[:, 2]
        for a in range(3): V[a] += np.bincount(j, w * M[:, a], N.prod())
    x = sum(1j * k * np.fft.rfftn(v.reshape(N)) for k, v in zip((KX[:, None, None], KY[None, :, None], KZ[None, None, :]), V)); k2 = K2.copy(); k2[0, 0, 0] = 1; x *= np.exp(-k2 * (1.3 * H) ** 2 / 2) / -k2; x[0, 0, 0] = 0; x = back(x); x -= np.median(x[tuple((b + (f > .5)).T)])
    if x[0, 0, 0] < 0: x = -x
    p, t, q = faces(x); g = openvdb.FloatGrid.createLevelSetFromPolygons((p * H).astype(np.float32), triangles=t.astype(np.uint32), quads=q.astype(np.uint32), transform=openvdb.createLinearTransform(voxelSize=H), halfWidth=int(BAND / H)); a = np.full(N, BAND, np.float32); g.copyToArray(a); return a.clip(-BAND, BAND)

def faces(x): g = openvdb.FloatGrid(); g.copyFromArray(x.astype(np.float32)); return [np.asarray(v) for v in g.convertToPolygons(0., 0.)]
def joined(a, b, k): return np.minimum(a, b) - np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k)
def rod(a, b, ra, rb):
    d = b - a; t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1] + (Z - a[2]) * d[2]) / max(d @ d, 1e-12), 0, 1); return np.sqrt((X - a[0] - t * d[0]) ** 2 + (Y - a[1] - t * d[1]) ** 2 + (Z - a[2] - t * d[2]) ** 2) - (ra + (rb - ra) * t)
def around(c, r): return np.exp(-((X - c[0]) ** 2 + (Y - c[1]) ** 2 + (Z - c[2]) ** 2) / r ** 2).astype(np.float32)
def softer(D, size, w): return (D * (1 - w) + back(np.fft.rfftn(D) * np.exp(-K2 * size ** 2 / 2)) * w).astype(np.float32)

def made(R, F, arms, trunk, rim):
    """R, F: resting skin. trunk: the finished surface (points, faces) of the trunk; the new skin lies on it from the neck to the waist and
    ends under the chin and under the waistband. rim: points where the trunk is open at the armpits. Gives points, resting places and faces."""
    SH, EL, RH, US = (np.array(arms[k]) for k in ('shoulder', 'elbow', 'radius', 'ulna')); lift, twist, bend, roll = arms['turns']; m = R[F].mean(1); inarm = lambda s: (m[:, 0] * s < np.interp(m[:, 1], SEAM[:, 0], SEAM[:, 1]) + .004) & (m[:, 1] > .6) & (m[:, 1] < 1.46)
    def upper(p, s): f = np.array([s, 1, 1]); q = p * f; return turned(turned(q, twist, np.clip((SH[1] - q[:, 1]) / .2, 0, 1)), lift) * f
    def lower(p, s): f = np.array([s, 1, 1]); q = p * f; return turned(turned(turned(turned(q, roll, np.clip((RH[1] - .02 - q[:, 1]) / (RH[1] - US[1] - .02), 0, 1)), bend), twist), lift) * f
    rest = ~(inarm(1) | inarm(-1)); T = D = solid(R, F[rest]); limbs = np.full(N, BAND, np.float32); source = [(R, R, F[rest])]
    for s in (1, -1):
        f = np.array([s, 1, 1]); out = lambda *v: np.array(v) * np.array([-s, 1, 1]); sh, el, wr = SH * f, upper(EL[None] * f, s)[0], lower(US[None] * f, s)[0]; l = np.linalg.norm(el - sh); way = (el - sh) / l
        c, d = m * f, EL - SH; r = np.linalg.norm(c - SH - np.clip((c - SH) @ d / (d @ d), 0, 1.3)[:, None] * d, axis=1); up, low = inarm(s) & (m[:, 1] > EL[1] - .012) & (r < .066), inarm(s) & (m[:, 1] < EL[1] + .012)
        U, W = solid(upper(R, s), F[up]), solid(lower(R, s), F[low]); source += [(upper(R, s), R, F[up]), (lower(R, s), R, F[low])]; limbs = np.minimum(limbs, np.minimum(U, W))
        # Upper arm: the round of the shoulder, the flexor belly on the side of the forearm, the extensor belly opposite.
        inn = (wr - el) - ((wr - el) @ way) * way; inn /= np.linalg.norm(inn); belly = lambda a, b, o, ra, rb: rod(sh + way * l * a + inn * o, sh + way * l * b + inn * o, ra, rb)
        arm = joined(joined(joined(np.maximum(U, rod(sh, el, .060, .050)), rod(sh, sh + way * l * .25, .050, .046), .03), belly(.38, .70, .022, .030, .0264), .03), belly(.30, .72, -.020, .031, .0267), .03)
        # The folds of the armpit: chest muscle in front, broad back muscle behind, and the hollow a little deeper between them.
        for a, b, ra, rb, k in ((out(.105, 1.33, .045), sh + way * .07 + [0, -.012, .018], .026, .0187, .035), (out(.120, 1.19, -.050), sh + way * .06 + [0, -.026, -.018], .022, .0212, .05), (out(.118, 1.30, -.004), sh + way * .03 + [0, -.03, -.004], .030, .024, .02)): D = joined(D, rod(a, b, ra, rb), k)
        D = joined(D, arm, .055 * around(sh, .13) + 1e-4); D = softer(D, .0075, 1 - step(rod(sh - way * .02, sh + way * l * .86, 0., 0.), .075, .115).astype(np.float32))
        D = joined(D, joined(W, rod(el, el + (wr - el) * .05, .040, .040), .022), .022 * around(el, .07) + 1e-4); D = softer(D, .0055, 1 - step(rod(el, el + (el - wr) * .02 , 0., 0.), .045, .075).astype(np.float32))
    for s in (1, -1): D = softer(D, .013, 1 - step(rod(np.array([s * .154, 1.33, -.02]), np.array([s * .154, 1.10, -.02]), 0., 0.), .035, .09).astype(np.float32))
    p, t, q = faces(D); F = np.concatenate([t, q[:, [0, 1, 2]], q[:, [0, 2, 3]]]).astype(int); P = LO + (p + .5) * H; i = np.clip(np.round(p).astype(int), 0, N - 1); limb = limbs[tuple(i.T)] < T[tuple(i.T)] - .002
    inside = lambda q: 1 - np.min([np.linalg.norm(q - np.array([s * .165, 1.34, 0]), axis=1) for s in (1, -1)], 0) / .17
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    if np.einsum('ij,ij->i', P[F[:, 0]], n).sum() - P.mean(0) @ n.sum(0) < 0: F = F[:, ::-1]
    g = inside(P); F = F[((P[:, 1] > 1.0) & (P[:, 1] < NECK) & ~chin(P, .045) | limb)[F].all(1)]; used, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); P, g, limb = P[used], g[used], limb[used]
    # The new skin runs out onto the old one, a hair above it.
    old = BVHTree.FromPolygons(trunk[0].tolist(), trunk[1].tolist()); w = (1 - step(g, -.10, .10)) * ~limb * step(np.array([np.linalg.norm(rim - v, axis=1).min() for v in P]), .015, .06)
    for k in np.nonzero(w > 0)[0]:
        c, m_, _, far = old.find_nearest(Vector(P[k]))
        if far < .012: P[k] = P[k] * (1 - w[k]) + (np.array(c) + np.array(m_) * .0007 * max(1 - step(P[k, 1], 1.02, 1.05), .35 * step(P[k, 1], 1.46, 1.49))) * w[k]
    # Resting places carry the colour of the skin; along the joints they pass smoothly into each other.
    trees = [BVHTree.FromPolygons(a.tolist(), f.tolist()) for a, _, f in source]; S = np.zeros_like(P)
    for k, v in enumerate(P):
        i = min(range(len(trees)), key=lambda i: (lambda h: h[3] if h[0] else 9)(trees[i].find_nearest(Vector(v)))); c, _, j, _ = trees[i].find_nearest(Vector(v)); a, r, f = source[i]; f = f[j]; u = np.linalg.lstsq(np.r_[a[f].T, np.ones((1, 3))], np.r_[np.array(c), 1], rcond=None)[0]; S[k] = u @ r[f]
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); a, b = np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]]; deg = np.maximum(np.bincount(a, minlength=len(P)), 1)
    for _ in range(80): S = .4 * S + .6 * np.stack([np.bincount(a, S[b, i], len(P)) for i in range(3)], 1) / deg[:, None]
    return P, S, F

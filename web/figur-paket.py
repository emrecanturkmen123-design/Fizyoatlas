"""Development only: turns the pictures of web/figur-render.py into the files of the site.
  Blender -b --factory-startup --python-exit-code 3 -P web/figur-paket.py -- FROM kas|ozel-test|refleks|ilkeler|egzersiz|kare|sahne|acilar name…
Still pictures keep the whole drawing (360 × 250). The moments of a movement go on one sheet, the layers of a goniometer scene are cut to their
own size; where they lie on the drawing is written to app/atlas-figure-sheets.ts and app/goniometer-sheets.ts."""
import bpy, sys, os, re, subprocess, tempfile
import numpy as np
args = sys.argv[sys.argv.index('--') + 1:]; FROM, KIND, NAMES = args[0], args[1], args[2:]; PUBLIC = 'public/measurements/'
def pixels(path):
    im = bpy.data.images.load(path, check_existing=False); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1]
def webp(source, target, quality=86):
    os.makedirs(os.path.dirname(target), exist_ok=True); subprocess.run(['cwebp', '-quiet', '-q', str(quality), '-alpha_q', '92', '-m', '6', source, '-o', target], check=True)
def write(a, target, quality=86):
    h, w = a.shape[:2]; im = bpy.data.images.new('out', w, h, alpha=True); im.pixels.foreach_set(np.ascontiguousarray(a[::-1]).ravel()); png = tempfile.mktemp('.png'); im.filepath_raw = png; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im); webp(png, target, quality); os.remove(png)
def cut(alpha, px, x0=0, y0=0):
    """The part with something in it, in whole drawing units with one to spare."""
    ys, xs = np.nonzero(alpha > .01); a, b, c, d = int(xs.min() // px) - 1, int(ys.min() // px) - 1, int(xs.max() // px) + 2, int(ys.max() // px) + 2; h, w = alpha.shape; a, b, c, d = max(a, 0), max(b, 0), min(c, w // px), min(d, h // px); return a, b, c - a, d - b
def note(path, entries, start):
    """Adds the entries to a generated table and keeps the others."""
    old = dict(re.findall(r'^"([\w-]+)":(.*?),?$', open(path).read(), re.M)) if os.path.exists(path) else {}; old.update(entries); open(path, 'w').write(start + '\n' + ',\n'.join(f'"{k}":{v}' for k, v in sorted(old.items())) + '\n};\n')

if KIND == 'kare':
    found = {}
    for name in NAMES:
        n = next(k for k in range(99) if not os.path.exists(f'{FROM}/{name}~{k}.png')); shots = [pixels(f'{FROM}/{name}~{k}.png') for k in range(n)]; px = shots[0].shape[1] // 360; x, y, w, h = cut(np.max([s[..., 3] for s in shots], 0), px)
        sheet = np.zeros((h * px * -(-n // 4), w * px * 4, 4), np.float32)
        for k, s in enumerate(shots): i, j = k % 4 * w * px, k // 4 * h * px; sheet[j:j + h * px, i:i + w * px] = s[y * px:(y + h) * px, x * px:(x + w) * px]
        write(sheet, f'{PUBLIC}egzersiz/{name}.webp', 82); found[name] = f'[{x},{y},{w},{h},{n}]'
        # An exercise without furniture has no room.
        if os.path.exists(f'{FROM}/{name}-oda.png') and pixels(f'{FROM}/{name}-oda.png')[..., 3].max() > .02: webp(f'{FROM}/{name}-oda.png', f'{PUBLIC}egzersiz/{name}-oda.webp')
    note('app/atlas-figure-sheets.ts', found, '/** Made by web/figur-paket.py; do not edit by hand. Where one moment of an exercise lies on the drawing: left, top, width, height; and how many moments there are. */\nexport const ATLAS_SHEETS:Record<string,readonly number[]>={')
elif KIND == 'sahne':
    import json; found = {}
    for name in NAMES:
        boxes = []
        for i in range(3):
            if not os.path.exists(f'{FROM}/{name}-{i}.png'): break
            a = pixels(f'{FROM}/{name}-{i}.png'); box = json.load(open(f'{FROM}/{name}-{i}.json')); px = round(a.shape[1] / box[2]); x, y, w, h = cut(a[..., 3], px); write(a[y * px:(y + h) * px, x * px:(x + w) * px], f'{PUBLIC}aci/{name}-{i}.webp'); boxes.append([x + box[0], y + box[1], w, h])
        found[name] = str(boxes).replace(' ', '')
    note('app/goniometer-sheets.ts', found, '/** Made by web/figur-paket.py; do not edit by hand. Where each skin layer of a goniometer scene lies on the drawing: left, top, width, height. */\nexport const SHEETS:Record<string,readonly (readonly number[])[]>={')
elif KIND == 'acilar':
    # Every angle of a goniometer movement, move_angle.
    import json; found = {}
    for name in NAMES:
        shots = sorted(int(f[len(name) + 1:-4]) for f in os.listdir(FROM) if re.fullmatch(name + r'_\d+\.png', f)); boxes = []
        for angle in shots:
            a = pixels(f'{FROM}/{name}_{angle}.png'); px = round(a.shape[1] / 360); x, y, w, h = cut(a[..., 3], px); write(a[y * px:(y + h) * px, x * px:(x + w) * px], f'{PUBLIC}aci/{name}_{angle}.webp', 82); boxes.append(f'{angle}:[{x},{y},{w},{h}]')
        found[name] = '{' + ','.join(boxes) + '}'
    note('app/goniometer-frames.ts', found, '/** Made by web/figur-paket.py; do not edit by hand. The rendered angles of a goniometer movement and where each picture lies on the drawing: left, top, width, height. */\nexport const FRAMES:Record<string,Record<number,readonly number[]>>={')
else:
    body = '' if KIND in ('egzersiz', 'ilkeler') else '-kisi'
    for name in NAMES:
        name, _, to = name.partition('='); to = to or name
        for end in ('', '-oda', '-el', '-soluk', '-yanit'):
            if os.path.exists(f'{FROM}/{name}{end}.png'): webp(f'{FROM}/{name}{end}.png', f'{PUBLIC}{KIND}/{to}{end or body}.webp')
print('DONE', KIND, len(NAMES))

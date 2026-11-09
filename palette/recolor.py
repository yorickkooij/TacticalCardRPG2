"""Recolour sprites in place to the palette (OKLab), keeping distinct tones within a sprite distinct.
Usage: python palette/recolor.py <folder of PNGs> [--dry]   (needs pillow + numpy)
Alpha is kept exactly; fully transparent pixels are untouched.  --dry: report only, write nothing."""
import pathlib, sys, collections
import numpy as np
from PIL import Image

ASSETS = pathlib.Path(sys.argv[1]); PAL = pathlib.Path(__file__).with_name("palette.hex"); DRY = "--dry" in sys.argv
SKIP = {"foil texture.png", "holo.png", "reverse holo.png"}
SAME = 3.0    # source tones closer than this (OKLab x100) count as one tone and may share a swatch
REACH = 9.0   # a tone may move at most this far to stay distinct; beyond it, merging is the lesser evil
M1 = np.array([[0.4122214708, 0.2119034982, 0.0883024619], [0.5363325363, 0.6806995451, 0.2817188376], [0.0514459929, 0.1073969566, 0.6299787799]])
M2 = np.array([[0.2104542553, 1.9779984951, 0.0259040371], [0.7936177850, -2.4285922050, 0.7827717662], [-0.0040720468, 0.4505937099, -0.8086757660]])
def oklab(rgb):
    c = rgb / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return np.cbrt(c @ M1) @ M2

def assign(cols, counts, pal_lab):
    """Most-used tone picks first; later tones skip swatches already owned by a clearly different tone."""
    lab = oklab(cols.astype(float))
    D = np.sqrt(((lab[:, None] - pal_lab[None]) ** 2).sum(-1)) * 100
    owner, out, forced = {}, np.empty(len(cols), int), []
    for i in np.argsort(-counts):
        for j in np.argsort(D[i]):
            o = owner.get(j)
            if o is None or np.linalg.norm(lab[i] - lab[o]) * 100 < SAME:
                break
            if D[i, j] > REACH:  # nothing free close enough: share the nearest instead
                j = int(np.argmin(D[i])); forced.append((i, owner[j])); break
        owner.setdefault(j, i); out[i] = j
    return out, D[np.arange(len(cols)), out], forced

if __name__ == "__main__":
    pal = np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in PAL.read_text().split()], np.uint8)
    pal_lab = oklab(pal.astype(float)); palset = {tuple(c) for c in pal}
    need = []; done = 0
    for f in sorted(ASSETS.rglob("*.png")):
        if f.name in SKIP: continue
        try: src = Image.open(f); src.load()
        except OSError: print(f"  unreadable, left as is: {f}"); continue
        mode = "RGBA" if (src.mode in ("RGBA", "LA", "P") or "transparency" in src.info) else "RGB"
        a = np.asarray(src.convert("RGBA")).copy(); flat = a.reshape(-1, 4)
        vis = flat[:, 3] > 0
        cols, inv, cnt = np.unique(flat[vis, :3], axis=0, return_inverse=True, return_counts=True)
        idx, dist, forced = assign(cols, cnt, pal_lab)
        for i, o in forced:
            if not f.name.startswith("Slash"): need.append((int(cnt[i]), f.name, cols[i], cols[o]))
        flat[vis, :3] = pal[idx][inv.ravel()]
        assert all(tuple(c) in palset for c in np.unique(flat[vis, :3], axis=0)), f
        if not DRY: Image.fromarray(a, "RGBA").convert(mode).save(f, optimize=True)
        done += 1
    hx = lambda c: '#' + ''.join(f'{int(v):02x}' for v in c)
    print(f"{'checked' if DRY else 'recoloured'} {done} | tones still forced to merge (excl. slash): {len(need)}")
    for k, n, c, o in sorted(need, key=lambda x: -x[0]): print(f"  {n:22s} {hx(c)} ({k}px) shares with {hx(o)}")

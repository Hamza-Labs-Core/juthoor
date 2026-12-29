"""The page a book opens on: a sheet of old parchment that repeats without a seam, and its worn edge. python3 build/parchment.py t"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
out = sys.argv[1]; N = 720; rng = np.random.default_rng(7)
def noise(n, per, seed, m=None):                       # value noise that repeats after `per` cells
    m = m or n; r = np.random.default_rng(seed); py = max(1, round(per * m / n)); g = r.random((py, per)); y, x = np.mgrid[0:m, 0:n]; x = x * per / n; y = y * py / m; i, j = x.astype(int), y.astype(int); f, h = x - i, y - j; f = f*f*(3-2*f); h = h*h*(3-2*h)
    a, b, c, d = g[j % py, i % per], g[j % py, (i+1) % per], g[(j+1) % py, i % per], g[(j+1) % py, (i+1) % per]; return (a*(1-f)+b*f)*(1-h)+(c*(1-f)+d*f)*h
fbm = lambda n, per, s, o=5, m=None: sum(noise(n, per * 2**k, s + k, m) * .5**k for k in range(o)) / sum(.5**k for k in range(o))
def wrap(draw, n):                                       # strokes that leave one side come back at the other
    big = Image.new('L', (3*n, 3*n), 0); draw(ImageDraw.Draw(big), n); a = np.asarray(big, float); return sum(a[i*n:(i+1)*n, j*n:(j+1)*n] for i in range(3) for j in range(3)).clip(0, 255) / 255
def fibres(d, n):
    for _ in range(420):
        x, y = rng.random(2) * n + n; a = rng.normal(0, .5) + (np.pi/2 if rng.random() < .25 else 0); L = rng.uniform(14, 60); b = rng.normal(0, .4); p = [(x + L*t*np.cos(a + b*t), y + L*t*np.sin(a + b*t)) for t in np.linspace(0, 1, 8)]; d.line(p, fill=int(rng.uniform(40, 150)), width=1)
def pores(d, n):
    for _ in range(520):
        x, y = rng.random(2) * n + n; r = rng.exponential(.7) + .4; d.ellipse((x-r, y-r*.8, x+r, y+r*.8), fill=int(rng.uniform(50, 190)))
F = np.asarray(Image.fromarray((wrap(fibres, N)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7)), float) / 255; P = np.asarray(Image.fromarray((wrap(pores, N)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6)), float) / 255
cloud = fbm(N, 3, 11); stain = np.clip((fbm(N, 4, 31) - .56) * 5, 0, 1); vein = np.clip(1 - np.abs(fbm(N, 5, 51, 4) - .5) * 26, 0, 1); grain = fbm(N, 90, 71, 2) - .5
hexa = lambda h: np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], float)
def sheet(pale, deep, ink, k):
    t = np.clip((cloud - .5) * 1.9 + .42, 0, 1)[..., None]; c = hexa(pale) * (1-t) + hexa(deep) * t; dark = (stain * .16 + vein * .07 + F * .16 + P * .3) * k; c = c * (1 - dark[..., None]) + hexa(ink) * dark[..., None]; return np.clip(c + grain[..., None] * 15 * k, 0, 255)
def edge(img, burnt, char, n=360, w=36):                # nine pieces for border-image. The rim wanders, and the colour burns towards it
    y, x = np.mgrid[0:n, 0:n]; s = n - 2*w; L = lambda seed: np.interp((np.arange(n) - w) % s, np.arange(s), (fbm(s, 6, seed, 5, 8)[0] - .5) * 26 + 11)
    d = np.minimum.reduce([y - L(1)[x], (n-1-y) - L(2)[x], x - L(3)[y], (n-1-x) - L(4)[y]]); r = 16; q = lambda a, b: np.where((a < r+10) & (b < r+10), r + 10 - np.hypot(r + 10 - a, r + 10 - b), 1e9)
    for a, b in ((x-6, y-6), (n-1-x-6, y-6), (x-6, n-1-y-6), (n-1-x-6, n-1-y-6)): d = np.minimum(d, q(a, b) - 1)
    t = np.clip(d / (w - 8), 0, 1)[..., None]; c = img[:n, :n].mean((0, 1)) * .35 + img[:n, :n] * .65; b = np.clip(1 - d / 5, 0, 1)[..., None] * .75; c = c * t**.55 + hexa(burnt) * (1 - t**.55); c = c * (1-b) + hexa(char) * b
    return np.dstack([c, np.clip(d + .5, 0, 1) * 255])
for name, a in {'day': (('f4e6c4', 'e6cf9d', '6e4516', 1), ('b98a4b', '5b3410')), 'night': (('584329', '44311b', '120a04', 1.1), ('26180c', '0c0602'))}.items():
    img = sheet(*a[0]); Image.fromarray(img.astype('uint8')).save(f'{out}/parchment-{name}.webp', quality=72, method=6); Image.fromarray(np.clip(edge(img, *a[1]), 0, 255).astype('uint8'), 'RGBA').save(f'{out}/edge-{name}.webp', quality=80, method=6); print(name, img.mean((0, 1)).round())

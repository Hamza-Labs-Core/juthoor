"""What the examples are written on, parchment dyed blue and green, and what they are written with, gold and silver leaf. python3 build/leaf.py OUT"""
import sys, os, numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); out = sys.argv[1]; sys.argv[1] = '/tmp/mk'
from parchment import fbm, hexa, sheet, edge, noise
N = 640
def beaten(tones, seed):                                 # thin metal beaten by hand: broad light, small dents, fine creases
    dents = fbm(N, 13, seed, 3); broad = fbm(N, 2, seed + 9, 3); crease = np.clip(1 - np.abs(fbm(N, 6, seed + 20, 5) - .5) * 60, 0, 1) * np.clip((fbm(N, 4, seed + 40, 2) - .45) * 5, 0, 1); gy, gx = np.gradient(dents); shine = (-(gx + gy) * 34).clip(-1, 1)
    t = np.clip(.5 + (broad - .5) * 1.5 + shine * .26 + crease * .16 + (fbm(N, 120, seed + 60, 2) - .5) * .12, 0, 1); p = [hexa(c) for c in tones]; k = np.linspace(0, 1, len(p)); return np.dstack([np.interp(t, k, [c[i] for c in p]) for i in range(3)])
GOLD, SILVER = ('b98426', 'd9a83c', 'efc863', 'f8e09a', 'fff6d2'), ('a3afb9', 'c0cad2', 'd9e0e5', 'eef2f4', 'ffffff')
if __name__ == '__main__':
    for name, t, k in (('gilt', GOLD, 3), ('silver', SILVER, 8)): Image.fromarray(beaten(t, k).astype('uint8')).resize((256, 256), Image.LANCZOS).save(f'{out}/{name}.webp', quality=78, method=6)
    for name, a, b in (('quran', ('1f3a68', '132750', '050b1c', 1.0), ('0a1430', '03060f')), ('hadith', ('1f4a3f', '12342c', '04110d', 1.0), ('0a211b', '020907'))):
        img = np.clip(sheet(*a), 0, 255); Image.fromarray(img.astype('uint8')).save(f'{out}/{name}.webp', quality=72, method=6); Image.fromarray(np.clip(edge(img, *b), 0, 255).astype('uint8'), 'RGBA').save(f'{out}/{name}-edge.webp', quality=80, method=6)

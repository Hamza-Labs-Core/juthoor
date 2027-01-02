"""Packs the books' pieces for the store (R2). usage: python3 build/store/pack.py PAGE OUT      or, once they are in the store, python3 build/store/pack.py --take PAGE
Every piece is gzipped by itself, and the pieces of one kind stand one after another in packs. A pack is named by what is in it, so it never changes: a kind that stayed the same is not sent again, and two versions of the site never mix.
(Python's zlib gives the same bytes on every machine. Node's does not: it differs with the processor, and every build would send everything again.)
OUT/packs/NAME.bin goes to the store. worker/store.json is the list the Worker finds a piece by; it holds places and short hashes, and no words. --take: the pieces leave PAGE, so they are not published as files too. The list stays."""
import base64, hashlib, json, os, re, shutil, sys, zlib
from concurrent.futures import ThreadPoolExecutor
KINDS = {'s': re.compile(r'([ehn]-)(\d+)\.json'), 'said': re.compile(r'([a-z]+-)(\d+)\.json'), 'lib': re.compile(r'([ceilnptvwy]-)(\d+)\.json')}       # the folders under data/ that hold text of the books. The words, the roots and the analysis stay files
CAP = 64_000_000
# One pack for a whole kind is sent again, all of it, when one piece of it changes, and while a version goes out the store holds both. So these kinds stand in packs of a few MB, each ending at a piece whose own hash says so: what comes before or after a change is cut at the same places again, and its packs stay. A kind joins them in a version that changes it, since the cut sends it whole once
FINE, LEAST, ONE_IN = {'lib/n-', 'lib/e-', 'lib/l-', 'lib/v-', 'said/m-'}, 1_000_000, 256
name = lambda b, n: base64.urlsafe_b64encode(hashlib.sha256(b).digest())[:n].decode()
def found(page):
    for d, x in KINDS.items():
        if not os.path.isdir(f'{page}/data/{d}'): continue          # without the other books there is no lib/
        for f in sorted(os.listdir(f'{page}/data/{d}')):
            m = x.fullmatch(f)
            if m: yield f'{d}/{m[1]}', m[2], f'{page}/data/{d}/{f}'
if sys.argv[1] == '--take':
    l = [f for _, _, f in found(sys.argv[2])]
    for f in l: os.unlink(f)
    print(len(l), 'pieces are read from the store now, and are no files of the site any more'); sys.exit()
if sys.argv[1] == '--left':                                            # how many files are left to publish
    page = sys.argv[2]; print(sum(len(f) for _, _, f in os.walk(page)) - sum(1 for _ in found(page))); sys.exit()
page, out = sys.argv[1:3]; shutil.rmtree(out, ignore_errors=True); os.makedirs(out + '/packs'); kinds = {}
for k, n, f in found(page): kinds.setdefault(k, {})[int(n)] = (n, f)
def packed(f):
    b = open(f, 'rb').read(); z = zlib.compressobj(9, zlib.DEFLATED, 31); return len(b), z.compress(b) + z.flush(), name(b, 8)
total = [0, 0, 0]; packs = 0; list_ = {}
with ThreadPoolExecutor(os.cpu_count()) as pool:
    for k, l in kinds.items():
        done = dict(zip(l, pool.map(packed, [f for _, f in l.values()]))); runs = []; parts, sizes, tags, start = [], [], '', 0
        def close():
            global packs
            b = b''.join(parts); n = name(b, 24); open(f'{out}/packs/{n}.bin', 'wb').write(b); runs.append([n, start, sizes, tags]); packs += 1
        held = 0
        for i in range(max(l) + 1):                                   # a number with no file (a piece that has no notes) keeps its place, with the length 0
            size, z, tag = done.get(i, (0, b'', '-' * 8))
            if parts and held + len(z) > CAP or k in FINE and held >= LEAST and int.from_bytes(last, 'big') % ONE_IN == 0: close(); start += len(sizes); parts, sizes, tags, held = [], [], '', 0
            parts.append(z); sizes.append(len(z)); tags += tag; held += len(z); last = base64.urlsafe_b64decode(tag + '===')[-4:] if z else b'\1'; total[0] += i in l; total[1] += size; total[2] += len(z)
        close(); list_[k] = [min(len(n) for n, _ in l.values()), runs]
json.dump({'kinds': list_}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../worker/store.json'), 'w'), separators=(',', ':'))
print(f'{total[0]} pieces in {packs} packs, {total[1] / 1e6:.0f} MB, {total[2] / 1e6:.0f} MB packed')

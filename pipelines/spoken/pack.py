"""Write a table as small files of about `limit` bytes, sorted by key; returns the first key of each file."""
import json
from collections import OrderedDict
def pack(OUT, d, table, limit):
    firsts, buf, size, n = [], OrderedDict(), 0, 0
    def flush():
        nonlocal buf, size, n
        if buf:
            with open(f'{OUT}/{d}/{n:03d}.json', 'w', encoding='utf-8') as f: f.write('{\n'+',\n'.join(json.dumps(a, ensure_ascii=False)+':'+json.dumps(b, ensure_ascii=False, separators=(',', ':')) for a, b in buf.items())+'\n}\n')
            firsts.append(next(iter(buf))); n += 1; buf, size = OrderedDict(), 0
    for kk in sorted(table):
        v = table[kk]; s = len(json.dumps(v, ensure_ascii=False).encode())
        if size and size+s > limit: flush()
        buf[kk] = v; size += s
    flush(); return firsts

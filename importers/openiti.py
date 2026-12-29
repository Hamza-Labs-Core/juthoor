"""OpenITI text file -> neutral book file (JSON lines).

Every importer writes the same thing, one block per line:
  {"k": "h" | "p", "t": text, "v": volume, "p": page}
"h" is a heading, "p" a paragraph; v/p is the printed page the block starts on.
A page turn inside a block is written ⟦volume:page⟧ at the point of the turn.
OpenITI marks the END of each page, so the page of any text is the next marker.
"""
import json, re, sys
PG = re.compile(r'PageV(\d+)P(\d+)')
MS = re.compile(r' ?\bms\d+\b')


def blocks(path):
    raw, body = [], False
    for line in open(path, encoding='utf-8-sig'):
        line = line.rstrip('\n')
        if line.startswith('#META#Header#End#'):
            body = True; continue
        if not body or not line.strip():
            continue
        line = MS.sub('', line)
        if line.startswith('~~'):
            if raw: raw[-1][1] += ('' if raw[-1][1].endswith(' ') else ' ') + line[2:]
            else: raw.append(['p', line[2:]])
        elif line.startswith('### '):
            m = re.match(r'### (\|+|\$+)? ?(.*)$', line)
            raw.append(['e' if (m[1] or '').startswith('$') else 'h', m[2]])   # keep trailing space: it matters
        elif line.startswith('#'):
            raw.append(['p', re.sub(r'^#+ ?', '', line)])
        else:
            raw.append(['p', line])
    # walk backwards so each piece of text learns the page that closes it
    out, page = [], (0, 0)
    for k, t in reversed(raw):
        parts = PG.split(t)                    # text, v, p, text, v, p, text
        pieces = [parts[0]] + [(int(parts[i]), int(parts[i + 1]), parts[i + 2]) for i in range(1, len(parts), 3)]
        cur, segs = page, []
        for pc in reversed(pieces[1:]):
            segs.append((cur, pc[2])); cur = (pc[0], pc[1])
        segs.append((cur, pieces[0])); page = cur
        segs = [s for s in reversed(segs) if s[1].strip()]
        if not segs and k == 'p': continue
        if not segs: segs = [(cur, '')]
        text, first = segs[0][1], segs[0][0]; last = first
        for pg, s in segs[1:]:
            if pg != last and pg != (0, 0): text += f' ⟦{pg[0]}:{pg[1]}⟧ '; last = pg
            text += s
        out.append({'k': k, 't': re.sub(r'  +', ' ', text), 'v': first[0], 'p': first[1]})
    return reversed(out)


if __name__ == '__main__':
    src, dst = sys.argv[1:3]
    n = 0
    with open(dst, 'w', encoding='utf-8') as f:
        for b in blocks(src):
            f.write(json.dumps(b, ensure_ascii=False) + '\n'); n += 1
    print(dst, n, 'blocks')

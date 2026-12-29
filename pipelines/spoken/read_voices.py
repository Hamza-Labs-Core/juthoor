"""Words recorded by speakers on Wikimedia Commons (Lingua Libre). usage: read_voices.py voices/commons_words.txt REPOS raw/voices.json
Every entry: [place, words as recorded, file name on Commons, speaker, licence]. The sound's address is worked out in ammiya.mjs from the file name."""
import sys, os, json, re
HOME = {'Khalil.rantissi':'PS','Muhammad':'PS','MahmoudM':'PS','IbrahimZ':'PS','Basil':'PS','AseelF':'JO','Aseel Abdulrahman':'JO','AmmanM':'JO'}
out, seen = [], set()
def add(place, w, f, by, lic):
    f = f.replace('_', ' ')
    if f in seen: return
    seen.add(f); out.append([place, w, f, by, lic])
head = None
for l in open(sys.argv[1], encoding='utf-8'):
    l = l.rstrip('\n')
    if l.startswith('@'): head = l[1:].split('\t')
    elif l and l[0] != '#':
        by, pl, lic, pre = head
        for w in l.split('|'): add(pl, w, pre+w+'.wav', by, lic)
R = sys.argv[2]
def ajp(t):
    m = re.match(r'^(?:File:)?(LL-Q55633582 \(ajp\)-(.+?)(?: \(AdrianAbdulBaha\))?-(.+)\.wav)$', t.replace('_', ' '))
    if m: add(HOME.get(m[2], 'LEV-S'), m[3], m[1], m[2], 'CC BY-SA 4.0')
for t in json.load(open(R+'/Anna023000__south-levantine-arabic-mdx/credits/media-attribution.json')): ajp(t)
for f in json.load(open(R+'/alex-o-748__levantine/tools/corpus-inventory.json'))['files']: ajp(f['title'])
json.dump(out, open(sys.argv[3], 'w'), ensure_ascii=False, indent=0)
from collections import Counter
print(len(out), Counter(o[0] for o in out), Counter(o[3] for o in out)); print('one word:', sum(' ' not in o[1].strip() for o in out))

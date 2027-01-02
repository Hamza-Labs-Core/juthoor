"""What each word is made from, taken out of the database of all words, so that the site is built without it.
usage: python3 -I links.py ALL_WORDS.db LINKS.tsv.xz        a line: number, word, its roots, what it is, the word it is made from, how that is known
"""
import sys, sqlite3, lzma, collections
c = sqlite3.connect(f'file:{sys.argv[1]}?mode=ro&immutable=1', uri=True); ids = dict(c.execute('select id,word from word')); rid = dict(c.execute('select id,root from root')); wr = collections.defaultdict(set)
for w, r in c.execute('select distinct word,root from word_root'): wr[w].add(rid[r])
with lzma.open(sys.argv[2], 'wt', encoding='utf-8') as f:
    for w, p, what, how in c.execute('select word,parent,what,how from made_from order by word'): f.write('\t'.join([str(w), ids[w], ' '.join(sorted(wr[w])), what, ids[p], how]) + '\n')

"""The letters of a word as the lists are ordered by them, and the file, of 256, that a word is in. The same rules stand in page/lib/placed.js"""
import re
letters = lambda w: re.sub('^ا(?:ئت|ءت|يت|وت|تت)(?=..)', 'ات', re.sub('ى$', 'ا', re.sub('[\u064b-\u065f\u0670]', '', w)).translate(str.maketrans('أإآٱى', 'ااااي')))
def shard(c):
    h = 0
    for x in c: h = (h * 31 + ord(x)) & 0xffffffff
    return h % 256

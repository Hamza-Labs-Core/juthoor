"""The letters of a word as the lists are ordered by them, and the file, of 256, that a word is in. The same rules stand in page/lib/placed.js"""
import re
letters = lambda w: re.sub('^ا(?:ئت|ءت|يت|وت|تت)(?=..)', 'ات', re.sub('ى$', 'ا', re.sub('[\u064b-\u065f\u0670]', '', w)).translate(str.maketrans('أإآٱى', 'ااااي')))
def shard(c):
    h = 0
    for x in c: h = (h * 31 + ord(x)) & 0xffffffff
    return h % 256
V = '\u064b-\u0650'
def said(w):                                     # one spelling for a word however it is written. The same rule stands in page/lib/names.js
    w = re.sub('\u064e(?=[اىةٰ])', '', w); w = re.sub(f'\u064f(?=و(?![{V}]))', '', w); w = re.sub(f'\u0650(?=ي(?![{V}]))', '', w)
    w = re.sub(f'[{V}]+$', '', w.replace('\u0652', '')); w = re.sub('^[اٱ][\u064e-\u0650]', 'ا', w)
    w = re.sub(f'^ا(?:تت|ئت|ءت|يت|وت)(?=[{V}])', 'ات\u0651', w); w = re.sub('\u0651([\u064e-\u0650])', '\\1\u0651', w); return re.sub('ى$', 'ا', w)

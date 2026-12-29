import os
import json,re,unicodedata
from collections import defaultdict,Counter
BW=dict(zip("'>&<}AbptvjHxd*rzs$SDTZEg_fqklmnhwYyFNKaui~o`{|","ءأؤإئابةتثجحخدذرزسشصضطظعغـفقكلمنهوىيًٌٍَُِّْٰٱآ")); BW.update({'^':'\u0653','#':'\u0654',':':'\u06dc','@':'\u06df','"':'\u06e0','[':'\u06e2',';':'\u06e3',',':'\u06e5','.':'\u06e6','!':'\u06e8','-':'\u06ea','+':'\u06eb','%':'\u06ec',']':'\u06ed'})
tr=lambda s:''.join(BW.get(c,c) for c in s)
def key(r):
    r=re.sub('[أإؤئ]','ء',r).replace('آ','ءا').replace('ٱ','ا'); r=re.sub('[^ء-ي]','',r)
    if r[0]=='ا': r='ء'+r[1:]
    if len(r)==2: r+=r[1]
    r=r[0]+r[1:].replace('ا','ء')
    if len(r)==4 and r[:2]==r[2:]: r=r[0]+r[1]+r[1]
    if r[-1] in 'واىي': r=r[:-1]+'ي'
    return r
A=json.load(open('quran.json')); T={(s,v):t.split() for s,v,t in A}
W=defaultdict(lambda:[None,None,'']) 
for l in open('q/bnjasim_quranic-corpus_master_quranic-corpus-morphology-0.4.txt',encoding='utf-8'):
    m=re.match(r'\((\d+):(\d+):(\d+):(\d+)\)\t(\S*)\t(\S+)\t(\S+)',l)
    if not m: continue
    k=tuple(map(int,m.groups()[:3])); f=m[7]; W[k][2]+=m[5]
    r=re.search(r'ROOT:([^|]+)',f); L=re.search(r'LEM:([^|]+)',f)
    if 'STEM' in f:
        if r: W[k][0]=key(tr(r[1]))
        if L: W[k][1]=tr(L[1])
n=defaultdict(int)
for s,v,w in W: n[s,v]=max(n[s,v],w)
FIX={'هءت':'هتي'}
idx=defaultdict(lambda: defaultdict(list)); mism=0; diff=0; N=lambda s:re.sub('[\u06d6-\u06db]','',unicodedata.normalize('NFC',s)); wr={}
for (s,v,w),(r,L,f) in W.items():
    ws=[i for i,x in enumerate(T[s,v],1) if re.search('[ء-يٱ]',x)]; off=len(ws)-n[s,v]
    if (s,v)==(37,130) and w==1: off=0
    elif off not in(0,4) or (off==4 and v!=1): mism+=1; print('MIS',s,v,w,r,T[s,v],n[s,v]); continue
    p=ws[off+w-1]
    if N(tr(f))!=N(T[s,v][p-1]): diff+=1; diff<6 and print(s,v,w,tr(f),T[s,v][p-1])
    r=FIX.get(r,r)
    if r: idx[r][L or ''].append((s,v,p)); wr[f'{s}:{v}:{p}']=r
print('words',len(W),'misaligned',mism,'spelling differs from corpus copy',diff,'roots',len(idx),'occ',sum(len(x) for a in idx.values() for x in a.values()))
json.dump(wr,open('qwr.json','w')); json.dump({r:{l:x for l,x in d.items()} for r,d in idx.items()},open('qidx.json','w'),ensure_ascii=False)
R=set(open(os.environ.get('ROOTS','roots.txt')).read().split()); print('roots not in books',[r for r in idx if r not in R][:60])

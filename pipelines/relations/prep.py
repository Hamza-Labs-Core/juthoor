import json,re,pickle,sys
from multiprocessing import get_context; Pool=get_context('fork').Pool          # Python 3.14 starts a worker without what this file has read
E=json.load(open('E.json')); I=json.load(open('s/index.json')); B=[b['id'] for b in I['books']]
DIA=re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]'); PM=re.compile(r'⟦(\d+):(\d+)⟧')
T=str.maketrans('إأآٱى','ااااي')      # one spelling for the patterns: the books print الأنثى and يجمع على, and the patterns have ي
METER=re.compile(r'\[[ء-ي ]{0,24}?(?:الطويل|المديد|البسيط|الوافر|الكامل|الهزج|الرجز|الرمل|السريع|المنسرح|الخفيف|المضارع|المقتضب|المجتث|المتقارب|المتدارك)[ء-ي ]{0,24}\](?=\s*:?\s*$)')      # the editor's word for the metre, between "the poet says" and his line: it is no part of the poet's name
def bare(s): return METER.sub(lambda m:' '*len(m[0]),DIA.sub('',PM.sub(lambda m:' '*len(m[0]),s)).translate(T))
def job(k):
    out=[]
    for i in range(k,len(E),4):
        e=E[i]; v,p=e[3],e[4]
        for j,t in enumerate(e[6]):
            out.append((i,j,B[e[1]],e[0],v,p,t,bare(t)))
            for m in PM.finditer(t): v,p=int(m[1]),int(m[2])
    pickle.dump(out,open(f'P{k}.pkl','wb'),protocol=5); return len(out)
if __name__=='__main__':
    with Pool(4) as p: print(p.map(job,range(4)))

"""every meaning is one unbroken stretch of its book, letter for letter, and its places are real"""
import json,glob,re,sys,collections
DIA=re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]'); PM=re.compile(r'⟦\d+:\d+⟧'); LET=re.compile('[\u0621-\u063a\u0641-\u064a]'); L=lambda s:''.join(LET.findall(DIA.sub('',PM.sub('',s))))
REL,TXT=sys.argv[1:3]; E=collections.defaultdict(list)
for f in sorted(glob.glob(TXT+'/e-*.json')):
    for e in json.load(open(f)): E[e[0],e[1]].append(e[6])
n=bad=pl=adds=badadd=0; ex=[]; end=collections.Counter(); seen=collections.Counter()
for f in sorted(glob.glob(REL+'/m/*')):
    for k,v in json.load(open(f)).items():
        r=k.split('#')[0]
        for m in v['m']:
            n+=1
            def span(p):
                P=E[r,p[0]][p[3]]; j,j2=p[4],p[7] if len(p)>7 else p[4]
                return L(P[j])[p[5]:p[6]] if j==j2 else L(P[j])[p[5]:]+''.join(L(P[i]) for i in range(j+1,j2))+L(P[j2])[:p[6]]
            a=L(m['t']); b=span(m['r'][0])
            if not(b.startswith(a) and len(b)-len(a)<=2): bad+=1; ex.append((k,m['r'][0],a[:40],b[:40],a[-20:],b[-20:]))
            for p in m['r'][1:]:
                pl+=1
                if not span(p): bad+=1
            for a_ in m.get('a',()):
                adds+=1
                if len(a_)==2 and L(a_[1]) not in span(m['r'][a_[0]]): badadd+=1
            if re.search(r'\sو[\u064b-\u0652]*$',m['t']): end['ends in and']+=1
print('meanings',n,'other places',pl,'not word for word',bad,'| added by books',adds,'not in that book',badadd,dict(end)); [print(x) for x in ex[:6]]; sys.exit(bool(bad or badadd))

import json,pickle,re
class A:
    def __init__(s,f): s.a=json.load(open(f))
    def pos(s,w):
        o=set()
        for x in s.a.get(w,[]):
            if x[4]=='guess': continue
            o.add('v' if x[1]=='verb' else 'n')
        return o
    def root(s,w):
        L=[x for x in s.a.get(w,[]) if x[4]!='guess' and x[0]]
        if not L: return ''
        ks={}
        for x in L: ks[x[0]]=max(ks.get(x[0],-99),x[3])
        t=sorted(ks.items(),key=lambda z:-z[1])
        if len(t)==1 or t[0][1]-t[1][1]>=4: return t[0][0]
        return ''

    def imp(s,w):
        L=[x for x in s.a.get(w,[]) if x[4]!='guess']
        return bool(L) and all(x[1]=='verb' and any(g[1]=='pre' and g[0][0] in 'يتنأ' for g in x[7]) for x in L)
    def clash(s,w,x):
        if w.startswith(('ال','اَل')) and x.startswith('ال'): return False
        a,b=s.pos(w),s.pos(x)
        if a and b and not a&b: return True
        bw,bx=re.sub('[\u064b-\u0652]','',w),re.sub('[\u064b-\u0652]','',x)
        if b=={'v'} and ((bw[-1:]=='ا' and bx[-1:]!='ا') or bw[-1:]=='ة'): return True
        if s.imp(w)!=s.imp(x) and b=={'v'}: return True
        return False

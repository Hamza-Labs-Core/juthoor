: "${ROOTS:?the path of data/roots.txt}"; export ROOTS
for k in 0 1 2 3; do node ana.mjs $1 $2.$k $k 4 & done; wait
python3 - $2 <<'P'
import json,sys
o={}
for k in range(4): o.update(json.load(open(f'{sys.argv[1]}.{k}')))
json.dump(o,open(sys.argv[1],'w'),ensure_ascii=False); print(len(o),'words',sum(1 for v in o.values() if v),'analysed')
P

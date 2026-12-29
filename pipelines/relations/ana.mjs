import fs from 'node:fs'; import {morph,roots} from '../../tests/node.mjs';
const [,,inp,out,k,n]=process.argv; const W=JSON.parse(fs.readFileSync(inp,'utf8')).filter((_,i)=>i%n==k); const o={};
await morph.init();
for(const w of W){ let r; try{ r=(await morph.analyze(w)).list }catch(e){ r=[] } o[w]=r.slice(0,8).map(a=>[a.key,a.pos,a.lex,+(a.score??0).toFixed(1),a.x||'',a.form||'',a.feats?.ar||[],a.segs.map(s=>[s.t,s.k])]); }
fs.writeFileSync(out,JSON.stringify(o));

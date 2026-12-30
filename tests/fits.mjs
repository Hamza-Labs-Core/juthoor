// Every word of a root finds a place on its tree, on any width and with letters wider than ours: once a word wider than its row kept the page looking for a place without end. usage: node tests/fits.mjs WIDTH [how much wider the letters are]
import { open } from './browser.mjs'; import { guard } from './guard.mjs';
const width = +process.argv[2] || 390, letters = +process.argv[3] || 1; let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); };
guard(100, () => JSON.stringify([width, letters, location.href])); const { go, all, $ } = await open({ hash: '', width, height: width > 1000 ? 760 : 800, letters });
for (const w of ['اتخذ', 'ت خ ذ', 'كتب', 'استقبال', 'ذرية', 'قال']) { await go(w); const f = all('#leaves a.berry'), out = f.filter(n => { const l = parseFloat(n.style.left), r = l + parseFloat(n.style.width); return l < -3 || r > (width >= 1200 ? 1e9 : width + 3); }); ok(`${width} ×${letters} ${w}: ${f.length} words on the tree`, f.length > 0 && !out.length, out.map(n => n.textContent + ' ' + n.style.left + ' ' + n.style.width).join(', ')); }
process.exit(bad ? 1 : 0);

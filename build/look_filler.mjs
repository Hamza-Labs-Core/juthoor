// Filler in the shape of data/lib (build/library.py), for pictures of the page where the books themselves are not at hand. Not one line of it is from a book
const line = (w, n = 4) => Array.from({ length: n }, (_, i) => (i === 1 ? w : ['سطر', 'هنا', 'للتجربة', 'فقط'][i % 4])).join(' '), para = (w, n) => `«${w}» ` + Array.from({ length: n }, () => 'نص للتجربة لا من كتاب').join('، ') + '.';
const ROOTS = { علم: ['عِلْم', 'عَالِم'], كرم: ['كَرِيم', 'كَرَم'], كتب: ['كِتَاب', 'كَاتِب'] }, poets = ['شاعر أول', 'شاعر ثان', 0, 'شاعر أول', 'شاعر ثالث', 'شاعر ثان'], keys = Object.keys(ROOTS).sort();
const all = f => Object.fromEntries(keys.map(k => [k, Array.from({ length: 14 }, (_, i) => f(ROOTS[k][i % 2], i))]));
const files = {
  'man.json': { books: [['كتاب أول', 'مؤلف أول'], ['كتاب ثان', 'مؤلف ثان'], ['كتاب ثالث', 'مؤلف ثالث']], n: keys.map(k => `${k} 14 14 14`).join('\n'), v: [keys[0]], p: [keys[0]], e: [keys[0]], w: { فعيل: 5, فعل: 5 }, g: { حتى: [9, 9] } },
  'v-000.json': all((w, i) => [line(w) + ' ... ' + line('كلمة'), w, [[i % 3, 1, 10 + i], [(i + 1) % 3, 2, 40]].slice(0, 1 + i % 2), poets[i % 6]]), 'p-000.json': all((w, i) => [line(w, 5), w, i % 3, 1, 20 + i, [para(w, 3), para('قصة', 6)]]), 'e-000.json': all((w, i) => [i % 3, w, 1, 5 + i, [para(w, 5)]]),
  'w.json': { فعيل: Array.from({ length: 5 }, (_, i) => [i % 3, 'باب', 1, 30 + i, [['كرم', 'كَرِيم'], ['جمل', 'جَمِيل'], ['عظم', 'عَظِيم'], ['كبر', 'كَبِير']], para('فَعِيل', 4 + i)]), فعل: Array.from({ length: 5 }, (_, i) => [i % 3, 'باب', 1, 30 + i, [['علم', 'عِلْم'], ['حلم', 'حِلْم'], ['ذكر', 'ذِكْر']], para('فِعْل', 4 + i)]) },
  'g.json': { حتى: Array.from({ length: 9 }, (_, i) => [i % 3, 'باب حتى', 1, 40 + i, 0, i, 500 + i * 900, 1]) }, 'c-000.json': Array.from({ length: 9 }, (_, i) => Array.from({ length: 2 + i }, () => para('حتى', 12))) };
export const filler = f => files[f] ? Buffer.from(JSON.stringify(files[f])) : null;

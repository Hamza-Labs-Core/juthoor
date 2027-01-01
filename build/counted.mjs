// The first page says in words how many books the site has, and which is the oldest and which the last. Both are counted from the books that are shown, at every build. usage: node build/counted.mjs page
import fs from 'node:fs'; const dir = process.argv[2];
const ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'], TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
/** a number before معجما, 11 to 99 */
export const inWords = n => n === 11 ? 'أحد عشر' : n === 12 ? 'اثنا عشر' : n < 20 ? `${ONES[n - 10]} عشر` : (n % 10 ? `${ONES[n % 10]} و` : '') + TENS[n / 10 | 0];
const after = s => s.replace('اثنا ', 'اثني ').replace('اثنان', 'اثنين').replace(/ون$/, 'ين');      // the same after في
const ALL = Array.from({ length: 89 }, (_, i) => inWords(99 - i)), ANY = new RegExp(`(في )?(?:${[...new Set([...ALL, ...ALL.map(after)])].join('|')}) معجما`, 'g');
export const counted = (html, books) => { const l = books.filter(b => b.n); if (l.length < 11 || l.length > 99) throw Error(`${l.length} books: page/index.html needs other words for so many`); return html.replace(ANY, (_, at) => `${at ? at + after(inWords(l.length)) : inWords(l.length)} معجما`).replace(/(معجما، من ).+?( إلى ).+?(، بالجزء)/g, `$1${l[0].title}$2${l.at(-1).title}$3`); };
if (dir && import.meta.filename === fs.realpathSync(process.argv[1])) { const f = dir + '/index.html', was = fs.readFileSync(f, 'utf8'), now = counted(was, JSON.parse(fs.readFileSync(dir + '/data/s/page.json', 'utf8')).books); if (now !== was) fs.writeFileSync(f, now); console.log('the first page says', now.match(ANY).join(', ')); }

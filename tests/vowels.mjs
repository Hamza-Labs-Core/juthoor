// A made-up mouth, for the tests: a hum of the throat through the two or three tones that make a, i and u, with a quiet m before it and a stop after it
const TONES = { a: [620, 1300, 2500], i: [330, 1850, 2600], u: [340, 950, 2400] };
export function speak(vowels, rate = 16000, long = .13) {
  const out = []; const hum = (tones, secs, amp) => { const n = Math.round(secs * rate), y = new Float64Array(n), st = tones.map(() => [0, 0]); for (let i = 0; i < n; i++) { let v = i % Math.round(rate / 118) === 0 ? 1 : 0; tones.forEach((f, k) => { const r = Math.exp(-Math.PI * 90 / rate), c = 2 * r * Math.cos(2 * Math.PI * f / rate); const z = v * (1 - r) + c * st[k][0] - r * r * st[k][1]; st[k][1] = st[k][0]; st[k][0] = z; v = z; }); y[i] = v; } const top = Math.max(...y.map(Math.abs)); for (const v of y) out.push(v / top * amp); };
  for (const v of vowels) { hum([200, 1200, 2300], .05, .12); hum(TONES[v], long, .5); for (let i = 0; i < rate * .05; i++) out.push(0); } return Int16Array.from(out, v => Math.round(v * 16000));
}

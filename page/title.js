// The room of the big word or root over the page. In this script a letter alone or at the end of a word can go far under its line (غ ع ح خ ج م), and a mark can stand far over it: the room is taken from the letters as they are drawn, not from the size they are written in.
import { pen } from './pen.js';
let C;
// how far over and under their line the letters reach, for each pixel of their size. A root's letters stand apart, a word is one text
export function reach(texts) {
  C ??= pen(document.createElement('canvas')); C.font = '100px Rakkas'; let up = 0, down = 0;
  for (const t of texts) { const m = C.measureText(t); up = Math.max(up, m.actualBoundingBoxAscent ?? 110); down = Math.max(down, m.actualBoundingBoxDescent ?? 60); } return { up: up / 100, down: down / 100 };
}
// The font sets a line of height L with its letters at (L + LEAN × size) / 2: its own ascent less its own descent
export const LEAN = 1.046 - .445, OVER = 4, UNDER = 8;
// what each layout gives the word when its letters are not high or low: the height of the line, and of the room
const ROOM = { narrow: () => [108, 124], middle: () => [200, 230], wide: s => [s * 1.5, s * 1.5] };
// line: the height of the line. foot: where the letters stand in the room. height: the room, with every letter and mark in it, OVER free above and UNDER free below
export function seat(size, { up, down }, layout) {
  const [l, h] = ROOM[layout](size), line = Math.ceil(Math.max(l, (up * 2 - LEAN) * size + OVER * 2)), foot = (line + LEAN * size) / 2; return { line, foot, height: Math.ceil(Math.max(h, foot + down * size + UNDER)) };
}

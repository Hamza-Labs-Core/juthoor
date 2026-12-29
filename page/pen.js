// A canvas to draw on. A phone short of memory gives none: then every stroke goes nowhere, the page says so on its root, and the words keep their labels
const none = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : none, set: () => true, apply: () => none });
export function pen(c) { let x = null; try { x = c.getContext('2d'); } catch {} if (!x) { document.documentElement.classList.add('undrawn'); return none; } return x; }

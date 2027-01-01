// Which copies of a database stay: the newest three, and the first of this week, of this month and of the month before. So there is always one from before a mistake that nobody saw for a while. copies: [{ key, at }], at as an ISO time
export function keepers(copies, now = Date.now()) {
  const l = [...copies].sort((a, b) => a.at < b.at ? 1 : -1), stay = new Set(l.slice(0, 3)), day = new Date(now), since = d => l.filter(c => Date.parse(c.at) >= d).at(-1), Y = day.getUTCFullYear(), M = day.getUTCMonth();
  for (const from of [Date.UTC(Y, M, day.getUTCDate() - (day.getUTCDay() + 6) % 7), Date.UTC(Y, M, 1), Date.UTC(Y, M - 1, 1)]) { const c = since(from); if (c) stay.add(c); }
  return l.filter(c => stay.has(c));
}

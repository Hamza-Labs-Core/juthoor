CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,                      -- when it came, UTC: 2026-12-29T20:38:22Z
  word TEXT NOT NULL,
  tab TEXT NOT NULL,                     -- the tab that was open: m, say, ammiya, dia, books, ex, words
  kind TEXT NOT NULL,                    -- what the reader chose: meaning, root, sound, spoken, book, example, other
  place TEXT NOT NULL,                   -- the address of the page
  text TEXT NOT NULL,                    -- what the reader wrote
  state TEXT NOT NULL DEFAULT 'new' CHECK (state IN ('new', 'fixed', 'not a mistake')),
  finding TEXT,                          -- one line: what the books say
  changed TEXT                           -- when the state changed, UTC
);
CREATE UNIQUE INDEX IF NOT EXISTS reports_same ON reports (word, kind, text) WHERE state = 'new';
CREATE INDEX IF NOT EXISTS reports_at ON reports (at);
CREATE INDEX IF NOT EXISTS reports_state ON reports (state, id);

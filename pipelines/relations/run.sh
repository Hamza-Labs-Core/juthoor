#!/usr/bin/env bash
# Everything that the tabs say of a root, worked out from the text of the books: meanings, synonyms, examples, dialects, plurals and the rest. It is made again at every build, so that a new book, a new entry or a better rule reaches the page by itself.
# usage: run.sh TEXT_DIR QURAN_DIR OUT_DIR       TEXT_DIR: the entries (e-*.json, index.json). QURAN_DIR: text/ and roots/ of the Quran. OUT_DIR gets m x r d s and manifest.json (FORMAT.md)
set -eu
here=$(cd "$(dirname "$0")" && pwd); text=$(cd "$1" && pwd); quran=$(cd "$2" && pwd); mkdir -p "$3"; out=$(cd "$3" && pwd); work=$(mktemp -d); [ -n "${KEEP_WORK:-}" ] && echo "$work" || trap 'rm -rf "$work"' EXIT; cd "$work"
export PYTHONHASHSEED=0 ROOTS="$work/roots.txt"; t0=$(date +%s); said() { echo "[$(($(date +%s) - t0)) s] $1"; }
step() { "$@" > "$work/$(basename "$2" .py).log" 2>&1 || { tail -20 "$work/$(basename "$2" .py).log"; exit 1; }; }
all() { for p in "$@"; do step python3 "$here/$p.py"; done; }      # each works on all the cores
python3 "$here/start.py" "$text" "$quran"; step python3 "$here/prep.py"; python3 "$here/start.py" words; said 'the text is read'
all qcit verse more had; said 'verses and lines, hadith, plurals and names'
step python3 "$here/qfin.py"; step python3 "$here/qfilt.py"
all poe dia syn opp addad; step python3 "$here/pname.py"; said 'poets, dialects, synonyms'
python3 "$here/start.py" pairs; p=; for k in 0 1 2 3; do node "$here/ana.mjs" pairs.json an1.$k $k 4 & p="$p $!"; done; for k in $p; do wait "$k"; done; python3 "$here/start.py" joined; step python3 "$here/fin1.py"
step python3 "$here/gprep.py"; step python3 "$here/mgrp.py"; said 'meanings, each once'
all rbuild kbuild xbuild; said 'the sections'
python3 "$here/pack.py" "$out" | tail -1; cp "$quran/NOTICE.txt" "$out/quran/NOTICE.txt"; said 'written'

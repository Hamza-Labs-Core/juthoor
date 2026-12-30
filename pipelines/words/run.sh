#!/bin/sh
# The books' text -> the word database and the site's files. About two minutes on 4 cores.
# usage: run.sh DATA_DIR OUT_DIR      DATA_DIR holds text/ and family/ (build/get_data.sh fetches them)
set -eu
here=$(cd "$(dirname "$0")" && pwd); data=$1; out=$2; text=${TEXT:-$data/text}; family=${FAMILY:-$data/family}; mkdir -p "$out"
[ -f "$here/shapes.json" ] || python3 "$here/learn.py" "$text" "$here/shapes.json"
python3 "$here/build.py" "$text" "$out/words.jsonl"
python3 "$here/export.py" "$out/words.jsonl" "$text" "$family" "$out"
python3 "$here/check.py" "$out/juthoor-words.db" "$text"             # every word stands where the database says
python3 "$here/tests/cases.py" "$out/juthoor-words.db"
python3 "$here/suspects.py" "$out/words.jsonl" "$text" "$out/suspects.json"

#!/bin/sh
# The translations of the site's words, by rule from the free sources: usage run.sh SOURCES_DIR WORK_DIR SITE_DATA      (about two minutes on four cores)
# SOURCES_DIR: sources.jsonl.xz (every English meaning with its source), links.tsv.xz (which word is made from which), pairs.jsonl.xz and heads.jsonl.xz (the other languages)
set -eu
from=$1; to=$2; site=$3; here=$(dirname "$0"); mkdir -p "$to/langs"; rm -rf "$site/en" "$site/enl" "$site/tr"
python3 "$here/match.py" "$from/sources.jsonl.xz" "$site" "$from/links.tsv.xz" "$to" > /dev/null
pids=; for g in "fr de es ko" "tr id ms sv hi sw" "fa it pt ru az" "nl cmn ja pl ur bn"; do python3 "$here/tongues.py" "$from/pairs.jsonl.xz" "$from/sources.jsonl.xz" "$to/words.jsonl" "$site" "$to/langs" $g > /dev/null & pids="$pids $!"; done; for p in $pids; do wait $p; done
python3 "$here/pack.py" "$to/words.jsonl" "$to/langs" "$site" fr pl es pt de it nl ja ru cmn sv fa ms tr id ko hi az sw ur bn
python3 "$here/shards.py" "$from/sources.jsonl.xz" "$to/words.jsonl" "$site" "$to/langs"/lead-*.jsonl
cp "$here/NOTICES.txt" "$site/tr/notices.txt"      # the terms of every source go with its words

#!/bin/sh
# Makes a tiny pretend Shamela 4 library (Lucene + SQLite), imports it, and splits it into entries.
# usage: test_shamela_import.sh lucene-core.jar WORK_DIR
set -e
here=$(cd "$(dirname "$0")/.." && pwd); jar=$1; w=$2; mkdir -p "$w/classes" "$w/lib/database/store" "$w/lib/database/book/030"
cat > "$w/MakeFixture.java" <<'J'
import java.nio.file.*; import java.io.*; import java.util.*; import org.apache.lucene.analysis.*; import org.apache.lucene.document.*; import org.apache.lucene.index.*; import org.apache.lucene.store.*;
public class MakeFixture { public static void main(String[] a) throws Exception {
  String[][] P = {{"7030-1","<span data-type=\"title\" id=toc-1>سقي</span>\rالسَّقْيُ: مَعْرُوفٌ، وَالِاسْمُ السُّقْيَا، بِالضَّمِّ، وَسَقَاهُ اللَّهُ الْغَيْثَ وأَسْقاه؛","(1) حاشية المحقق"},{"7030-2","وَقَدْ جَمَعَهما لَبِيدٌ.\r<span data-type=\"title\" id=toc-2>عسل</span>\rالعَسَلُ: لُعَابُ النَّحْلِ.",null},{"99-1","كتاب آخر",null}};
  String[][] T = {{"7030-1","سقي"},{"7030-2","عسل"}};
  for (String ix : new String[]{"page","title"}) try (IndexWriter w = new IndexWriter(FSDirectory.open(Path.of(a[0], ix)), new IndexWriterConfig(null))) {
    for (String[] r : ix.equals("page") ? P : T) { Document d = new Document(); d.add(new StringField("id", r[0], Field.Store.YES)); d.add(new StoredField("body", r[1])); if (r.length > 2 && r[2] != null) d.add(new StoredField("foot", r[2])); w.addDocument(d); } } } }
J
javac -cp "$jar" -d "$w/classes" "$w/MakeFixture.java" "$here/importers/ShamelaDump.java" 2>&1 | grep -v JAVA_TOOL || true
rm -rf "$w/lib/database/store/page" "$w/lib/database/store/title"
java -cp "$jar:$w/classes" MakeFixture "$w/lib/database/store" 2>/dev/null
python3 - "$w" <<'P'
import sqlite3, sys, os
f = sys.argv[1] + '/lib/database/book/030/7030.db'
if os.path.exists(f): os.remove(f)
c = sqlite3.connect(f); c.executescript("create table page(id integer, part text, page integer, number integer, services text); create table title(id integer, page integer, parent integer); insert into page values(1,'14',390,1,null),(2,'14',391,2,null); insert into title values(1,1,0),(2,2,0);"); c.commit()
P
java -cp "$jar:$w/classes" ShamelaDump "$w/lib/database/store" "$w/dump" 7030 2>/dev/null
python3 "$here/importers/shamela4.py" "$w/dump" "$w/lib" "$w/blocks" taj=7030
python3 "$here/build/split.py" "$w/blocks" "$w/ent" && cat "$w/ent/taj.jsonl"
grep -q '"r": "سقي", "h": "سقي", "v": 14, "p": 390' "$w/ent/taj.jsonl" && grep -q '⟦14:391⟧' "$w/ent/taj.jsonl" && grep -q 'لُعَابُ' "$w/ent/taj.jsonl" && ! grep -q 'حاشية' "$w/ent/taj.jsonl" && echo "PASS shamela 4 import"

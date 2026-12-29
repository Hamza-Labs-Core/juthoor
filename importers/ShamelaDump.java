import java.io.*; import java.nio.charset.StandardCharsets; import java.nio.file.*; import java.util.*;
import org.apache.lucene.document.Document; import org.apache.lucene.index.*; import org.apache.lucene.search.*; import org.apache.lucene.store.FSDirectory;

/** Reads the text of chosen books out of Shamela 4's own search index. Read-only: it never writes in the Shamela folder.
 *  usage: ShamelaDump STORE_DIR OUT_DIR BOOK_ID...   writes OUT/<book>.page.jsonl and OUT/<book>.title.jsonl  */
public class ShamelaDump {
  static String q(String s) {
    if (s == null) return "null"; StringBuilder b = new StringBuilder("\"");
    for (char c : s.toCharArray()) switch (c) { case '"' -> b.append("\\\""); case '\\' -> b.append("\\\\"); case '\n' -> b.append("\\n"); case '\r' -> b.append("\\r"); case '\t' -> b.append("\\t"); default -> { if (c < 32) b.append(String.format("\\u%04x", (int) c)); else b.append(c); } }
    return b.append('"').toString();
  }
  public static void main(String[] a) throws Exception {
    Path store = Path.of(a[0]), out = Path.of(a[1]); Files.createDirectories(out);
    for (String ix : new String[] { "page", "title" }) try (DirectoryReader r = DirectoryReader.open(FSDirectory.open(store.resolve(ix)))) {
      IndexSearcher s = new IndexSearcher(r); StoredFields f = r.storedFields();
      for (int i = 2; i < a.length; i++) { int n = 0;
        try (Writer w = Files.newBufferedWriter(out.resolve(a[i] + "." + ix + ".jsonl"), StandardCharsets.UTF_8)) {
          TopDocs t = s.search(new PrefixQuery(new Term("id", a[i] + "-")), Math.max(1, r.maxDoc()));
          for (ScoreDoc d : t.scoreDocs) { Document x = f.document(d.doc); String id = x.get("id");
            w.write("{\"id\":" + id.substring(id.indexOf('-') + 1) + ",\"body\":" + q(x.get("body")) + ",\"foot\":" + q(x.get("foot")) + "}\n"); n++; }
        }
        System.out.println(ix + " " + a[i] + ": " + n);
      }
    }
  }
}

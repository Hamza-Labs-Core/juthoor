# The handwritten copies

Under the books of a word stands the page of a handwritten copy (مخطوطة) on which its root is, as the last of the books in الكتب. Each copy is a layer of the ground like a book: the title, whose it is and where in it, the year it was written on the root, the first lines, and «+». Opened, it is the same parchment sheet as a book's, with the writing of the photograph where the text stands, and the whole copy can be leafed through on it. A touch opens the page large.

## The photograph without its white

`page/leaf.js` makes the picture that is shown, in the browser. It finds the page in the photograph and leaves out the scanner's white or the cloth around it and the strip of the page across. Then it measures the colour of the paper at each place and takes it out, so that what is left is the ink, clear underneath. So it stands on the site's own parchment as a book's text does, dark by day and light by night, and no white shows anywhere. Stains and red ink stay. The library's file in the bucket is not touched, and «الصورة الأصلية» in the large view shows it as it is.

A cover, or a page too dark to have paper, stays a photograph. So does every picture of a library that forbids changed ones: `-ND` in its licence, which is Bologna alone. Those are shown whole and in their own colours, by day and by night.

## The two parts

| What | Where | Made by |
|---|---|---|
| the pictures, `manuscripts/ID/0962.jpg`, or `0057a.jpg` and `0057b.jpg` where a picture is half of an opening (a: the right-hand page, read first) | bucket `juthoor-data` | the libraries. Sent with [SEND.md](SEND.md) |
| which copies there are, and the page of each root | `manuscripts/` of the private data ([DATA.md](DATA.md)), named in `site.json` under `data.source.manuscripts` | `pipelines/manuscripts/pack.py` |

Either may be missing. Without the list nothing of this shows. A page whose picture is not in the bucket does not show: so pictures may come one by one, and the site needs no new version for it. A word shows its page within about three minutes of its coming, whatever else of that manuscript is missing. The pages that are missing are passed over, and until the manuscript is whole it says how many have come.

`build/manuscripts.py` cuts the list for the page, into `page/data/ms/`, and writes `worker/manuscripts.json`, by which the Worker knows the pictures that it may give. The page asks for both only when the books of a word are opened, and for a picture only as the reader comes near it.

## What is said of a page

- **Read by eye:** nothing.
- **Worked out** from the pages around it and the length of the entries between them: «الصفحة محسوبة», and where it is close to an edge, that the root may stand on the page before or after.
- **Roughly:** in a copy whose writing or gaps run unevenly (both of مجمل اللغة), the same reckoning is some pages off at times, and it says that.
- **No picture** of it (a leaf that is lost, or was not photographed): it is left out.
- A root that a book has in two places is shown at the first.
- When it was written is said as the library says it, hijri and CE where it gives both, and nothing is made up where it gives neither.

## Another manuscript, or more roots

```
python3 -I pipelines/manuscripts/pack.py sources.json juthoor-manuscripts-2.tar.xz princeton-46l=root-pages.json others/*.json
```

Then as for every source file: `juthoor send`, the name and the checksum in `site.json`, and a line in `build/store/source.sha256`. A date, a library or terms that the script has no Arabic for stop it, so add them there. The best copy of a book comes first: colour before the grey of a film, and then the older.

## The picture's address

`/manuscripts/ID/NNNN.jpg` is answered by `worker/manuscripts.js`, for GET and HEAD. The bucket holds other data that is nobody's business, so the address must be exactly of this form, and its manuscript and number must be in the list. `/manuscripts/ID/here.json` says which pages have come: `{"n": 340, "of": 914, "r": [[1, 339], [345, 345]]}`, by the number of the picture, or twice that and one more for a left half. It is kept for a minute, and for an hour once the manuscript is whole. The page asks that once for each manuscript instead of trying its pages, and again after two minutes until it is whole. A page that is missing is a 404 that nobody keeps.

A picture is kept near the reader for a month, so one that is replaced under the same name may be seen in its old form for that long.

Each answer counts among the 100,000 that Cloudflare's free plan gives in a day ([PUBLISHING.md](PUBLISHING.md)), and search engines and other programs are held to the same pace here as on the pages of words (`worker/crawlers.js`).

There is no small size of a picture: making one on the way needs a paid product of Cloudflare's. So each comes only as the reader comes near.

## Rights

Each picture is shown with the library's own credit line, its terms and a link to its page there, and all are listed at the end of the page under الكتب والطبعات. Several are for free use only, so the site must stay free and without ads. Shown without the paper, a picture is a changed one: the terms of all but Bologna allow that for free use with the credit, and the original is one touch away. **Before a new library is added, read whether it allows changed pictures**, and write `-ND` in its terms if not.

To take a manuscript down, add its id to `manuscripts.leave` in `site.json` and push: its pictures can't be reached from then on. What a browser has already stays there for up to a month.

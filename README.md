# eride website

The landing page at <https://eride.egonr.dev>, published by GitHub Pages from `main`.
To re-record everything, run `python3 scripts/site-update.py` in the eride repo and keep your hands off while it
records: it builds eride, records on the desktop, checks the takes, commits them here (on a clean `main` that is
not behind) and opens a preview. It never pushes: look, then `git push`. If only the commit was refused,
`--from /tmp/eride-site-update/takes` checks and commits the takes already recorded.

Preview locally with `python3 -m http.server` (it cannot seek in the video; GitHub Pages can, and so can
`python3 scripts/site-serve.py 8911 <this folder>` in the eride repo).

`media/` holds the screenshots, the tour video, its chapters and its captions, and the drag loop, all written by
`scripts/site-capture.py` in the eride repo. Only public or made-up material may be on screen.

The row of chapters under the video and its captions are switched off. `data-chapters="on"` and
`data-captions="on"` on `#tour` in `index.html` show them.

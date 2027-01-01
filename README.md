# eride website

The landing page at <https://eride.egonr.dev>, published by GitHub Pages from `main`.
To re-record everything, run `python3 scripts/site-update.py` in the eride repo on Linux: it builds eride, records
it in a headless compositor, checks the takes, commits them here (on a clean `main` that is not behind) and opens a
preview. It takes a while and never pushes: look, then `git push`. If only the commit was refused,
`--from /tmp/eride-site-update/takes` checks and commits the takes already recorded.

Preview locally with `python3 -m http.server` (it cannot seek in the video; GitHub Pages can, and so can
`python3 scripts/site-serve.py 8911 <this folder>` in the eride repo).

`media/` holds the recordings, all written by `scripts/site-capture.py` in the eride repo: the tour, a silent loop
for each section with its first frame as the poster, and a few pictures. Each is made once per theme, as
`<name>-<theme>`; the page names the glass ones and `script.js` swaps in the others. Only public or made-up material
may be on screen.

`data-chapters` and `data-captions` on `#tour` in `index.html` switch the row of chapters under the tour and its
captions on or off.

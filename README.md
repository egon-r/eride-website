# eride website

The landing page at <https://eride.egonr.dev>, published by GitHub Pages from `main`.
Preview locally with `python3 -m http.server` (it cannot seek in the video; GitHub Pages can).

`media/` holds the screenshots, the tour video, its chapters and its captions, and the drag loop, all written by
`scripts/site-capture.py` in the eride repo. Only public or made-up material may be on screen.

The row of chapters under the video and its captions are switched off. `data-chapters="on"` and
`data-captions="on"` on `#tour` in `index.html` show them.

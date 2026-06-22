# FitGirl Upcoming → YouTube

A small Chrome/Edge (Manifest V3) browser extension for
[fitgirl-repacks.site](https://fitgirl-repacks.site/).

It adds a small clickable game **cover next to each game** in the **Upcoming
Repacks** post. Click a cover and it opens the **most-viewed YouTube video** for
that game in a new tab.

No API keys, no accounts, no configuration.

## How it works

1. A content script finds the *Upcoming Repacks* post by its title (so it keeps
   working even if the site changes CSS classes), then reads each game from the
   arrow-prefixed (`⇢`) lines in the post body.
2. The background worker looks up each game on Steam's public store-search
   endpoint to get a cover image, and caches the result for 7 days
   (`chrome.storage.local`).
3. A small cover is inserted next to each game name, linking to a YouTube search
   for that game sorted by view count (`&sp=CAMSAhAB`) — so the first result is
   effectively the most-viewed video. Games not on Steam get a small red ▶
   button that still links to YouTube.

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode** (top-right).
3. Click **Load unpacked** and select this `fit girl` folder.
4. Visit https://fitgirl-repacks.site/ — the Upcoming repacks list now shows
   covers.

To update after editing files, click the **reload** icon on the extension card.

## Project layout

```
manifest.json        Extension manifest (MV3)
src/content.js       Finds the post, reads the games, inserts a cover per game
src/content.css      Styles for the injected covers (all .fgyt- prefixed)
src/background.js    Steam image lookup + caching
icons/               Generated PNG icons
tools/gen-icons.cjs  Regenerates the icons (node tools/gen-icons.cjs)
```

## Customize

- **Cover size** — change the single `--fgyt-cover-h` value in `src/content.css`
  (default `64px`); every cover scales with it.
- **Search wording / sort** — `youtubeUrl()` in `src/content.js`. The
  `sp=CAMSAhAB` parameter is YouTube's "sort by view count". The query already
  appends `' game'`; change it to `' gameplay'` / `' trailer'` to bias results.
- **Cache lifetime** — `CACHE_TTL_MS` in `src/background.js` (default 7 days).
- **Max games shown** — `MAX_GAMES` in `src/content.js` (default 60).

## Limitations

- **Steam matching is by name.** Games that aren't on Steam (Epic/GOG/console
  exclusives) won't get a cover — those get a small red ▶ button that still
  links to YouTube. (In a recent test, 18 of 19 upcoming games resolved.)
- **YouTube lands on a sorted search page**, not directly on the video, because
  that's possible without an API key. The top result is the most-viewed video
  for the query. (A direct-to-video version is possible if you ever add a free
  YouTube Data API key.)
- If FitGirl ever renames the *Upcoming Repacks* post or changes the arrow
  glyph, update `HEADING_RE` / `ARROW_RE` in `src/content.js`.

## Privacy

The extension only talks to `store.steampowered.com` (to find cover images) and
to the FitGirl page it's injected into. Nothing else is collected or sent.

# FitGirl Upcoming → YouTube

A small Chrome / Edge (Manifest V3) browser extension for **fitgirl-repacks.site**.

It adds a small clickable game **cover next to each game** in the **Upcoming
Repacks** post. Click a cover and it opens the **most-viewed gameplay video** for
that game in a new tab.

No API keys, no accounts, no configuration.

<p align="center">
  <img src="docs/screenshot.png"
       alt="The Upcoming Repacks list with a Steam cover next to each game; clicking a cover opens its most-viewed gameplay video on YouTube"
       width="520">
</p>
<p align="center"><sub>Every upcoming game gets a cover — click it for the most-viewed gameplay video.</sub></p>

## 💡 The story behind it

One day I opened **FitGirl Repacks** to see if anything new had dropped. Nothing
caught my eye, so I scrolled down to the **Upcoming Repacks** list to check what
was coming next — but it's just a plain wall of game names.

To actually get a feel for each game I had to copy its title, paste it into
Google, and dig around for a screenshot or cover… one game at a time. With a long
list, that gets tedious *fast*.

So I built this extension to do it for me: it drops a **cover image right next to
every upcoming game**, and clicking that cover jumps straight to the game's
**most-viewed gameplay video on YouTube**. No more copy → paste → search — just
scroll and look.

## 🚀 Install it — no Chrome Web Store needed

You don't need the Web Store. You can load it straight into your browser in under
a minute:

1. **Get the files** — on the [GitHub repo](https://github.com/NexaForgePixel/fitgirl-upcomingRepacks),
   click the green **`Code` → `Download ZIP`**, then unzip it.
   *(Or with Git: `git clone https://github.com/NexaForgePixel/fitgirl-upcomingRepacks.git`)*
2. Open **`chrome://extensions`** (or `edge://extensions`).
3. Turn on **Developer mode** (toggle, top-right corner).
4. Click **Load unpacked** and select the unzipped folder — the one that
   contains **`manifest.json`**.
5. Open **fitgirl-repacks.site** — every
   upcoming game now has a clickable cover. 🎮

To update later, download the newest version and click the **reload ↻** icon on
the extension's card.

> Works in any Chromium browser: Chrome, Edge, Brave, Opera.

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

## ⭐ Like the idea?

If this saved you some time, a little support means a lot:

- ⭐ **Star this repo** — it genuinely helps and pushes me to keep improving it.
- 👤 **Follow me on GitHub → [@NexaForgePixel](https://github.com/NexaForgePixel)**
  for more small projects like this one.

Got a feature idea or hit a bug? **Open an issue** — I'd love the feedback.

## License

[MIT](LICENSE) © NexaForgePixel

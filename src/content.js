/**
 * Content script for fitgirl-repacks.site.
 *
 * The "Upcoming Repacks" list is a blog post (<article>) whose body contains
 * one <span> per game, each prefixed with an arrow (⇢) and separated by <br>,
 * e.g.  <span style="color:#339966">⇢ Iron Saga VS, v1.5.0</span>
 *
 * For every game we prepend a small clickable Steam cover, laid out as a tidy
 * row (cover on the left, name on the right). Clicking the cover opens a
 * YouTube search "<game> gameplay" sorted by view count, so the top result is
 * effectively the most-viewed gameplay video.
 */
(() => {
  'use strict';

  const MAX_GAMES = 60;
  const OBSERVE_MS = 10000;
  const HEADING_RE = /upcoming\s+repacks/i;
  // Leading arrow glyphs used by the list (⇢ = U+21E2), plus common variants.
  const ARROW_RE =
    /^[\s ]*[→↣⇢➔➜➤➡⮕➝➢]+\s*/;

  // ---------- locate the list ----------

  /** Find the <article> that holds the Upcoming Repacks list. */
  function findArticle() {
    const titles = document.querySelectorAll('.entry-title, h1, h2, h3');
    for (const t of titles) {
      if (HEADING_RE.test((t.textContent || '').trim())) {
        const art = t.closest('article');
        if (art) return art;
      }
    }
    // Fallback: an article whose body already contains arrow-prefixed games.
    for (const art of document.querySelectorAll('article')) {
      if (ARROW_RE.test((art.textContent || '').trim())) return art;
    }
    return null;
  }

  /** The <span> elements that represent individual games. */
  function gameSpans(article) {
    const root = article.querySelector('.entry-content') || article;
    const spans = [...root.querySelectorAll('span')];
    let games = spans.filter((s) => ARROW_RE.test(s.textContent || ''));
    if (!games.length) {
      // Fallback: colour-styled spans (the list items are inline-styled).
      games = spans.filter(
        (s) =>
          /color/i.test(s.getAttribute('style') || '') &&
          (s.textContent || '').trim().length > 1
      );
    }
    return games.slice(0, MAX_GAMES);
  }

  // ---------- title cleaning ----------

  /** Full display name with the leading arrow removed. */
  function gameName(raw) {
    return (raw || '').replace(/\s+/g, ' ').trim().replace(ARROW_RE, '').trim();
  }

  /** Trimmed name for searching: drop version, [tags] and "Delayed" notes. */
  function searchName(name) {
    let t = name;
    t = t.replace(/\[[^\]]*\]/g, ' '); // [HV]
    t = t.replace(/[–—-]\s*Delayed.*$/i, ' '); // "- Delayed, bad crack"
    t = t.replace(/,?\s*v\d[\w.]*\s*$/i, ' '); // ", v1.5.0"
    t = t.replace(/[™®©]/g, '');
    return t.replace(/\s+/g, ' ').trim();
  }

  // ---------- youtube ----------

  /** YouTube search URL; sp=CAMSAhAB sorts results by view count. */
  function youtubeUrl(query) {
    return (
      'https://www.youtube.com/results?search_query=' +
      encodeURIComponent(query) +
      '&sp=CAMSAhAB'
    );
  }

  // ---------- inject one cover next to a game ----------

  function decorate(span, display, image) {
    if (span.dataset.fgyt) return; // idempotent
    span.dataset.fgyt = '1';

    const query = searchName(display);
    const a = document.createElement('a');
    a.href = youtubeUrl(query + ' game'); // bias results to gameplay videos
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.title = 'Most-viewed gameplay video for “' + query + '”';

    const src = image && (image.header || image.tiny);
    if (src) {
      a.className = 'fgyt-chip';
      const img = document.createElement('img');
      img.loading = 'lazy';
      img.alt = query;
      img.src = src;
      img.addEventListener('error', () => {
        if (image.tiny && img.src !== image.tiny) {
          img.src = image.tiny; // fall back to the small capsule
        } else {
          a.className = 'fgyt-chip fgyt-chip-empty'; // image dead -> glyph
          a.textContent = '▶';
        }
      });
      a.appendChild(img);
    } else {
      a.className = 'fgyt-chip fgyt-chip-empty'; // no Steam match -> glyph link
      a.textContent = '▶';
    }

    // Lay the game out as a clean row: [cover] Name, each on its own line.
    const row = document.createElement('div');
    row.className = 'fgyt-row';
    span.parentNode.insertBefore(row, span);
    row.appendChild(a);
    row.appendChild(span); // moves the name span into the row

    // Drop the <br> that used to end this line (now trailing the row).
    let n = row.nextSibling;
    while (n && n.nodeType === 3 && !n.textContent.trim()) n = n.nextSibling;
    if (n && n.nodeName === 'BR') n.remove();
  }

  // ---------- orchestration ----------

  function resolveImages(queries) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage({ type: 'resolveGames', titles: queries }, (resp) => {
          if (chrome.runtime.lastError || !resp) resolve({});
          else resolve(resp);
        });
      } catch {
        resolve({}); // extension context gone -> glyph fallbacks
      }
    });
  }

  let started = false;
  async function tryInject() {
    if (started) return true;
    const article = findArticle();
    if (!article) return false;
    const spans = gameSpans(article);
    if (!spans.length) return false;

    started = true; // set before awaiting to prevent double runs
    const items = spans.map((span) => {
      const display = gameName(span.textContent);
      return { span, display, query: searchName(display) };
    });
    const queries = [...new Set(items.map((i) => i.query))];
    const images = await resolveImages(queries);
    for (const it of items) decorate(it.span, it.display, images[it.query]);
    return true;
  }

  async function start() {
    if (await tryInject()) return;
    // The post can render after first paint; watch briefly, then give up.
    const obs = new MutationObserver(() => {
      tryInject().then((ok) => ok && obs.disconnect());
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(() => obs.disconnect(), OBSERVE_MS);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

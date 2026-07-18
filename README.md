# Flow

**Flow** is a focused, browser-based typing speed test. Practice timed English word tests (15 / 30 / 60 seconds), see live **WPM**, **Raw WPM**, and **accuracy**, then review results and personal bests — all client-side, no account required.

- **Stack:** Vite + React 19 + TypeScript (strict) + Vitest
- **Fonts:** Self-hosted JetBrains Mono via `@fontsource` (no CDN)
- **Deploy:** Pure static SPA — ship the `dist/` folder

## Getting started

```bash
pnpm install
pnpm dev
```

Open the printed local URL (usually `http://localhost:5173`).

| Command | Description |
| --- | --- |
| `pnpm install` | Install dependencies |
| `pnpm dev` | Start Vite dev server |
| `pnpm build` | Typecheck + production build → `dist/` |
| `pnpm preview` | Serve the production build locally |
| `pnpm test` | Run unit tests once |
| `pnpm test:watch` | Run tests in watch mode |
| `pnpm test:coverage` | Run tests with coverage |
| `pnpm lint` | ESLint |

Requires **Node.js** 20+ and **pnpm** (see `packageManager` in `package.json`).

## How to use

1. Choose a duration (15 / 30 / 60s) in the config bar — or use hotkeys when idle.
2. Focus the typing area and type the words shown. The timer starts on the first character.
3. Space commits the current word and advances.
4. When time ends, the results dialog shows final stats and updates your personal best (per duration) in `localStorage`.
5. Start another run with **Next test**, **Esc**, or **Enter** (on results).

### Keyboard shortcuts

| Key | When | Action |
| --- | --- | --- |
| Letters | typing | Type (normalized; case-insensitive matching) |
| Space | typing | Commit word / advance |
| Backspace | typing | Delete previous character (can cross word boundary) |
| **Esc** | `running` or `finished` | Restart test |
| **Enter** | `finished` | Next test (restart) |
| **1** / **2** / **3** | `idle` only | Set duration to 15 / 30 / 60 seconds |
| Tab | `running` | Stays on typing host (does not steal focus mid-test) |

Modified chords (Ctrl / Meta / Alt) are left for the browser (e.g. Ctrl+F, copy/paste chrome).

Footer help mirrors the same shortcuts: `esc` restart · `enter` next · `1` `2` `3` duration.

## Metrics formulas

All character counters **exclude spaces**. Space only commits/advances a word; it is never a typed character. WPM still uses the industry convention **5 characters ≈ 1 word**.

| Metric | Formula / definition |
| --- | --- |
| **correctChars** | Typed characters that match the target at the same index |
| **incorrectChars** | Typed characters that mismatch the target (not past the end) |
| **extraChars** | Typed characters beyond the target word length |
| **missedChars** | Untyped target characters on committed words, plus (on finish) the untyped remainder of the current word. Words never reached are **not** counted as missed. |
| **charsTyped** | `correctChars + incorrectChars + extraChars` |
| **WPM** (primary) | `(correctChars / 5) / t` |
| **Raw WPM** | `(charsTyped / 5) / t` |
| **accuracy** | `(correctChars / max(1, charsTyped)) × 100` |

Where `t = elapsedMs / 60_000` (minutes).

### 100 ms floor

If `elapsedMs < 100`, **WPM** and **Raw WPM** are forced to **0** (accuracy is still computed). This avoids explosive early values right after the first keystroke.

```text
WPM_FLOOR_MS = 100
if elapsedMs < 100 → wpm = 0, rawWpm = 0
else              → wpm / raw as above
```

### Accuracy vs missed

Accuracy reflects **only characters you typed**. Skipped or untyped letters increase **missed** and lower WPM (fewer correct chars in the same time) but **do not** lower accuracy.

> Accuracy is based on characters you typed. Skipped letters are counted as Missed separately.

There is no separate “net WPM” / error-penalized WPM in MVP. Display rounds WPM and Raw to integers; the engine keeps floats.

Implementation: `src/engine/metrics.ts` (`computeMetrics`, `WPM_FLOOR_MS`).

## Deploy

Flow is a static SPA. Production output is the **`dist/`** directory.

```bash
pnpm build
# then publish the contents of dist/
```

### Cloudflare Pages

1. Connect the repo (or upload `dist/`).
2. **Build command:** `pnpm install && pnpm build`
3. **Build output directory:** `dist`
4. Headers (CSP, caching) ship via `public/_headers` → copied into `dist/_headers`.

### GitHub Pages

1. Build with `pnpm build`.
2. Publish `dist/` (GitHub Action, `peaceiris/actions-gh-pages`, or manual).
3. If the site is served from a **project** path (`https://user.github.io/repo/`), set Vite `base` to `'/repo/'` in `vite.config.ts` before building.

### Netlify

1. **Build command:** `pnpm install && pnpm build`
2. **Publish directory:** `dist`
3. SPA fallback + headers are defined in `netlify.toml`.

### Vercel

1. Framework preset: **Other** / Vite (static).
2. **Build command:** `pnpm build`
3. **Output directory:** `dist`
4. SPA rewrites + headers are defined in `vercel.json`.

### Manual / any static host

Upload everything under `dist/` to your CDN or object storage with `index.html` as the default document. Optional host configs in this repo:

| File | Host |
| --- | --- |
| `public/_headers` | Cloudflare Pages |
| `netlify.toml` | Netlify |
| `vercel.json` | Vercel |

There is no client-side router in MVP (single page). Fallback rules still map unknown paths to `index.html` so deep links and refresh behave safely if you add routes later.

## Content Security Policy (CSP)

Fonts are self-hosted (`@fontsource` → same origin), so a strict CSP can use `font-src 'self'`. Sample policy (also applied via host header configs where supported):

```http
Content-Security-Policy:
  default-src 'self';
  script-src 'self';
  style-src 'self' 'unsafe-inline';
  font-src 'self';
  img-src 'self' data:;
  connect-src 'self';
  base-uri 'self';
  form-action 'self'
```

Notes:

- **`style-src 'unsafe-inline'`** — required for Vite/React inline style attributes and injected CSS in production unless you move to nonces/hashes.
- **`font-src 'self'`** — works because JetBrains Mono is bundled; do not load Google Fonts or other CDNs.
- **`img-src … data:`** — allows SVG/data URLs (favicon, UI).
- Tighten further (drop `'unsafe-inline'`, add nonces) if you adopt a stricter asset pipeline later.

Threat model is low: static site, no auth, no required PII; personal bests and settings stay in `localStorage`.

## Project layout

```text
public/
  favicon.svg           # App icon (linked from index.html)
  _headers              # Cloudflare Pages headers (CSP, cache)
  _redirects            # SPA fallback (Cloudflare Pages / Netlify)
src/
  App.tsx               # Shell: header / main / footer + hotkeys
  main.tsx              # Entry
  engine/               # Pure typing engine (metrics, session, words)
  state/                # Thin reducer, settings, personal bests
  components/           # ConfigBar, TypingArea, ResultsScreen, …
  hooks/                # useHotkeys, useTestTimer
  data/words.en.json    # English practice words (+ provenance README)
  styles/               # Design tokens + global CSS
netlify.toml            # Netlify build + headers + SPA redirect
vercel.json             # Vercel headers + SPA rewrite
```

## Debug mode

Enable a simple debug flag (console info only; no keystroke logging):

- Query: `?debug=1`
- Or set `localStorage.flow_debug` to any value

## Version

App version is injected at build time as `import.meta.env.VITE_APP_VERSION` from `package.json` and shown in the footer.

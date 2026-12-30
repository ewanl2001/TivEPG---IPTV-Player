# tivepg.com: where things are

GitHub Pages serves `docs/` at https://tivepg.com (custom domain in `docs/CNAME`). Push to `main` = live in a minute or two.
Clean URLs: link pages without `.html` (`/iphone-iptv-app`, not `/iphone-iptv-app.html`).

**Open only the file you need. Don't read whole generated files.**

## Pages (`docs/`)
| Page | File | Styles | Script |
|---|---|---|---|
| Homepage | `index.html` (content only, ~400 lines) | `css/home.css` | `js/home.js` |
| 9 guide pages (iPhone, iPad, Apple TV, TiviMate, M3U, Xtream, EPG, best players, how to watch) | `<name>.html` | `css/home.css` + `css/page.css` | `js/page.js` |
| Recorder setup (`/recorder`, the app names this address, so don't move it) | `recorder.html` | `css/home.css` + `css/page.css` + its own `<style>` | `js/page.js` + inline copy buttons |
| Sports Hub page | `sportshub.html` | `css/home.css` + `css/page.css` | `js/page.js` |
| Sports Hub advert page (`/sportshub-live`) | `sportshub-live.html` (noindex, keep out of the sitemap and menus, no JSON-LD) | `css/home.css` + `css/page.css` | small inline script |
| Privacy / Terms / Support | `privacy.html`, `terms.html`, `support.html` | `css/home.css` + `css/page.css` | `js/page.js` |
| Page not found | `404.html` (noindex) | `css/home.css` + `css/page.css` | `js/page.js` |
| TivEPG Remote | `help/index.html` | `help/remote-help.css` (GENERATED) | `js/page.js` (header only) + `help/remote-help.js` (GENERATED) |
| Try it demo (homepage `#try`) | loaded by `js/home.js` | inside the script | `try/demo.js` (GENERATED) |

Homepage order: `.navwrap` header (links become a full-screen menu under 860px, `.menu-open` on `<html>`), then `.stagey` sections in the App Store screenshot style (orange or black, big `.shout` headline, words on top, device screen below, nothing ever covering the screen): `#sports` = channel matching (the hero; on Apple TV the iPhone channel list sits beside the TV in `.duo`), `#hub` = Sports Hub, `#guide` = TV Guide, `#sportshub-live` = SportsHub Live (blue, swipeable views with tabs, one set per device, the score ticker view stays first), `#player` = the TivEPG Player (orange; two canvases drawn by `home.js` compare 50fps with smoothed, then five `.powers` cards; tagged "Coming in the next update" until it is in the App Store, then remove `.soon`; don't claim "first" or "only" without proof), `#spoiler-free` = scores synced to the stream. Lead with sport, and keep copy short. The `<h1>` is the "IPTV player for..." line, keep it for search. The `.picker` in the hero (Apple TV, iPad, iPhone) sets `data-device` on `<html>`; anything with `data-d="tv|ipad|iphone"` shows only for that device, Apple TV by default and without JS, iPhone on phones (small script in the `<head>`). Screens are `media/feature/{hub,guide,match}-{tv,pad,phone}*.webp` and `live-{tv,pad,phone}-*.webp`, cropped from each App Store listing (Apple TV one: the listing URL with `?platform=appleTV`); `home.js` slides them in once. Logo: `media/logo-mark.webp` (the TV only, for small sizes, next to two-tone `Tiv<span class="epg">EPG</span>`) and `media/app-icon.webp` (full App Store icon, 80px and up); `favicon.png` and `apple-touch-icon.png` match, bump their `?v=` if they change. Then `#features` (sideways gallery; its last card, `#recording`, is "Coming soon": recording is not released yet; when it ships, change the wording and add a real screenshot), `#try` (demo + film button, HIDDEN with the `hidden` attribute at the owner's request, links removed from every menu, code kept), `#devices` (one line, links to the device guides), reviews (`rev-h`), `#faq`, final CTA, footer, `film` dialog. Fonts are all our own files in `fonts/` (Archivo Condensed for `.shout`, Inter Tight for headings, Inter for text), no Google Fonts.

Sub pages share the homepage look: same `.navwrap` header and `.foot` footer markup (change one, change all), orange `.stagey.hero.sub` with the `<h1>` as `.shout`, then `.prose` (guides, legal) or alternating `.chapter.dark/.orange/.blue` (Sports Hub), then `.final.orange`. On the Sports Hub page each chapter is `.show`: headline, one short line, big screenshots, then the detail folded into `details.more` (keep it that way, screenshots sell). `.trio` = three phones, `.perks` = feature cards, `.steps` = numbered steps, `.table`, `.qa` = question accordions (keep in step with the FAQ JSON-LD). The Remote page copies the look in `src/remote-help/css/160-site-menu.css` for its join and ended screens only; its CSP blocks inline styles. `site.css` and `css/guide.css` are the old look and no longer linked.
The Apple TV guide shot is `media/feature/guide-appletv-*.webp`, the busy guide with many programmes (made-up channels and titles over a real capture). Keep it busy, don't go back to the one-match version. The Apple TV hub shot is `hub-split-tv-*` plus `hub-nhl-tv-*` and `hub-ucl-tv-*` in swipeable views (Split View: fixtures left, table right; NFL still needs a capture taken after the table-order fix), not the single-column Upcoming list.
SEO lives in the `<head>` of `index.html`: title, meta description, canonical, Open Graph, gtag `G-1RVT0SKV1F`, JSON-LD (SoftwareApplication + FAQPage). Keep the FAQ JSON-LD in step with the visible FAQ.
Images: `docs/screens/web/*.webp`, videos/posters: `docs/media/`, demo assets: `docs/media/demo/`.

## Generated files: edit `src/`, then build
```
python3 tools/build.py          # rebuild everything
python3 tools/build.py --check  # what's out of date
```
- `src/remote-help/js/NNN-*.js` -> `docs/help/remote-help.js` (one IIFE split into parts; parts are fragments, joined in name order)
- `src/remote-help/css/NNN-*.css` -> `docs/help/remote-help.css`
- `src/demo/` -> `docs/try/demo.js` and `build/TryDemo.dc.html`
  - `engine.js` tiny renderer (sc-for / sc-if / `{{bindings}}`), `boot.js` page starter + GA events
  - `markup/NN-*.html` the template, in order: frame, sports hub, fixture, watch, end, guide dashboard, rail + drawer, grid, programme page, full screen, frame bottom (fragments)
  - `logic/NN-*.js` the component, in order: state, guide actions + keys, render start, channels + listings, Channels drawer, programme page, app rail, sports hub, fixture, watch, end, keys + hints + return (fragments of one class)
  - Canvas copy: `build/TryDemo.dc.html` re-publishes to the Claude canvas artifact `830b9cd1-2b2c-4ac5-a9b8-8e6232bb156b` (file `project/TryDemo.dc.html`); `canvas-assets.json` maps `/media/demo/*` to its uploaded blobs.

## Cache busting
After changing a CSS/JS file, bump its `?v=` where it's linked: `css/home.css` in every page, `js/home.js` in `index.html`, `css/page.css` + `js/page.js` in every page except the homepage, `try/demo.js?v=` in `js/home.js`, `remote-help.*?v=` in `help/index.html`.

## Preview
Launch config `site-preview` (app repo `.claude/launch.json`) serves `docs/` on :8788.

## Rules
- "18 sports" and "90+ leagues" (homepage `#hub`, 18 tags, Formula 1 and MotoGP share one) were counted from the app repo's workers on 24 Dec 2026: 79 enabled in `thesportsdb-worker.js` `STANDARD_LEAGUES` plus 13 more in `fixtures-api-worker.js`. Recount before changing them.
- Never say TivEPG is free, or show prices for it, in copy, titles or JSON-LD (it needs a subscription). The homepage hero and final CTA say "Download and start your 7-day trial now"; keep trial wording out of titles and JSON-LD. `terms.html` keeps its subscription wording.
- App Store links use `apps.apple.com/app/...` with no country, so each visitor gets their own store.
- Reviews are quoted word for word with name and country. The 5.0 rating is the UK store only, always label it.
- No em dashes in copy (plain hyphen or a middle dot).
- Remote relay URL `wss://remote-help.ewan-laww.workers.dev/ws` is hard-coded in the app, the page JS and its CSP: keep in sync.

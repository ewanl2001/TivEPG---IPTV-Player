# tivepg.com: where things are

GitHub Pages serves `docs/` at https://tivepg.com (custom domain in `docs/CNAME`). Push to `main` = live in a minute or two.
Clean URLs: link pages without `.html` (`/iphone-iptv-app`, not `/iphone-iptv-app.html`).

**Open only the file you need. Don't read whole generated files.**

## Pages (`docs/`)
| Page | File | Styles | Script |
|---|---|---|---|
| Homepage | `index.html` (content only, ~400 lines) | `css/home.css` | `js/home.js` |
| 9 guide pages (iPhone, iPad, Apple TV, TiviMate, M3U, Xtream, EPG, best players, how to watch) | `<name>.html` | `site.css` + `css/guide.css` | none |
| Sports Hub page | `sportshub.html` | `site.css` + its own `<style>` | inline |
| Privacy / Terms / Support | `privacy.html`, `terms.html`, `support.html` | `site.css` + small inline style | none |
| TivEPG Remote | `help/index.html` | `help/remote-help.css` (GENERATED) | `help/remote-help.js` (GENERATED) |
| Try it demo (homepage `#try`) | loaded by `js/home.js` | inside the script | `try/demo.js` (GENERATED) |

Homepage order: `.navwrap` header (links become a full-screen menu under 860px, `.menu-open` on `<html>`), then three `.stagey` sections in the App Store screenshot style (orange or black, big `.shout` headline, words on top, device screen below, nothing ever covering the screen): `.hero` = Sports Hub, `#guide` = TV Guide, `#sports` = channel matching, `#sportshub-live` = SportsHub Live (blue, swipeable views with tabs, one set per device, the score ticker view stays first). Sports Hub and the guide are the two selling points: keep them first and keep copy short. The `<h1>` is the "IPTV player for..." line, keep it for search. The `.picker` in the hero (Apple TV, iPad, iPhone) sets `data-device` on `<html>`; anything with `data-d="tv|ipad|iphone"` shows only for that device, Apple TV by default and without JS. Screens are `media/feature/{hub,guide,match}-{tv,pad,phone}*.webp` and `live-{tv,pad,phone}-*.webp`, cropped from each App Store listing (Apple TV one: the listing URL with `?platform=appleTV`); `home.js` slides them in once. Logo: `media/logo-mark.webp` (the TV only, for small sizes, next to two-tone `Tiv<span class="epg">EPG</span>`) and `media/app-icon.webp` (full App Store icon, 80px and up); `favicon.png` and `apple-touch-icon.png` match, bump their `?v=` if they change. Then `#features` (sideways gallery), `#try` (demo + film button), `#devices`, reviews (`rev-h`), `#faq`, final CTA, footer, `film` dialog. Headline font: `fonts/archivo-condensed-800.woff2`.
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
After changing a CSS/JS file, bump its `?v=` where it's linked: `css/home.css` + `js/home.js` in `index.html`, `try/demo.js?v=` in `js/home.js`, `css/guide.css` in the 9 guide pages, `remote-help.*?v=` in `help/index.html`.

## Preview
Launch config `site-preview` (app repo `.claude/launch.json`) serves `docs/` on :8788.

## Rules
- No em dashes in copy (plain hyphen or a middle dot).
- Remote relay URL `wss://remote-help.ewan-laww.workers.dev/ws` is hard-coded in the app, the page JS and its CSP: keep in sync.

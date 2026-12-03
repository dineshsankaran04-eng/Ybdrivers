# YBDrivers website

Static website for YBDrivers, verified acting drivers in Chennai.
Live (GitHub Pages): https://dineshsankaran04-eng.github.io/Ybdrivers/

## Folders

| Folder | What's in it |
|---|---|
| `src/` | **Source pages** (`.dc.html`): the files you edit. Designed on the Claude design canvas. |
| `tools/` | `build.js` (the static site generator, plain Node.js with no dependencies), `yb-runtime.js`, `mobile.css`, `map.js` |
| `images/` | Source images (WebP illustrations, logo SVGs) |
| `site/` | **Built website.** This is what GitHub Pages publishes. Don't edit by hand. |

## Build

```
node tools/build.js src images site
```

Then preview locally:

```
cd site && python3 -m http.server 8765
# open http://localhost:8765
```

Always edit `src/` and rebuild. Each built page re-renders from its embedded template when it loads, so hand edits in `site/` are overwritten.

The public address used for canonical links and `sitemap.xml` is `BASE` in `tools/build.js`. Override it with `SITE_BASE=https://ybdrivers.in/ node tools/build.js src images site`.

## Deploy

Push to `main`. The GitHub Actions workflow (`.github/workflows/pages.yml`) publishes the `site/` folder.
One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Template syntax (src/*.dc.html)

- `{{ path }}`: value from the page's `renderVals()`
- `<sc-for list="{{ items }}" as="item">`: repeat
- `<sc-if value="{{ cond }}">`: conditional
- `<dc-import name="Header" active="home">`: include a component (Header, Footer, BlogPost)
- `onClick="{{ handler }}"`: events (`onInput` and `onChange` also work)
- `class Component extends DCLogic { renderVals() { ... } }`: page logic and state

Image references like `/_blob/<id>` are mapped to files in `images/` by the `BLOBS` table in `tools/build.js`.

## Before going live on ybdrivers.in

- Replace the remaining `[bracketed]` placeholders (GST, cancellation and damage policies, driver earnings, company details).
- Confirm three prices: ₹500 for a 5-hour normal-car city trip, ₹1,800/day for a luxury round trip, ₹24,000/month for a monthly driver.
- Connect the Business quote and driver application forms (booking already hands off to WhatsApp).
- Set `BASE` to the real domain, add a `site/CNAME`, and set the custom domain in Pages settings.

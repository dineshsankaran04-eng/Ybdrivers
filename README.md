# YBDrivers website

Static website for YBDrivers, verified acting drivers in Chennai.
Live (GitHub Pages): https://dineshsankaran04-eng.github.io/Ybdrivers/

## Folders

| Folder | What's in it |
|---|---|
| `src/` | **Source pages** (`.dc.html`): the files you edit. Designed on the Claude design canvas. |
| `tools/` | `build.js` (the static site generator, plain Node.js with no dependencies), `check-ds.js` (design-system check), `yb-runtime.js`, `mobile.css`, `map.js` |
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

## Design system (required)

Every page must follow the YBDrivers design system. Its single source is **`src/yb-system.css`**, and the visual reference is **`src/DesignSystem.dc.html`** (the "Design System" board on the design canvas).

Rules:

- **Colours:** use only the tokens in the `:root` block of `yb-system.css`. Logo green `#53FD97` is for buttons, badges and accents on black, never for text on white. Use deep green `#0E5C34` for links and green text.
- **Type:** Manrope 800 for headings (−2% tracking) and Inter for everything else. Body text is at least 15px; articles use 18px with 1.7 line height.
- **Corners:** 12px (inputs, small controls), 16px (cards, card images), 24px (panels, hero images) and 999px (buttons, chips). Nothing else.
- **Depth:** a 1px `#EBEBEB` border first, then one of the three shadows (`--yb-sh-1/2/3`).
- **Interactions (shadcn style):** nothing moves on hover. Use colour, border and soft shadow only. Every clickable element gets its class, so it picks up the hover, press and focus states:
  `.yb-btn .yb-btn--ink|green|soft|white` (with `.pill`), `.yb-icon-btn`, `.yb-link`, `.yb-navlink`, `.yb-menu-item`, `.yb-chip`, `.yb-tab`, `.yb-seg`, `.yb-field-input`, `.yb-opt`, `.yb-card-link` (`--boxed`), `.yb-faq-q`.
- **Images:** flat "Green Line" illustrations only (black linework, logo-green accents, mint or white grounds, no photos or gradients). Use `aspect-ratio` with `height: auto` and `object-fit: cover` so pictures are never cropped at any screen size. WebP, max 1600px wide.
- **Placeholders:** keep `[bracketed]` text until the real fact is known. Never invent prices, ratings, reviews or stats.

To add a new colour, radius or component, add it to `yb-system.css` and to the Design System board first, then use it.

**Check:** `node tools/check-ds.js src` lists any colour that isn't a token, any radius off the scale, and any `.pill` button without a tone class. The build prints the same list as warnings, and the deploy workflow runs the check and **won't publish** if it fails.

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

# YBDrivers website

Static website for YBDrivers, verified acting drivers in Chennai.

## Pages

| File | Page |
|---|---|
| `index.html` | Home |
| `services.html` | Services & pricing |
| `locations.html` | Locations (Chennai map) |
| `acting-driver-omr.html` | Area page: OMR |
| `safety.html` | Safety & about |
| `business.html` | YB for Business |
| `drive-with-us.html` | Driver recruitment |
| `contact.html` | Contact & FAQ |
| `blog.html` | Blog |

`yb-runtime.js` powers the interactive parts (service tabs, map, FAQ, filters). Images are in `images/`.

Every page is plain HTML and works on any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages).

## Deploying

The included GitHub Actions workflow (`.github/workflows/pages.yml`) publishes the site to GitHub Pages on every push to `main`.
One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Before going live

- Replace every `[bracketed]` placeholder (prices, ratings, policies, company details).
- Add the logo, and the remaining images (blog covers, Tiruvanmiyur, OMR area, three business cards).
- Connect the booking, business quote and driver application forms to WhatsApp, email or a spreadsheet; they do not send anywhere yet.

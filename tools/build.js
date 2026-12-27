// Build the static YBDrivers site from the design files.
// usage: node tools/build.js src images site   (source dir, images dir, output dir)
const fs = require('fs');
const path = require('path');
const RT = require('./yb-runtime.js');

const [SRC, IMG, OUT] = process.argv.slice(2);
// Public address of the site (custom domain set in GitHub Settings → Pages; DNS at Hover).
const BASE = process.env.SITE_BASE || 'https://ybdrivers.in/';

// Google Tag Manager container. GA4 and other tags are set up inside it at
// tagmanager.google.com. Standard Google snippet: keep it unmodified.
const GTM_ID = 'GTM-WKV3X56T';
const GTM_HEAD = `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');</script>
<!-- End Google Tag Manager -->`;
const GTM_BODY = `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->`;

const PAGES = {
  'Main.dc.html': { out: 'index.html', map: true, desc: 'Book a verified, trained acting driver for your own car in Chennai. City trips, outstation, monthly drivers and valet parking. Clear prices, 24x7 on WhatsApp.' },
  'Services.dc.html': { out: 'services.html', desc: 'Acting driver services and prices in Chennai: hourly city drivers, outstation trips, monthly drivers and event valet parking.' },
  'Locations.dc.html': { out: 'locations.html', map: true, desc: 'YBDrivers serves all major Chennai locations: OMR, Velachery, Adyar, T. Nagar, Anna Nagar, Tambaram and more. 20-30 min arrival in high-demand areas.' },
  'AreaOMR.dc.html': { out: 'acting-driver-omr.html', desc: 'Acting driver in OMR, Chennai. Verified drivers in Sholinganallur, Navalur, Siruseri, Thoraipakkam and Padur, usually within 20-30 minutes.' },
  'Safety.dc.html': { out: 'safety.html', desc: 'How YBDrivers verifies and trains every driver: documents, police verification, road test, training and ratings after every trip.' },
  'Business.dc.html': { out: 'business.html', desc: 'Valet teams and drivers for weddings, events, hospitals, car dealers, hotels and offices in Chennai. GST invoicing and monthly billing.' },
  'Drive.dc.html': { out: 'drive-with-us.html', desc: 'Become a YBDrivers driver in Chennai. Full-time or part-time work, weekly payouts and steady bookings.' },
  'Contact.dc.html': { out: 'contact.html', desc: 'Contact YBDrivers 24x7 on WhatsApp or phone. Answers to common questions about booking, pricing, safety and drivers.' },
  'BlogCost.dc.html': { out: 'acting-driver-cost-chennai.html', desc: 'What an acting driver costs in Chennai in 2026: hourly city rates, outstation one-way and round trips, monthly drivers and event valet, with worked examples and tips to pay less.', head: "<script type=\"application/ld+json\">{\"@context\": \"https://schema.org\", \"@type\": \"Article\", \"headline\": \"How much does an acting driver cost in Chennai? (2026 price guide)\", \"datePublished\": \"2026-12-03\", \"dateModified\": \"2026-12-03\", \"author\": {\"@type\": \"Organization\", \"name\": \"YBDrivers\"}, \"publisher\": {\"@type\": \"Organization\", \"name\": \"YBDrivers\"}, \"image\": \"images/22-omr-hero.webp\"}</script><script type=\"application/ld+json\">{\"@context\": \"https://schema.org\", \"@type\": \"FAQPage\", \"mainEntity\": [{\"@type\": \"Question\", \"name\": \"What is the minimum charge for an acting driver in Chennai?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"At YBDrivers the minimum city booking is 5 hours, which costs ₹500 for a normal car or ₹700 for a luxury car. Each extra hour is ₹100.\"}}, {\"@type\": \"Question\", \"name\": \"Is there a night charge?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"Yes. City trips with a pickup between 10 PM and 5:30 AM add ₹100.\"}}, {\"@type\": \"Question\", \"name\": \"Who pays for fuel, tolls and parking?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"The car owner pays fuel, tolls and parking. The driver fee covers only the driver.\"}}, {\"@type\": \"Question\", \"name\": \"How much is an acting driver for an outstation trip?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"A one-way trip up to 250 km is ₹1,800 (₹2,000 for luxury cars), plus the driver's food and bus fare back. Round trips are ₹1,500 a day for up to 12 hours of driving (₹1,800 for luxury cars).\"}}, {\"@type\": \"Question\", \"name\": \"How much does a monthly driver cost?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"A monthly driver costs ₹24,000 a month for 10 hours a day, or ₹26,000 for 12 hours a day. Luxury cars are ₹28,000 and ₹30,000.\"}}, {\"@type\": \"Question\", \"name\": \"Can I get the fare before booking?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"Yes. Use the fare calculator on our home page, or message us on WhatsApp. We confirm the final fare before your driver is assigned.\"}}]}</script>" },
  'BlogTirupati.dc.html': { out: 'chennai-to-tirupati-by-car.html', post: 'tirupati', desc: 'Chennai to Tirupati by car: route via Tiruttani and Puttur, timings, the Tirumala ghat road and what a driver costs for the day.' },
  'BlogPondy.dc.html': { out: 'chennai-to-pondicherry-ecr-drive.html', post: 'pondy', desc: 'Chennai to Pondicherry on ECR: distance, best stops, day trip vs weekend, and driver costs for one-way and round trips.' },
  'BlogMonthly.dc.html': { out: 'hire-monthly-driver-chennai.html', post: 'monthly', desc: 'Hiring a monthly driver in Chennai: documents, police verification, test drive, hours, leave cover and private hire vs a driver service.' },
  'BlogParty.dc.html': { out: 'drive-home-after-party-chennai.html', post: 'party', desc: 'Get home safely after a party in Chennai with an acting driver who drives your own car. Drunk-driving rules, how booking works and night costs.' },
  'BlogValet.dc.html': { out: 'wedding-valet-parking-checklist.html', post: 'valet', desc: 'Wedding valet parking checklist for Chennai halls and planners: site visit, peak arrivals, key handling, team size and costs.' },
  'BlogVerify.dc.html': { out: 'how-we-verify-drivers.html', post: 'verify', desc: 'How YBDrivers verifies every acting driver: documents, police verification, road test, training, probation and ratings on every trip.' },
  'BlogElderly.dc.html': { out: 'elderly-parents-hospital-visits.html', post: 'elderly', desc: 'Tips for hospital visits with elderly parents in Chennai: booking a patient driver, waiting time, drop-offs and monthly plans.' },
  'BlogPongal.dc.html': { out: 'pongal-hometown-drive-tips.html', post: 'pongal', desc: 'Driving home for Pongal from Chennai: when to leave, routes south, FASTag tips and what a driver costs for a multi-day trip.' },
  'Terms.dc.html': { draft: true, out: 'terms.html', desc: 'Terms of service for booking a YBDrivers acting driver in Chennai: fares, payment, your car, driver conduct, accidents and damage.' },
  'Cancellation.dc.html': { draft: true, out: 'cancellation-policy.html', desc: 'YBDrivers cancellation and refund policy: free cancellation windows, late cancellation fees, no-shows, delays and refunds.' },
  'Privacy.dc.html': { draft: true, out: 'privacy-policy.html', desc: 'How YBDrivers collects, uses and protects your personal data, and your rights under the Digital Personal Data Protection Act, 2023.' },
  'NotFound.dc.html': { out: '404.html', noindex: true, desc: 'Page not found.' },
  'Blog.dc.html': { out: 'blog.html', desc: 'Driving guides for Chennai: acting driver prices, road trips, safety tips and hiring a monthly driver.' },
};
const LINKS = Object.fromEntries(Object.entries(PAGES).map(([k, v]) => [k, v.out]));

const BLOBS = {
  eeb8659745a8575d1365578105c7cce9: '01-home-hero.webp', e15d54b221dc5b081a0bb89c84faa56d: '02-home-safety.webp',
  '82b077c7048098ba5301f746d243063e': '03-home-business.webp', '4f1646de16b7af95bd00e2e8e8b0b07e': '04-home-drive.webp',
  '23c22e1c0db9d8afa8eed97240c5ee3d': '04-home-drive-v2.webp',
  e8fe7f145c157f1e0a4a2c3465496d4b: '05-anna-nagar.webp', f59add3c118d8e8c258a99f03b164b47: '06-nungambakkam.webp',
  fbd529c9ad8b5f316713841f61bd06ef: '07-t-nagar.webp', cf7e36fdf152772b2251144eb72295d3: '08-mylapore.webp',
  '4d6c3642eacc758e031a00e5ff979c7d': '09-porur.webp', '4db524f3a7300be3d6b45bb4543f7061': '10-guindy.webp',
  '739389abe220b004307abe86a1ae81cc': '11-besant-nagar.webp', dac38b48b0d448689b8d6cb4de340721: '12-velachery.webp',
  '8ab981dab17357c7bdceb80d4fa5767d': '15-chrompet.webp', d0629521327eb16ee92a6a666e521af0: '16-tambaram.webp',
  f3a92dfca7c92976e7b8321a2c4a5ab2: '17-padur-hq.webp', '1936fd934746e6e133b1ddebb3ae1535': '18-service-city.webp',
  '25444dc8fc914e1684465ad6563cf10e': '19-service-outstation.webp', '426ee883b43769421d1cdc09b91c73c6': '20-service-monthly.webp',
  c278e9529ed9421394d0f1fc74bf8402: '21-service-valet.webp', bf0c7ab2efc426f10aa6e6966beb8c5a: '22-omr-hero.webp',
  eac7970d1198f2b0f5e71123d1bebfea: '23-safety-hero.webp', a5e3b782001f086e1aaa9e97aa9fe65b: '24-team.webp',
  '190a3e73c5ccc7c3a9ba9342f1e1f270': '25-business-hero.webp', '39c302ca70f592d34d67ed4f1b9967fd': '26-biz-wedding.webp',
  efa02789566e5c7ee5d8cfc2fac8f00c: '27-biz-events.webp', '5478b81a3b1bcbf2e6656b679738c791': '28-biz-hospitals.webp',
  '6fedbba8688caf5ced8d312f24aa7b5e': '32-drive-hero.webp', '96c61a474cd05595ce8f4cc43e7b11b5': '42-driver-avatar.webp',
  '4174e3d8fa7e9c3927cd071eb58d3842': 'yb-logo.svg', '30ea8293e1030e8d429259329af67dcd': 'yb-mark.svg',
};

function rewrite(s) {
  s = s.replace(/\/_blob\/([0-9a-f]{32})/g, (all, id) => {
    if (!BLOBS[id]) throw new Error('Unknown image ' + id);
    return 'images/' + BLOBS[id];
  });
  for (const [from, to] of Object.entries(LINKS)) s = s.split(from).join(to);
  return s;
}

function readDC(file) {
  const raw = fs.readFileSync(path.join(SRC, file), 'utf8');
  const xdc = raw.match(/<x-dc>([\s\S]*)<\/x-dc>/)[1];
  const helmet = (xdc.match(/<helmet>([\s\S]*?)<\/helmet>/) || [, ''])[1];
  const template = xdc.replace(/<helmet>[\s\S]*?<\/helmet>/, '').trim();
  const sm = raw.match(/<script type="text\/x-dc" data-dc-script(?: data-props='([^']*)')?>([\s\S]*?)<\/script>/);
  const props = sm && sm[1] ? JSON.parse(sm[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&')) : {};
  const defaults = {};
  for (const [k, v] of Object.entries(props)) if (!k.startsWith('$') && v && 'default' in v) defaults[k] = v.default;
  const title = (raw.match(/<title>([\s\S]*?)<\/title>/) || [, 'YBDrivers'])[1];
  return { template: rewrite(template), code: rewrite(sm ? sm[2] : 'class Component extends DCLogic { renderVals(){ return {}; } }'), defaults, helmet: rewrite(helmet), title };
}

const registry = {};
// Draft pages (draft: true in PAGES) are built only with SHOW_DRAFTS=1 (staging).
// On the live build they are skipped, and links to them are removed from every
// template, so visitors never reach an unfinished page.
const SHOW_DRAFTS = process.env.SHOW_DRAFTS === '1';
const DRAFT_FILES = Object.values(PAGES).filter((p) => p.draft).map((p) => p.out); // templates are already rewritten to output names
function stripDraftLinks(t) {
  if (SHOW_DRAFTS) return t;
  for (const f of DRAFT_FILES) {
    const esc = f.replace(/\./g, '\\.');
    // an inline "→" link (e.g. "Full policy →") is dropped entirely
    t = t.replace(new RegExp('\\s*<a\\b[^>]*href="' + esc + '"[^>]*>[^<]*→</a>', 'g'), '');
    // other links keep their text as plain, unlinked text
    t = t.replace(new RegExp('<a\\b[^>]*href="' + esc + '"[^>]*>[\\s\\S]*?</a>', 'g'), '');
  }
  return t;
}
// design-system check: warn here, CI fails on it (tools/check-ds.js)
{
  const problems = require('./check-ds.js').run(SRC);
  if (problems.length) console.warn('\nDesign-system warnings (' + problems.length + '):\n' + problems.join('\n') + '\n');
}
const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.dc.html'));
for (const f of files) {
  const d = readDC(f);
  d.template = stripDraftLinks(d.template);
  registry[f.replace('.dc.html', '')] = { ...d, Component: RT.makeComponent(d.code) };
}

fs.mkdirSync(path.join(OUT, 'images'), { recursive: true });
const used = new Set();
const sitemap = [];
const js = (o) => JSON.stringify(o).replace(/<\//g, '<\\/').replace(/<!--/g, '<\\!--');

for (const [file, page] of Object.entries(PAGES)) {
  if (page.draft && !SHOW_DRAFTS) continue;
  const name = file.replace('.dc.html', '');
  const def = registry[name];
  const ctx = { registry, handlers: [] };
  const body = RT.renderComponent(registry, name, {}, ctx);
  const deps = [];
  const addDeps = (n) => { if (deps.includes(n) || !registry[n]) return; deps.push(n); for (const m of registry[n].template.matchAll(/<dc-import name="(\w+)"/g)) addDeps(m[1]); };
  addDeps(name);
  // SEO: canonical address, share image and structured data
  const url = BASE + (page.out === 'index.html' ? '' : page.out);
  let ogImage = 'images/01-home-hero.webp', ogType = 'website', ld = [];
  const crumbs = [{ n: 'Home', u: BASE }];
  if (page.post) {
    const post = new registry.BlogPost.Component({ slug: page.post }).renderVals().p;
    ogImage = post.img; ogType = 'article';
    crumbs.push({ n: 'Blog', u: BASE + 'blog.html' }, { n: post.title, u: url });
    ld.push({ '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: post.desc, image: BASE + post.img,
      datePublished: '2026-12-03', dateModified: '2026-12-03', mainEntityOfPage: url,
      author: { '@type': 'Organization', name: 'YBDrivers' }, publisher: { '@type': 'Organization', name: 'YBDrivers', logo: { '@type': 'ImageObject', url: BASE + 'images/yb-logo.svg' } } });
    ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: post.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  } else if (page.out === 'acting-driver-cost-chennai.html') {
    ogImage = 'images/22-omr-hero.webp'; ogType = 'article';
    crumbs.push({ n: 'Blog', u: BASE + 'blog.html' }, { n: 'Acting driver cost in Chennai', u: url });
  } else if (page.out !== 'index.html') {
    crumbs.push({ n: def.title.replace(/ — YBDrivers$/, '').replace(/&amp;/g, '&'), u: url });
  }
  if (page.out === 'index.html') {
    ld.push({ '@context': 'https://schema.org', '@type': 'LocalBusiness', name: 'YBDrivers', url: BASE, image: BASE + 'images/01-home-hero.webp', telephone: '+91-98844-67150', email: 'ybdriversofficial@gmail.com', priceRange: '₹₹',
      address: { '@type': 'PostalAddress', streetAddress: '1/7 VOC Street, OMR Main Road, Padur', addressLocality: 'Chennai', postalCode: '603103', addressRegion: 'Tamil Nadu', addressCountry: 'IN' },
      areaServed: 'Chennai', openingHours: 'Mo-Su 00:00-23:59' });
  }
  if (crumbs.length > 1) ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.n, item: c.u })) });
  const ldHtml = ld.map((x) => '<script type="application/ld+json">' + JSON.stringify(x).replace(/</g, '\\u003c') + '</script>').join('\n');
  if (!page.noindex) sitemap.push(url);
  // 404.html is served at any missing address, so its links need a fixed base
  const baseTag = page.noindex ? '<base href="' + new URL(BASE).pathname + '">\n<meta name="robots" content="noindex">\n' : '';
  const payload = Object.fromEntries(deps.map((n) => [n, { template: registry[n].template, code: registry[n].code, defaults: registry[n].defaults }]));
  for (const m of (body + def.template + def.code).matchAll(/images\/([\w.-]+\.(?:webp|svg))/g)) used.add(m[1]);
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${GTM_HEAD}
${baseTag}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${def.title}</title>
<meta name="description" content="${page.desc}">
<meta property="og:title" content="${def.title}">
<meta property="og:description" content="${page.desc}">
<meta property="og:type" content="${ogType}">
<meta property="og:image" content="${BASE + ogImage}">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<meta name="theme-color" content="#000000">
<link rel="apple-touch-icon" href="images/yb-mark.svg">
<link rel="stylesheet" href="yb-system.css">
${def.helmet.trim()}
${page.head || ''}
${ldHtml}
<link rel="stylesheet" href="mobile.css">
</head>
<body>
${GTM_BODY}
<div id="app">${body}</div>
<script src="yb-runtime.js"></script>
<script>
(function () {
  var data = ${js(payload)};
  var reg = {};
  Object.keys(data).forEach(function (k) {
    reg[k] = { template: data[k].template, defaults: data[k].defaults, Component: YBRuntime.makeComponent(data[k].code) };
  });
  YBRuntime.mount(document.getElementById('app'), reg, ${js(name)});
})();
</script>${page.map ? '\n<script src="map.js"></script>' : ''}
</body>
</html>
`;
  fs.writeFileSync(path.join(OUT, page.out), html);
  console.log('page', page.out, Math.round(html.length / 1024) + ' KB');
}

for (const f of used) fs.copyFileSync(path.join(IMG, f), path.join(OUT, 'images', f));
fs.copyFileSync(path.join(__dirname, 'yb-runtime.js'), path.join(OUT, 'yb-runtime.js'));
fs.copyFileSync(path.join(__dirname, 'mobile.css'), path.join(OUT, 'mobile.css'));
// design system stylesheet: lives with the canvas pages (src/yb-system.css)
fs.copyFileSync(path.join(SRC, 'yb-system.css'), path.join(OUT, 'yb-system.css'));
fs.copyFileSync(path.join(__dirname, 'map.js'), path.join(OUT, 'map.js'));
// site icon: the round YB mark
if (fs.existsSync(path.join(IMG, 'yb-mark.svg'))) {
  fs.copyFileSync(path.join(IMG, 'yb-mark.svg'), path.join(OUT, 'favicon.svg'));
  fs.copyFileSync(path.join(IMG, 'yb-mark.svg'), path.join(OUT, 'images', 'yb-mark.svg'));
}
const today = '2026-12-03';
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  sitemap.map((u) => '  <url><loc>' + u + '</loc><lastmod>' + today + '</lastmod></url>').join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + BASE + 'sitemap.xml\n');
console.log('images', used.size, '| sitemap urls', sitemap.length);

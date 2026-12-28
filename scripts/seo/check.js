// Consistency checks for the structured data. Exit 1 on any failure.
//   node scripts/seo/check.js             check the working tree
//   node scripts/seo/check.js --self-test also prove each check fails on a broken copy
const fs = require('fs');
const path = require('path');
const facts = require('./app-facts');
const data = require('./faq-data');
const { guides } = require('../guides/data');
const { research } = require('../guides/research');
const { apps, offlineRows } = require('../guides/apps');
const { generate } = require('./build');

const root = path.resolve(__dirname, '..', '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const voiceMemosGuide = 'guides/iphone-voice-memos-vs-texter/';

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const text = (html) => decode(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const yen = (n) => `¥${n.toLocaleString('en-US')}`;
const offlineTest = text(read('research/iphone-offline-transcription-test/index.html'));
// How each plan's price is written on the pages. A swapped price/period pair must fail.
const PRICE_AS_SHOWN = {
  lp: {
    ja: { weekly: (p) => `週額 ${p}`, monthly: (p) => `${p}<small>/月`, yearly: (p) => `${p}<small>/年` },
  },
  faq: {
    ja: { weekly: (p) => `週額 ${p}`, monthly: (p) => `月額 ${p}`, yearly: (p) => `年額 ${p}` },
  },
};
const PERIOD = { P1W: 'weekly', P1M: 'monthly', P1Y: 'yearly' };

function jsonLd(html, file, errors) {
  const out = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { out.push(JSON.parse(m[1])); } catch (e) { errors.push(`${file}: invalid JSON-LD (${e.message})`); }
  }
  return out;
}
const nodes = (blocks) => blocks.flatMap((b) => b['@graph'] || [b]);

function checkLp(file, lang, html, errors) {
  // Safari's Smart App Banner is built from this meta tag, so the campaign goes in affiliate-data.
  if (!/<meta name="apple-itunes-app" content="app-id=\d+, affiliate-data=pt=\d+&amp;ct=[a-z0-9-]+">/.test(html)) errors.push(`${file}: Smart App Banner without campaign (affiliate-data)`);
  // App Store links carry the campaign (pt/ct) so App Store Connect can split downloads by page.
  for (const m of html.matchAll(/href="(https:\/\/apps\.apple\.com[^"]*)"/g)) if (!/[?]pt=\d+&amp;ct=[a-z0-9-]+&amp;mt=8$/.test(m[1])) errors.push(`${file}: App Store link without campaign (pt/ct): ${m[1]}`);
  // The campaign names the button. GA4 keeps its own location names: nav = lp-page, menu = lp-sheet, hero = lp-top, pricing = lp-pricing, end = lp-start.
  if (lang === 'ja') for (const pos of ['nav', 'menu', 'hero', 'pricing', 'end']) if (html.split(`ct=lp-${pos}&amp;`).length !== 2) errors.push(`${file}: expected one App Store button with ct=lp-${pos}`);
  if (!html.includes("'app_store_click'")) errors.push(`${file}: store clicks are not sent to GA4 (app_store_click)`);
  const separateMethod = lang === 'ja' ? '「別の利用枠」のクラウド文字起こし' : 'Cloud transcription with Separate Allowance';
  const separatePlanItem = (html.match(/<li\b[^>]*>[\s\S]*?<\/li>/g) || []).find((item) => item.includes('id="awsHours"')) || '';
  if (!text(separatePlanItem).includes(separateMethod)) errors.push(`${file}: missing separate cloud allowance label`);
  const graph = nodes(jsonLd(html, file, errors));
  const app = graph.find((n) => n['@type'] === 'SoftwareApplication');
  if (!app) return errors.push(`${file}: no SoftwareApplication`);
  if (!graph.some((n) => n['@type'] === 'Organization')) errors.push(`${file}: no Organization`);
  // English pages state no prices: they differ by country, and a yen price misleads readers abroad.
  if (lang === 'en') {
    if (html.includes('¥')) errors.push(`${file}: English page shows a yen price`);
    if (app.offers.some((o) => o.price !== '0')) errors.push(`${file}: English JSON-LD lists a paid price`);
  }
  // The weekly plan is offered only when cancelling, so it must not be listed as a general offer.
  if (app.offers.some((o) => o.priceSpecification?.billingDuration === 'P1W')) errors.push(`${file}: weekly plan listed in JSON-LD (it is only offered on cancellation)`);
  // The yearly price exists only in the pricing toggle script, so match against the raw HTML.
  for (const o of app.offers) {
    if (lang === 'en') break;
    if (o.price === '0') continue;
    const plan = PERIOD[o.priceSpecification?.billingDuration];
    if (!plan) { errors.push(`${file}: offer ${o.name} has no billing period`); continue; }
    const shown = PRICE_AS_SHOWN.lp[lang][plan](yen(Number(o.price)));
    if (!html.includes(shown)) errors.push(`${file}: offer ${o.name} expects "${shown}" on the page`);
  }
  // featureList must be exactly the feature headings (the cards in the feature sections).
  const cards = [...html.matchAll(/<article class="(?:feat|cell)\b[^"]*"[^>]*>([\s\S]*?)<\/article>/g)];
  const headings = cards.map((c) => (c[1].match(/<h3[^>]*>([\s\S]*?)<\/h3>/) || [])[1]).filter((h) => h != null).map((h) => text(h).trim());
  if (headings.length !== cards.length) errors.push(`${file}: ${cards.length} feature cards but ${headings.length} headings`);
  for (const f of app.featureList) if (!headings.includes(f)) errors.push(`${file}: feature "${f}" is not a feature heading on the page`);
  for (const h of headings) if (!app.featureList.includes(h)) errors.push(`${file}: feature heading "${h}" is missing from featureList`);
  const page = graph.find((n) => n['@type'] === 'WebPage');
  const title = decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '');
  if (!page || page.name !== title) errors.push(`${file}: WebPage.name differs from <title>`);
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  if (decode(desc || '') !== app.description) errors.push(`${file}: JSON-LD description differs from meta description`);
  if (app.aggregateRating) errors.push(`${file}: aggregateRating present but rating is not verified (see app-facts.js)`);
}

function checkFaq(file, lang, html, errors) {
  // Safari's Smart App Banner is built from this meta tag, so the campaign goes in affiliate-data.
  if (!/<meta name="apple-itunes-app" content="app-id=\d+, affiliate-data=pt=\d+&amp;ct=[a-z0-9-]+">/.test(html)) errors.push(`${file}: Smart App Banner without campaign (affiliate-data)`);
  // App Store links carry the campaign (pt/ct) so App Store Connect can split downloads by page.
  for (const m of html.matchAll(/href="(https:\/\/apps\.apple\.com[^"]*)"/g)) if (!/[?]pt=\d+&amp;ct=[a-z0-9-]+&amp;mt=8$/.test(m[1])) errors.push(`${file}: App Store link without campaign (pt/ct): ${m[1]}`);
  if (!html.includes("'app_store_click'")) errors.push(`${file}: store clicks are not sent to GA4 (app_store_click)`);
  const graph = nodes(jsonLd(html, file, errors));
  const faq = graph.find((n) => n['@type'] === 'FAQPage');
  if (!faq) return errors.push(`${file}: no FAQPage`);
  const updated = data[lang].updated;
  if (faq.dateModified !== updated || !html.includes(`<time datetime="${updated}">${updated}</time>`)) {
    errors.push(`${file}: visible and structured modification dates must match the ${lang} FAQ`);
  }
  const entries = data[lang].sections.flatMap((s) => s.items);
  if (faq.mainEntity.length !== entries.length) errors.push(`${file}: ${faq.mainEntity.length} questions in JSON-LD, ${entries.length} in data`);
  const pageText = text(html);
  for (const q of faq.mainEntity) {
    if (!pageText.includes(decode(q.name))) errors.push(`${file}: question not visible: ${q.name}`);
    const a = text(q.acceptedAnswer.text).trim();
    if (!pageText.includes(a)) errors.push(`${file}: answer not visible: ${q.name}`);
  }
  // Prices quoted in answers must be the ones the LP lists, each with its own period.
  const known = new Set(Object.values(facts.prices).map(yen));
  for (const m of pageText.matchAll(/¥[\d,]+/g)) if (!known.has(m[0])) errors.push(`${file}: price ${m[0]} is not in app-facts.prices`);
  const methodAnswer = text(html.match(/<article\b[^>]*\bid="import-service"[^>]*>[\s\S]*?<\/article>/)?.[0] || '');
  const methodTerms = lang === 'ja'
    ? ['ファイルの文字起こし方法', 'クラウドで文字起こし（おすすめ）', 'この端末を優先', 'その他の方法',
      '端末の標準機能で文字起こし', '「別の利用枠」では音声をクラウドで処理し、専用の文字起こし時間を使います', '音声や動画を自動でクラウドへ送る',
      '端末の外に音声を送って文字起こし', 'Premiumまたは対象の紹介特典が必要', '元の動画を送る', '動画広告が表示された場合は、視聴後に文字起こしが始まります']
    : ['File Transcription Method', 'Transcribe in the Cloud', 'Try This Device First', 'Other Methods',
      'Use Built-in Speech Recognition', 'Separate Allowance uses cloud transcription with its own time allowance', 'automatically send audio or video to the cloud',
      'may send audio off your device', 'requires Premium or a qualifying referral bonus', 'send the original video',
      'if Texter shows a video ad for Try This Device First, transcription starts after you watch it'];
  for (const term of methodTerms) {
    if (!methodAnswer.includes(term)) errors.push(`${file}#import-service: missing "${term}"`);
  }
  const languageAnswer = text(html.match(/<article\b[^>]*\bid="wrong-language"[^>]*>[\s\S]*?<\/article>/)?.[0] || '');
  const deviceLanguagePath = lang === 'ja' ? '「この端末を優先」を使用中なら「音声認識言語」' : 'If you use Try This Device First, open Speech Recognition Languages';
  if (!languageAnswer.includes(deviceLanguagePath)) errors.push(`${file}#wrong-language: missing on-device language setting`);
  const oldLabel = lang === 'ja' ? '音声認識サービスを選択' : 'Choose Your Preferred Speech Recognition Service';
  if (pageText.includes(oldLabel)) errors.push(`${file}: retired transcription method label`);
  const privacyArticle = html.match(/<article\b[^>]*\bid="data-sent"[^>]*>[\s\S]*?<\/article>/)?.[0] || '';
  const privacyQuestion = entries.find((entry) => entry.id === 'data-sent')?.q;
  const privacyAnswer = faq.mainEntity.find((entry) => entry.name === privacyQuestion)?.acceptedAnswer.text || '';
  const methodAnchor = '#import-service';
  const target = `${facts.site}${data[lang].path}${methodAnchor}`;
  if (!html.includes('id="import-service"') || privacyArticle.split(`href="${methodAnchor}"`).length !== 2
      || privacyAnswer.split(`href="${target}"`).length !== 2 || privacyAnswer.includes(`href="${methodAnchor}"`)) {
    errors.push(`${file}#data-sent: expected one link to the locale's transcription method answer in each format`);
  }
  if (lang === 'en' && html.includes('¥')) errors.push(`${file}: English page shows a yen price`);
  if (lang === 'en') return;
  // The answer about the free plan is followed by one store button with its own campaign.
  const freeArticle = html.match(/<article\b[^>]*\bid="free-limits"[^>]*>[\s\S]*?<\/article>/)?.[0] || '';
  if (html.split('ct=faq-free&amp;').length !== 2 || !freeArticle.includes('ct=faq-free&amp;')) errors.push(`${file}#free-limits: expected one App Store button with ct=faq-free`);
  if (!/<\/div>\s*<p class="try"><a\b[^>]*\bdata-cta="faq-free"[^>]*>[^<]+<\/a><\/p>\s*<\/article>$/.test(freeArticle)) errors.push(`${file}#free-limits: the button must follow the answer and carry data-cta="faq-free"`);
  const steps = `/${voiceMemosGuide}#summary`;
  const importArticle = html.match(/<article\b[^>]*\bid="import"[^>]*>[\s\S]*?<\/article>/)?.[0] || '';
  const importQuestion = entries.find((entry) => entry.id === 'import')?.q;
  const importAnswer = faq.mainEntity.find((entry) => entry.name === importQuestion)?.acceptedAnswer.text || '';
  const visibleLinks = importArticle.split(`href="${steps}"`).length - 1;
  const structuredLinks = importAnswer.split(`href="${facts.site}${steps}"`).length - 1;
  if (visibleLinks !== 1 || structuredLinks !== 1) errors.push(`${file}#import: expected one link to the Voice Memos steps in each answer`);
  for (const [plan, price] of Object.entries(facts.prices)) {
    const shown = PRICE_AS_SHOWN.faq[lang][plan](yen(price));
    if (!pageText.includes(shown)) errors.push(`${file}: expects "${shown}"`);
  }
}

function checkGuide(rel, html, errors) {
  try {
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
  } catch (e) {
    errors.push(`${rel}: JSON-LD does not parse`);
  }
  for (const m of html.matchAll(/(?:src|poster|href)="(\/assets\/guides\/[^"]+)"/g)) {
    if (!fs.existsSync(path.join(root, m[1]))) errors.push(`${rel}: missing asset ${m[1]}`);
  }
  if (html.includes('__VIDEO__')) errors.push(`${rel}: video placeholder left in the page`);
  if (rel === 'guides/index.html' && html.includes('端末の外へ音声を送らない設定')) {
    errors.push(`${rel}: description incorrectly promises that audio stays on the device`);
  }
  if (rel === 'guides/iphone-offline-transcription/index.html') {
    const fallback = text(html.match(/<section\b[^>]*\bid="fallback"[^>]*>[\s\S]*?<\/section>/)?.[0] || '');
    if (!fallback.includes('音声や元の動画を自動でクラウドへ送る場合があります')) errors.push(`${rel}#fallback: missing automatic upload disclosure`);
    if (html.includes('/assets/guides/offline/')) errors.push(`${rel}: screenshot shows retired method labels`);
  }
}

// The all-trials table and the CSV must carry the same rows, and the CSV must be linked from the page.
function checkResearch(rel, html, files, errors) {
  const dir = rel.replace(/index\.html$/, '');
  const csv = files[`${dir}results.csv`];
  if (csv === undefined) return;
  if (!html.includes(`href="/${dir}results.csv"`)) errors.push(`${rel}: does not link its CSV`);
  if (!files['guides/index.html']?.includes(`href="/${dir}"`)) errors.push(`guides/index.html: does not link ${rel}`);
  // Each research page names the CSV columns its all-values table shows; the default fits the offline test.
  // A page may check more than one table against the CSV (`checkTables`); otherwise only #trials.
  const r = research.find((x) => `research/${x.slug}/` === dir);
  const tables = r?.checkTables || [{ id: 'trials', cols: r?.trialCols || [0, 2, 4, 5] }];
  for (const { id, cols } of tables) {
    const table = html.match(new RegExp(`<table[^>]*id="${id}"[^>]*>[\\s\\S]*?<\\/table>`))?.[0] || '';
    const fromHtml = [...table.matchAll(/<tr><th scope="row">[^<]*<\/th>(?:<td>[^<]*<\/td>)+<\/tr>/g)].map((m) => [...m[0].matchAll(/<t[hd][^>]*>([^<]*)<\/t[hd]>/g)].map((c) => c[1]).join(','));
    const fromCsv = csv.trim().split('\n').slice(1).map((line) => { const c = line.split(','); return cols.map((i) => c[i]).join(','); });
    if (!fromCsv.length || fromHtml.join('|') !== fromCsv.join('|')) errors.push(`${rel}: table #${id} and CSV differ`);
  }
}

function checkPricing(html, errors) {
  // Each store button has its own campaign, so a dropped button or placeholder must fail.
  for (const ct of ['pricing-top', 'pricing-after-plans', 'pricing-end']) if (html.split(`ct=${ct}&amp;`).length !== 2) errors.push(`pricing/index.html: expected one App Store button with ct=${ct}`);
  const shown = { ...facts.jaPlans, monthly: facts.prices.monthly, yearly: facts.prices.yearly };
  for (const [plan, price] of Object.entries(shown)) {
    if (!html.includes(yen(price))) errors.push(`pricing/index.html: ${plan} price ${yen(price)} not shown`);
  }
  // The first name is the row in the plan table, the second the row in the file-limit table.
  for (const method of ['この端末を優先（iOS 26以降の対応する端末・言語）', 'この端末を優先', 'クラウドで文字起こし', '別の利用枠']) {
    if (!html.includes(`<th scope="row">${method}</th>`)) errors.push(`pricing/index.html: missing plan row "${method}"`);
  }
}

function checkSite(files, errors) {
  for (const [rel, html] of Object.entries(files)) {
    // A tag written into a plain-text field (such as topNote) is escaped, so readers see the markup itself.
    if (rel.endsWith('.html') && /&lt;\/?(?:a|strong|br|p|ul|li)\b/.test(html)) errors.push(`${rel}: an HTML tag is shown as text`);
  }
  // The shared free-plan note must keep the conditions of "no length limit": the iPhone app, the OS version, the languages and the automatic upload.
  const note = text(files['guides/index.html']?.match(/<section class="cta"[\s\S]*?<\/section>/)?.[0] || '');
  for (const words of ['iPhone版では、iOS 26以降の対応する機種と言語なら', '端末内で処理できないときは、自動でクラウドへ送る場合があります']) {
    if (!note.includes(words)) errors.push(`guides/index.html: the free-plan note is missing "${words}"`);
  }
  if (!files[`${voiceMemosGuide}index.html`]?.includes('id="summary"')) {
    errors.push(`${voiceMemosGuide}: missing transcription steps anchor`);
  }
  if (!files['sitemap.xml'].includes('https://texter.work/en/interview/<')) errors.push('sitemap: missing en/interview/');
  const sitemap = files['sitemap.xml'];
  for (const m of sitemap.matchAll(/<loc>https:\/\/texter\.work\/([^<]*)<\/loc>/g)) {
    const rel = m[1] === '' ? 'index.html' : `${m[1]}index.html`;
    if (!fs.existsSync(path.join(root, rel))) errors.push(`sitemap: ${m[1] || '/'} has no ${rel}`);
  }
  for (const p of ['faq/', 'en/faq/', 'guides/', ...guides.map((g) => `guides/${g.slug}/`), ...guides.filter((g) => g.en).map((g) => `en/guides/${g.slug}/`), ...research.map((r) => `research/${r.slug}/`), 'pricing/', 'interview/', 'subtitle/', 'hearing-support/', ...apps.map((a) => `${a.slug}/`)]) if (!sitemap.includes(`https://texter.work/${p}<`)) errors.push(`sitemap: missing ${p}`);
  // Readers and crawlers reach these pages from the home page and from the guide index.
  for (const a of apps) for (const rel of ['index.html', 'guides/index.html']) if (!files[rel].includes(`href="/${a.slug}/"`)) errors.push(`${rel}: does not link /${a.slug}/`);
  // Any Disallow, for any user agent (including AI crawlers such as OAI-SearchBot), hides pages from search.
  if (/^[ \t]*Disallow:[ \t]*\S/im.test(files['robots.txt'])) errors.push('robots.txt: has a Disallow rule');
  const alternates = {};
  for (const [rel, html] of Object.entries(files)) {
    if (!rel.endsWith('.html')) continue;
    const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
    const expect = 'https://texter.work/' + rel.replace(/index\.html$/, '');
    if (canon !== expect) errors.push(`${rel}: canonical ${canon} != ${expect}`);
    if (rel === 'interview/index.html') checkGuide(rel, html, errors);
    if (rel.startsWith('en/guides/')) {
      // An English guide pairs with its Japanese guide only; both pages carry ja, en and x-default.
      checkGuide(rel, html, errors);
      const slug = rel.split('/')[2];
      for (const r of [rel, `guides/${slug}/index.html`]) {
        const h = files[r] || '';
        for (const [l, u] of [['ja', `https://texter.work/guides/${slug}/`], ['en', `https://texter.work/en/guides/${slug}/`], ['x-default', `https://texter.work/guides/${slug}/`]]) {
          if (!h.includes(`<link rel="alternate" hreflang="${l}" href="${u}">`)) errors.push(`${r}: hreflang ${l} should be ${u}`);
        }
      }
      continue;
    }
    if (rel.startsWith('research/')) {
      checkGuide(rel, html, errors);
      checkResearch(rel, html, files, errors);
      continue; // Research pages exist in Japanese only.
    }
    if (rel.startsWith('guides/') || rel.startsWith('pricing/') || rel.startsWith('subtitle/') || rel.startsWith('hearing-support/') || apps.some((a) => rel === `${a.slug}/index.html`)) {
      checkGuide(rel, html, errors);
      continue; // Guides exist in Japanese only, so they have no hreflang pairs.
    }
    alternates[expect] = Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map((m) => [m[1], m[2]]));
  }
  // hreflang must point both ways, and each page must list itself.
  for (const [url, alt] of Object.entries(alternates)) {
    for (const lang of ['ja', 'en', 'x-default']) if (!alt[lang]) errors.push(`${url}: no hreflang=${lang}`);
    if (!Object.values(alt).includes(url)) errors.push(`${url}: hreflang does not list the page itself`);
    for (const [lang, target] of Object.entries(alt)) {
      if (lang === 'x-default' || target === url || !alternates[target]) continue;
      if (!Object.values(alternates[target]).includes(url)) errors.push(`${url}: ${target} does not link back via hreflang`);
    }
  }
}

function checkInterview(html, errors) {
  const file = 'en/interview/index.html';
  const graph = nodes(jsonLd(html, file, errors));
  const webpage = graph.find((node) => node['@type'] === 'WebPage');
  if (!webpage || !webpage.isPartOf || webpage.isPartOf['@id'] !== `${facts.site}/#website`) errors.push(`${file}: WebPage must reference the existing WebSite`);
  if (html.includes('¥') || html.includes('apps.apple.com/jp/')) errors.push(`${file}: Japan-specific price or storefront`);
  const content = html.match(/<script type="application\/json" id="interview-demo-content">([\s\S]*?)<\/script>/);
  try {
    const demo = JSON.parse(content ? content[1] : '');
    for (const id of ['first', 'second', 'third']) {
      const transcript = read(`assets/interview/en/${id}.txt`).trim();
      if (!html.includes(transcript) || !transcript.includes(demo.sources[id].quote)) errors.push(`${file}: ${id} transcript does not match its source`);
    }
    for (const id of ['budget', 'change', 'access']) {
      const example = demo.examples[id];
      if (!example.answer || !example.sources.length) throw new Error(`missing example ${id}`);
      for (const source of example.sources) {
        if (!demo.sources[source]) throw new Error(`unknown source ${source}`);
        const quote = (example.quotes || {})[source];
        if (quote && !read(`assets/interview/en/${source}.txt`).includes(quote)) errors.push(`${file}: ${id} quote missing from transcript`);
      }
    }
  } catch (e) {
    errors.push(`${file}: invalid demo content (${e.message})`);
  }
  checkLocalLinks(file, html, errors);
}

// The Japanese interview page: only the WebPage/WebSite link. checkInterview holds checks for the English page alone (no yen, no Japanese storefront), so it is not reused here.
function checkJaInterview(html, errors) {
  const file = 'interview/index.html';
  const webpage = nodes(jsonLd(html, file, errors)).find((node) => node['@type'] === 'WebPage');
  if (!webpage || !webpage.isPartOf || webpage.isPartOf['@id'] !== `${facts.site}/#website`) errors.push(`${file}: WebPage must reference the existing WebSite`);
}

// Every relative link, asset and anchor on a hand-written page must exist in the repo.
function checkLocalLinks(file, html, errors) {
  for (const match of html.matchAll(/(?:href|src|poster)="([^"]+)"/g)) {
    const url = decode(match[1]);
    if (/^(https?:|data:|mailto:|tel:)/.test(url)) continue;
    const [pathname, hash] = url.split('#');
    const from = pathname.startsWith('/') ? '.' : path.dirname(file);
    const target = pathname ? path.resolve(root, from, pathname.split('?')[0].replace(/^\//, '')) : path.join(root, file);
    const resolved = pathname.endsWith('/') || (pathname && !path.extname(target)) ? path.join(target, 'index.html') : target;
    if (!fs.existsSync(resolved)) { errors.push(`${file}: missing ${url}`); continue; }
    if (hash && !read(path.relative(root, resolved)).includes(`id="${hash}"`)) errors.push(`${file}: missing anchor ${url}`);
  }
}

// The use-case pages written by hand: /subtitle/ and /hearing-support/. `name` is the campaign and event prefix.
function checkUseCasePage(file, name, html, errors) {
  const graph = nodes(jsonLd(html, file, errors));
  const webpage = graph.find((node) => node['@type'] === 'WebPage');
  if (!webpage || !webpage.isPartOf || webpage.isPartOf['@id'] !== `${facts.site}/#website`) errors.push(`${file}: WebPage must reference the existing WebSite`);
  const title = decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '');
  if (webpage && webpage.name !== title) errors.push(`${file}: WebPage.name differs from <title>`);
  if (!/<meta name="apple-itunes-app" content="app-id=\d+, affiliate-data=pt=\d+&amp;ct=[a-z0-9-]+">/.test(html)) errors.push(`${file}: Smart App Banner without campaign (affiliate-data)`);
  for (const m of html.matchAll(/href="(https:\/\/apps\.apple\.com[^"]*)"/g)) if (!new RegExp(`[?]pt=\\d+&amp;ct=${name}-[a-z0-9-]+&amp;mt=8$`).test(m[1])) errors.push(`${file}: App Store link without campaign (pt/ct): ${m[1]}`);
  if (!html.includes(`src="../assets/${name}/tracking.js"`) || !read(`assets/${name}/tracking.js`).includes(`'${name}_store_click'`)) errors.push(`${file}: store clicks are not sent to GA4 (${name}_store_click)`);
  // Prices must be the ones the pricing data lists.
  const known = new Set([...Object.values(facts.prices), ...Object.values(facts.jaPlans)].map(yen).concat(['¥0', yen(Math.round(facts.prices.yearly / 12))]));
  for (const m of text(html).matchAll(/¥[\d,]+/g)) if (!known.has(m[0])) errors.push(`${file}: price ${m[0]} is not in app-facts`);
  // Google Play links carry the page as the campaign, so installs can be split by page.
  for (const m of html.matchAll(/href="(https:\/\/play\.google\.com[^"]*)"/g)) if (!m[1].includes(`utm_campaign%3D${name}`)) errors.push(`${file}: Google Play link without campaign: ${m[1]}`);
  checkLocalLinks(file, html, errors);
  if (name !== 'subtitle') return;
  // The SRT shown on the page must be the exported file, unedited.
  const shown = decode((html.match(/<pre class="srt"[^>]*><code>([\s\S]*?)<\/code><\/pre>/) || [])[1] || '').trim();
  if (shown !== read('assets/guides/video-subtitles/sample.srt').replace(/\r/g, '').trim()) errors.push(`${file}: the SRT on the page differs from the exported file`);
}

// scripts/guides/apps.js types the free limits and plan hours by hand, so each must match the page it comes from:
// [what the number is, how the use-case pages write it, the value, the source page, how the source writes it].
const PRICING = 'pricing/index.html';
const WATCH_GUIDE = 'guides/apple-watch-recording-transcription/index.html';
const PLAN_HOURS = '1回3分、1日15分 無料と同じ 5時間/月 10時間/月 10時間/月 20時間/月';
const EXTRA_HOURS = '別の利用枠 なし なし 3時間/月 5時間/月 10時間/月 20時間/月';
const LIMITS = [
  ['free live transcription, one recording', /1回(\d+)分(?=まで|、|で)/g, '3', PRICING, PLAN_HOURS],
  ['free live transcription, one day', /(?<!キーボード )1日(\d+)分/g, '15', PRICING, PLAN_HOURS],
  ['free voice keyboard, one day', /キーボード 1日(\d+)分/g, '3', PRICING, '音声入力キーボードは、1日3分'],
  ['free cloud and speaker-label quota', /音声(\d+)分(?=まで|以上)/g, '60', PRICING, '合計で音声60分まで'],
  ['free summaries and AI chat, one day', /(?<!画像の文字起こし |写真を文字にする )1日(\d+)回/g, '3', PRICING, '要約 3回/日'],
  ['free image transcription, one day', /(?:画像の文字起こし|写真を文字にする) 1日(\d+)回/g, '5', PRICING, '画像の文字起こし 5回/日'],
  ['free cloud translation, one entry', /1回([\d,]+)字/g, '300', PRICING, '1入力300字'],
  ['free cloud translation, one day', /1日([\d,]+)字/g, '1,000', PRICING, '1日1,000字'],
  ['live hours of the monthly plan', /(?<!別の利用枠[^。]*)月額(?![^。]*別の利用枠)[^。年]{0,14}1か月に(\d+)時間/g, '5', PRICING, PLAN_HOURS],
  ['live hours of the yearly plan', /(?<!別の利用枠[^。]*)年額(?![^。]*別の利用枠)[^。]{0,14}1か月に(\d+)時間/g, '10', PRICING, PLAN_HOURS],
  ['live hours of the 10-hour plan', /10時間プラン ¥[\d,]+\/月 1か月に(\d+)時間/g, '10', PRICING, PLAN_HOURS],
  ['live hours of the 20-hour plan', /20時間プラン ¥[\d,]+\/月 1か月に(\d+)時間/g, '20', PRICING, PLAN_HOURS],
  ['separate quota of the monthly plan', /月額が(\d+)時間/g, '3', PRICING, EXTRA_HOURS],
  ['separate quota of the yearly plan', /年額が(\d+)時間/g, '5', PRICING, EXTRA_HOURS],
  ['separate quota, one file', /(?<!チケット[^。]*)1ファイル(\d+)時間/g, '4', PRICING, '1本4時間まで'],
  ['ticket, how much audio', /1枚で音声(\d+)時間|(\d+)時間ぶん(?:で)? ?¥/g, '1', PRICING, '1枚で音声1時間'],
  ['ticket, one file', /(?<!別の利用枠[^。]*)1本(\d+)時間まで/g, '2', PRICING, '120分を超える音声はチケットでは処理できません'],
  ['cloud transcription, file size', /1ファイル(\d+)GB/g, '1', PRICING, 'クラウドで文字起こし 1GB'],
  ['cloud transcription, file length', /1GB、(\d+)時間/g, '2', PRICING, '1GB、2時間 1GB、2時間'],
  ['speakers in the separate quota', /最大(\d+)人/g, '10', PRICING, '最大10人'],
  ['free Watch recording in the cloud', /無料版はおよそ(\d+)分|1件およそ(\d+)分/g, '18', WATCH_GUIDE, '無料版はおよそ18分'],
  ['free Watch recording', /無料版は(\d+)分|(?<!\d)(\d+)分が目安/g, '15', WATCH_GUIDE, '無料版は15分'],
  ['Premium Watch recording', /Premium[はで](\d+)時間|(\d+)時間が目安/g, '2', WATCH_GUIDE, 'Premiumは2時間'],
  ['iOS version for on-device transcription', /iOS (\d+)以降(?:の、?対応|で、?Apple Intelligence|のiPhoneで「この端末を優先)/g, '26', PRICING, 'iOS 26以降の対応する端末と音声の言語なら'],
  ['oldest iOS version', /iOS (\d+)以降(?:が必要|。|のiPhoneでは「クラウド)/g, '16', 'facts/index.html', 'iOS / iPadOS 16.0以降'],
  ['watchOS version', /watchOS (\d+)以降/g, '11', WATCH_GUIDE, 'watchOS 11以降'],
];
// A price next to a plan name must be that plan's price: the list of known prices alone would miss two swapped ones.
const { ticket, tenHours, twentyHours } = facts.jaPlans;
const PLAN_PRICES = [
  ['monthly plan', /月額[（ ]?(¥[\d,]+)/g, facts.prices.monthly],
  ['yearly plan', /年額[（ ]?(¥[\d,]+)/g, facts.prices.yearly],
  ['yearly plan', /(¥[\d,]+)\/年/g, facts.prices.yearly],
  ['10-hour plan', /10時間プラン ?(¥[\d,]+)/g, tenHours],
  ['20-hour plan', /20時間プラン ?(¥[\d,]+)/g, twentyHours],
  ['ticket', /(¥[\d,]+)のチケット/g, ticket],
  ['ticket', /チケット(?:（[^）]{0,12}?)? ?(¥[\d,]+)/g, ticket],
  ['ticket', /1時間ぶん(?:で)? ?(¥[\d,]+)/g, ticket],
];
// Claims the app cannot keep: audio may go to the cloud when the iPhone cannot process it. While the iPhone is offline (その間は) nothing is sent.
const NEVER = /端末(内|の中)だけで|(?<!その間は[^。]*)(端末の外|外部|外|クラウド|サーバー|インターネット)(へ|に)は?、?(一切|絶対に|決して)?(出|出し|送り|送信し|アップロードし|送られ|送信され|アップロードされ)ません|外部(へ|に)は?送らない|完全に?(無料|オフライン)/;
// The day a page was checked is shown to readers: a real day, written the same way everywhere, and not in the future (Japan time).
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const validDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d && d <= today();

// The review excerpts on the home page and /facts/ are exactly the ones in app-facts.js.
function checkReviews(file, html, errors) {
  const box = (html.match(/<section[^>]*id="(?:reviews|voices)"[\s\S]*?<\/section>/) || [''])[0];
  const shown = [...box.matchAll(/<blockquote[^>]*>(?:<p>)?([\s\S]*?)(?:<\/p>|<\/blockquote>)/g)].map((m) => text(m[1]).trim().replace(/^「|」$/g, ''));
  if (JSON.stringify(shown) !== JSON.stringify(facts.reviews.map((r) => r.text))) errors.push(`${file}: the reviews differ from app-facts.js`);
  const order = facts.reviews.map((r) => text(box).indexOf(r.about));
  if (order.some((at, i) => at < 0 || at < order[i - 1])) errors.push(`${file}: the review headings are missing or in another order`);
  for (const r of facts.reviews) if (!postedAfter(box, r)) errors.push(`${file}: the review under "${r.about}" needs the month it was posted (${r.posted})`);
}
// The first month written after a review must be the month that review was posted.
const squeeze = (html) => text(html).replace(/\s/g, '');
const postedAfter = (html, r) => (squeeze(html).split(squeeze(r.text))[1] || '').match(/\d{4}年\d{1,2}月の投稿/)?.[0] === `${r.posted}の投稿`;

// The pages for readers who are choosing an app, and /facts/ (scripts/guides/apps.js).
function checkApp(a, html, files, errors) {
  const file = `${a.slug}/index.html`;
  const graph = nodes(jsonLd(html, file, errors));
  const webpage = graph.find((node) => [].concat(node['@type']).includes('WebPage'));
  if (!webpage || webpage.isPartOf?.['@id'] !== `${facts.site}/#website`) errors.push(`${file}: WebPage must reference the existing WebSite`);
  const title = decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '');
  if (webpage && webpage.name !== title) errors.push(`${file}: WebPage.name differs from <title>`);
  if (!html.includes(`affiliate-data=pt=${facts.appStorePt}&amp;ct=${a.store}-banner`)) errors.push(`${file}: Smart App Banner without campaign (affiliate-data)`);
  for (const m of html.matchAll(/href="(https:\/\/apps\.apple\.com[^"]*)"/g)) if (!new RegExp(`[?]pt=\\d+&amp;ct=${a.store}-[a-z0-9-]+&amp;mt=8$`).test(m[1])) errors.push(`${file}: App Store link without campaign (pt/ct): ${m[1]}`);
  for (const pos of ['top', 'end']) if (html.split(`ct=${a.store}-${pos}&amp;`).length !== 2) errors.push(`${file}: expected one App Store button with ct=${a.store}-${pos}`);
  // The first lines are what readers and AI search quote, so "no limit" needs its condition right there and not only at the end of the page.
  const opening = text((html.match(/<p class="lead">[\s\S]*?<\/section>/) || [])[0] || '');
  if (!opening) errors.push(`${file}: no lead and key points`);
  if (/(長さ|時間)(の|に)上限/.test(opening) && !opening.includes('iOS 26以降')) errors.push(`${file}: the opening says "no limit" without the iOS version`);
  // The last box repeats the shared note, so look for the automatic upload in the page itself.
  const main = text(html.replace(/<section class="cta" aria-labelledby="cta-h">[\s\S]*?<\/section>/, ''));
  const autoUpload = /端末内で処理できないとき(は、|に、)[^。]{0,12}自動でクラウドへ送る場合があ/;
  if (a.waitsOnDevice ? autoUpload.test(text(html)) || !main.includes('「クラウドで文字起こし」に戻し') : !autoUpload.test(main)) errors.push(`${file}: wrong or missing note on when audio goes to the cloud`);
  // Structured data may only list prices the page shows.
  for (const offer of graph.flatMap((node) => node.offers || [])) if (offer.price && !main.includes(yen(offer.price))) errors.push(`${file}: the structured data lists ${yen(offer.price)}, which the page does not show`);
  // Limits and test results are copied from other pages.
  const page = text(html);
  for (const [what, pattern, value, source] of LIMITS) for (const m of page.matchAll(pattern)) if ((m[1] || m[2]) !== value) errors.push(`${file}: "${m[0]}" reads as the ${what}, which is ${value} on ${source}. If the sentence is about something else, narrow its pattern in LIMITS and keep the sentence`);
  for (const [plan, pattern, price] of PLAN_PRICES) for (const m of page.matchAll(pattern)) if (m[1] !== yen(price)) errors.push(`${file}: "${m[0]}" is not the price of the ${plan} (${yen(price)})`);
  if (!validDay(a.checked) || !html.includes(`<time datetime="${a.checked}">${a.checked}</time>`)) errors.push(`${file}: "${a.checked}" is not a valid day of checking`);
  for (const [source] of a.evidence) if (!files[`${source}/index.html`]) errors.push(`${file}: takes numbers from /${source}/, which does not exist`);
  for (const [source, values] of a.evidence.filter(([source]) => files[`${source}/index.html`])) for (const v of values) for (const [name, body] of [[file, page], [`${source}/index.html`, text(files[`${source}/index.html`])]]) if (!body.includes(v)) errors.push(`${name}: does not say "${v}", which /${a.slug}/ takes from /${source}/`);
  if (!main.includes('広告')) errors.push(`${file}: does not say that the free version may show ads`);
  if (NEVER.test(page)) errors.push(`${file}: a claim the app cannot keep: ${page.match(NEVER)[0]}`);
  if (html.includes('かかった時間（中央値）')) for (const [label, done, time] of offlineRows) if (!offlineTest.includes(`${label.match(/（\d+分）/)[0]} ${done} ${time}`) || !main.includes(`${label} ${done} ${time}`)) errors.push(`${file}: ${label} differs from the offline test page`);
  // The visible questions and answers and the structured data must be the same.
  const shown = [...((html.match(/<section class="sec" id="faq"[\s\S]*?<\/section>/) || [''])[0]).matchAll(/<article id="[^"]+"><h3>([\s\S]*?)<\/h3>([\s\S]*?)<\/article>/g)].map((m) => [text(m[1]).trim(), text(m[2]).trim()]);
  const listed = (webpage?.mainEntity || []).map((q) => [q.name, text(q.acceptedAnswer.text).trim()]);
  if (JSON.stringify(shown) !== JSON.stringify(listed)) errors.push(`${file}: the questions differ between the page and the structured data`);
  const known = new Set([...Object.values(facts.prices), ...Object.values(facts.jaPlans)].map(yen).concat(['¥0']));
  for (const m of text(html).matchAll(/¥[\d,]+/g)) if (!known.has(m[0])) errors.push(`${file}: price ${m[0]} is not in app-facts`);
  checkLocalLinks(file, html, errors);
}

function run(files, { stale = true } = {}) {
  const errors = [];
  if (stale) for (const [rel, content] of Object.entries(generate())) {
    if (files[rel] !== content) errors.push(`${rel}: out of date, run node scripts/seo/build.js`);
  }
  checkLp('index.html', 'ja', files['index.html'], errors);
  checkLp('en/index.html', 'en', files['en/index.html'], errors);
  checkFaq('faq/index.html', 'ja', files['faq/index.html'], errors);
  checkFaq('en/faq/index.html', 'en', files['en/faq/index.html'], errors);
  checkPricing(files['pricing/index.html'], errors);
  checkInterview(files['en/interview/index.html'], errors);
  checkJaInterview(files['interview/index.html'], errors);
  checkUseCasePage('subtitle/index.html', 'subtitle', files['subtitle/index.html'], errors);
  checkUseCasePage('hearing-support/index.html', 'hearing', files['hearing-support/index.html'], errors);
  for (const a of apps) checkApp(a, files[`${a.slug}/index.html`], files, errors);
  for (const [what, , , source, phrase] of LIMITS) if (!text(files[source]).includes(phrase)) errors.push(`${source}: no longer says "${phrase}" (${what}). Check the use-case pages`);
  for (const file of ['index.html', 'facts/index.html']) checkReviews(file, files[file], errors);
  for (const file of ['interview/index.html', 'hearing-support/index.html', 'pdf/texter-for-business.html']) if (!facts.reviews.some((r) => squeeze(files[file] || read(file)).includes(`「${squeeze(r.text)}」`) && postedAfter(files[file] || read(file), r))) errors.push(`${file}: the review or its month differs from app-facts.js`);
  const english = [...(files['en/index.html'].match(/<section[^>]*id="reviews"[\s\S]*?<\/section>/) || [''])[0].matchAll(/<blockquote>“([\s\S]*?)”<\/blockquote>/g)].map((m) => decode(m[1]));
  if (JSON.stringify(english) !== JSON.stringify(facts.reviews.map((r) => r.en))) errors.push('en/index.html: the translated reviews differ from app-facts.js');
  if (!facts.reviews.some((r) => text(files['en/interview/index.html']).includes(`“${r.en}”`))) errors.push('en/interview/index.html: the translated review differs from app-facts.js');
  // A pattern that matches nothing checks nothing: the wording has changed and the pattern must follow.
  const appText = apps.map((a) => text(files[`${a.slug}/index.html`])).join('\n');
  for (const [what, pattern] of [...LIMITS, ...PLAN_PRICES]) if (![...appText.matchAll(pattern)].length) errors.push(`the use-case pages no longer say the ${what} in a form ${pattern} can check`);
  const stores = [...guides, ...research, ...apps].map((g) => g.store);
  if (new Set(stores).size !== stores.length) errors.push('two pages share a campaign token (store)');
  checkSite(files, errors);
  return errors;
}

const files = Object.fromEntries(['index.html', 'en/index.html', 'faq/index.html', 'en/faq/index.html', 'guides/index.html', ...guides.map((g) => `guides/${g.slug}/index.html`), ...guides.filter((g) => g.en).map((g) => `en/guides/${g.slug}/index.html`), ...research.flatMap((r) => [`research/${r.slug}/index.html`, ...(r.csv ? [`research/${r.slug}/results.csv`] : [])]), 'pricing/index.html', 'interview/index.html', 'en/interview/index.html', 'subtitle/index.html', 'hearing-support/index.html', ...apps.map((a) => `${a.slug}/index.html`), 'sitemap.xml', 'robots.txt'].map((f) => [f, read(f)]));
const errors = run(files);
errors.forEach((e) => console.error('NG', e));
if (errors.length) process.exit(1);
console.log('OK: structured data matches the pages');

if (process.argv.includes('--self-test')) {
  // Each mutation reproduces a real way the pages can drift; the check must catch it.
  const firstQ = data.ja.sections[0].items[0].q;
  const mutations = [
    ['LP price changed', 'index.html', (s) => s.replaceAll('¥1,800', '¥2,000')],
    ['LP App Store link loses its campaign', 'index.html', (s) => s.replace('?pt=489812&amp;ct=lp-hero&amp;mt=8"', '"')],
    ['LP App Store buttons share one campaign', 'index.html', (s) => s.replace('ct=lp-end&amp;', 'ct=lp-hero&amp;')],
    ['pricing page loses the button after the plan table', 'pricing/index.html', (s) => s.replace(/<aside class="cta inline"[\s\S]*?<\/aside>/, '')],
    ['FAQ App Store link loses its campaign', 'en/faq/index.html', (s) => s.replace('?pt=489812&amp;ct=faq-en&amp;mt=8"', '"')],
    ['FAQ loses the button after the free limits', 'faq/index.html', (s) => s.replace(/<p class="try">[\s\S]*?<\/p>/, '')],
    ['FAQ moves the button away from the free limits', 'faq/index.html', (s) => s.replace(/(<p class="try">[\s\S]*?<\/p>)([\s\S]*?<\/article>)/, '$2$1')],
    ['FAQ puts the button before the answer', 'faq/index.html', (s) => s.replace(/(id="free-limits"[\s\S]*?<\/h3>)([\s\S]*?)(<p class="try">[\s\S]*?<\/p>)/, '$1$3$2')],
    ['FAQ button after the free limits is not counted', 'faq/index.html', (s) => s.replace(' data-cta="faq-free"', '')],
    ['an HTML tag is shown as text in the FAQ', 'faq/index.html', (s) => s.replace('</footer>', '&lt;a href="/pricing/"&gt;</footer>')],
    ['plan table loses the on-device row', 'pricing/index.html', (s) => s.replace(/<tr><th scope="row">この端末を優先（[\s\S]*?<\/tr>/, '')],
    ['shared free-plan note drops the OS version', 'guides/index.html', (s) => s.replace('iOS 26以降の対応する機種と言語なら', '')],
    ['shared free-plan note drops the automatic upload', 'guides/index.html', (s) => s.replace('端末内で処理できないときは、自動でクラウドへ送る場合があります。', '')],
    ['Smart App Banner loses its campaign', 'faq/index.html', (s) => s.replace(/, affiliate-data=[^"]*"/, '"')],
    ['LP store click tracking removed', 'index.html', (s) => s.replaceAll("'app_store_click'", "'x'")],
    ['FAQ store click tracking removed', 'faq/index.html', (s) => s.replaceAll("'app_store_click'", "'x'")],
    ['weekly plan back in LP JSON-LD', 'index.html', (s) => s.replace('"billingDuration": "P1M"', '"billingDuration": "P1W"')],
    ['LP feature heading renamed', 'en/index.html', (s) => s.replace('<h3>Topic map</h3>', '<h3>Topic graph</h3>')],
    ['English LP hides the separate cloud allowance', 'en/index.html', (s) => s.replaceAll('Cloud transcription with Separate Allowance', 'Cloud transcription')],
    ['FAQ question edited only in HTML', 'faq/index.html', (s) => s.replace(`>${firstQ}</h3>`, '>別の質問</h3>')],
    ['FAQ shows the wrong modification date', 'en/faq/index.html', (s) => s.replace('<time datetime="', '<time datetime="wrong-')],
    ['Japanese FAQ drops the recommended method label', 'faq/index.html', (s) => s.replaceAll('クラウドで文字起こし（おすすめ）', 'クラウドで文字起こし')],
    ['Japanese FAQ shows the retired method screen label', 'faq/index.html', (s) => s.replaceAll('ファイルの文字起こし方法', '音声認識サービスを選択')],
    ['English FAQ drops automatic upload', 'en/faq/index.html', (s) => s.replaceAll('automatically send audio or video to the cloud', 'stop transcription')],
    ['English FAQ drops the built-in method upload caveat', 'en/faq/index.html', (s) => s.replaceAll('may send audio off your device', 'always runs offline')],
    ['English FAQ drops the video ad condition', 'en/faq/index.html', (s) => s.replaceAll('if Texter shows a video ad for Try This Device First, transcription starts after you watch it', 'on-device transcription begins without an ad')],
    ['Japanese privacy FAQ loses its same-page link', 'faq/index.html', (s) => s.replace('href="#import-service">ファイルの文字起こし方法', 'href="#files">ファイルの文字起こし方法')],
    ['English privacy FAQ has a relative structured link', 'en/faq/index.html', (s) => s.replace(`${facts.site}/en/faq/#import-service`, '#import-service')],
    ['English FAQ drops the on-device language setting', 'en/faq/index.html', (s) => s.replaceAll('If you use Try This Device First, open Speech Recognition Languages.', '')],
    ['on-device guide shows a retired screenshot', 'guides/iphone-offline-transcription/index.html', (s) => s.replace('</main>', '<img src="/assets/guides/offline/02-language.webp"></main>')],
    ['on-device guide hides automatic audio upload', 'guides/iphone-offline-transcription/index.html', (s) => s.replaceAll('自動でクラウドへ送る場合があります', '文字起こしできない場合があります')],
    ['guide listing promises audio stays on the device', 'guides/index.html', (s) => s.replaceAll('端末内での文字起こしを優先する方法', '端末の外へ音声を送らない設定')],
    ['FAQ import link misses the transcription steps', 'faq/index.html', (s) => s.replace('href="/guides/iphone-voice-memos-vs-texter/#summary"', 'href="/guides/iphone-voice-memos-vs-texter/"')],
    ['structured FAQ import link loses its fragment', 'faq/index.html', (s) => s.replace(`${facts.site}/${voiceMemosGuide}#summary`, `${facts.site}/${voiceMemosGuide}`)],
    ['Voice Memos steps anchor is missing', 'guides/iphone-voice-memos-vs-texter/index.html', (s) => s.replace('id="summary"', 'id="renamed-summary"')],
    ['JSON-LD broken', 'en/faq/index.html', (s) => s.replace('"@type": "FAQPage"', '"@type": "FAQPage",,')],
    ['pricing page loses a plan price', 'pricing/index.html', (s) => s.replaceAll('¥500', '¥600')],
    ['pricing page loses the on-device row', 'pricing/index.html', (s) => s.replace('<th scope="row">この端末を優先</th>', '<th scope="row">端末</th>')],
    ['pricing page loses a cloud method row', 'pricing/index.html', (s) => s.replaceAll('<th scope="row">別の利用枠</th>', '<th scope="row">クラウドで文字起こし</th>')],
    ['guide shows a tag as text', 'guides/chatgpt-audio-transcription/index.html', (s) => s.replace('設定で「この端末を優先」を選ぶと', '設定で&lt;a href=&quot;#offline&quot;&gt;「この端末を優先」&lt;/a&gt;を選ぶと')],
    ['guide points at a missing asset', 'guides/ai-minutes/index.html', (s) => s.replaceAll('demo.mp4', 'gone.mp4')],
    ['speaker guide points at a missing image', 'guides/multi-speaker-meeting-minutes/index.html', (s) => s.replaceAll('speaker-labels.png', 'gone.png')],
    ['guide JSON-LD broken', 'guides/video-subtitles/index.html', (s) => s.replace('"@type": "Article"', '"@type": "Article",,')],
    ['writer guide JSON-LD broken', 'guides/interview-transcription-writing/index.html', (s) => s.replace('"@type": "Article"', '"@type": "Article",,')],
    ['sitemap drops writer guide', 'sitemap.xml', (s) => s.replace('https://texter.work/guides/interview-transcription-writing/<', 'https://texter.work/guides/x/<')],
    ['sitemap drops a guide', 'sitemap.xml', (s) => s.replace('https://texter.work/guides/ai-minutes/<', 'https://texter.work/guides/x/<')],
    ['robots blocks a path', 'robots.txt', (s) => s.replace('Allow: /', 'Allow: /\nDisallow: /faq/')],
    ['research CSV disagrees with the page', 'research/iphone-offline-transcription-test/results.csv', (s) => s.replace(',89,', ',99,')],
    ['comparison CSV disagrees with the page', 'research/iphone-voice-memos-vs-texter-accuracy/results.csv', (s) => s.replace(',138,', ',139,')],
    ['comparison breakdown disagrees with the CSV', 'research/iphone-voice-memos-vs-texter-accuracy/results.csv', (s) => s.replace(',10,202,52', ',10,203,52')],
    ['dictionary CSV disagrees with the page', 'research/iphone-transcription-dictionary-test/results.csv', (s) => s.replace(',4,2,4,', ',4,3,4,')],
    ['correction CSV disagrees with the page', 'research/ai-transcription-correction-accuracy/results.csv', (s) => s.replace('会議,30,17,', '会議,30,18,')],
    ['research page loses its CSV link', 'research/iphone-offline-transcription-test/index.html', (s) => s.replace('href="/research/iphone-offline-transcription-test/results.csv"', 'href="/x.csv"')],
    ['guide listing drops the research page', 'guides/index.html', (s) => s.replace('href="/research/iphone-offline-transcription-test/"', 'href="/research/x/"')],
    ['sitemap drops the research page', 'sitemap.xml', (s) => s.replace('https://texter.work/research/iphone-offline-transcription-test/<', 'https://texter.work/research/x/<')],
    ['sitemap drops FAQ', 'sitemap.xml', (s) => s.replace('https://texter.work/faq/<', 'https://texter.work/faq-old/<')],
    ['robots blocks the whole site', 'robots.txt', (s) => s.replace('Allow: /', 'Disallow: /')],
    ['valid empty Disallow is accepted', 'robots.txt', (s) => s.replace('Allow: /', 'Disallow:'), true],
    ['robots blocks an AI crawler', 'robots.txt', (s) => s + '\nUser-agent: OAI-SearchBot\nDisallow: /\n'],
    ['FAQ monthly/yearly prices swapped', 'faq/index.html', (s) => s.replaceAll('月額 ¥1,800', '月額 ¥X').replaceAll('年額 ¥8,800', '月額 ¥8,800').replaceAll('月額 ¥X', '年額 ¥1,800')],
    ['LP feature card added without featureList', 'index.html', (s) => s.replace('<h3>ワードクラウド</h3>', '<h3>ワードクラウド</h3></article><article class="cell"><h3>新機能</h3>')],
    ['LP feature card with attributes on its heading', 'index.html', (s) => s.replace('<h3>ワードクラウド</h3>', '<h3>ワードクラウド</h3></article><article class="cell"><h3 class="x">新<br>機能</h3>')],
    ['LP feature card with extra attributes', 'index.html', (s) => s.replace('<h3>ワードクラウド</h3>', '<h3>ワードクラウド</h3></article><article class="cell reveal" id="x"><h3>新機能</h3>')],
    ['LP feature card without a heading', 'index.html', (s) => s.replace('<h3>ワードクラウド</h3>', '<h3>ワードクラウド</h3></article><article class="cell"><p>見出しなし</p>')],
    ['hreflang points to a wrong page', 'en/faq/index.html', (s) => s.replace('hreflang="ja" href="https://texter.work/faq/"', 'hreflang="ja" href="https://texter.work/"')],
    ['interview demo source changed', 'en/interview/index.html', (s) => s.replace('"quote":"We have budgeted five thousand dollars."', '"quote":"An unsupported statement."')],
    ['interview audio missing', 'en/interview/index.html', (s) => s.replace('en/first.m4a', 'en/missing.m4a')],
    ['interview anchor missing', 'en/interview/index.html', (s) => s.replace('../faq/#import', '../faq/#missing')],
    ['interview hreflang missing', 'interview/index.html', (s) => s.replace('<link rel="alternate" hreflang="en" href="https://texter.work/en/interview/">', '')],
    ['Japanese interview JSON-LD broken', 'interview/index.html', (s) => s.replace('"@type":"WebPage"', '"@type":"WebPage",,')],
    ['Japanese interview references a missing WebSite', 'interview/index.html', (s) => s.replace('"isPartOf":{"@id":"https://texter.work/#website"}', '"isPartOf":{"@id":"https://texter.work/ja/#website"}')],
    ['interview references a missing WebSite', 'en/interview/index.html', (s) => s.replace('"isPartOf":{"@id":"https://texter.work/#website"}', '"isPartOf":{"@id":"https://texter.work/en/#website"}')],
    ['subtitle page points at a missing sample', 'subtitle/index.html', (s) => s.replace('subtitled-video/sample.mp4', 'subtitled-video/gone.mp4')],
    ['subtitle page anchor missing', 'subtitle/index.html', (s) => s.replace('../faq/#silence-cut', '../faq/#missing')],
    ['subtitle page SRT edited by hand', 'subtitle/index.html', (s) => s.replace('机の片付けを紹介します。', '机の片づけを紹介します。')],
    ['subtitle page price changed', 'subtitle/index.html', (s) => s.replaceAll('¥500', '¥700')],
    ['subtitle App Store link loses its campaign', 'subtitle/index.html', (s) => s.replace('?pt=489812&amp;ct=subtitle-end&amp;mt=8"', '"')],
    ['subtitle page tracking removed', 'subtitle/index.html', (s) => s.replace('<script src="../assets/subtitle/tracking.js" defer></script>', '')],
    ['subtitle page JSON-LD broken', 'subtitle/index.html', (s) => s.replace('"@type":"WebPage"', '"@type":"WebPage",,')],
    ['sitemap drops the subtitle page', 'sitemap.xml', (s) => s.replace('https://texter.work/subtitle/<', 'https://texter.work/subtitles/<')],
    ['hearing page anchor missing', 'hearing-support/index.html', (s) => s.replace('../faq/#offline', '../faq/#missing')],
    ['hearing page price changed', 'hearing-support/index.html', (s) => s.replaceAll('¥1,800', '¥1,700')],
    ['hearing App Store link loses its campaign', 'hearing-support/index.html', (s) => s.replace('?pt=489812&amp;ct=hearing-end&amp;mt=8"', '"')],
    ['hearing page tracking removed', 'hearing-support/index.html', (s) => s.replace('<script src="../assets/hearing/tracking.js" defer></script>', '')],
    ['hearing page mail link is accepted', 'hearing-support/index.html', (s) => s.replace('mailto:support@texter.work?subject=', 'mailto:support@texter.work?x=1&subject='), true],
    ['hearing Google Play link loses its campaign', 'hearing-support/index.html', (s) => s.replace('utm_campaign%3Dhearing', 'utm_campaign%3Dx')],
    ['sitemap drops the hearing page', 'sitemap.xml', (s) => s.replace('https://texter.work/hearing-support/<', 'https://texter.work/hearing/<')],
    ['app page opening drops the iOS version', 'free-transcription-app/index.html', (s) => s.replace(/<p class="lead">[\s\S]*?<\/section>/, (m) => m.replaceAll('iOS 26以降', ''))],
    ['app page hides the automatic upload', 'offline-transcription-app/index.html', (s) => s.replaceAll('自動でクラウドへ送る場合があります', '文字にできない場合があります')],
    ['watch page says recordings go to the cloud by themselves', 'apple-watch-recording-app/index.html', (s) => s.replace('この方法に戻してください。', '端末内で処理できないときは、自動でクラウドへ送る場合があります。')],
    ['app page structured data lists a price that is not shown', 'facts/index.html', (s) => s.replace(/¥8,800/g, '年額')],
    ['app page test result differs from the test page', 'offline-transcription-app/index.html', (s) => s.replace('5分56秒', '5分50秒')],
    ['app page free limit is wrong', 'free-transcription-app/index.html', (s) => s.replace('1日15分まで', '1日20分まで')],
    ['app page summary limit is wrong', 'meeting-minutes-app/index.html', (s) => s.replace('1日3回まで', '1日5回まで')],
    ['app page plan hours are wrong', 'facts/index.html', (s) => s.replace('1か月に5時間', '1か月に8時間')],
    ['pricing page changes a limit the app pages repeat', 'pricing/index.html', (s) => s.replaceAll('1日15分', '1日20分')],
    ['app page number differs from its source', 'lecture-transcription-app/index.html', (s) => s.replaceAll('12,697文字', '12,679文字')],
    ['app page swaps the monthly and yearly price', 'free-transcription-app/index.html', (s) => s.replaceAll('月額¥1,800', '月額¥8,800').replaceAll('年額¥8,800', '年額¥1,800')],
    ['app page plan table swaps two prices', 'facts/index.html', (s) => s.replace('¥3,000/月', '¥0/x').replace('¥6,000/月', '¥3,000/月').replace('¥0/x', '¥6,000/月')],
    ['app page 20-hour plan hours are wrong', 'facts/index.html', (s) => s.replace('1か月に20時間', '1か月に30時間')],
    ['app page ticket covers too much', 'facts/index.html', (s) => s.replace('1枚で音声1時間', '1枚で音声2時間')],
    ['app page ticket file limit is wrong', 'free-transcription-app/index.html', (s) => s.replaceAll('1本2時間まで', '1本4時間まで')],
    ['app page separate quota is wrong', 'meeting-minutes-app/index.html', (s) => s.replaceAll('月額が3時間', '月額が5時間')],
    ['app page checked day differs', 'facts/index.html', (s) => s.replace(/<time datetime="[\d-]+">[\d-]+</, '<time datetime="2026/12/24">2026/12/24<')],
    ['a sentence about a ticket file or a long lecture', 'lecture-transcription-app/index.html', (s) => s.replace('</main>', '<p>1回90分の講義。音声90分のファイルは、チケット2枚です。およそ6分で文字になりました。音声2時間ぶんなら、チケット2枚です。「別の利用枠」は、1本4時間までです。チケットは1ファイル2時間まで。月額の「別の利用枠」は1か月に3時間、年額は1か月に5時間です。</p></main>'), true],
    ['source page changes a number an app page repeats', 'guides/multi-speaker-meeting-minutes/index.html', (s) => s.replaceAll('15分44秒', '15分40秒')],
    ['app page promises that audio never leaves the iPhone', 'free-transcription-app/index.html', (s) => s.replace('まずiPhoneの中で処理します', '端末内だけで処理します')],
    ['app page promises not to send audio', 'offline-transcription-app/index.html', (s) => s.replace('</main>', '<p>音声はクラウドへ送りません。</p></main>')],
    ['app page promises that audio is not sent', 'offline-transcription-app/index.html', (s) => s.replace('</main>', '<p>音声は外部へ送信されません。</p></main>')],
    ['app page hides the ads', 'free-transcription-app/index.html', (s) => s.replaceAll('広告', '案内')],
    ['app page promises not to send audio outside', 'offline-transcription-app/index.html', (s) => s.replace('</main>', '<p>音声は外部に送信しません。</p></main>')],
    ['app page Watch table is wrong', 'apple-watch-recording-app/index.html', (s) => s.replace('2時間が目安', '3時間が目安')],
    ['app page iOS version is wrong', 'offline-transcription-app/index.html', (s) => s.replace('iOS 26以降の対応する機種', 'iOS 25以降の対応する機種')],
    ['home page review headings are swapped', 'index.html', (s) => s.replace('<p class="ctx">ライターの方</p>', '<p class="ctx">x</p>').replace('<p class="ctx">画像の文字起こし</p>', '<p class="ctx">ライターの方</p>').replace('<p class="ctx">x</p>', '<p class="ctx">画像の文字起こし</p>')],
    ['English review is edited', 'en/index.html', (s) => s.replace('almost 100% correctly', 'perfectly')],
    ['English interview review is edited', 'en/interview/index.html', (s) => s.replace('far better than I expected', 'perfectly')],
    ['home page review month is wrong', 'index.html', (s) => s.replace('2021年12月の投稿', '2022年12月の投稿')],
    ['hearing page review month is wrong', 'hearing-support/index.html', (s) => s.replace('2021年3月の投稿', '2021年12月の投稿')],
    ['home page review is edited', 'index.html', (s) => s.replace('よほど元のPDFの文字がかすれているなどない限りは、', '')],
    ['hearing page review is edited', 'hearing-support/index.html', (s) => s.replace('補聴器をつけても、聞き取る', '補聴器をつけても聞き取る')],
    ['interview page review is edited', 'interview/index.html', (s) => s.replace('ここまで、性能が', 'ここまで性能が')],
    ['app page review differs from the original', 'facts/index.html', (s) => s.replace('期待以上でした', '最高でした')],
    ['app page App Store link loses its campaign', 'meeting-minutes-app/index.html', (s) => s.replace('?pt=489812&amp;ct=app-meeting-end&amp;mt=8"', '"')],
    ['app page question edited only in HTML', 'lecture-transcription-app/index.html', (s) => s.replace('<h3>英語の講義も文字にできますか？</h3>', '<h3>別の質問</h3>')],
    ['app page answer edited only in the structured data', 'apple-watch-recording-app/index.html', (s) => s.replace('"text": "\\u003cp>', '"text": "\\u003cp>追記。')],
    ['app page price changed', 'facts/index.html', (s) => s.replaceAll('¥1,800', '¥1,700')],
    ['app page links to a missing anchor', 'meeting-minutes-app/index.html', (s) => s.replace('href="/faq/#data-sent"', 'href="/faq/#missing"')],
    ['app page title differs from the structured data', 'offline-transcription-app/index.html', (s) => s.replace('<title>', '<title>別の題名')],
    ['app page banner loses its campaign', 'facts/index.html', (s) => s.replace(/, affiliate-data=[^"]*"/, '"')],
    ['sitemap drops an app page', 'sitemap.xml', (s) => s.replace('https://texter.work/lecture-transcription-app/<', 'https://texter.work/lecture/<')],
    ['home page drops the link to an app page', 'index.html', (s) => s.replaceAll('href="/free-transcription-app/"', 'href="/pricing/"')],
    ['guide index drops the link to an app page', 'guides/index.html', (s) => s.replace('href="/facts/">Texterの基本情報</a></li></ul></aside>', 'href="/faq/">x</a></li></ul></aside>').replaceAll('href="/facts/"', 'href="/faq/"')],
    ['yen price back on the English LP', 'en/index.html', (s) => s.replace('</body>', '<p>¥600</p></body>')],
    ['yen price back in the English FAQ', 'en/faq/index.html', (s) => s.replace('comes in weekly, monthly, and yearly plans.', 'is ¥1,800 per month.')],
    ['generated page edited by hand', 'en/faq/index.html', (s) => s.replace('</footer>', '<p>hand edit</p></footer>')],
  ];
  let failed = 0;
  for (const [day, ok] of [['2026-12-24', true], ['2026/12/24', false], ['2026-02-30', false], ['2999-01-01', false]]) if (validDay(day) !== ok) { console.error(`MISSED: validDay(${day})`); failed++; }
  for (const [name, file, mutate, shouldPass] of mutations) {
    const broken = { ...files, [file]: mutate(files[file]) };
    if (broken[file] === files[file]) { console.error(`SELF-TEST BROKEN: mutation "${name}" did not change ${file}`); failed++; continue; }
    // Only the hand-edit case may be caught by the staleness check; the others must trip their own check.
    const n = run(broken, { stale: name === 'generated page edited by hand' }).length;
    if (shouldPass) {
      console.log(`${n ? 'FALSE ALARM' : 'accepted'}: ${name} (${n} error${n === 1 ? '' : 's'})`);
      if (n) failed++;
      continue;
    }
    console.log(`${n ? 'caught' : 'MISSED'}: ${name} (${n} error${n === 1 ? '' : 's'})`);
    if (!n) failed++;
  }
  if (failed) process.exit(1);
}

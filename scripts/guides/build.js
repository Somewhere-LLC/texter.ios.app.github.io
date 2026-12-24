// Generates /guides/ and the guide pages from data.js. scripts/seo/build.js writes the output.
const facts = require('../seo/app-facts');
const { VERIFIED, guides, index, groups } = require('./data');
for (const g of guides) if (!g.card || !groups.some((gr) => gr.id === g.group)) throw new Error(`guide needs card and group: ${g.slug}`);
for (const c of index.extraCards) if (!groups.some((gr) => gr.id === c.group) || !require('fs').existsSync(require('path').join(__dirname, '..', '..', c.href, 'index.html'))) throw new Error(`extra card needs an existing group and page: ${c.href}`);
const pricing = require('./pricing');
const { research } = require('./research');
const { PUBLISHED: APPS_PUBLISHED, CHECKED: APPS_CHECKED, apps, handWritten } = require('./apps');
// Guides and tests whose readers may still be choosing an app: each points to the use-case page on the same subject.
const APP_FOR = {
  'ai-minutes': 'meeting-minutes-app',
  'multi-speaker-meeting-minutes': 'meeting-minutes-app',
  'lecture-recording-review-notes': 'lecture-transcription-app',
  'apple-watch-recording-transcription': 'apple-watch-recording-app',
  'iphone-offline-transcription': 'offline-transcription-app',
  'iphone-offline-transcription-test': 'offline-transcription-app',
  'iphone-voice-memos-vs-texter': 'free-transcription-app',
};
const appLink = (g, L) => {
  const app = L.lang === 'ja' && apps.find((a) => a.slug === APP_FOR[g.slug]);
  return app ? `\n<aside class="toc" aria-label="アプリを選んでいる方へ"><h2>アプリを選んでいる方へ</h2><p>無料で使える範囲と、向いている使い方、向いていない使い方は、<a href="/${app.slug}/">${esc(app.crumb)}</a>のページにまとめています。</p></aside>` : '';
};

const SITE = facts.site;
const ORG_ID = `${SITE}/#organization`;
const SITE_ID = `${SITE}/#website`;
// Same provider token as the app's public note pages. The campaign token ties an App Store install to the guide and link position.
const APP_STORE_PT = facts.appStorePt;
const CONDITIONS = '無料で始められます。iPhone版では、iOS 26以降の対応する機種と言語なら、録音や動画のファイルは長さの上限なく無料です。<a href="/faq/#import-service">設定で「この端末を優先」を選んでください</a>。端末内で処理できないときは、自動でクラウドへ送る場合があります。初期設定の「クラウドで文字起こし」は、無料では合わせて音声60分以上が目安です（この枠は、毎月は戻りません）。その場で録音しながらの文字起こしは1回3分、1日15分まで、要約は1日3回までです。処理の前に動画広告が表示される場合があります。条件は<a href="/pricing/">料金と利用条件</a>で確認できます。';
// A small link under the lead, so a reader who is already convinced does not have to scroll to the first button.
const topLink = (g, L = LANG.ja) => { if (`${g.store}-top`.length > 40) throw new Error(`campaign token too long: ${g.store}-top`); return `<p class="try"><a href="${L.appStore}?pt=${APP_STORE_PT}&amp;ct=${g.store}-top&amp;mt=8" target="_blank" rel="noopener noreferrer" data-cta="${g.store}-top" data-store="app_store">${esc(g.topLabel || L.tryLabel)}</a></p>`; };
// Test conditions stay on the page, folded, so the body reads as a guide and not as a test report.
// A section that credits a CC BY source stays open, so the credit is always visible.
// Page strings by language. English guides exist only where a guide sets `en` (they have no guide index, so they link to the home page only).
const LANG = {
  ja: {
    lang: 'ja', locale: 'ja_JP', skip: '本文へ移動', navLabel: 'メイン', crumbLabel: 'パンくずリスト', tocLabel: '目次', home: '/', metaLabel: '検証日', guidesName: '活用ガイド', storeLabel: 'App Store', appStore: facts.appStore.ja, inlineAria: 'アプリで試す', tryLabel: '無料で試す（App Store）',
    nav: [['/guides/', '活用ガイド', 'opt'], ['/pricing/', '料金'], ['/faq/', 'よくある質問']],
    footer: [['/', 'ホーム'], ['/facts/', 'Texterの基本情報'], ['/guides/', '活用ガイド'], ['/pricing/', '料金と利用条件'], ['/faq/', 'よくある質問'], ['/terms-of-service/', '利用規約'], ['/privacy-policy/', 'プライバシーポリシー'], ['/legal-notice/', '特定商取引法に基づく表記']],
  },
  en: {
    lang: 'en', locale: 'en_US', skip: 'Skip to content', navLabel: 'Main', crumbLabel: 'Breadcrumb', tocLabel: 'Contents', home: '/en/', metaLabel: 'Last verified', guidesName: '', storeLabel: 'App Store', appStore: facts.appStore.en, inlineAria: 'Try the app', tryLabel: 'Try for free (App Store)',
    nav: [['/en/#pricing', 'Pricing'], ['/en/faq/', 'FAQ']],
    footer: [['/en/', 'Home'], ['/en/#pricing', 'Pricing'], ['/en/faq/', 'FAQ'], ['/en/terms-of-service/', 'Terms of Service'], ['/en/privacy-policy/', 'Privacy Policy']],
  },
};
const sectionBody = (s, player) => {
  const html = s.html.replace('__VIDEO__', player);
  return s.id === 'method' && !html.includes('CC BY') ? `<details class="raw"><summary>開いて読む</summary>${html}</details>` : html;
};
const appStoreLink = (g, pos, L = LANG.ja) => {
  const id = `${g.store}-${pos}`;
  if (id.length > 40) throw new Error(`campaign token too long: ${id}`);
  return `<a class="btn btn-solid" href="${L.appStore}?pt=${APP_STORE_PT}&amp;ct=${id}&amp;mt=8" target="_blank" rel="noopener noreferrer" data-cta="${id}" data-store="app_store">${esc(g.ctaLabel)}${L.lang === 'ja' ? '（App Store）' : ' (App Store)'}</a>`;
};
const inlineCta = (g, pos, L = LANG.ja) => `<aside class="cta inline" aria-label="${L.inlineAria}">${pos === 'after-result' ? `<p>${g.conditions || CONDITIONS}</p>` : ''}<div class="row">${appStoreLink(g, pos, L)}</div></aside>`;
const TRACK = `<script>
(function(){
  var send=function(name,el){if(window.gtag)gtag('event',name,{location:el.dataset.cta,store:el.dataset.store});};
  var links=document.querySelectorAll('a[data-cta]');
  links.forEach(function(a){
    a.addEventListener('click',function(){send(a.dataset.store==='google_play'?'google_play_click':'app_store_click',a);});
    if(!('IntersectionObserver' in window))return;
    var seen=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){send('guide_cta_view',a);seen.disconnect();}});},{threshold:.5});
    seen.observe(a);
  });
})();
</script>`;
// Pages with their own share image (scripts/ogp/render.js draws them). Every other page uses img/ogp.png.
const OG_IMAGES = {
  'ai-minutes': '/img/ogp-ai-minutes.png',
  'iphone-offline-transcription-test': '/img/ogp-offline-test.png',
  'iphone-voice-memos-vs-texter-accuracy': '/img/ogp-voice-memos-test.png',
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonForScript = (obj) => JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');

const CSS = `
:root{--accent:#6482FA;--deep:#5460D6;--navy:#17255A;--text:#444444;--sub:#5F6170;--line:rgba(23,37,90,.12);--card:#FFFFFF;--grad-a:#EDF4FF;--grad-b:#D6E4FC;
  --f-jp:-apple-system,BlinkMacSystemFont,"SF Pro JP","Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif;--f-mono:ui-monospace,Menlo,monospace;color-scheme:light}
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-padding-top:80px}
body{margin:0;color:var(--text);font-family:var(--f-jp);font-size:16px;line-height:1.85;-webkit-font-smoothing:antialiased;background:linear-gradient(180deg,var(--grad-a) 0%,var(--grad-b) 100%) fixed,var(--grad-b)}
a{color:var(--deep)}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:4px}
.skip{position:fixed;left:12px;top:-60px;z-index:100;background:var(--navy);color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none;font-weight:600}
.skip:focus{top:12px}
.wrap{max-width:760px;margin-inline:auto;padding-inline:20px}
.nav{position:sticky;top:0;z-index:10;background:rgba(255,255,255,.85);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border-bottom:1px solid var(--line)}
.nav .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;height:60px}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:700;font-size:18px;color:var(--navy)}
.brand img{width:28px;height:28px;border-radius:7px}
.nav ul{display:flex;gap:4px;margin:0;padding:0;list-style:none}
.nav ul a{display:block;padding:8px 10px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:500;color:var(--text);white-space:nowrap}
.crumbs{margin:28px 0 0;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:6px;font-size:13px;color:var(--sub)}
.crumbs li+li::before{content:"/";margin-right:6px}
.crumbs a{color:var(--sub)}
h1{margin:12px 0 0;color:var(--navy);font-size:clamp(2rem,5vw,2.6rem);line-height:1.25;font-weight:900}
.lead{margin:16px 0 0}
.try{margin:16px 0 0}
.try a{display:inline-flex;align-items:center;min-height:44px;padding:8px 18px;border-radius:999px;background:var(--navy);color:#fff;text-decoration:none;font-weight:600;font-size:15px}
.meta{margin:10px 0 0;font-size:13px;color:var(--sub)}
.toc{margin:28px 0 0;padding:18px 20px;background:rgba(255,255,255,.7);border:1px solid var(--line);border-radius:14px}
.toc h2{margin:0;font-size:13px;color:var(--sub);font-weight:600}
.toc ul{margin:8px 0 0;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:6px 18px}
.toc a{font-size:15px;font-weight:500}
.sec{margin-top:48px}
.sec>h2{margin:0;padding-top:12px;border-top:1.5px solid var(--navy);color:var(--navy);font-size:clamp(1.3rem,3vw,1.6rem);line-height:1.4}
.sec h3{margin:24px 0 0;color:var(--navy);font-size:17px;line-height:1.6}
.sec p,.sec ul,.sec ol{margin:12px 0 0}
.sec ul,.sec ol{padding-left:1.3em}
.compare{width:100%;margin-top:16px;border-collapse:collapse;background:var(--card);border-radius:12px;overflow:hidden;font-size:15px}
.compare th,.compare td{padding:12px 14px;border:1px solid var(--line);text-align:left;vertical-align:top;line-height:1.65}
.compare thead th{background:#F2F5FD;color:var(--navy)}
.compare caption{padding:8px 0;text-align:left;font-size:14px;color:var(--sub)}
.scroll{overflow-x:auto;margin-top:12px}
.scroll .compare{margin-top:0}
.plans{min-width:680px}
.plans tbody th{min-width:128px}
.plans th:first-child{position:sticky;left:0;background:#fff;z-index:1}
.plans thead th:first-child{background:#F2F5FD}
.sec article{margin-top:18px;padding:18px 20px;background:var(--card);border:1px solid var(--line);border-radius:14px}
.sec article h3{margin:0}
.doc{margin-top:12px;padding:18px 20px;background:var(--card);border:1px solid var(--line);border-radius:14px}
.doc p:first-child{margin-top:0}
.steps{list-style:none;padding:0!important;counter-reset:s}
.steps>li{counter-increment:s;margin-top:32px;padding:20px;background:var(--card);border:1px solid var(--line);border-radius:14px}
.steps>li>h3{margin:0}
.steps>li>h3::before{content:counter(s) ". "}
.shot{display:inline-block;width:min(46%,260px);margin:16px 10px 0 0;vertical-align:top}
.shot img{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:14px}
.shot figcaption{margin-top:6px;font-size:13px;line-height:1.5;color:var(--sub)}
.ask{margin:12px 0 0;padding:14px 16px;background:#fff;border-left:4px solid var(--accent);border-radius:8px;color:var(--navy);font-weight:600}
.url{margin:16px 0 0;padding:14px 16px;background:#fff;border:2px solid var(--accent);border-radius:12px;font:600 17px/1.6 var(--f-mono);overflow-wrap:anywhere;color:var(--navy)}
.shot.land{display:block;width:100%;max-width:680px;margin-right:0}
.demo{margin:16px 0 0;max-width:300px}
.demo.land{max-width:none}
.demo figcaption{margin-top:6px;font-size:13px;line-height:1.5;color:var(--sub)}
.demo video{display:block;width:100%;height:auto;border-radius:14px;border:1px solid var(--line);background:#fff}
.sample{display:block;width:100%;height:auto;margin-top:16px;border-radius:14px;background:#000}
.note{font-size:14px}
.raw{margin-top:14px}
.raw summary{cursor:pointer;font-weight:600;color:var(--navy)}
.code{margin:12px 0 0;padding:16px;overflow-x:auto;background:var(--navy);color:#fff;border-radius:12px;font:14px/1.7 var(--f-mono);white-space:pre-wrap;overflow-wrap:anywhere}
.facts{display:grid;grid-template-columns:8em 1fr;gap:8px 12px;margin:16px 0 0;font-size:15px}
.facts dt{font-weight:600;color:var(--navy)}
.facts dd{margin:0}
.cards{display:grid;gap:14px;margin:28px 0 0}
.card{display:block;padding:20px 22px;background:var(--card);border:1px solid var(--line);border-radius:14px;text-decoration:none;color:var(--text)}
.card strong{display:block;color:var(--navy);font-size:18px}
.card span{display:block;margin-top:6px;font-size:15px}
.cta{margin:56px 0 0;padding:28px 22px;background:var(--navy);color:#fff;border-radius:18px}
.cta h2{margin:0;font-size:22px;line-height:1.4}
.cta p{margin:8px 0 0;color:rgba(255,255,255,.85);font-size:15px}
.cta p a{color:#fff}
.cta .row{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.cta.inline{margin:32px 0 0;padding:20px 22px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 20px;text-align:center;line-height:1.4;border-radius:999px;text-decoration:none;font-weight:600;font-size:15px}
.btn-solid{background:#fff;color:var(--navy)}
.btn-line{color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.5)}
footer{margin-top:64px;padding:28px 0 40px;border-top:1px solid var(--line);font-size:13px;color:var(--sub)}
footer ul{margin:0;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:6px 16px}
footer a{color:var(--sub)}
footer p{margin:12px 0 0}
@media (max-width:400px){.nav ul .opt{display:none}}
@media (max-width:560px){.nav ul a{padding:8px 5px;font-size:13px}.shot{width:calc(50% - 8px);margin-right:6px}.shot.wide{width:100%;max-width:320px;margin-right:0}.steps>li{padding:16px}.facts{grid-template-columns:1fr}.facts dd{margin-bottom:8px}.compare{font-size:14px}.compare th,.compare td{padding:10px}}
`;

const shell = ({ title, description, url, ld, body, ogType, L = LANG.ja, robots = 'index, follow', alternates = '', scripts = '', styles = '', ogImage = '/img/ogp.png', banner = '' }) => `<!DOCTYPE html>
<html lang="${L.lang}">
<head>
<meta charset="utf-8">
<!-- Google Analytics 4 -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-HDB32BHHL8"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-HDB32BHHL8', { 'cookie_flags': 'SameSite=None;Secure' });
</script>
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${robots}">
<link rel="canonical" href="${url}">${alternates}
<meta property="og:type" content="${ogType}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:site_name" content="Texter">
<meta property="og:locale" content="${L.locale}">
<meta property="og:image" content="${SITE}${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}${ogImage}">
<meta name="apple-itunes-app" content="app-id=${facts.appStoreId}${banner ? `, affiliate-data=pt=${APP_STORE_PT}&amp;ct=${banner}` : ''}">
<link rel="icon" href="/assets/favicon/favicon.ico?v=2" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon/favicon-32x32.png?v=2">
<link rel="apple-touch-icon" href="/assets/favicon/apple-touch-icon.png?v=2">
<meta name="theme-color" content="#EDF4FF">
<script type="application/ld+json">
${jsonForScript(ld)}
</script>
<style>${CSS}</style>
${styles}</head>
<body>
<a class="skip" href="#main">${L.skip}</a>
<header class="nav"><div class="wrap">
  <a class="brand" href="${L.home}"><img src="/img/appicon.png" alt="" width="28" height="28">Texter</a>
  <nav aria-label="${L.navLabel}"><ul>${L.nav.map(([h, n, c]) => `<li${c ? ` class="${c}"` : ''}><a href="${h}">${n}</a></li>`).join('')}</ul></nav>
</div></header>
<main id="main" class="wrap">
${body}
</main>
<footer><div class="wrap">
  <ul>${L.footer.map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul>
  <p>© 2026 Texter app - Kyoto, Japan.</p>
</div></footer>
${scripts}${TRACK}
</body>
</html>
`;

const crumbs = (items, L = LANG.ja) => `<nav aria-label="${L.crumbLabel}"><ol class="crumbs">${items.map((c) => (c.href ? `<li><a href="${c.href}">${esc(c.name)}</a></li>` : `<li aria-current="page">${esc(c.name)}</li>`)).join('')}</ol></nav>`;
const crumbLd = (url, items) => ({
  '@type': 'BreadcrumbList',
  '@id': `${url}#breadcrumb`,
  itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.href ? `${SITE}${c.href}` : url })),
});

// A QR code beside the first button, for readers on a computer. Phones and tablets already have the button, so it stays hidden there.
const QR_STYLE = `<style>
.qr{display:none}
@media (min-width:1024px) and (hover:hover) and (pointer:fine){.qr{display:flex;align-items:center;gap:14px;margin:16px 0 0}.qr img{display:block;width:135px;height:135px}.qr figcaption{font-size:14px;color:var(--sub)}}
</style>
`;
const topQr = (g) => `\n<figure class="qr"><img src="${g.topQr.src}" alt="${esc(g.topQr.alt)}" width="135" height="135" loading="lazy" decoding="async"><figcaption>${esc(g.topQr.text)}</figcaption></figure>`;

function renderGuide(g0, lang = 'ja') {
  const L = LANG[lang];
  const g = lang === 'en' ? { ...g0, ...g0.en } : g0;
  const verified = g.verified || VERIFIED;
  // Research pages live under /research/ (Japanese only) and have no index yet, so their breadcrumb goes from the home page straight to the page.
  const base = g0.base || 'guides';
  const url = lang === 'en' ? `${SITE}/en/guides/${g.slug}/` : `${SITE}/${base}/${g.slug}/`;
  // An English guide has no guide index, so its breadcrumb goes from the English home straight to the page.
  const items = lang === 'en' ? [{ name: 'Texter', href: '/en/' }, { name: g.crumb }] : base === 'research' ? [{ name: 'Texter', href: '/' }, { name: g.crumb }] : [{ name: 'Texter', href: '/' }, { name: '活用ガイド', href: '/guides/' }, { name: g.crumb }];
  const pair = g0.en ? [['ja', `${SITE}/guides/${g.slug}/`], ['en', `${SITE}/en/guides/${g.slug}/`], ['x-default', `${SITE}/guides/${g.slug}/`]] : [];
  const alternates = pair.map(([l, h]) => `\n<link rel="alternate" hreflang="${l}" href="${h}">`).join('');
  const v = g.video;
  const player = !v ? '' : `<video controls muted playsinline preload="none" poster="${v.poster}" width="${v.w}" height="${v.h}" aria-label="${esc(v.name)}"><source src="${v.src}" type="video/mp4"></video>`;
  const ids = g.sections.map((s) => s.id);
  if (new Set(ids).size !== ids.length) throw new Error(`duplicate section id in ${g.slug}`);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: g.h1,
        description: g.description,
        url,
        inLanguage: L.lang,
        datePublished: g.published || VERIFIED,
        dateModified: g.modified || verified,
        image: `${SITE}${v ? v.poster : OG_IMAGES[g.slug] || g.image}`,
        isPartOf: { '@id': SITE_ID },
        about: { '@id': `${SITE}/#app` },
        publisher: { '@id': ORG_ID },
        ...(v ? { video: { '@id': `${url}#video` } } : {}),
      },
      ...(g.dataset ? [{
        '@type': 'Dataset',
        '@id': `${url}#dataset`,
        name: g.dataset.name,
        description: g.dataset.description,
        url,
        inLanguage: L.lang,
        temporalCoverage: g.dataset.measured,
        creator: { '@id': ORG_ID },
        isPartOf: { '@id': SITE_ID },
        distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE}${g.dataset.csv}` }],
      }] : []),
      ...(v ? [{
        '@type': 'VideoObject',
        '@id': `${url}#video`,
        name: v.name,
        description: v.description,
        thumbnailUrl: [`${SITE}${v.poster}`],
        contentUrl: `${SITE}${v.src}`,
        uploadDate: `${verified}T09:00:00+09:00`,
        duration: v.duration,
        inLanguage: 'ja',
      }] : []),
      crumbLd(url, items),
    ],
  };
  const sections = g.sections.map((s) => `<section class="sec" id="${s.id}" aria-labelledby="${s.id}-h"><h2 id="${s.id}-h">${esc(s.title)}</h2>${sectionBody(s, player)}</section>${s.cta ? inlineCta(g, s.cta, L) : ''}`).join('\n');
  const body = `${crumbs(items, L)}
<h1>${esc(g.h1)}</h1>
<p class="lead">${g.lead}</p>${g.topProof ? `\n<p>${g.topProof}</p>` : ''}
${topLink(g, L)}${g.topNote ? `\n<p class="note">${esc(g.topNote)}</p>` : ''}${g.topQr ? topQr(g) : ''}
<p class="meta">${esc(g.metaLabel || L.metaLabel)} <time datetime="${g.metaDate || verified}">${g.metaDate || verified}</time></p>
<nav class="toc" aria-labelledby="toc-h"><h2 id="toc-h">${L.tocLabel}</h2><ul>${g.sections.map((s) => `<li><a href="#${s.id}">${esc(s.title)}</a></li>`).join('')}</ul></nav>
${sections}${g.slug === 'iphone-search-past-recordings' ? '\n<aside class="toc" aria-label="取材での活用"><h2>取材音声を、次の原稿に生かす</h2><p>取材の文字起こしから過去の発言の確認まで。<a href="/interview/">取材向けの使い方・操作デモ・料金</a>をご覧ください。</p></aside>' : ''}${['video-subtitles', 'iphone-subtitled-video'].includes(g.slug) ? '\n<aside class="toc" aria-label="動画づくりでの活用"><h2>動画に字幕を付けたい方へ</h2><p>SRTと字幕付き動画の使い分け、実際の出力、料金の選び方は、<a href="/subtitle/">動画の字幕づくりのページ</a>にまとめています。</p></aside>' : ''}${appLink(g, L)}
<section class="cta" aria-labelledby="cta-h"><h2 id="cta-h">${esc(g.ctaTitle)}</h2><p>${esc(g.ctaBody)}${g.conditions || CONDITIONS}</p><div class="row">${appStoreLink(g, 'end', L)}${g.iosOnly ? '' : `<a class="btn btn-line" href="${facts.googlePlay}" target="_blank" rel="noopener noreferrer" data-cta="${g.store}-end" data-store="google_play">Google Playで見る</a>`}</div></section>`;
  return shell({ title: g.title, description: g.description, url, ld, body, ogType: 'article', L, alternates, styles: g.topQr ? QR_STYLE : '', ogImage: OG_IMAGES[g.slug] });
}

function renderIndex() {
  const url = `${SITE}/guides/`;
  const items = [{ name: 'Texter', href: '/' }, { name: index.crumb }];
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#page`,
        name: index.title,
        description: index.description,
        url,
        inLanguage: 'ja',
        isPartOf: { '@id': SITE_ID },
        publisher: { '@id': ORG_ID },
        hasPart: [...guides, ...research].map((g) => ({ '@id': `${SITE}/${g.base || 'guides'}/${g.slug}/#article` })),
      },
      crumbLd(url, items),
    ],
  };
  const body = `${crumbs(items)}
<h1>${esc(index.h1)}</h1>
<p class="lead">${esc(index.lead)}</p>
<aside class="toc" aria-label="使い方から選ぶ"><h2>アプリを選んでいる方へ</h2><ul>${apps.map((a) => `<li><a href="/${a.slug}/">${esc(a.crumb)}</a></li>`).join('')}</ul></aside>
<aside class="toc" aria-label="取材での活用"><h2>取材・インタビューに使いたい方へ</h2><p><a href="/interview/">文字起こしから引用確認までの使い方</a>を、取材版の操作デモと料金の選び方で紹介しています。</p></aside>
<aside class="toc" aria-label="動画づくりでの活用"><h2>動画に字幕を付けたい方へ</h2><p><a href="/subtitle/">SRTと字幕付き動画の作り方</a>を、実際の出力と料金の選び方で紹介しています。</p></aside>
${groups.map((gr) => `<section class="sec" aria-labelledby="${gr.id}-h"><h2 id="${gr.id}-h">${esc(gr.title)}</h2><div class="cards">${[...guides, ...research].filter((g) => g.group === gr.id).map((g) => `<a class="card" href="/${g.base || 'guides'}/${g.slug}/"><strong>${esc(g.h1)}</strong><span>${esc(g.card)}</span></a>`).join('')}${index.extraCards.filter((c) => c.group === gr.id).map((c) => `<a class="card" href="${c.href}"><strong>${esc(c.title)}</strong><span>${esc(c.card)}</span></a>`).join('')}</div></section>`).join('\n')}
<section class="cta" aria-labelledby="cta-h"><h2 id="cta-h">手元の録音を1本、文字にしてみる</h2><p>${CONDITIONS}</p><div class="row"><a class="btn btn-solid" href="${facts.appStore.ja}?pt=${APP_STORE_PT}&amp;ct=guides-index-end&amp;mt=8" target="_blank" rel="noopener noreferrer" data-cta="guides-index-end" data-store="app_store">App Storeで見る</a><a class="btn btn-line" href="${facts.googlePlay}" target="_blank" rel="noopener noreferrer" data-cta="guides-index-end" data-store="google_play">Google Playで見る</a></div></section>`;
  return shell({ title: index.title, description: index.description, url, ld, body, ogType: 'website' });
}

const pricingStore = (pos, label, cls) => `<a${cls ? ` class="${cls}"` : ''} href="${facts.appStore.ja}?pt=${APP_STORE_PT}&amp;ct=pricing-${pos}&amp;mt=8" target="_blank" rel="noopener noreferrer" data-cta="pricing-${pos}" data-store="app_store">${label}</a>`;
const PRICING_INTERVIEW = '<aside class="toc" aria-label="取材での活用"><h2>取材に使うなら</h2><p>手元の音声を1本文字にする方法と、話者識別や内容の整理まで使う場合の選び方は、<a href="/interview/#pricing">取材向けの料金案内</a>でも確認できます。</p></aside>';

function renderPricing() {
  const url = `${SITE}/pricing/`;
  const p = pricing.page;
  const items = [{ name: 'Texter', href: '/' }, { name: p.crumb }];
  const plain = (html) => html.replace(/href="\//g, `href="${SITE}/`);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        url,
        name: p.title,
        description: p.description,
        inLanguage: 'ja',
        dateModified: p.modified,
        isPartOf: { '@id': SITE_ID },
        about: { '@id': `${SITE}/#app` },
        publisher: { '@id': ORG_ID },
        mainEntity: pricing.questions.map((q) => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: plain(q.a) } })),
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE}/#app`,
        name: 'Texter',
        operatingSystem: facts.operatingSystem,
        offers: pricing.offers.map((o) => ({
          '@type': 'Offer',
          name: `${o.name}（iPhone版）`,
          price: o.price,
          priceCurrency: 'JPY',
          eligibleRegion: 'JP',
          url,
          ...(o.period ? { priceSpecification: { '@type': 'UnitPriceSpecification', price: o.price, priceCurrency: 'JPY', billingDuration: o.period } } : {}),
        })),
      },
      crumbLd(url, items),
    ],
  };
  const sections = pricing.sections.map((s) => `<section class="sec" id="${s.id}" aria-labelledby="${s.id}-h"><h2 id="${s.id}-h">${esc(s.title)}</h2>${s.html.replace('__PLANS_CTA__', () => `<aside class="cta inline" aria-label="アプリで試す"><p>ダウンロードは無料です。手元の録音を、無料枠の範囲で試せます。</p><div class="row">${pricingStore('after-plans', 'iPhoneで無料から始める', 'btn btn-solid')}</div></aside>`)}</section>${s.after === 'interview' ? `\n${PRICING_INTERVIEW}` : ''}`).join('\n');
  const qa = pricing.questions.map((q) => `<article id="${q.id}"><h3>${esc(q.q)}</h3>${q.a}</article>`).join('\n');
  const toc = [{ id: 'answers', title: 'よくある疑問' }, ...pricing.sections].map((s) => `<li><a href="#${s.id}">${esc(s.title)}</a></li>`).join('');
  const body = `${crumbs(items)}
<h1>${esc(p.h1)}</h1>
<p class="lead">${esc(p.lead)}</p>
<p class="try">${pricingStore('top', '無料で試す（App Store）')}</p>
<p class="meta">確認日 <time datetime="${pricing.CHECKED}">${pricing.CHECKED}</time>（Texter運営）</p>
<nav class="toc" aria-labelledby="toc-h"><h2 id="toc-h">目次</h2><ul>${toc}</ul></nav>
<section class="sec" id="answers" aria-labelledby="answers-h"><h2 id="answers-h">よくある疑問</h2>${qa}</section>
${sections}
<section class="cta" aria-labelledby="cta-h"><h2 id="cta-h">Texterを試す</h2><p>Texterは無料で始められます。</p><div class="row"><a class="btn btn-solid" href="${facts.appStore.ja}?pt=${APP_STORE_PT}&amp;ct=pricing-end&amp;mt=8" target="_blank" rel="noopener noreferrer" data-cta="pricing-end" data-store="app_store">App Storeで見る</a><a class="btn btn-line" href="${facts.googlePlay}" target="_blank" rel="noopener noreferrer" data-cta="pricing-end" data-store="google_play">Google Playで見る</a></div></section>`;
  return shell({ title: p.title, description: p.description, url, ld, body, ogType: 'website',
    scripts: '<script src="/assets/site-journey.js"></script>\n' });
}

// Use-case pages for readers who are choosing an app, and /facts/. The visible Q&A and the FAQPage JSON-LD come from the same entries.
const APP_STYLE = `<style>
.points{margin:20px 0 0;padding:16px 20px;background:var(--card);border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:14px}
.points h2{margin:0;font-size:15px;color:var(--navy)}
.points ul{margin:6px 0 0;padding-left:1.3em}
.scroll .compare th[scope=row]{min-width:7.2em}
.scroll .compare td{min-width:6.4em}
.scroll .compare.tight th,.scroll .compare.tight td{min-width:0;padding:9px 7px}
.voice{margin:14px 0 0;padding:14px 18px;background:var(--card);border:1px solid var(--line);border-radius:14px}
.voice p{margin:0}
.voice cite{display:block;margin-top:6px;font-size:13px;font-style:normal;color:var(--sub)}
</style>
`;
const appUrl = (a) => `${SITE}/${a.slug}/`;
const appStoreHref = (ct) => { if (ct.length > 40) throw new Error(`campaign token too long: ${ct}`); return `${facts.appStore.ja}?pt=${APP_STORE_PT}&amp;ct=${ct}&amp;mt=8`; };
const softwareNode = (url) => ({
  '@type': 'SoftwareApplication',
  '@id': `${SITE}/#app`,
  name: 'Texter',
  description: facts.ja.description,
  url: `${SITE}/`,
  applicationCategory: 'BusinessApplication',
  applicationSubCategory: facts.ja.category,
  operatingSystem: facts.operatingSystem,
  installUrl: facts.appStore.ja,
  offers: pricing.offers.map((o) => ({
    '@type': 'Offer', name: `${o.name}（iPhone版）`, price: o.price, priceCurrency: 'JPY', eligibleRegion: 'JP', url,
    ...(o.period ? { priceSpecification: { '@type': 'UnitPriceSpecification', price: o.price, priceCurrency: 'JPY', billingDuration: o.period } } : {}),
  })),
});

function renderApp(a) {
  const url = appUrl(a);
  const items = [{ name: 'Texter', href: '/' }, { name: a.crumb }];
  const ids = [...a.sections.map((s) => s.id), ...a.faq.map(([id]) => id), 'faq', 'others', 'points-h', 'toc-h', 'cta-h', 'main'];
  const dup = ids.find((id, i) => ids.indexOf(id) !== i);
  if (dup) throw new Error(`duplicate id in ${a.slug}: ${dup}`);
  const plain = (html) => html.replace(/href="\//g, `href="${SITE}/`);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': a.faq.length ? ['WebPage', 'FAQPage'] : 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: a.title,
        description: a.description,
        inLanguage: 'ja',
        datePublished: APPS_PUBLISHED,
        dateModified: APPS_CHECKED,
        isPartOf: { '@id': SITE_ID },
        about: { '@id': `${SITE}/#app` },
        publisher: { '@id': ORG_ID },
        ...(a.faq.length ? { mainEntity: a.faq.map(([, q, html]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plain(html) } })) } : {}),
      },
      // Prices go into the structured data only where the page shows all of them. The other pages point to the app node of the home page.
      ...(a.software ? [softwareNode(url)] : []),
      crumbLd(url, items),
    ],
  };
  const g = { store: a.store, ctaLabel: a.ctaLabel || 'iPhoneで無料から始める' };
  const sections = a.sections.map((s) => `<section class="sec" id="${s.id}" aria-labelledby="${s.id}-h"><h2 id="${s.id}-h">${esc(s.title)}</h2>${s.html.replace('__STORE_LINK__', () => appStoreHref(`${a.store}-links`))}</section>${s.cta ? inlineCta(g, s.cta) : ''}`).join('\n');
  const qa = a.faq.length ? `\n<section class="sec" id="faq" aria-labelledby="faq-h"><h2 id="faq-h">よくある質問</h2>${a.faq.map(([id, q, html]) => `<article id="${id}"><h3>${esc(q)}</h3>${html}</article>`).join('\n')}</section>` : '';
  const others = [...apps.filter((b) => b.slug !== a.slug).map((b) => ({ href: `/${b.slug}/`, label: b.crumb })), ...handWritten];
  const toc = [...a.sections, ...(a.faq.length ? [{ id: 'faq', title: 'よくある質問' }] : [])];
  const body = `${crumbs(items)}
<h1>${esc(a.h1)}</h1>
<p class="lead">${esc(a.lead)}</p>
<p class="try"><a href="${appStoreHref(`${a.store}-top`)}" target="_blank" rel="noopener noreferrer" data-cta="${a.store}-top" data-store="app_store">無料で試す（App Store）</a></p>
<p class="meta">確認日 <time datetime="${APPS_CHECKED}">${APPS_CHECKED}</time>（Texter運営）</p>
<section class="points" aria-labelledby="points-h"><h2 id="points-h">要点</h2><ul>${a.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></section>${a.hero ? `\n<div class="hero-shots">${a.hero}</div>` : ''}
<nav class="toc" aria-labelledby="toc-h"><h2 id="toc-h">目次</h2><ul>${toc.map((s) => `<li><a href="#${s.id}">${esc(s.title)}</a></li>`).join('')}</ul></nav>
${sections}${qa}
<section class="sec" id="others" aria-labelledby="others-h"><h2 id="others-h">ほかの使い方から探す</h2><ul>${others.map((o) => `<li><a href="${o.href}">${esc(o.label)}</a></li>`).join('')}</ul></section>
<section class="cta" aria-labelledby="cta-h"><h2 id="cta-h">${esc(a.ctaTitle)}</h2><p>${a.conditions || CONDITIONS}</p><div class="row">${appStoreLink(g, 'end')}${a.android ? `<a class="btn btn-line" href="${facts.googlePlay}" target="_blank" rel="noopener noreferrer" data-cta="${a.store}-end" data-store="google_play">Google Playで見る</a>` : ''}</div></section>`;
  return shell({ title: a.title, description: a.description, url, ld, body, ogType: 'website', styles: APP_STYLE, banner: `${a.store}-banner` });
}

function generate() {
  for (const [slug, app] of Object.entries(APP_FOR)) if (![...guides, ...research].some((g) => g.slug === slug) || !apps.some((a) => a.slug === app)) throw new Error(`use-case link needs an existing guide and page: ${slug} -> ${app}`);
  for (const [slug, image] of Object.entries(OG_IMAGES)) if (![...guides, ...research].some((g) => g.slug === slug) || !require('fs').existsSync(require('path').join(__dirname, '..', '..', image))) throw new Error(`share image needs an existing guide and file: ${slug}`);
  const out = { 'guides/index.html': renderIndex(), 'pricing/index.html': renderPricing() };
  for (const g of guides) {
    out[`guides/${g.slug}/index.html`] = renderGuide(g);
    if (g.en) out[`en/guides/${g.slug}/index.html`] = renderGuide(g, 'en');
  }
  for (const r of research) {
    out[`research/${r.slug}/index.html`] = renderGuide(r);
    if (r.csv) out[`research/${r.slug}/results.csv`] = r.csv;
  }
  for (const a of apps) out[`${a.slug}/index.html`] = renderApp(a);
  return out;
}

module.exports = { generate, guides, research, apps };

// Render OGP PNGs (1200x630) from the templates with puppeteer + system Chrome (pipe mode; the CLI --screenshot path hangs on this Mac).
// Usage: node scripts/ogp/render.js  → img/ogp.png, img/ogp-en.png and the guide images below
//        node scripts/ogp/render.js guides  → the guide images only
const puppeteer = require('puppeteer');
const path = require('path');
const here = __dirname;
const PAGES = [['ogp-ja.html', 'ogp.png'], ['ogp-en.html', 'ogp-en.png']];
// One image per guide, drawn from ogp-guide.html. scripts/guides/build.js (OG_IMAGES) decides which page uses which file.
const GUIDES = [
  ['ogp-guide.html', 'ogp-ai-minutes.png', { kind: '活用ガイド', h1: 'iPhoneのボイスメモから\n議事録を作る方法', sub: '取り込み方、人が直す3か所、仕上げた完成例' }],
  ['ogp-guide.html', 'ogp-offline-test.png', { kind: '実測', h1: '機内モードのiPhoneで\n文字起こしはできるか', sub: '30分と90分の録音を11回取り込んだ結果と、全回の値' }],
  ['ogp-guide.html', 'ogp-voice-memos-test.png', { kind: '実測', h1: 'ボイスメモとTexterの\n文字起こしを比べた結果', sub: '同じ録音5分×3本。誤りの数、抜けた箇所、誤りの例' }],
];
(async () => {
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, pipe: true,
    args: ['--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--user-data-dir=/tmp/pptr-prof-ogp-' + process.pid] });
  for (const [tpl, out, words] of process.argv[2] === 'guides' ? GUIDES : [...PAGES, ...GUIDES]) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
    await page.goto('file://' + path.join(here, tpl), { waitUntil: 'networkidle0' });
    if (words) await page.evaluate((w) => { for (const [k, v] of Object.entries(w)) document.querySelector(k === 'h1' ? 'h1' : `.${k}`).textContent = v; }, words);
    await page.evaluate(() => document.fonts.ready);
    await new Promise(r => setTimeout(r, 500));
    const dest = path.join(here, '..', '..', 'img', out);
    await page.screenshot({ path: dest, clip: { x: 0, y: 0, width: 1200, height: 630 } });
    console.log('rendered img/' + out);
    await page.close();
  }
  await browser.close();
})();

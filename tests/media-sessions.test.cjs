const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const puppeteer = require('puppeteer');

const origin = 'http://127.0.0.1:8100';
const root = path.resolve(__dirname, '..');
const types = {'.html': 'text/html', '.js': 'application/javascript', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4'};

async function loadHomepage(page) {
  // Serve the checked-out files through interception. This test cannot send analytics requests.
  await page.setRequestInterception(true);
  page.on('request', request => {
    const url = new URL(request.url());
    const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
    const contentType = types[path.extname(file)];
    if (url.origin !== origin || !file.startsWith(root + path.sep) || !contentType || !fs.existsSync(file)) {
      return request.abort();
    }

    const body = fs.readFileSync(file);
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers().range || '');
    if (!range) return request.respond({status: 200, contentType, body});
    const start = Number(range[1]);
    const end = Math.min(range[2] ? Number(range[2]) : body.length - 1, body.length - 1);
    return request.respond({
      status: 206,
      contentType,
      headers: {'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${body.length}`},
      body: body.subarray(start, end + 1)
    });
  });
  await page.evaluateOnNewDocument(() => {
    window.testSession = 'first';
    window.mediaEvents = [];
    window.dataLayer = [];
    window.dataLayer.push = args => {
      if (args[0] === 'get' && args[2] === 'session_id') args[3](window.testSession);
      if (args[0] === 'event') window.mediaEvents.push([window.testSession, args[1], args[2]]);
    };
  });
  await page.goto(origin, {waitUntil: 'load'});
}

test('media starts and watched ranges follow the analytics session', {timeout: 45000}, async () => {
  const browser = await puppeteer.launch({headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required']});
  try {
    const page = await browser.newPage();
    await loadHomepage(page);
    const play = selector => page.$eval(selector, async media => {
      media.playbackRate = 4;
      await media.play();
    });
    const pause = selector => page.$eval(selector, media => media.pause());
    const seek = time => page.$eval('video', (video, seconds) => { video.currentTime = seconds; }, time);
    const end = async () => {
      await page.waitForFunction(() => document.querySelector('video').ended, {timeout: 15000});
      await page.evaluate(() => new Promise(requestAnimationFrame));
    };
    const events = (name, session) => page.evaluate((eventName, id) =>
      window.mediaEvents.filter(([visit, event]) => visit === id && event === eventName).map(([, , fields]) => fields),
    name, session);

    await play('#meeting');
    await pause('#meeting');
    await play('#meeting');
    await pause('#meeting');
    assert.equal((await events('audio_play', 'first')).length, 1);

    await play('video');
    await pause('video');
    await play('video');
    await end();
    assert.equal((await events('video_start', 'first')).length, 1);
    assert.equal((await events('video_complete', 'first')).length, 1);

    await page.evaluate(() => { window.testSession = 'second'; });
    await play('#meeting');
    await pause('#meeting');
    assert.equal((await events('audio_play', 'second')).length, 1);

    await seek(await page.$eval('video', video => video.duration - 0.5));
    await play('video');
    await end();
    assert.equal((await events('video_start', 'second')).length, 1);
    assert.equal((await events('video_progress', 'second')).length, 0);
    assert.equal((await events('video_complete', 'second')).length, 0);

    await seek(0);
    await play('video');
    await end();
    assert.equal((await events('video_start', 'second')).length, 1);
    assert.deepEqual((await events('video_progress', 'second')).map(event => event.video_percent), [25, 50, 75]);
    assert.equal((await events('video_complete', 'second')).length, 1);
  } finally {
    await browser.close();
  }
});

const { chromium } = require('playwright');
const assert = require('node:assert');
const { pathToFileURL } = require('node:url');
(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 1024, height: 640 } });
    const errors = [];
    const requests = [];
    p.on('pageerror', (e) => {
      errors.push(e);
      console.log(String(e));
    });
    p.on('console', (m) => {
      if (m.type() === 'error' || /GL_INVALID|FRAMEBUFFER_INCOMPLETE/.test(m.text())) {
        errors.push(m.text().slice(0, 1200));
      }
    });
    p.on('request', (req) => requests.push(req.url()));
    await p.context().setOffline(true);
    await p.addInitScript(() => {
      window.requestAnimationFrame = (f) => (window.tick = f);
    });
    await p.goto(pathToFileURL(require('path').resolve('.trial/index.html')).href);
    await p.waitForFunction(
      () =>
        window.trip !== undefined ||
        document.querySelector('#loading')?.textContent.includes('Ошибка'),
      null,
      { polling: 100, timeout: 30000 },
    );
    await require('./choose.cjs')(p);
    if (errors.length) {
      throw Error(errors.join(' '));
    }
    const initial = await p.evaluate(() => zones());
    console.log('Initial', initial.ids.length, 'of', initial.total);
    assert.ok(initial.ids.length < initial.total);
    async function step(name) {
      await p.evaluate(() => {
        window.t ??= performance.now();
        tick((t += 100));
      });
      await p.screenshot({ path: name + '.png' });
      if (errors.length) {
        throw Error(errors.join(' '));
      }
    }
    await p.addStyleTag({ content: 'body > :not(canvas){visibility:hidden!important}' });
    await p.keyboard.press('KeyV');
    for (const [s, kind, d] of [
      [820, 'diagram', 6],
      [920, 'arrow', 6],
      [1810, 'town', 5],
      [1915, 'bus', 3],
      [2340, 'state', 13],
      [2890, 'state', 15],
      [3450, 'address', 4],
      [4010, 'post', 10],
    ]) {
      await p.evaluate((s) => visit(s), s);
      await p.evaluate(() => (document.querySelector('#cab').style.visibility = ''));
      await step('approach-' + s);
      await p.evaluate(() => (document.querySelector('#cab').style.visibility = 'hidden'));
      console.log(s, await p.evaluate(([k, d]) => inspectPlate(k, d), [kind, d]));
      await p.screenshot({ path: 'plate-' + s + '.png' });
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();

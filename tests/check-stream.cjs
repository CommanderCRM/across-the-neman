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
    await step('origin');
    for (const back of [false, true]) {
      const report = await p.evaluate((back) => trip(back), back);
      console.log('Delivered', back, report.min, report.max, report.ids.length);
      assert.ok(report.max < initial.total);
      if (!back) {
        assert.ok(initial.ids.some((x) => !report.ids.includes(x)));
      } else {
        assert.ok(initial.ids.every((x) => report.ids.includes(x)));
      }
      await step(back ? 'returned' : 'destination');
    }
    await p.keyboard.press('KeyE');
    for (const station of [
      90, 205, 265, 515, 750, 2015, 2100, 2390, 2670, 3020, 3090, 3330, 3410, 3650, 3815, 3860,
      3990,
    ]) {
      await p.evaluate((s) => visit(s), station);
      await step('surface-' + station);
    }
    await p.evaluate(() => visit(1400));
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 4; j++) {
        if (i === 2 && j === 1) {
          await p.keyboard.press('KeyV');
        }
        await step('light-' + i + '-' + j);
        if (i === 2 && j === 1) {
          await p.keyboard.press('KeyV');
        }
        await p.keyboard.press('KeyF');
      }
      await p.keyboard.press('KeyT');
    }
    await p.evaluate(() => document.querySelector('#quality').click());
    await step('light-low');
    await p.evaluate(() => document.querySelector('#quality').click());
    console.log('12 lighting combinations and low quality');
    for (const [s, k] of [
      [2380, 'KeyF'],
      [2830, 'KeyT'],
      [3200, 'KeyV'],
      [418, 'KeyV'],
    ]) {
      await p.evaluate((s) => visit(s), s);
      await p.keyboard.press(k);
      await step('view' + s);
    }
    assert.ok(requests.every((x) => !/^https?:/.test(x)));
    assert.ok(requests.some((x) => x.endsWith('_nor_gl.js')));
    const regionLoads = requests.filter((x) => x.includes('/zone_'));
    console.log('Sector reads', regionLoads.length, 'unique', new Set(regionLoads).size);
    assert.ok(regionLoads.length > new Set(regionLoads).size);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();

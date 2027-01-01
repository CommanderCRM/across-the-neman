const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1024, height: 640 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    await p.context().setOffline(true);
    await p.addInitScript(() => {
      window.requestAnimationFrame = (f) => (window.tick = f);
    });
    await p.goto(pathToFileURL(require('path').resolve('.trial/index.html')).href);
    await p.waitForFunction(() => window.visit !== undefined, null, { polling: 100 });
    await require('./choose.cjs')(p);
    await p.keyboard.press('KeyV');
    for (const station of [2670, 3866, 4032, 4104]) {
      const zones = await p.evaluate((s) => visit(s), station);
      const sample = await p.evaluate(() => {
        window.t ??= performance.now();
        tick((t += 34));
        const data = Array.from({ length: 16 }, () => measureRender());
        const mean = (k) => Math.round(data.reduce((sum, m) => sum + m[k], 0) / data.length);
        return [mean('calls'), mean('triangles'), mean('far')];
      });
      assert.ok(sample[0] > 0 && sample[1] > 0);
      console.log(station, zones.length, ...sample);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();

const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 1054, height: 545 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    await p.addInitScript(() => {
      localStorage.setItem('neman.language', 'en');
      window.requestAnimationFrame = (f) => (window.tick = f);
    });
    await p.context().setOffline(true);
    await p.goto(require('node:url').pathToFileURL('.trial/index.html').href);
    await p.waitForFunction(() => window.exitView, null, { polling: 100, timeout: 90000 });
    await require('./choose.cjs')(p);
    await p.evaluate(async () => {
      await visit(1450);
      window.t = performance.now();
      tick((window.t += 70));
    });
    const axleLayout = await p.evaluate(() => window.inspectPostal([6, 2.38, -9]));
    assert.deepEqual(axleLayout, [
      [-2.6, true],
      [-2.6, true],
      [1.65, false],
      [1.65, false],
    ]);
    await p.screenshot({ path: 'postal-' + require('../package.json').version + '.png' });
    await p.evaluate(() => window.inspectPostal([-8, 4, 10]));
    await p.screenshot({ path: 'fields-' + require('../package.json').version + '.png' });
    for (let i = 0; i < 3; i++) {
      await p.keyboard.press('KeyF');
    }
    const shot = (name) =>
      p.screenshot({ path: 'exit-' + require('../package.json').version + '-' + name + '.png' });
    for (const view of [
      [540, -614.46, -2004.82, 11.81, -0.5572],
      [428.49, -543.54, -2100.46, 10.23, -0.6356],
      [492.25, -582.04, -2049.62, 10.99, -0.6039],
    ]) {
      await p.evaluate((v) => exitView(v), view);
      await shot(Math.floor(view[0]));
      await p.evaluate(() => inspectTown());
      await shot('top' + Math.floor(view[0]));
    }
    const dimensions = await p.evaluate(() => inspectTraffic());
    await shot('car');
    console.log(dimensions);
    for (const index of [1, 3, 4, 6, 7]) {
      await p.evaluate((i) => window.inspectTraffic(i), index);
      await shot('car' + index);
    }
    assert.equal(dimensions.length, 8);
    dimensions.forEach(([w, h, l], i) => {
      if (i % 3 === 2) {
        assert.ok(h > 2);
      } else {
        const height = [1.44, 1.4, 0, 1.529, 1.522, 0, 1.38, 1.4][i];
        assert.ok(Math.abs(h - height) < 0.012 && w < 2);
        assert.ok(Math.abs(l - [4.32, 4.08, 0, 4.32, 4.58, 0, 4.58, 4.21][i]) < 0.035);
      }
    });
    console.log('Three exit views and eight traffic vehicles OK');
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();

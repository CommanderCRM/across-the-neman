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
    const warm = await p.evaluate(() => mirrorStats());
    console.log('Water prepass', warm);
    assert.ok(warm.warmCalls > 0 && warm.calls === 0 && !warm.active && warm.visibleToDriver);
    await p.keyboard.press('KeyV');
    for (const s of [1450, 2550]) {
      await p.evaluate((s) => visit(s), s);
      const result = await p.evaluate(() => {
        window.t ??= performance.now();
        tick((t += 34));
        const first = mirrorStats();
        const samples = Array.from({ length: 16 }, () => ({
          ...measureRender(),
          mirror: mirrorStats().calls,
        }));
        const mean = (key) =>
          Math.round(samples.reduce((sum, m) => sum + m[key], 0) / samples.length);
        return {
          first,
          mirror: mean('mirror'),
          calls: mean('calls'),
          triangles: mean('triangles'),
          far: samples[0].far,
          min: Math.min(...samples.map((m) => m.calls)),
          max: Math.max(...samples.map((m) => m.calls)),
        };
      });
      assert.equal(result.far, 600);
      assert.ok(result.calls > 0 && result.triangles > 0);
      assert.equal(result.first.active, s === 2550);
      if (s === 2550) {
        assert.ok(result.mirror > 0 && result.first.calls > 0);
      } else {
        assert.equal(result.mirror, 0);
      }
      console.log(s, result);
      if (s === 1450) {
        await p.screenshot({ path: 'horizon-' + require('../package.json').version + '.png' });
      }
    }
    await p.evaluate(() => visit(1959));
    await p.evaluate(() => tick((t += 34)));
    assert.ok(!(await p.evaluate(() => mirrorStats())).active);
    await p.evaluate(() => visit(1961));
    await p.evaluate(() => tick((t += 34)));
    const entry = await p.evaluate(() => mirrorStats());
    console.log('First water frame after threshold', entry);
    assert.ok(entry.active && entry.calls > 0);
    assert.ok(warm.water != null && warm.ice != null);
    assert.equal(entry.water, warm.water);
    assert.equal(entry.ice, warm.ice);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();

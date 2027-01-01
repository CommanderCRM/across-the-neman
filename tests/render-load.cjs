const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 800, height: 500 } });
    p.on('pageerror', console.error);
    p.on('console', (m) => {
      if (m.type() === 'error') {
        console.error(m.text());
      }
    });
    await p.context().setOffline(true);
    await p.addInitScript(() => (window.requestAnimationFrame = (f) => (window.tick = f)));
    await p.goto(pathToFileURL(require('path').resolve('.trial/index.html')).href);
    await p.waitForFunction(() => window.trip !== undefined, null, { polling: 100 });
    await require('./choose.cjs')(p);
    await p.evaluate(() => {
      window.t = performance.now();
      tick((t += 17));
    });
    await p.keyboard.press('KeyC');
    for (const s of [750, 1400, 2670, 3330]) {
      await p.evaluate((s) => visit(s), s);
      await p.evaluate(() => tick((t += 17)));
      const stats = await p.evaluate(() => measureRender());
      console.log(s, JSON.stringify(stats));
      await p.screenshot({ path: 'bench-' + s + '.png' });
      if (s === 1400) {
        for (const d of [-1, 1]) {
          await p.evaluate((d) => shoulderView(1400, d), d);
          await p.screenshot({ path: 'slope' + d + '.png' });
        }
      }
    }
  } finally {
    await b.close();
  }
})();

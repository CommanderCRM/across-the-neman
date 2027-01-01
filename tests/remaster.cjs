const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const out = process.argv[2] || 'views';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 960, height: 540 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    await p.context().setOffline(true);
    await p.addInitScript(() => (window.requestAnimationFrame = (f) => (window.tick = f)));
    await p.goto(require('node:url').pathToFileURL('.trial/index.html').href);
    await p.waitForFunction(() => window.dairyVisit, null, { polling: 100, timeout: 90000 });
    await require('./choose.cjs')(p);
    await p.addStyleTag({ content: 'body > :not(canvas){visibility:hidden!important}' });
    const stats = {};
    for (const [name, point, top = true] of [
      ['pagegiai', 265],
      ['exit428', 428],
      ['exit492', 492],
      ['exit540', 540],
      ['mykitai', 956],
      ['fields', 1450, false],
      ['panemune', 2000],
      ['lt', 2350, false],
      ['bridge', 2670, false],
      ['ru', 2910, false],
      ['sovetsk', 3710],
      ['city', [3866, 717, -258, 11.41, 1.58]],
      ['lumpenai', 793],
      ['vilkyskiai', 1760],
    ]) {
      stats[name] = await p.evaluate(
        async ([name, q, top]) => {
          window.t ??= performance.now();
          if (Array.isArray(q)) {
            await window.exitView(q);
          } else if (['lumpenai', 'vilkyskiai'].includes(name)) {
            await window.dairyVisit(q);
          } else {
            await window.visit(q);
          }
          window.tick((window.t += 80));
          const info = window.measureRender();
          if (top) {
            window.inspectTown();
          }
          return info;
        },
        [name, point, top],
      );
      assert.ok(stats[name].triangles > 0);
      await p.screenshot({ path: out + '/' + name + '.png' });
      assert.deepEqual(errors, []);
    }
    fs.writeFileSync(out + '/render.json', JSON.stringify(stats, null, 2));
    console.log(Object.keys(stats).length, 'offline views OK');
  } finally {
    await browser.close();
  }
})();

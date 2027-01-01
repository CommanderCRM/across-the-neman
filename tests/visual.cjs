// Run from each version's root after tools/build.cjs --test.
// Compare PNG buffers directly. Only the version string is normalized.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const [output, reference] = process.argv.slice(2);
assert.ok(output, 'Specify an output directory');
fs.mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 980, height: 610 } });
    const errors = [];
    const changes = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.context().setOffline(true);
    await page.addInitScript(() => {
      let seed = 42;
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      window.requestAnimationFrame = (callback) => (window.tick = callback);
    });
    await page.goto(pathToFileURL('.trial/index.html').href);
    await page.waitForFunction(() => window.exitView, null, { polling: 100, timeout: 90000 });
    await page.evaluate(() => (document.querySelector('header i').textContent = 'vTEST'));
    async function capture(name) {
      const file = name + '.png';
      const png = await page.screenshot({ path: path.join(output, file) });
      if (reference && !png.equals(fs.readFileSync(path.join(reference, file)))) {
        changes.push(name);
      }
      console.log(name, png.length);
    }
    await capture('dispatch');
    await require('./choose.cjs')(page);
    await page.evaluate(() => {
      window.t = performance.now() + 200;
      tick(t);
    });
    await capture('postal');
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('KeyF');
    }
    for (const s of [492, 1420, 2380, 2670, 3450, 4032]) {
      await page.evaluate(async (s) => {
        await visit(s);
        tick((t += 80));
      }, s);
      await capture('road-' + s);
    }
    await page.keyboard.press('F2');
    await require('./choose.cjs').fixed(page, 'ГАЗ-53');
    await page.evaluate(async () => {
      await dairyVisit(790);
      tick((t += 80));
    });
    await capture('milk');
    await page.evaluate(() => inspectRear());
    await capture('tank');
    assert.deepEqual(errors, []);
    assert.deepEqual(changes, []);
  } finally {
    await browser.close();
  }
})();

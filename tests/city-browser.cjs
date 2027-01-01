const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1024, height: 640 } });
    const errors = [];
    p.on('pageerror', (e) => {
      errors.push(String(e));
      console.error(e.message);
    });
    await p.context().setOffline(true);
    await p.addInitScript(() => {
      window.requestAnimationFrame = (f) => (window.tick = f);
    });
    await p.goto(pathToFileURL(require('path').resolve('.trial/index.html')).href);
    await p.waitForFunction(() => window.exitView !== undefined, null, { polling: 100 });
    assert.equal(await p.locator('#cityOrder').count(), 0);
    await p.selectOption('#freeTown', 'Советск');
    await p.selectOption('#freeTruck', 'ГАЗ-53');
    await p.selectOption('#freePlace', { index: 1 });
    await require('./choose.cjs')(p, 'freeStart');
    await p.evaluate(() => {
      window.t = performance.now();
      tick((t += 34));
    });
    await p.keyboard.press('KeyM');
    assert.match(await p.innerText('#job'), /ГАЗ-53/);
    assert.equal(await p.isVisible('#action'), false);
    assert.match(await p.innerText('#summary'), /Маршрут снят/);
    assert.match(await p.locator('#place option:checked').innerText(), /Типография/);
    assert.equal(await p.locator('#place option').count(), 7);
    await p.screenshot({ path: 'city-map.png' });
    await p.selectOption('#place', { index: 2 });
    await p.click('#plan');
    assert.match(await p.innerText('#summary'), /Склад связи/);
    await p.click('#fit');
    await p.click('#cityMap');
    await p.keyboard.press('Escape');
    for (const [name, q] of [
      ['print', [3778, 628, -324, 11.88, 2.93]],
      ['street', [3866, 717, -258, 11.41, 1.58]],
      ['store', [3958, 866, 24, 11.8, -0.04]],
    ]) {
      await p.evaluate(async (q) => {
        await exitView(q);
        for (let i = 0; i < 12; i++) {
          measureRender();
        }
      }, q);
      await p.screenshot({ path: 'city-' + name + '.png' });
    }
    await p.keyboard.press('F2');
    await require('./choose.cjs').fixed(p, 'Mercedes-Benz 814 E');
    assert.match(await p.innerText('#routeName'), /Pagėgiai/);
    assert.deepEqual(errors, []);
    console.log('City, map, two yards and return to mail OK');
  } finally {
    await browser.close();
  }
})();

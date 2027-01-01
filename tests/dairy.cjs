const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await b.newPage({ viewport: { width: 980, height: 610 } });
    const errors = [];
    page.on('pageerror', (e) => {
      errors.push(e);
      console.log(String(e));
    });
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) {
        errors.push(r.url());
      }
    });
    page.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text().slice(0, 200));
      }
    });
    await page.addInitScript(() => (window.requestAnimationFrame = (f) => (window.tick = f)));
    await page.context().setOffline(true);
    await page.goto(require('node:url').pathToFileURL(process.argv[2] || '.trial/index.html').href);
    await page.waitForFunction(() => window.tick && !document.querySelector('#loading'), null, {
      polling: 100,
    });
    async function step(name) {
      await page.evaluate(() => {
        window.t ??= performance.now();
        tick((t += 77));
      });
      if (name) {
        await page.screenshot({ path: 'milk-' + name + '.png' });
      }
    }
    await page.screenshot({ path: 'dispatch.png' });
    await require('./choose.cjs')(page, 'ГАЗ-53');
    await page.waitForTimeout(70);
    await step('farm');
    assert.match(await page.innerText('#action'), /Наполнить/);
    await page.keyboard.press('KeyE');
    await step();
    assert.match(await page.innerText('#job'), /3 000/);
    await page.keyboard.press('KeyV');
    await step('cab');
    assert.equal(await page.isVisible('#cab'), true);
    await page.keyboard.press('KeyV');
    await step();
    await page.keyboard.press('KeyM');
    await step('map');
    for (const n of [0, 1, 2, 3]) {
      await page.selectOption('#town', ['Pagėgiai', 'Советск', 'Pagėgiai', 'Vilkyškiai'][n]);
      await page.selectOption('#place', String(n));
      await page.click('#plan');
      const summary = await page.innerText('#summary');
      assert.match(summary, / · [0-9]/);
      if (n === 3) {
        assert.match(summary, /14,2 км/);
      }
      console.log(n, summary);
    }
    await page.click('#back');
    if (!process.argv[2]) {
      await page.evaluate(() => visit(924));
      await step('fork');
      for (const i of [-20, 53, 650, 790, 1600, 1810, 'bay']) {
        await page.evaluate((i) => window.dairyVisit(i), i);
        await step(String(i));
      }
      assert.equal(await page.isVisible('#action'), true);
      await page.keyboard.press('KeyE');
      await step();
      assert.match(await page.innerText('#job'), /Рейсов 1/);
    }
    await page.keyboard.press('KeyR');
    await step();
    assert.match(await page.innerText('#job'), /Рейсов 0/);
    await page.click('#dispatch');
    await require('./choose.cjs').fixed(page, 'Mercedes-Benz 814 E');
    await page.waitForTimeout(60);
    await step();
    await page.keyboard.press('KeyE');
    await step();
    assert.match(await page.innerText('#job'), /Советск/);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#menu');
    await page.click('#orders');
    await require('./choose.cjs').fixed(page, 'ГАЗ-53');
    await page.waitForTimeout(70);
    await step('mobile');
    assert.equal(await page.isVisible('#action'), true);
    assert.deepEqual(errors, []);
    console.log('Dairy UI OK');
  } finally {
    await b.close();
  }
})();

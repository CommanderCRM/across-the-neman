const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 980, height: 610 } });
    const errors = [];
    p.on('pageerror', (e) => {
      errors.push(e);
      console.log(String(e));
    });
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text().slice(-800));
      }
    });
    await p.addInitScript(() => (window.requestAnimationFrame = (f) => (window.tick = f)));
    await p.context().setOffline(true);
    await p.goto(require('node:url').pathToFileURL('.trial/index.html').href);
    await p.waitForFunction(
      () => window.dairyVisit || document.querySelector('#loading')?.textContent.includes('Ошибка'),
      null,
      { polling: 100 },
    );
    await require('./choose.cjs')(p);
    async function step() {
      await p.evaluate(() => {
        window.t ??= performance.now();
        tick((t += 100));
      });
    }
    async function snap(name) {
      await p.screenshot({ path: 'review-' + name + '.png' });
      assert.deepEqual(errors, []);
    }
    await step();
    await p.keyboard.press('KeyM');
    await snap('map');
    assert.ok(!(await p.innerText('#sheet')).includes('ворот'));
    assert.match(await p.innerText('#summary'), /Советск/);
    await p.click('#cancelRoute');
    await p.locator('#atlas').click({ position: { x: 350, y: 99 } });
    assert.equal(await p.inputValue('#town'), 'Pagėgiai');
    assert.equal(await p.inputValue('#place'), '0');
    assert.match(await p.innerText('#summary'), /Lietuvos/);
    await p.selectOption('#town', 'Советск');
    await p.click('#plan');
    await p.click('#locate');
    await snap('local');
    await p.setViewportSize({ width: 390, height: 780 });
    await p.selectOption('#town', 'Pagėgiai');
    await p.selectOption('#place', '2');
    await p.click('#plan');
    await snap('mobile');
    assert.match(await p.innerText('#summary'), /Pieno ūkis/);
    assert.equal(
      await p.evaluate(() => document.querySelector('#points').scrollWidth <= innerWidth),
      true,
    );
    await p.click('#back');
    await p.setViewportSize({ width: 980, height: 610 });
    await p.keyboard.press('F2');
    await require('./choose.cjs').fixed(p, 'ГАЗ-53');
    await p.waitForTimeout(70);
    await step();
    await p.keyboard.press('KeyF');
    await step();
    await p.addStyleTag({ content: 'body > :not(canvas){visibility:hidden!important}' });
    await p.evaluate(() => inspectRear());
    await snap('ladder');
    for (const [scene, i] of [
      ['town', 3710],
      ['pag', 265],
      ['lump', 793],
      ['vilk', 1760],
    ]) {
      await p.evaluate(
        ([name, i]) => (name === 'lump' || name === 'vilk' ? dairyVisit(i) : visit(i)),
        [scene, i],
      );
      await step();
      await p.evaluate(() => inspectTown());
      await snap(scene);
    }
    console.log('Atlas, POI, tanker and 4 town views OK');
  } finally {
    await b.close();
  }
})();

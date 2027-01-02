const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1320, height: 780 } });
    const errors = [];
    p.on('pageerror', (e) => {
      errors.push(String(e));
      console.error(e.message);
    });
    await p.context().setOffline(true);
    await p.addInitScript(() => {
      localStorage.setItem('neman.language', 'en');
      window.requestAnimationFrame = (f) => (window.tick = f);
    });
    await p.goto(pathToFileURL(require('path').resolve('.trial/index.html')).href);
    await p.waitForFunction(() => window.exitView !== undefined, null, { polling: 100 });
    const step = () =>
      p.evaluate(() => {
        window.t ??= performance.now();
        tick((t += 50));
      });
    await p.click('#orderStart');
    await p.keyboard.press('KeyV');
    await p.keyboard.press('KeyF');
    await p.keyboard.press('KeyF');
    await p.keyboard.press('KeyF');
    await step();
    await p.keyboard.press('KeyE');
    await step();
    await p.screenshot({ path: 'cab-start.png' });
    for (const s of [910, 2700]) {
      await p.evaluate((s) => visit(s), s);
      await step();
      await step();
      await p.screenshot({ path: 'cab-' + s + '.png' });
    }
    async function glance(key, name) {
      await p.keyboard.down(key);
      await p.evaluate(() => {
        for (let i = 0; i < 3; i++) {
          tick((t += 100));
        }
      });
      assert.ok((await state()).sideMirrorCalls > 0);
      await p.screenshot({ path: 'cab-' + name + '.png' });
      await p.keyboard.up(key);
      await p.evaluate(() => {
        for (let i = 0; i < 3; i++) {
          tick((t += 100));
        }
      });
    }
    const state = () => p.evaluate(() => window.parking());
    assert.equal((await state()).cargo, 0);
    for (const i of [1, 0]) {
      await p.evaluate((i) => window.approach(i), i);
      await step();
      assert.equal((await state()).bay, -1);
      await p.evaluate(() => {
        for (let j = 0; j < 140 && window.parking().bay === -1; j++) {
          window.backUp();
        }
        window.stopTruck();
      });
      await step();
      await p.screenshot({ path: 'cab-dock-' + i + '.png' });
      assert.equal((await state()).bay, i);
      await glance(i ? 'KeyZ' : 'KeyX', i ? 'left' : 'right');
      await p.keyboard.press('KeyE');
      await step();
      assert.equal((await state()).count, 2 - i);
      if (i) {
        await p.keyboard.press('KeyE');
        await step();
        assert.equal((await state()).cargo, 1);
        await p.evaluate(() => visit(2700));
        await step();
      }
    }
    await p.keyboard.press('KeyF');
    await p.keyboard.press('KeyF');
    await p.keyboard.press('KeyT');
    await p.keyboard.press('KeyT');
    await step();
    await p.screenshot({ path: 'cab-night.png' });
    await p.keyboard.press('KeyT');
    for (const index of [1, 2, 3]) {
      await p.click('#dispatch');
      await p.selectOption('#orderTruck', { index });
      await p.click('#orderStart');
      await step();
      await p.screenshot({ path: 'cab-truck-' + index + '.png' });
      const data = await state();
      assert.equal(data.visible, false);
      assert.equal(data.cargo, -1);
      await glance('KeyZ', 'left-' + index);
      await glance('KeyX', 'right-' + index);
    }
    await p.keyboard.press('KeyV');
    await step();
    assert.equal((await state()).visible, true);
    assert.equal((await state()).sideMirrorCalls, 0);
    assert.deepEqual(errors, []);
    console.log('Four interiors, both postal bays and exterior view passed');
  } finally {
    await browser.close();
  }
})();

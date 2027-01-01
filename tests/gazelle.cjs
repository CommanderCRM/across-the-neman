const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1024, height: 690 } });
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
    const step = () =>
      p.evaluate(() => {
        window.t ??= performance.now();
        tick((t += 50));
      });
    const selected = (id) => p.innerText('#' + id + ' option:checked');
    for (const [field, index] of [
      ['orderFrom', 1],
      ['orderGoods', 2],
      ['orderTruck', 0],
      ['orderTo', 2],
    ]) {
      await p.selectOption('#' + field, { index });
      for (const name of ['orderTruck', 'orderFrom', 'orderTo', 'orderGoods']) {
        assert.equal(await p.inputValue('#' + name), String(index));
      }
      if (!index) {
        assert.match(await selected('orderFrom'), /Pagėgiai/);
        assert.match(await selected('orderTo'), /Советск/);
        assert.equal(await selected('orderGoods'), 'Почта');
      }
    }
    assert.match(await selected('orderTruck'), /2705/);
    await p.screenshot({ path: 'van-dispatch.png' });
    await p.setViewportSize({ width: 390, height: 780 });
    assert.ok(
      await p.evaluate(
        () =>
          document.querySelector('#jobs').scrollWidth <=
          document.querySelector('#jobs').clientWidth,
      ),
    );
    await p.screenshot({ path: 'van-mobile.png' });
    await p.setViewportSize({ width: 1024, height: 690 });
    await p.click('#orderStart');
    await step();
    assert.match(await p.innerText('#action'), /10 мешков/);
    await p.click('#action');
    await p.keyboard.press('KeyE');
    await step();
    assert.match(await p.innerText('#job'), /10 мешков/);
    await p.evaluate(() => exitView([3866, 717, -258, 11.41, 1.58]));
    await step();
    for (const [name, point] of [
      ['front', [4.9, 2.38, -6.7]],
      ['rear', [-4.7, 2.7, 6.6]],
    ]) {
      const wheelPositions = await p.evaluate((q) => window.inspectPostal(q), point);
      assert.ok(
        Math.abs(
          Math.max(...wheelPositions.map((x) => x[0])) -
            Math.min(...wheelPositions.map((x) => x[0])) -
            2.9,
        ) < 0.001,
      );
      await p.screenshot({ path: 'van-' + name + '.png' });
    }
    await p.keyboard.press('KeyV');
    await step();
    await p.screenshot({ path: 'van-inside.png' });
    await p.keyboard.press('KeyV');
    const print = [3778, 627.58, -325.63, 11.88, 3.36];
    const store = [3958, 866.1, 36.98, 11.8, 3.1];
    const post = [4032, 886.93, -144.96, 11.8, 2.935];
    await p.evaluate((q) => exitView(q), store);
    await p.keyboard.press('KeyE');
    await step();
    assert.match(await p.innerText('#job'), /10 мешков/);
    for (const [q, button, after] of [
      [print, /6 мешков/, /4 мешка/],
      [store, /4 мешка/, /Возврат/],
      [post, /Завершить/, /Доставлено · 10 мешков/],
    ]) {
      await p.evaluate((q) => exitView(q), q);
      assert.ok(await p.isVisible('#action'));
      assert.match(await p.innerText('#action'), button);
      if (q === store) {
        await p.click('#action');
      } else {
        await p.keyboard.press('KeyE');
      }
      await p.keyboard.press('KeyE');
      await step();
      assert.match(await p.innerText('#job'), after);
      assert.equal(await p.isVisible('#action'), false);
    }
    await p.keyboard.press('KeyR');
    await step();
    assert.match(await p.innerText('#action'), /10 мешков/);
    await p.keyboard.press('F2');
    await p.selectOption('#freeTruck', { label: 'ГАЗель ГАЗ-2705' });
    await p.click('#freeStart');
    await step();
    assert.match(await p.innerText('#job'), /2705 · без груза/);
    await p.keyboard.press('F2');
    await p.selectOption('#orderGoods', { index: 3 });
    assert.match(await selected('orderTruck'), /3302/);
    assert.match(await selected('orderFrom'), /Хлебозавод/);
    assert.match(await selected('orderTo'), /Булочная/);
    await p.screenshot({ path: 'bread-dispatch.png' });
    await p.click('#orderStart');
    await step();
    await p.evaluate(() => exitView([3020, -338.124, 62.741, 11.8, -1.264]));
    await step();
    await p.screenshot({ path: 'bread-start.png' });
    assert.match(await p.innerText('#action'), /48 лотков/);
    await p.click('#action');
    await step();
    await p.keyboard.press('KeyM');
    await p.screenshot({ path: 'bread-map.png' });
    await p.keyboard.press('Escape');
    await p.evaluate(() => exitView([3866, 717, -258, 11.41, 1.58]));
    for (const [name, q] of [
      ['side', [6, 3, -6]],
      ['rear', [-4, 3, 7]],
    ]) {
      await p.evaluate((q) => window.inspectPostal(q), q);
      await p.screenshot({ path: 'bread-' + name + '.png' });
    }
    const last = [3634, 1501.78, -702.49, 11.8, -1.134];
    await p.evaluate((q) => exitView(q), last);
    await p.keyboard.press('KeyE');
    await step();
    assert.match(await p.innerText('#job'), /48 лотков/);
    for (const [point, action, status] of [
      [[3020, -246.02, 66.93, 11.8, 0.367], /18 лотков/, /30 лотков · тара 18/],
      [[3634, 899.43, -532.64, 12.06, 0.2], /20 лотков/, /10 лотков · тара 38/],
      [last, /10 лотков/, /тара 48/],
      [[3020, -338.124, 62.741, 11.8, -1.264], /Сдать тару/, /тара сдана/],
    ]) {
      await p.evaluate((q) => exitView(q), point);
      assert.ok(await p.isVisible('#action'));
      assert.match(await p.innerText('#action'), action);
      await p.click('#action');
      await p.keyboard.press('KeyE');
      await step();
      assert.match(await p.innerText('#job'), status);
      assert.equal(await p.isVisible('#action'), false);
    }
    await p.keyboard.press('KeyR');
    await step();
    assert.match(await p.innerText('#action'), /48 лотков/);
    console.log('Bread: 5 operations, wrong bay, repeat and restart OK');
    assert.deepEqual(errors, []);
    console.log(
      'Fixed selectors, mobile, van, four operations, wrong bay, repeat, reset and free mode OK',
    );
  } finally {
    await browser.close();
  }
})();

const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 1100, height: 690 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text());
      }
    });
    await p.context().setOffline(true);
    await p.addInitScript(() => {
      window.requestAnimationFrame = (f) => (window.tick = f);
      // Isolate clipboard writes from the player's system clipboard.
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text) => {
            window.copied = text;
          },
        },
      });
    });
    await p.goto(pathToFileURL(process.argv[2] || 'dist/index.html').href);
    await p.waitForFunction(() => window.tick !== undefined, null, { polling: 100 });
    await require('./choose.cjs')(p);
    const step = () =>
      p.evaluate(() => {
        window.t ??= performance.now();
        tick((t += 400));
      });
    await step();
    await p.keyboard.press('F3');
    await step();
    await step();
    await step();
    assert.match(await p.innerText('#fps'), /^2[.]5 FPS · 400[.]0 мс\n1% low .*%\n[1-9]\d* выз/);
    await p.click('#menu');
    assert.equal(await p.innerText('#limit'), 'Лимит · 60 FPS');
    for (const option of ['120 FPS', 'без ограничений', '30 FPS', '60 FPS']) {
      await p.click('#limit');
      assert.equal(await p.innerText('#limit'), 'Лимит · ' + option);
    }
    assert.equal(await p.evaluate(() => localStorage.getItem('neman.limit')), '60');
    await p.click('#close');
    await step();
    await p.screenshot({ path: 'fps.png' });
    await p.click('#pick');
    await p.mouse.click(755, 240);
    const first = await p.inputValue('#location');
    console.log(first);
    assert.match(first, /Точка x=-?[\d.]+ y=-?[\d.]+ h=[\d.]+/);
    assert.equal(await p.evaluate(() => window.copied), first);
    await p.screenshot({ path: 'point.png' });
    await p.mouse.click(702, 490);
    const second = await p.inputValue('#location');
    assert.notEqual(first, second);
    assert.equal(first.split('Грузовик')[1], second.split('Грузовик')[1]);
    await p.evaluate(() => {
      navigator.clipboard.writeText = async () => {
        throw Error();
      };
      document.execCommand = () => false;
    });
    await p.click('#copyAgain');
    assert.match(await p.innerText('#copyNote'), /Ctrl/);
    assert.equal(await p.evaluate(() => getSelection().toString()), second);
    await p.keyboard.press('Escape');
    assert.ok(await p.isHidden('#probe'));
    await p.click('#menu');
    await p.click('#fpsToggle');
    await p.click('#close');
    assert.ok(await p.isHidden('#fps'));
    await p.keyboard.press('F4');
    await p.mouse.click(480, 4);
    assert.match(await p.innerText('#copyNote'), /Нет поверхности/);
    await p.keyboard.press('F4');
    await p.setViewportSize({ width: 390, height: 844 });
    await step();
    await p.click('#pick');
    await p.mouse.click(190, 450);
    await p.screenshot({ path: 'point-small.png' });
    assert.ok(await p.isVisible('#location'));
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();

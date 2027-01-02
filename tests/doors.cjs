const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 2109, height: 1090 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.context().setOffline(true);
    await page.addInitScript(() => {
      localStorage.setItem(
        'neman.graphics.126',
        JSON.stringify({ quality: 1, aa: 'MSAA', resolution: '100' }),
      );
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });
      window.requestAnimationFrame = (f) => (window.tick = f);
    });
    await page.goto(require('node:url').pathToFileURL('.trial/index.html').href);
    await page.waitForFunction(() => window.doorSample, null, { polling: 100, timeout: 90000 });
    await page.click('#orderStart');
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('KeyF');
    }
    const settings = await page.evaluate(() => [
      graphicsState(),
      document.querySelector('#aa').value,
    ]);
    assert.ok(settings[0].sun && settings[0].far);
    assert.equal(settings[0].width, 2109);
    assert.equal(settings[0].height, 1090);
    assert.equal(settings[1], 'MSAA');
    const samples = [];
    // A one-metre advance in 70 ms reproduces the westbound report at s=956.
    for (let i = 0; i < 6; i++) {
      const data = await page.evaluate(async (i) => {
        const t = -1.5482;
        await window.exitView([
          956,
          -1381.96 + i * Math.sin(t),
          -1936.38 + i * Math.cos(t),
          6.39,
          t,
        ]);
        return window.doorSample();
      }, i);
      samples.push(data);
      if (i === 0 || i === 3) {
        await page.screenshot({
          path: 'doors-' + i + '.png',
          clip: { x: 710, y: 375, width: 460, height: 540 },
        });
      }
    }
    await page.click('#pick');
    await page.mouse.click(948, 690);
    const point = JSON.parse(await page.inputValue('#location'));
    console.log(point);
    assert.equal(point.obj, 'truck.rear');
    assert.equal(point.road, 'east');
    assert.equal(point.roadS, 956);
    assert.equal(point.env, 'day/clear');
    assert.equal(point.aa, 'MSAA');
    assert.deepEqual(point.res, [2109, 1090]);
    const { eye } = samples[0];
    assert.ok(Math.hypot(eye[0] + 1368.12, eye[1] - 12.74, eye[2] - 1935.14) < 0.03);
    assert.ok(samples[3].age > 2.9 && samples[4].age < 0.1);
    const levels = samples.map((s) => s.brightness);
    console.log('Rear doors, 100% MSAA', levels);
    assert.ok(Math.min(...levels) > 60);
    assert.ok(Math.max(...levels) - Math.min(...levels) < 1);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();

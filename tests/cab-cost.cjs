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
    await p.keyboard.down('KeyZ');
    await step();
    await p.evaluate(() => visit(910));
    const drives = [];
    for (const mirrors of ['320', 'off']) {
      await p.click('#menu');
      await p.click('#video summary');
      await p.selectOption('#mirrors', mirrors);
      await p.selectOption('#mirrorRate', '10');
      await p.click('#close');
      await p.keyboard.down('KeyZ');
      await p.evaluate(() => visit(910));
      await step();
      await step();
      await p.keyboard.press('F8');
      await p.keyboard.down('KeyW');
      for (let i = 0; i < 7; i++) {
        await step();
      }
      await p.keyboard.up('KeyW');
      const [file] = await Promise.all([p.waitForEvent('download'), p.keyboard.press('F8')]);
      const data = JSON.parse(require('node:fs').readFileSync(await file.path(), 'utf8'));
      assert.equal(data.settings[0].mirrors, mirrors);
      assert.equal(data.settings[0].mirrorRate, '10');
      const column = data.columns.indexOf('sideMirrorCalls');
      const calls = data.samples.map((row) => row[column]);
      assert.ok(calls.includes(0));
      assert.equal(
        calls.some((n) => n > 0),
        mirrors !== 'off',
      );
      drives.push(data.samples.map((row) => row.slice(1, 5)));
      console.log(
        mirrors,
        calls,
        data.samples.map((row) => row[6]),
      );
    }
    assert.deepEqual(drives[0], drives[1]);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();

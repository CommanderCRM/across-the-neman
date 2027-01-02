const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text());
      }
    });
    await p.context().setOffline(true);
    await p.addInitScript(() => {
      localStorage.setItem('neman.language', 'en');
      window.requestAnimationFrame = (f) => (window.tick = f);
    });
    await p.goto(require('node:url').pathToFileURL('.trial/index.html').href);
    await p.waitForFunction(() => window.junctionView, null, { polling: 100, timeout: 90000 });
    await p.click('#orderStart');
    for (const [name, reflection, label] of [
      ['snow', 0.62, 'slush'],
      ['packed', 0.18, 'packed snow'],
      ['wet', 1, 'wet'],
      ['dry', 0.08, 'dry'],
    ]) {
      if (name !== 'snow') {
        await p.keyboard.press('KeyF');
      }
      assert.deepEqual(await p.evaluate(() => window.surfaceState()), [name, reflection]);
      assert.ok((await p.textContent('#snow')).includes(label));
      await p.evaluate(() => window.exitView([1450, ...window.roadPose(1450)]));
      await p.screenshot({ path: 'surface-' + name + '.png' });
    }
    for (const index of [0, 1]) {
      for (const axis of ['main', 'side']) {
        const before = await p.evaluate(
          ([index, axis]) => window.junctionView(index, axis, 15),
          [index, axis],
        );
        assert.ok(before.length >= 3);
        const after = await p.evaluate(
          ([index, axis]) => window.junctionView(index, axis, 15),
          [index, axis],
        );
        assert.notDeepEqual(before, after);
        await p.screenshot({ path: 'traffic-' + index + axis + '.png' });
      }
    }
    const [first, second, third] = await p.evaluate(() => window.blinkTest());
    assert.deepEqual(first, third);
    assert.ok(first.some((v, i) => v !== second[i]));
    assert.ok(first.every((v, i) => !v || !second[i]));
    await p.evaluate(() => window.inspectTown());
    await p.screenshot({ path: 'traffic-town.png' });

    for (const kind of ['mail', 'milk']) {
      if (kind === 'milk') {
        await p.keyboard.press('KeyV');
      }
      assert.ok(await p.evaluate((kind) => window.freightView(kind), kind));
      await p.screenshot({ path: 'traffic-' + kind + '.png' });
    }
    await p.keyboard.press('KeyV');
    await p.evaluate(() => window.freightView('milk'));
    for (const level of [0, 1, 2]) {
      const { levels, sizes, triangles } = await p.evaluate((i) => window.tankerPreview(i), level);
      if (level === 0) {
        console.log('Tanker', sizes, triangles);
      }
      assert.deepEqual(levels, [2, 2, 1, 1, 0, 0, 1, 1, 2]);
      assert.ok(triangles[0] > triangles[1] && triangles[0] < 4000);
      for (const [, h, l] of sizes) {
        assert.ok(Math.abs(l - 6.3) < 0.2 && Math.abs(h - 2.93) < 0.15);
      }
      await p.screenshot({ path: 'tanker-level-' + level + '.png' });
    }
    await p.keyboard.press('KeyV');
    const lights = () => p.evaluate(() => window.roadLights());
    assert.equal((await lights()).lit, 0);
    for (const mode of ['dusk', 'night']) {
      await p.keyboard.press('KeyT');
      await p.evaluate(() => window.freightView('milk'));
      const state = await lights();
      console.log(mode, state);
      assert.ok(state.mirrors > 0);
      assert.ok(state.lit > 0 && state.beams >= 1 && state.beams <= 3);
      await p.screenshot({ path: 'traffic-' + mode + '.png' });
    }
    await p.keyboard.press('KeyV');
    await p.evaluate(() => window.freightView('mail'));
    assert.ok((await lights()).beams > 0);
    await p.screenshot({ path: 'traffic-night-exterior.png' });
    for (const density of ['0', '0.5', '1.5']) {
      const count = await p.evaluate((value) => {
        const choice = document.getElementById('trafficDensity');
        choice.value = value;
        choice.dispatchEvent(new Event('change'));
        return window.junctionView(0, 'main', 15).then((cars) => cars.length);
      }, density);
      assert.equal(count === 0, density === '0');
      if (density === '0') {
        assert.equal((await lights()).beams, 0);
      }
    }
    assert.deepEqual(errors, []);
    console.log('Offline Chromium: moving traffic from four approaches');
  } finally {
    await browser.close();
  }
})();

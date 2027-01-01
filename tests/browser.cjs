const { chromium } = require('playwright');
const assert = require('node:assert');
(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 1100, height: 690 } });
    const errors = [];
    const details = new Set();
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) {
        errors.push(r.url());
      }
      if (/(_nor_gl|_Rough)\.js$/.test(r.url())) {
        details.add(r.url());
      }
    });
    p.on('pageerror', (e) => {
      errors.push(e);
      console.log(String(e));
    });
    p.on('console', (m) => {
      if (m.type() == 'error' || /GL_INVALID|FRAMEBUFFER_INCOMPLETE/.test(m.text())) {
        errors.push(m.text().slice(0, 500));
      }
    });
    await p.addInitScript(() => {
      // Tap the actual master output, including the pause/mute envelope.
      window.loops = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop && this.buffer.duration > 3) {
          window.loops++;
        }
        return start.apply(this, args);
      };
      const original = AudioContext.prototype.createDynamicsCompressor;
      AudioContext.prototype.createDynamicsCompressor = function () {
        const limiter = original.call(this);
        const meter = this.createAnalyser();
        limiter.connect(meter);
        const data = new Float32Array(meter.fftSize);
        window.signal = () => {
          meter.getFloatTimeDomainData(data);
          return data.some((x) => Math.abs(x) > 0.0005);
        };
        return limiter;
      };
      window.requestAnimationFrame = (f) => (window.tick = f);
    });
    await p.context().setOffline(true);
    await p.goto(require('node:url').pathToFileURL(process.argv[2] || 'dist/index.html').href);
    await p.waitForFunction(
      () =>
        window.tick !== undefined ||
        document.querySelector('#loading')?.textContent.includes('Ошибка'),
      null,
      { polling: 100, timeout: 30000 },
    );
    await require('./choose.cjs')(p);
    async function step(name) {
      await p.evaluate(() => {
        window.t ??= performance.now();
        tick((t += 100));
      });
      await p.screenshot({ path: name + '.png' });
    }
    const audible = async (expected) =>
      p.waitForFunction((value) => window.signal?.() === value, expected, {
        polling: 50,
        timeout: 8000,
      });
    await p.waitForFunction(
      () =>
        window.loops === 3 || document.querySelector('#motor').textContent.includes('повторить'),
      null,
      { polling: 50 },
    );
    assert.equal(await p.evaluate(() => window.loops), 3, await p.innerText('#motor'));
    await step('start');
    await audible(true);
    await p.keyboard.press('KeyN');
    await audible(false);
    await p.keyboard.press('KeyN');
    await audible(true);
    assert.equal(await p.title(), 'Через Неман • ' + require('../package.json').version);
    assert.equal(await p.locator('#mode').innerText(), '01.01.2000');
    assert.match(await p.locator('header h1').innerText(), /Pagėgiai — Советск/);
    assert.equal(await p.locator('#town option').count(), 3);
    await p.keyboard.press('Digit1');
    assert.equal(await p.locator('#old,#now').count(), 0);
    await p.keyboard.press('KeyE');
    await step('loaded');
    assert.match(await p.locator('#job').innerText(), /Советск/);
    await p.keyboard.press('KeyM');
    await audible(false);
    await p.screenshot({ path: 'full.png' });
    await p.selectOption('#town', 'Pagėgiai');
    assert.deepEqual(
      await p.locator('#place option').evaluateAll((list) => list.map((o) => o.value)),
      ['0', '2'],
    );
    await p.selectOption('#place', '0');
    await p.click('#plan');
    assert.match(await p.innerText('#summary'), /paštas · 0 м/);
    await p.click('#cancelRoute');
    assert.equal(await p.innerText('#summary'), 'Маршрут снят');
    await p.selectOption('#town', 'Советск');
    await p.click('#plan');
    assert.match(await p.innerText('#summary'), /Советск · Почта/);
    await p.click('#locate');
    await p.screenshot({ path: 'local.png' });
    await p.click('#back');
    await audible(true);
    await p.keyboard.down('ArrowUp');
    await step('move');
    await p.keyboard.up('ArrowUp');
    await p.keyboard.press('F2');
    await audible(false);
    await require('./choose.cjs').fixed(p, 'ГАЗ-53');
    await p.waitForFunction(() => window.loops === 6, null, { polling: 50 });
    await step('audio-milk');
    await audible(true);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.click('#overview');
    await p.screenshot({ path: 'small.png' });
    assert.equal(details.size, 3);
    assert.equal(await p.locator('#warning').isVisible(), false);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();

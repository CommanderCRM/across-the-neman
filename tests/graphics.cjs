const { chromium } = require('playwright');
const assert = require('node:assert');
const { pathToFileURL } = require('node:url');
(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 1024, height: 640 } });
    const errors = [];
    const requests = [];
    p.on('pageerror', (e) => {
      errors.push(e);
      console.log(String(e));
    });
    p.on('console', (m) => {
      if (m.type() === 'error' || /GL_INVALID|FRAMEBUFFER_INCOMPLETE/.test(m.text())) {
        errors.push(m.text().slice(0, 1200));
      }
    });
    p.on('request', (req) => requests.push(req.url()));
    await p.context().setOffline(true);
    await p.addInitScript(() => {
      window.requestAnimationFrame = (f) => (window.tick = f);
    });
    await p.goto(pathToFileURL(require('path').resolve('.trial/index.html')).href);
    await p.waitForFunction(
      () =>
        window.trip !== undefined ||
        document.querySelector('#loading')?.textContent.includes('Ошибка'),
      null,
      { polling: 100, timeout: 30000 },
    );
    await require('./choose.cjs')(p);
    if (errors.length) {
      throw Error(errors.join(' '));
    }
    const step = async (name) => {
      await p.evaluate(() => {
        window.t ??= performance.now();
        tick((t += 100));
      });
      await p.screenshot({ path: 'graphics-' + name + '.png' });
      assert.deepEqual(errors, []);
      return p.evaluate(() => graphicsState());
    };
    const open = async () => {
      await p.click('#menu');
      await p.click('#video summary');
    };
    const resume = async (name) => {
      await p.click('#close');
      return step(name);
    };
    await p.evaluate(async () => {
      await visit(1572);
      depart();
      await visit(1572);
    });
    for (let i = 0; i < 3; i++) {
      await p.keyboard.press('KeyF');
    }
    const base = await step('shadow');
    assert.equal(base.width, 819);
    assert.equal(base.canvasMSAA, false);
    await open();
    await p.screenshot({ path: 'graphics-menu.png' });
    await p.uncheck('#contact');
    const noContact = await resume('no-contact');
    assert.ok(!noContact.under && noContact.sun);
    await p.evaluate(() => visit(2550));
    await open();
    await p.check('#contact');
    await p.selectOption('#resolution', '100');
    const msaa = await p.isEnabled('#aa option[value="MSAA"]');
    if (msaa) {
      await p.selectOption('#aa', 'MSAA');
    }
    const high = await resume('bridge');
    assert.ok(high.active && high.calls > 0 && high.width === 1024);
    await open();
    await p.uncheck('#water');
    await p.selectOption('#trafficDensity', '0.5');
    await p.selectOption('#shadows', 'near');
    await p.selectOption('#aa', 'FXAA');
    const near = await resume('near');
    assert.ok(!near.active && near.calls === 0 && near.sun && !near.far && near.under);
    await open();
    await p.uncheck('#post');
    await p.selectOption('#shadows', 'off');
    await p.selectOption('#resolution', '70');
    const plain = await resume('plain');
    assert.ok(!plain.sun && !plain.far && plain.under && plain.width === 716);
    await open();
    await p.uncheck('#road');
    await p.uncheck('#contact');
    await p.selectOption('#aa', 'off');
    const direct = await resume('direct');
    assert.ok(!direct.under);
    await p.reload();
    await p.waitForFunction(() => window.trip !== undefined, null, { polling: 100 });
    await require('./choose.cjs')(p);
    assert.equal(await p.inputValue('#trafficDensity'), '0.5');
    assert.equal(await p.inputValue('#resolution'), '70');
    assert.equal(await p.inputValue('#aa'), 'off');
    assert.equal(await p.isChecked('#post'), false);
    await p.setViewportSize({ width: 390, height: 720 });
    await step('portrait');
    await open();
    await p.click('#standard');
    await step('small');
    assert.equal(await p.inputValue('#aa'), 'FXAA');
    await resume('restored');
    console.log('Graphics matrix passed, MSAA supported:', msaa);
  } finally {
    await b.close();
  }
})();

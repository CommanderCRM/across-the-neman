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
    });
    await p.goto(pathToFileURL(process.argv[2] || 'dist/index.html').href);
    await p.waitForFunction(() => window.tick !== undefined, null, { polling: 100 });
    await require('./choose.cjs')(p);
    const tick = (ms) =>
      p.evaluate((ms) => {
        window.t ??= performance.now();
        window.tick((t += ms));
      }, ms);
    const read = async (action) => {
      const [file] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), action()]);
      assert.ok(
        file
          .suggestedFilename()
          .startsWith('Neman-' + require('../package.json').version + '-perf-'),
      );
      return JSON.parse(require('fs').readFileSync(await file.path(), 'utf8'));
    };
    await tick(20);
    await p.keyboard.press('F8');
    assert.ok(await p.isVisible('#rec'));
    assert.ok(await p.isHidden('#fps'));
    await tick(20);
    await tick(8);
    await tick(17);
    await tick(110);
    await p.click('#menu');
    await tick(3000);
    await p.click('#limit');
    await p.click('#video summary');
    await p.selectOption('#resolution', '90');
    await p.uncheck('#road');
    await p.click('#video summary');
    await p.click('#close');
    await tick(20);
    await tick(20);
    await p.keyboard.press('KeyV');
    await tick(20);
    await tick(30);
    await p.click('#menu');
    const data = await read(() => p.click('#record'));
    assert.equal(data.legend.forecast[data.settings[0].forecast], 'snow');
    assert.equal(data.legend.view[data.settings.at(-1).view], 'cab');
    assert.equal(data.version, require('../package.json').version);
    assert.deepEqual(
      data.samples.map((row) => row[0]),
      [25, 110, 20, 20, 30],
    );
    assert.deepEqual(
      data.settings.map((s) => [s.from, s.limit, s.view]),
      [
        [0, 60, 0],
        [2, 120, 0],
        [4, 120, 3],
      ],
    );
    assert.equal(data.summary.activeMs, 205);
    assert.equal(data.summary.worstSampleIndex, 1);
    assert.equal(data.summary.over100ms, 1);
    assert.equal(data.schema, 3);
    assert.deepEqual(data.columns.slice(8, 13), [
      'cpuMs',
      'waitMs',
      'gpuMs',
      'skippedRAF',
      'mirrorCalls',
    ]);
    assert.deepEqual(
      data.samples.map((row) => row[11]),
      [1, 0, 0, 0, 0],
    );
    assert.equal(data.summary.callbacks, 6);
    assert.equal(data.summary.unskippedLongMs, 140);
    assert.deepEqual(
      data.samples.map((row) => row[15]),
      [[8, 17], [110], [20], [20], [30]],
    );
    assert.equal(data.settings[0].resolution, '80');
    assert.equal(data.settings[0].aa, 'FXAA');
    assert.equal(data.settings[1].scale, 0.9);
    assert.equal(data.settings[1].road, false);
    assert.equal(data.settings[1].water, true);
    assert.ok(data.samples.every((row) => row[14] >= 0 && row[14] <= row[8]));
    assert.ok(
      data.samples.every(
        (row) =>
          row.length === data.columns.length &&
          row.slice(0, 15).every((x, i) => Number.isFinite(x) || (i === 10 && x === null)) &&
          row[6] > 0 &&
          row[7] > 0 &&
          row[8] >= 0 &&
          row[9] >= 0 &&
          row[12] === 0,
      ),
    );
    console.log(
      'GPU timer',
      data.gpuTimer,
      'results',
      data.samples.map((row) => row[10]),
    );
    if (!data.gpuTimer) {
      assert.ok(data.samples.every((row) => row[10] === null));
    }
    assert.deepEqual(await read(() => p.click('#saveReport')), data);
    await p.click('#record');
    await p.click('#close');
    await tick(40);
    await tick(40);
    const next = await read(() => p.keyboard.press('F8'));
    assert.equal(next.summary.intervals, 1);
    assert.deepEqual(errors, []);
    console.log(data.summary, 'retry and fresh F8 session OK');
  } finally {
    await b.close();
  }
})();

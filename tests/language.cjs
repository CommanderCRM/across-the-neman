const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1024, height: 690 } });
    p.setDefaultTimeout(60000);
    const errors = [];
    p.on('pageerror', (e) => {
      console.error(e);
      errors.push(e.message);
    });
    await p.context().setOffline(true);
    await p.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });
    });
    await p.goto(pathToFileURL(path.resolve(process.argv[2] || 'dist/index.html')).href);
    const ready = () => p.waitForSelector('#jobs[open]');
    const selected = (id) => p.innerText('#' + id + ' option:checked');
    const expectEnglish = async (selector) => {
      const text = await p.innerText(selector);
      assert.doesNotMatch(text.replaceAll('Русский', ''), /[А-Яа-яЁё]/u);
    };
    await ready();
    assert.equal(await p.getAttribute('html', 'lang'), 'ru');
    await p.selectOption('#orderGoods', '3');
    await p.selectOption('#freeTruck', { index: 2 });
    await p.selectOption('#freeTown', 'Советск');
    await p.selectOption('#freePlace', '5');
    await p.selectOption('#dispatchLanguage', 'en');
    assert.equal(await p.inputValue('#menuLanguage'), 'en');
    assert.equal(await p.inputValue('#freePlace'), '5');
    assert.equal(await selected('freeTown'), 'Sovetsk');
    assert.match(await selected('freeTruck'), /GAZ-2705/);
    assert.equal(await selected('orderGoods'), 'Bread · 48 trays');
    assert.match(await p.title(), /Across the Neman/);
    await expectEnglish('#jobs');
    await p.screenshot({ path: 'dispatch-en.png' });
    await p.setViewportSize({ width: 360, height: 720 });
    assert.ok(await p.locator('#jobs').evaluate((el) => el.scrollWidth <= el.clientWidth));
    await p.screenshot({ path: 'dispatch-en-mobile.png' });
    await p.setViewportSize({ width: 1024, height: 690 });
    for (const [index, action, load] of [
      ['3', 'Load 48 trays', '48 trays'],
      ['2', 'Load 10 bags', '10 bags'],
      ['1', 'Fill tank', '3,000 L'],
      ['0', 'Load mail', 'Cargo → Sovetsk'],
    ]) {
      await p.selectOption('#orderTruck', index);
      await p.click('#orderStart');
      await p.waitForFunction(
        (text) => document.getElementById('action').textContent.includes(text),
        action,
      );
      await p.click('#action');
      await p.waitForFunction(
        (text) => document.getElementById('job').textContent.includes(text),
        load,
      );
      await expectEnglish('header');
      await expectEnglish('#msg');
      await p.click('#pick');
      await p.mouse.click(470, 385);
      const report = JSON.parse(await p.inputValue('#location'));
      assert.equal(report.veh, ['mb814', 'gaz53', 'gaz2705', 'gaz3302'][index]);
      assert.equal(report.loadKg, [300, 3090, 150, 480][index]);
      await p.click('#pick');
      if (index === '3') {
        await p.click('#menu');
        await expectEnglish('#panel');
        await p.screenshot({ path: 'menu-en.png' });
        await p.click('#video summary');
        await expectEnglish('#video');
        const gps = await p.getAttribute('#map', 'aria-label');
        assert.match(gps, /Grocer/);
        await p.selectOption('#menuLanguage', 'ru');
        assert.match(await p.getAttribute('#map', 'aria-label'), /Продукты/);
        assert.match(await p.innerText('#job'), /48 лотков/);
        await p.selectOption('#menuLanguage', 'en');
        assert.match(await p.innerText('#job'), /48 trays/);
        assert.equal(await p.getAttribute('#map', 'aria-label'), gps);
        await p.click('#close');
        await p.click('#overview');
        await expectEnglish('#sheet');
        await p.screenshot({ path: 'roadmap-en.png' });
        await p.click('#back');
        await p.click('#pick');
        await expectEnglish('#probe');
        await p.click('#pick');
      }
      await p.click('#dispatch');
    }
    await p.click('#freeStart');
    await p.waitForFunction(() => document.getElementById('job').textContent.includes('empty'));
    assert.equal(await p.innerText('#routeName'), 'Free drive');
    await p.reload();
    await ready();
    assert.equal(await p.inputValue('#dispatchLanguage'), 'en');
    await expectEnglish('#jobs');
    await p.selectOption('#dispatchLanguage', 'ru');
    assert.equal(await selected('orderGoods'), 'Почта');
    await p.evaluate(() =>
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('Storage disabled');
        },
      }),
    );
    await p.selectOption('#dispatchLanguage', 'en');
    await expectEnglish('#jobs');
    assert.deepEqual(errors, []);
    console.log('Language switching, four loads, free drive, selection, map, mobile and reload OK');
  } finally {
    await browser.close();
  }
})();

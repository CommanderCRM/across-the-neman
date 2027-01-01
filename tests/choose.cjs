const assert = require('node:assert/strict');
module.exports = async function choose(page, order = 'Mercedes-Benz 814 E') {
  await page.waitForSelector('#jobs[open]', { state: 'attached' });
  assert.equal(await page.isVisible('#dismiss'), false);
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('#jobs'), true);
  if (order === 'freeStart') {
    await page.click('#freeStart');
  } else {
    await module.exports.fixed(page, order);
  }
  await page.waitForSelector('#jobs[open]', { state: 'detached' });
};

module.exports.fixed = async (page, model) => {
  await page.selectOption('#orderTruck', { label: model });
  await page.click('#orderStart');
};

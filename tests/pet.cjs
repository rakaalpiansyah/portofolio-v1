const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function check(browser, width) {
  const touch = width < 768;
  const reduced = width === 360;
  const page = await browser.newPage({
    viewport: { width, height: 820 }, hasTouch: touch,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  page.setDefaultTimeout(11000);
  await page.goto(process.argv[2] || 'http://127.0.0.1:4184');
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const pet = page.locator('.raka-pet');
  const pose = name => page.waitForFunction(
    expected => document.querySelector('.raka-pet')?.dataset.pose === expected, name,
  );
  await pose('idle');
  const initial = await pet.boundingBox();
  const release = await page.locator('a.hero-bottom-item').first().boundingBox();
  assert.ok(initial.y + initial.height <= release.y, 'Pet covers the release link');
  assert.equal(await pet.locator('canvas').count(), 0);
  if (touch) await pet.tap();
  else await pet.click();
  await pose(reduced ? 'hello' : 'wave');
  await page.waitForTimeout(280);

  if (reduced) assert.equal(await pet.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
  await pose('idle');
  await page.mouse.move(280, 325);
  if (!reduced) {
    await pose('walk');
    const travel = await pet.evaluate(el => new Promise(resolve => {
      const start = el.getBoundingClientRect().x;
      const since = performance.now();
      function measure(now) {
        if (now - since < 780) requestAnimationFrame(measure);
        else resolve(el.getBoundingClientRect().x - start);
      }
      requestAnimationFrame(measure);
    }));
    assert.ok(travel > 28, 'First stride travelled ' + travel + ' px');
    await page.keyboard.press('Tab');
    await pet.focus();
    const focus = await pet.boundingBox();
    await page.waitForTimeout(550);
    assert.deepEqual(await pet.boundingBox(), focus, 'Keyboard focus should stop travel');
    await pet.blur();
  }
  const box = await pet.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (touch) {
    const session = await page.context().newCDPSession(page);
    const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', [{ x, y }]);
    // Release in blank space above the hero so the free-fall path is tested.
    await send('touchMove', [{ x: 68, y: 145 }]);
    if (!reduced) await pose('lift');
    await send('touchEnd', []);
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(68, 145, { steps: 6 });
    await pose('lift');
    await page.mouse.up();
  }
  if (!reduced) {
    await pose('fall');
    await pose('land');
    const landed = await pet.boundingBox();
    assert.ok(Math.abs(landed.y - initial.y) < 1, 'Land back on the walking baseline');
    assert.ok(landed.x >= 0 && landed.x + landed.width <= width);
    await pose('idle');
  } else {
    assert.ok(Math.abs((await pet.boundingBox()).y - (145 - box.height / 2)) < 8);
  }
  await page.locator('header button[aria-expanded]').click();
  await pet.waitFor({ state: 'hidden' });
  await page.keyboard.press('Escape');
  await pet.waitFor({ state: 'visible' });
  await pose('idle');
  if (!reduced) {
    await pet.press('Enter');
    await pose('joy');
    const focus = await pet.boundingBox();
    await page.mouse.move(300, 500);
    await page.waitForSelector('.raka-pet[data-pose=settle]', {timeout: 21000});
    await pose('sit');
    assert.deepEqual(await pet.boundingBox(), focus, 'Stay in place when resting with keyboard focus');
    await page.waitForSelector('.raka-pet[data-pose=doze]', {timeout: 16000});
    await page.waitForSelector('.raka-pet[data-pose=sleep]', {timeout: 21000});
    if (touch) await pet.tap();
    else await pet.click();
    await pose('wake');
    await pose('idle');
  }
  assert.deepEqual(errors, []);
  console.log(width, 'passed');
}
async function checkRoute(browser) {
  const page = await browser.newPage({viewport: {width: 390, height: 620}, hasTouch: true});
  await page.goto(process.argv[2] || 'http://127.0.0.1:4184');
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const pet = page.locator('.raka-pet');
  await pet.waitFor();
  for (const direction of [-1, 1]) {
    await page.mouse.move(180, 300 + direction);
    await page.locator('.raka-pet[data-pose=walk]').waitFor({timeout: 7000});
    await page.mouse.move(200, 300 + direction);
    await page.locator('.raka-pet[data-pose=climb]').waitFor({timeout: 12000});
    // Keep the visitor active during the climb so the next leg doesn't yield to sleep.
    await page.mouse.move(180, 190 + direction);
    const path = await pet.evaluate(el => new Promise(resolve => {
      const samples = [];
      function sample() {
        const {x, y} = el.getBoundingClientRect();
        samples.push({x, y, frame: el.firstElementChild.style.backgroundPosition});
        if (el.dataset.pose === 'climb') requestAnimationFrame(sample);
        else resolve(samples);
      }
      sample();
    }));
    const start = path[0];
    assert.ok((path.at(-1).y - start.y) * direction > 290);
    const edge = direction < 0 ? 320 : 0;
    const grips = path.filter(({x}) => Math.abs(x - edge) < .1);
    assert.ok(grips.length > path.length * .8, 'Holds the edge while climbing');
    assert.ok(new Set(grips.map(p => p.frame)).size >= 16, 'Alternating hands and feet');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    assert.ok(path.every(({x, y}) => x >= 0 && x <= 320 && y >= 0 && y <= 520));
  }
  await page.close();
  assert.deepEqual(errors, []);
  console.log('Climb up and down passed');
}
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try { await Promise.all([checkRoute(browser), ...[1440,390,360].map(width => check(browser, width))]); }
  finally { await browser.close(); }
})();

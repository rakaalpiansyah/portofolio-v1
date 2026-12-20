// Run with Playwright on NODE_PATH against a production build.
const { chromium } = require('playwright');
const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');

const url = process.argv[2] || 'http://127.0.0.1:4173';
let browser;
before(async () => { browser = await chromium.launch({ channel: 'chrome' }); });
after(async () => browser?.close());

for (const locale of ['en-US', 'id-ID']) {
  test('the first screen loads before the app bundle and survives hydration in ' + locale, async t => {
    const page = await browser.newPage({ locale, viewport: { width: 412, height: 823 }, hasTouch: true, isMobile: true });
    t.after(() => page.close());
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', msg => {
      if (/React error|hydrati(on|ng)/i.test(msg.text())) errors.push(msg.text());
    });
    let release;
    const deferred = new Promise(resolve => { release = resolve; });
    await page.route('**/assets/*.js', async route => {
      await deferred;
      await route.continue();
    });
    try {
      await page.goto(url, { waitUntil: 'commit' });
      const paragraph = page.locator('#hero p.hero-bottom-item');
      await paragraph.waitFor({ state: 'visible', timeout: 5000 });
      await page.waitForFunction(() => getComputedStyle(document.querySelector('#hero p.hero-bottom-item')).opacity === '1');
      assert.match(await paragraph.innerText(), locale === 'id-ID' ? /Membangun/ : /Crafting/);
      await paragraph.evaluate(el => { window.firstParagraph = el; });
    } finally {
      release();
    }
    await page.waitForSelector('#projects article', { state: 'attached' });
    assert.equal(await page.evaluate(() => window.firstParagraph === document.querySelector('#hero p.hero-bottom-item')), true);
    assert.equal(await page.locator('#hero h1').count(), 1);
    assert.deepEqual(errors, []);
  });
}

test('a menu tap during the download opens the menu and navigation works', async t => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  t.after(() => page.close());
  let release;
  const deferred = new Promise(resolve => { release = resolve; });
  await page.route('**/assets/*.js', async route => {
    await deferred;
    await route.continue();
  });
  try {
    await page.goto(url, { waitUntil: 'commit' });
    await page.locator('#hero').waitFor();
    await page.locator('header button[aria-expanded]').tap();
  } finally {
    release();
  }
  const menu = page.getByRole('dialog');
  await menu.getByRole('link').and(page.locator('[href="#projects"]')).tap({ timeout: 8000 });
  await menu.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => {
    const projects = document.getElementById('projects')?.getBoundingClientRect();
    return projects && projects.top < innerHeight && projects.bottom > 0;
  }, null, { timeout: 8000 });
});

test('scroll effects do not preserve a partial entrance transform on the name', async t => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  t.after(() => page.close());
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#footer', { state: 'attached' });
  const offsets = await page.locator('.hero-wave-char').evaluateAll(async letters => {
    await Promise.all(letters.flatMap(el => el.getAnimations({ subtree: true }))
      .filter(a => a.effect.getTiming().iterations === 1).map(a => a.finished));
    return letters.map(el => {
      const transform = getComputedStyle(el).transform;
      return transform === 'none' ? 0 : new DOMMatrix(transform).m42;
    });
  });
  assert.ok(offsets.length > 10 && offsets.every(y => Math.abs(y) < 0.5), JSON.stringify(offsets));
});

test('the hero and Mini Raka respond before React finishes loading', async t => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  t.after(() => page.close());
  let release;
  const deferred = new Promise(resolve => { release = resolve; });
  await page.route('**/assets/hydrate-*.js', async route => {
    await deferred;
    await route.continue();
  });
  try {
    await page.goto(url);
    const pet = page.locator('.raka-pet[data-pose=idle]');
    await pet.tap({ timeout: 5000 });
    await page.waitForSelector('.raka-pet[data-pose=wave]', { timeout: 1500 });
    await page.evaluate(() => scrollBy(0, 175));
    assert.equal(await page.evaluate(() => scrollY), 175);
    assert.equal(await page.locator('#root[data-interactive]').count(), 0);
  } finally {
    release();
  }
  await page.waitForSelector('#footer', { state: 'attached' });
  assert.equal(await page.evaluate(() => scrollY), 175);
});

test('a collapsed message form cannot take keyboard focus', async t => {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  t.after(() => page.close());
  await page.goto(url);
  const name = page.locator('#contact-name');
  const toggle = page.locator('#contact button[aria-expanded]');
  await name.waitFor({ state: 'attached' });
  await name.evaluate(el => el.focus());
  assert.equal(await name.evaluate(el => document.activeElement === el), false);
  await toggle.press('Enter');
  await page.waitForSelector('#contact-name:focus');
  await toggle.press('Enter');
  await page.waitForSelector('#contact [inert] #contact-name', { state: 'attached' });
  assert.equal(await name.evaluate(el => document.activeElement === el), false);
});

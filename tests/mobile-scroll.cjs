// Run with Playwright on NODE_PATH against the Vite production preview.
const { chromium } = require('playwright');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

let browser;
before(async () => { browser = await chromium.launch({ channel: 'chrome' }); });
after(async () => browser?.close());

async function open(t) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
    isMobile: true, hasTouch: true, locale: 'id-ID',
  });
  t.after(() => page.close());
  page.setDefaultTimeout(12000);
  await page.goto(process.argv[2] || 'http://127.0.0.1:4173');
  await page.waitForSelector('#hero[data-idle]');
  await page.waitForSelector('#projects article', { state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

test('scrolling the hero does not measure distant sticky cards', async t => {
  const page = await open(t);
  const reads = await page.evaluate(async () => {
    const cards = document.querySelectorAll('#experience .sticky, #capabilities .sticky');
    if (!cards.length) throw new Error('Missing mobile cards');
    const { get } = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetTop');
    let count = 0;
    for (const card of cards) {
      Object.defineProperty(card, 'offsetTop', { get() { count++; return get.call(this); } });
    }
    for (let i = 1; i <= 30; i++) {
      scrollTo(0, i * 10);
      await new Promise(requestAnimationFrame);
    }
    return count;
  });
  assert.ok(reads < 30, 'Offscreen card offsets read ' + reads + ' times');
  const card = page.locator('#experience .sticky article').first();
  // The card starts shrinking at 22% of the viewport, even when centered.
  await card.evaluate(el => scrollBy(0, el.parentElement.getBoundingClientRect().top - 300));
  await page.waitForFunction(() => {
    const style = getComputedStyle(document.querySelector('#experience .sticky article'));
    return +style.opacity > 0.99 && (style.transform === 'none' || new DOMMatrix(style.transform).a > 0.999);
  });
  await card.evaluate(el => el.parentElement.scrollIntoView());
  await page.waitForFunction(() => {
    const el = document.querySelector('#experience .sticky article');
    const style = getComputedStyle(el);
    return +style.opacity > 0.95 && new DOMMatrix(style.transform).a < 0.999;
  });
});

test('touch scrolling stays native and the case drawer locks the page', async t => {
  const page = await open(t);
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('lenis')), false);
  const session = await page.context().newCDPSession(page);
  const touch = (type, y) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x: 195, y }],
  });
  // A tap during kinetic scrolling stops the fling before it activates a control.
  await page.evaluate(() => {
    document.addEventListener('scrollend', () => { window.swipeEnded = true; }, { once: true });
  });
  await touch('touchStart', 650);
  for (let y = 630; y >= 350; y -= 20) await touch('touchMove', y);
  await touch('touchEnd');
  await page.waitForFunction(() => window.swipeEnded && scrollY > 150);
  await page.locator('header button[aria-expanded]').tap();
  await page.locator('[role=dialog] a[href="#projects"]').tap();
  await page.waitForFunction(() => location.hash === '#projects' &&
    Math.abs(document.querySelector('#projects').getBoundingClientRect().top) < 4);
  const project = page.locator('#projects button[data-cursor=VIEW]:visible').first();
  await project.evaluate(el => el.scrollIntoView({ block: 'center' }));
  await project.tap();
  await page.waitForSelector('dialog[open]');
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).overflowY), 'hidden');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog[open]') &&
    getComputedStyle(document.body).overflowY !== 'hidden');
});

test('only one project layout is mounted, including across breakpoint changes', async t => {
  const page = await open(t);
  for (const width of [390, 1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.waitForFunction(desktop =>
      Boolean(document.querySelector('#projects .pin-spacer')) === desktop, width >= 1024);
    assert.equal(await page.locator('#projects article').count(), 6);
    assert.equal(await page.locator('#projects [data-preview]').count(), 1);
    await page.locator('#projects').evaluate(section => section.scrollIntoView());
    if (width >= 1024) {
      await page.locator('#projects [role=tablist] button').nth(2).click();
    } else {
      await page.locator('#projects button[data-cursor=VIEW]').nth(2)
        .evaluate(el => el.scrollIntoView({ block: 'center' }));
    }
    await page.waitForSelector('#projects [data-preview=agritrace]');
    await page.evaluate(() => scrollTo(0, 0));
  }
});

test('project index follows scrolling and supports keyboard selection', async t => {
  const page = await open(t);
  assert.equal(await page.locator('#projects article:visible').count(), 6);
  assert.equal(await page.locator('#projects .sticky').count(), 0);
  await page.setViewportSize({ width: 1280, height: 720 });
  const spacer = page.locator('#projects .pin-spacer');
  await spacer.waitFor();
  const tabs = page.locator('#projects [role=tab]');
  assert.equal(await tabs.count(), 6);
  for (const idx of [0, 1, 2, 3, 4, 5, 2]) {
    await spacer.evaluate((el, i) => {
      const rect = el.getBoundingClientRect();
      scrollBy(0, rect.top + i * (rect.height - innerHeight) / 5);
    }, idx);
    await page.waitForFunction(i =>
      document.querySelectorAll('#projects [role=tab]')[i].ariaSelected === 'true', idx);
    const id = await tabs.nth(idx).getAttribute('aria-controls');
    assert.equal(await page.locator('#projects article:visible').getAttribute('id'), id);
  }
  await tabs.nth(2).press('ArrowDown');
  await page.waitForSelector('#projects [data-preview=plantvillage]');
  assert.ok(await tabs.nth(3).evaluate(tab => tab === document.activeElement));
});

test('the moving ink trail clears just its previous bounds', async t => {
  const page = await open(t);
  const result = await page.locator('#hero canvas').evaluate(async canvas => {
    const ctx = canvas.getContext('2d');
    const clear = ctx.clearRect.bind(ctx);
    const stroke = ctx.stroke.bind(ctx);
    let area = 0, clears = 0, strokes = 0;
    ctx.clearRect = (x, y, w, h) => {
      const transform = ctx.getTransform();
      area += w * h * transform.a * transform.d;
      clears++;
      clear(x, y, w, h);
    };
    ctx.stroke = () => { strokes++; stroke(); };
    for (let i = 0; i < 35; i++) await new Promise(requestAnimationFrame);
    return { strokes, fraction: area / (clears * canvas.width * canvas.height) };
  });
  assert.ok(result.strokes > 0);
  assert.ok(result.fraction < 0.25, 'Mean cleared fraction ' + result.fraction);
});

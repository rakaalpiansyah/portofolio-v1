// With Playwright on NODE_PATH, run against the production preview.
const assert = require('node:assert/strict');
const { before, after, test } = require('node:test');
const { chromium } = require('playwright');

const url = (process.argv[2] || 'http://127.0.0.1:4173').replace(/\/$/, '');
let browser;
before(async () => { browser = await chromium.launch({ channel: 'chrome' }); });
after(async () => browser?.close());

async function open(t, width, lang = 'id') {
  const page = await browser.newPage({
    viewport: { width, height: 844 },
    isMobile: width < 768,
    hasTouch: width < 768,
    deviceScaleFactor: width < 768 ? 2 : 1,
  });
  page.setDefaultTimeout(12000);
  t.after(() => page.close());
  await page.goto(url + '/?lang=' + lang);
  await page.waitForSelector('#hero[data-idle]');
  await page.waitForSelector('#footer', { state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

test('rotating words keep the mobile paragraph in place', async t => {
  await Promise.all(['id', 'en'].map(async lang => {
    const page = await open(t, 390, lang);
    const positions = [];
    let label;
    for (let i = 0; i < 4; i++) {
      await page.waitForFunction(previous => {
        const title = document.querySelector('#hero h1');
        return title.ariaLabel !== previous && title.querySelectorAll('.dx-sticker-badge > span').length === 1;
      }, label, { timeout: 5000 });
      label = await page.locator('#hero h1').getAttribute('aria-label');
      positions.push(await page.locator('#hero p.hero-bottom-item').evaluate(p => p.offsetTop));
    }
    assert.ok(Math.max(...positions) - Math.min(...positions) <= 1, lang + ' positions ' + positions);
  }));
});

test('large previews and the ledge sprite wait until needed', async t => {
  for (const width of [390, 1440]) {
    const page = await open(t, width);
    await page.waitForLoadState('networkidle');
    const early = await page.evaluate(() => {
      const deferred = [...document.querySelectorAll('#process img, [data-contact-photo] img')]
        .map(img => new URL(img.dataset.src || img.src, document.baseURI).href);
      return performance.getEntriesByType('resource')
        .filter(e => deferred.includes(e.name) || e.name.endsWith('/raka-ledge.webp'))
        .map(e => e.name);
    });
    assert.deepEqual(early, []);
    await page.locator('#process').evaluate(section => section.scrollIntoView());
    await page.waitForFunction(() => {
      const images = [...document.querySelectorAll('#process img')];
      return images.length === 4 && images.every(img => img.complete && img.naturalWidth > 0);
    });
  }
});

test('desktop thread stays on its stroke without repeated SVG searches', async t => {
  const page = await open(t, 1440);
  const result = await page.evaluate(async () => {
    const path = [...document.querySelectorAll('path[stroke-width="2"]')]
      .find(p => p.style.strokeDasharray && p.getTotalLength() > innerHeight);
    const tip = path.ownerSVGElement.querySelector('circle[r="4"]');
    const pointAt = path.getPointAtLength.bind(path);
    let calls = 0;
    path.getPointAtLength = s => { calls++; return pointAt(s); };
    let maxError = 0;
    const positions = new Set();
    for (let i = 0; i <= 120; i++) {
      scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * i / 120);
      await new Promise(requestAnimationFrame);
      // A late font swap can rebuild the path between two samples.
      const distance = path.getTotalLength() - parseFloat(path.style.strokeDashoffset);
      const point = pointAt(distance);
      positions.add(Math.round(distance));
      maxError = Math.max(maxError, Math.hypot(point.x - tip.cx.baseVal.value, point.y - tip.cy.baseVal.value));
    }
    return { calls, maxError, positions: positions.size };
  });
  assert.ok(result.positions > 60, 'Thread stopped progressing');
  assert.ok(result.maxError < 1, 'Tip drifted by ' + result.maxError + 'px');
  assert.equal(result.calls, 0, 'No SVG geometry reads during scroll');
});

test('changing language and timeline filters leaves no empty scroll area below the footer', async t => {
  const page = await open(t, 1440);
  await page.getByRole('button', { name: 'EN', exact: true }).first().click();
  const filters = page.locator('#experience button[aria-pressed]');
  for (const index of [1, 0]) {
    await filters.nth(index).click();
    await page.waitForFunction(expected => {
      const bottom = document.querySelector('footer').getBoundingClientRect().bottom + scrollY;
      return document.querySelectorAll('.pin-spacer').length === expected &&
        Math.abs(document.documentElement.scrollHeight - bottom) < 1;
    }, index === 1 ? 1 : 2, { timeout: 5000 });
  }
});

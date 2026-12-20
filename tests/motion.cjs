// Run against Vite preview with Playwright on NODE_PATH and Chrome installed.
// node tests/motion.cjs http://127.0.0.1:4173
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:4173';
const projects = ['rehat', 'meeting-ai', 'agritrace', 'plantvillage', 'greenv', 'royale'];

function runningLoops() {
  return document
    .getAnimations()
    .filter((a) => a.effect.getTiming().iterations === Infinity && a.playState === 'running')
    .length;
}

async function check(browser, width, reduced) {
  const page = await browser.newPage({
    viewport: { width, height: 850 },
    hasTouch: width < 768,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultTimeout(8000);
  try {
    await page.goto(url);
    await page.locator('#hero').waitFor();
    await page.locator('#footer').waitFor({ state: 'attached' });
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    if (reduced) {
      assert.equal(await page.evaluate(runningLoops), 0);
      assert.equal(await page.locator('.project-loop').count(), 0);
      console.log(width, 'reduced motion passed');
      return;
    }
    await page.waitForFunction(runningLoops);
    if (width < 768) await page.locator('header button:has-text("ID")').first().click();
    await page.locator('header button[aria-expanded]').click();
    const menu = page.locator('[role=dialog]:visible');
    await menu.waitFor();
    assert.equal(await menu.getByRole('button', {name: /pause|resume|jeda|lanjutkan/i}).count(), 0);
    await page.keyboard.press('Escape');
    await menu.waitFor({state: 'hidden'});
    await page.waitForFunction(runningLoops);
    // Returning visitors may still have a pause preference from an older build.
    await page.evaluate(() => localStorage.setItem('raka-pause-loops', '1'));
    await page.reload();
    await page.locator('#hero[data-idle]').waitFor();
    await page.locator('#projects article').first().waitFor({ state: 'attached' });
    await page.waitForFunction(runningLoops);
    await page.evaluate(() => document.querySelector('#projects').scrollIntoView());
    for (const [index, id] of projects.entries()) {
      if (width >= 1024) {
        await page.locator('#projects [role=tablist] button').nth(index).click();
      } else {
        await page
          .locator('#projects button[data-cursor=VIEW]:visible')
          .nth(index)
          .evaluate((el) => el.scrollIntoView({ block: 'center' }));
      }
      await page.waitForFunction(
        (project) =>
          Array.from(document.querySelectorAll('[data-preview]')).some(
            (el) =>
              el.dataset.preview === project &&
              el.offsetWidth &&
              getComputedStyle(el).animationPlayState === 'running' &&
              Number(getComputedStyle(el).opacity) > 0.5,
          ),
        id,
      );
    }
    const button = page.locator(
      '#projects article:has([data-preview=royale]):visible button[data-cursor=VIEW]',
    );
    await button.click();
    await page.locator('dialog[open]').waitFor();
    assert.equal(await page.evaluate(runningLoops), 0);
    await page.keyboard.press('Escape');
    await page.locator('dialog[open]').waitFor({ state: 'hidden' });
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('#hero[data-idle]').waitFor();
    assert.deepEqual(errors, []);
    console.log(width, 'menu, automatic motion after reload, all previews and dialog passed');
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
  try {
    await Promise.all([
      check(browser, 1440, false),
      check(browser, 390, false),
      check(browser, 360, true),
    ]);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

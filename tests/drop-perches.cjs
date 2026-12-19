const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function check(browser, width) {
  const touch = width < 768;
  const page = await browser.newPage({
    viewport: {width, height: 820}, hasTouch: touch,
    reducedMotion: width === 360 ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const url = process.argv[2] || 'http://127.0.0.1:4184/';
  await page.goto(url);
  const pet = page.locator('.raka-pet');
  await pet.waitFor();
  await page.waitForTimeout(1300);
  const dropOn = async (selector, feet, below = false) => {
    const target = page.locator(selector).first();
    const box = await target.boundingBox();
    const origin = await pet.boundingBox();
    const from = { x: origin.x+origin.width/2, y: origin.y+origin.height/2 };
    const to = { x: box.x+box.width/2, y: feet ? box.y-origin.height*.45 : box.y+box.height/2 };
    if (below) to.y = box.y + box.height + 10;
    if (touch) {
      const session = await page.context().newCDPSession(page);
      const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent',{ type, touchPoints });
      await send('touchStart',[from]);
      await send('touchMove',[to]);
      if (below) await page.waitForTimeout(250);
      await send('touchEnd',[]);
      await session.detach();
    } else {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, {steps: 7});
      if (below) await page.waitForTimeout(250);
      await page.mouse.up();
    }
    await page.locator(below ? '.raka-pet[data-pose=idle]' : '.raka-pet[data-pose=sit]')
      .waitFor({timeout: 1600});
    if (below) {
      assert.ok(await target.evaluate(el => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
      }), 'Free drop blocked the release link');
      return;
    }
    const landed = await pet.boundingBox();
    const surface = await target.boundingBox();
    assert.equal(await pet.getAttribute('data-pose'), 'sit');
    assert.ok(Math.abs(landed.y+landed.height*.97-surface.y) <= 4);
    assert.ok(landed.x+landed.width/2 >= surface.x && landed.x+landed.width/2 <= surface.x+surface.width);
    assert.equal(page.url(), new URL(url).href);
  };
  await dropOn('#hero h1 .whitespace-nowrap', false);
  await dropOn('#hero a.hero-bottom-item', true);
  await page.locator('#hero a.hero-bottom-item').first().click({trial:true});
  await dropOn('#hero a[href="#experience"]', false);
  await dropOn('#hero a.hero-bottom-item', false, true);
  assert.deepEqual(errors, []);
  console.log(width, 'pointer and feet drop targets passed');
  await page.close();
}
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try { await Promise.all([1440,390,360].map(w=>check(b,w))); }
  finally { await b.close(); }
})();

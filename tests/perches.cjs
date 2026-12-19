const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function check(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: 820 }, hasTouch: width < 768,
    reducedMotion: width === 360 ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(10000);
  await page.goto(process.argv[2] || 'http://127.0.0.1:4184');
  const pet = page.locator('.raka-pet');
  await pet.waitFor();
  const scroll = section => page.evaluate(id => {
    window.scrollBy(0, document.getElementById(id).getBoundingClientRect().top - 260);
  }, section);
  const pose = name => page.locator('.raka-pet[data-pose=' + name + ']').waitFor();
  const under = () => pet.evaluate(el => {
    const box = el.getBoundingClientRect();
    const node = document.elementFromPoint(box.x + box.width/2, box.bottom + 4);
    return [node.closest('section,footer')?.id, node.closest('a,button')?.tagName];
  });
  assert.equal(await pet.locator('canvas').count(), 0);
  await page.evaluate(() => window.scrollTo(0, 110));
  if (width === 360) {
    await scroll('about');
    await page.waitForTimeout(1600);
    assert.equal(await pet.getAttribute('data-pose'), 'idle');
    assert.equal(await pet.getAttribute('data-perched'), null);
  } else {
    await pet.evaluate(el => {
      const sprite = el.firstElementChild;
      const audit = window.petAudit = { poses: [], faded: false, minTop: Infinity };
      function sample() {
        const pose = el.dataset.pose;
        if (audit.poses.at(-1) !== pose) audit.poses.push(pose);
        audit.faded ||= getComputedStyle(el).opacity !== '1' || getComputedStyle(sprite).opacity !== '1';
        audit.minTop = Math.min(audit.minTop, sprite.getBoundingClientRect().top);
        requestAnimationFrame(sample);
      }
      sample();
    });
    await pose('jump');
    // A new scroll mid-flight must not start a second crouch in the air.
    await page.waitForTimeout(85);
    await scroll('capabilities');
    await page.waitForFunction(() => {
      const pet = document.querySelector('.raka-pet');
      const r = pet.getBoundingClientRect();
      return pet.dataset.pose === 'sit' &&
        document.elementFromPoint(r.x + r.width/2, r.bottom + 4)?.closest('#capabilities');
    });
    await page.evaluate(() => window.scrollTo(0, 110));
    await pose('jump');
    await pose('sit');
    assert.ok(await pet.getAttribute('data-perched'));
    const frames = await pet.evaluate(async el => {
      const offsets = new Set();
      for (let i = 0; i < 12; i++) {
        offsets.add(el.firstElementChild.style.backgroundPosition);
        await new Promise(resolve => setTimeout(resolve, 80));
      }
      return offsets.size;
    });
    assert.ok(frames >= 7, 'Seated legs swing continuously');
    const first = await under();
    await page.evaluate(() => window.scrollBy(0, 14));
    await page.waitForTimeout(300);
    assert.deepEqual(await under(), first, 'Stays on the sticky hero during small scrolls');
    for (const id of ['about','experience','capabilities']) {
      await scroll(id);
      await page.waitForTimeout(45);
    }
    await pose('jump');
    await pose('sit');
    const [section, control] = await under();
    assert.equal(section, 'capabilities');
    if (width === 1440) {
      assert.equal(control, 'A');
      await page.locator('#capabilities a[href="#contact"]').first().click({trial:true});
    }
    await scroll('projects');
    await pose('jump');
    await pose('sit');
    assert.equal((await under())[0], 'projects');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await scroll('about');
    await pose('jump');
    await pose('sit');
    assert.equal((await under())[0], 'about');
    await page.evaluate(() => window.scrollTo(0, 0));
    await pose('jump');
    await pose('sit');
    const audit = await page.evaluate(() => window.petAudit);
    assert.equal(audit.faded, false);
    assert.ok(audit.minTop >= 60, 'Mini Raka stays below the navigation bar');
    assert.ok(audit.poses.includes('prepare'));
    audit.poses.forEach((pose, i) => {
      if (pose === 'jump' && i > 0) assert.equal(audit.poses[i-1], 'prepare');
      if (pose === 'jump') assert.ok(['settle','fall','land'].includes(audit.poses[i+1]), audit.poses.join(' '));
    });
    if (width === 390) {
      await page.evaluate(() => window.scrollTo(0, 1100));
      await pose('jump');
      await pose('sit');
      const copy = page.locator('#about button[data-cursor="COPY"]');
      const button = await copy.boundingBox();
      const body = await pet.boundingBox();
      assert.ok(button.y < 820 && button.y > 0, 'Copy Email is visible');
      assert.ok(body.x + body.width <= button.x || body.x >= button.x + button.width ||
        body.y + body.height * 1.2 <= button.y || body.y >= button.y + button.height,
        'Leave the Copy Email button clear, including swinging feet');
    }
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(width, 'perches passed');
}

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try { await Promise.all([1440,390,360].map(width => check(browser, width))); }
  finally { await browser.close(); }
})();

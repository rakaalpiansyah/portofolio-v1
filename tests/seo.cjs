// Run against the Vite production preview with Playwright on NODE_PATH.
const { chromium } = require('playwright');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const preview = process.argv[2] || 'http://127.0.0.1:4173';
const canonical = 'https://rakaalpiansyah.site/';
let browser;
before(async () => { browser = await chromium.launch({ channel: 'chrome' }); });
after(async () => browser?.close());

async function checkMetadata(page, lang) {
  const meta = selector => page.locator(selector).getAttribute('content');
  const title = await page.title();
  const description = await meta('meta[name="description"]');
  assert.match(title, /Raka Alpiansyah.*Software & AI Engineer/);
  assert.match(description, lang === 'id' ? /di Bandung/ : /in Bandung/);
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), canonical);
  assert.equal(await meta('meta[property="og:url"]'), canonical);
  assert.equal(await meta('meta[property="og:locale"]'), lang === 'id' ? 'id_ID' : 'en_US');
  assert.equal(await meta('meta[property="og:locale:alternate"]'), lang === 'id' ? 'en_US' : 'id_ID');
  for (const [key, expected] of Object.entries({ title, description, image: canonical + 'og-image.jpg' })) {
    assert.equal(await meta('meta[property="og:' + key + '"]'), expected);
    assert.equal(await meta('meta[name="twitter:' + key + '"]'), expected);
  }
  return { title, description };
}

test('static HTML, profile graph, sitemap and image URLs agree without JavaScript', async t => {
  const page = await browser.newPage({ baseURL: preview, javaScriptEnabled: false });
  t.after(() => page.close());
  await page.goto(preview, { waitUntil: 'domcontentloaded' });
  const { title, description } = await checkMetadata(page, 'id');
  assert.match(await page.locator('h1').innerText(), /Raka Alpiansyah/);
  assert.doesNotMatch(await page.locator('meta[name=robots]').getAttribute('content'), /noindex/i);
  const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
  const find = type => graph.find(node => node['@type'] === type);
  const profile = find('ProfilePage');
  assert.equal(profile.url, canonical);
  assert.equal(profile.name, title);
  assert.equal(profile.description, description);
  assert.equal(profile.mainEntity['@id'], find('Person')['@id']);
  assert.equal(profile.isPartOf['@id'], find('WebSite')['@id']);
  assert.equal(profile.mentions['@id'], find('ItemList')['@id']);
  const projects = find('ItemList').itemListElement;
  assert.equal(projects.length, 6);
  assert.equal(projects.length, await page.locator('main section li a').count());
  const robots = await page.request.get('/robots.txt');
  assert.ok((await robots.text()).includes('Sitemap: ' + canonical + 'sitemap.xml'));
  await page.goto('/sitemap.xml');
  const urls = await page.evaluate(() => Array.from(document.getElementsByTagNameNS('*', 'url'), url => ({
    loc: url.getElementsByTagName('loc')[0].textContent,
    modified: url.getElementsByTagName('lastmod')[0].textContent,
    images: Array.from(url.getElementsByTagNameNS('http://www.google.com/schemas/sitemap-image/1.1', 'loc'),
      img => img.textContent),
  })));
  const home = urls.find(url => url.loc === canonical);
  assert.equal(home.modified, profile.dateModified.slice(0, 10));
  for (const url of [profile.primaryImageOfPage.url, ...projects.map(({ item }) => item.image)]) {
    assert.ok(home.images.includes(url), url);
  }
  for (const url of home.images) {
    const response = await page.request.head(new URL(url).pathname);
    assert.equal(response.status(), 200, url);
    assert.match(response.headers()['content-type'], /^image\//, url);
  }
});

test('contact links show the profile owner and match the structured data', async t => {
  for (const [lang, width] of [['id', 360], ['en', 1440]]) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });
    t.after(() => page.close());
    await page.goto(new URL('/?lang=' + lang, preview).href, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#contact a');
    const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
    const person = graph.find(node => node['@type'] === 'Person');
    for (const [platform, url] of [
      ['GitHub', 'https://github.com/rakaalpiansyah'],
      ['LinkedIn', 'https://www.linkedin.com/in/rakaalpiansyah'],
    ]) {
      assert.ok(person.sameAs.includes(url));
      const link = page.locator(`#contact a[href="${url}"]`);
      assert.equal((await link.textContent()).trim(), platform + ' / ' + person.name);
      assert.doesNotMatch(await link.getAttribute('rel'), /nofollow/);
      assert.ok(await link.evaluate(a => a.scrollWidth <= a.clientWidth));
    }
  }
});

test('English deep link and language switch keep a single canonical URL', async t => {
  const page = await browser.newPage({ locale: 'id-ID', reducedMotion: 'reduce' });
  t.after(() => page.close());
  await page.goto(new URL('/?lang=en', preview).href, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('html[lang=en] #hero h1');
  await page.waitForSelector('#footer', { state: 'attached' });
  const en = await checkMetadata(page, 'en');
  await page.getByRole('button', { name: 'ID', exact: true }).first().click();
  await page.waitForSelector('html[lang=id] #hero h1');
  const id = await checkMetadata(page, 'id');
  assert.notEqual(en.title, id.title);
});

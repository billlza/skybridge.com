import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';

const host = '127.0.0.1';
const running = '[data-renderer="webgl"][data-motion="running"]';

function origin(server) {
  const address = server.httpServer.address();
  assert.ok(address && typeof address === 'object', 'The local Vite server must be listening');
  return 'http://' + host + ':' + address.port;
}

async function checkHomepage(page, url) {
  await page.goto(url);
  assert.match(await page.locator('#home-title').innerText(), /云桥司南/);
  await page.locator('.atlas-hero__art' + running).waitFor();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.atlas-hero__art[data-motion="reduced"]').waitFor();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('.atlas-hero__art' + running).waitFor();

  const curves = new Set();
  for (const name of ['直连', '中继', '备用路径']) {
    const button = page.getByRole('button', { name, exact: true });
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    const path = await page.locator('.atlas-routes__active path').getAttribute('d');
    assert.ok(path, 'The selected route must draw a curve');
    curves.add(path);
  }
  assert.equal(curves.size, 3, 'Each route must select a distinct curve');
  await page.locator('.atlas-footer').scrollIntoViewIfNeeded();
  await page.locator('.atlas-footer__art' + running).waitFor();
  await page.locator('.atlas-hero__art[data-motion="paused"]').waitFor();
  await page.getByRole('link', { name: '预约演示' }).click();
  await page.waitForURL(url + '/contact');
  await page.getByRole('heading', { level: 1, name: /联系/ }).waitFor();
  assert.equal(await page.evaluate(() => window.scrollY), 0);
}

async function measureIdle(page, label) {
  await page.locator('.nebula-field' + running).waitFor();
  await page.getByRole('button', { name: 'Check idle layers' }).click();
  const reading = JSON.parse(await page.getByLabel('Idle layer result').innerText());
  console.log(label, JSON.stringify(reading));
  assert.equal(reading.passed, true, 'The cloud landmarks must separate while the needle stays fixed');
  return reading.width;
}

async function checkFixture(page, url) {
  await page.goto(url + '/tests/nebula-field.html');
  await page.waitForFunction(() => {
    const content = document.querySelector('output')?.textContent;
    if (!content) return false;
    const sample = JSON.parse(content);
    return sample.motion === 'running' && sample.error === 0 && sample.pixels?.changes > 0;
  });
  const desktopWidth = await measureIdle(page, 'Desktop');
  await page.getByRole('button', { name: 'Resize' }).click();
  const narrowWidth = await measureIdle(page, 'Narrow');
  assert.ok(narrowWidth < desktopWidth, 'Resize must exercise a smaller drawing buffer');

  await page.getByRole('button', { name: 'Lose context' }).click();
  await page.locator('.nebula-field[data-renderer="context-lost"]').waitFor();
  await page.getByRole('button', { name: 'Restore context' }).click();
  await page.locator('.nebula-field' + running).waitFor();
  await page.getByRole('button', { name: 'Resize' }).click();
  assert.equal(await measureIdle(page, 'Restored'), desktopWidth);
}

let production, fixture, browser;
try {
  production = await preview({ preview: { host, port: 4330 } });
  fixture = await createServer({ server: { host, port: 4331 } });
  await fixture.listen();
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: {width: 1280, height: 720}, reducedMotion: 'no-preference' });
  page.setDefaultTimeout(25_000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await checkHomepage(page, origin(production));
  await checkFixture(page, origin(fixture));
  assert.deepEqual(errors, [], 'The browser reported errors');
} finally {
  await Promise.all([browser?.close(), fixture?.close(), production?.close()]);
}

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');

async function verify(browser, width, height) {
  const url = process.env.CARD_URL || 'http://127.0.0.1:8080/';
  const local = url.startsWith('file:');
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 600 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(5000);
  const shot = async name => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.equal(overflow, 0, name + ' overflows horizontally');
    if (!process.env.SCREENSHOTS) return;
    await page.waitForTimeout(550);
    await page.screenshot({ path: process.env.SCREENSHOTS + '/' + name + width + '.png' });
  };
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => document.getElementById('dedication').textContent.includes('누나'));
  await shot('home');
  await page.click('#audio');
  assert.equal(await page.getAttribute('#audio', 'aria-pressed'), 'true');
  await page.click('#audio');
  await page.click('#cat');
  await page.waitForSelector('#greeting');
  await page.click('#help');
  await page.waitForSelector('dialog[open]');
  await page.keyboard.press('Escape');
  if (width < 600) await page.tap('#start');
  else await page.click('#start');
  await shot('game');
  const cards = page.locator('.tile');
  const ids = () => page.locator('.front img').evaluateAll(images => images.map(i => i.src));
  const initial = await ids();
  assert.equal(await cards.count(), 8);
  await cards.first().focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await cards.nth(1).evaluate(b => b === document.activeElement), true);
  await page.keyboard.press('Enter');
  await cards.nth(1).click({ force: true });
  assert.equal(await page.locator('.flipped').count(), 1);
  await cards.nth(initial.findIndex(i => i !== initial[1])).click();
  await page.waitForSelector('.flipped', { state: 'detached' });
  await page.click('#shuffle');
  const names = await ids();
  const unique = [...new Set(names)];
  assert.equal(unique.length, 4);
  for (const [i, name] of unique.entries()) {
    await cards.nth(names.indexOf(name)).click();
    await cards.nth(names.lastIndexOf(name)).click();
    assert.equal(await page.locator('.found').count(), (i + 1) * 2);
    if (i === 2) await shot('matches');
  }
  await page.waitForSelector('#delivery');
  await shot('delivery');
  if (!local) {
    await page.route('**/api/letter', route => route.fulfill({ status: 403 }), { times: 1 });
    await page.click('#open');
    await page.getByText(/초대 링크가 필요해/).waitFor();
  }
  await page.click('#open');
  await page.waitForSelector('#letter');
  await shot('paper');
  const original = process.env.SAMPLE_TEXT || fs.readFileSync('private/letter.txt', 'utf8');
  const exact = text => text.replace(/\r?\n+/g, '\n').trim();
  const displayed = (await page.locator('#prose p').allTextContents()).join('\n');
  assert.equal(exact(displayed), exact(original));
  // Saving halfway through a letter must still paint every line, including the ending.
  const scroll = page.locator('.paper-scroll');
  const before = await scroll.evaluate(element => {
    element.scrollTop = element.scrollHeight / 2;
    return element.scrollTop;
  });
  await page.evaluate(() => {
    window.printedLines = [];
    const originalDraw = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(text, ...args) {
      window.printedLines.push(text);
      return originalDraw.call(this, text, ...args);
    };
  });
  const download = page.waitForEvent('download');
  await page.click('#save');
  const image = await download;
  assert.equal(image.suggestedFilename(), '크리스마스 편지.png');
  const png = fs.readFileSync(await image.path());
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.ok(png.readUInt32BE(16) >= width);
  assert.ok(png.readUInt32BE(20) > await scroll.evaluate(element => element.scrollHeight));
  const rendered = await page.evaluate(() => window.printedLines.join(''));
  const compact = text => text.replace(/\s/g, '');
  assert.ok(compact(rendered).includes(compact(original)), 'Incomplete PNG letter');
  assert.equal(await scroll.evaluate(element => element.scrollTop), before);
  assert.equal(await page.isEnabled('#save'), true);
  await page.click('#letter .go-home');
  await page.click('#reread');
  await page.waitForSelector('#letter');
  await page.click('#letter .go-home');
  await page.click('#start');
  assert.equal(await page.locator('.found').count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS ' + width + 'x' + height);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  try {
    await Promise.all([[1440,900], [390,844], [320,568], [844,390]].map(args => verify(browser, ...args)));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

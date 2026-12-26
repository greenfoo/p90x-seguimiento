// Prueba opcional de integración. Véase ANIMATIONS.md.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(resolve(__dirname, '../index.html')).href);
    await page.locator('td.cell[data-day="7"]').first().click();
    await page.locator('.ex-toggle').first().click();
    assert.equal(await page.locator('.ex-toggle').first().getAttribute('aria-expanded'), 'true');
    const phase = () => page.evaluate(() => [...activeAnims][0].playback.phase);
    const start = await phase();
    await page.waitForTimeout(150);
    assert.notEqual(start, await phase());

    await page.getByRole('button', { name: 'Pausar Standard Push-Ups', exact: true }).click();
    const paused = await phase();
    await page.waitForTimeout(120);
    assert.equal(paused, await phase());
    assert.equal(await page.evaluate(() => rafId), null);
    await page.getByRole('combobox', { name: 'Velocidad de Standard Push-Ups', exact: true }).selectOption('0.5');
    await page.getByRole('button', { name: 'Reproducir Standard Push-Ups', exact: true }).click();
    await page.waitForTimeout(100);
    assert.notEqual(paused, await phase());
    await page.locator('.ex-toggle').first().click();
    assert.equal(await page.evaluate(() => activeAnims.size), 0);
    assert.equal(await page.evaluate(() => rafId), null);

    const report = await page.evaluate(() => {
      const names = [...new Set(Object.values(EXERCISES).flat().map(e => e[0]))];
      let frames = 0;
      for (const name of names) {
        const row = document.createElement('div'), btn = document.createElement('button');
        exRows.append(row);
        toggleDemo(row, btn, name);
        for (const anim of activeAnims) {
          for (const phase of [0, .125, .25, .375, .5, .625, .75, .875]) {
            anim.playback.phase = phase;
            drawAnim(anim);
            frames++;
          }
        }
        if (/NaN|Infinity/.test(demoByRow.get(row).innerHTML)) throw Error(name);
        toggleDemo(row, btn, name);
        row.remove();
      }
      return { exercises: names.length, frames };
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.ex-toggle').first().click();
    assert.equal(await page.evaluate(() => [...activeAnims][0].playback.paused), true);
    assert.equal(await page.evaluate(() => rafId), null);
    await page.setViewportSize({ width: 390, height: 844 });
    const bounds = await page.locator('#popover').boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 390);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => activeAnims.size), 0);
    assert.equal(await page.evaluate(() => rafId), null);
    assert.deepEqual(errors, []);
    console.log('Navegador OK:', report, '· pausa, velocidad, cierre, móvil y movimiento reducido');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

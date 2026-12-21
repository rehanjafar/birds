import { withBrowser, ready } from './browser.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
await withBrowser(async (browser, url) => {
  const p = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  p.setDefaultTimeout(10000)
  await ready(p, url + '?capture=1')
  assert.ok(!(await p.isVisible('#fallback')))
  const shot = async (name) => p.screenshot({ path: 'captures/' + name + '.png' })
  const seek = (t) => p.evaluate((t) => window.birds.seek(t), t)
  const click = (selector) => p.locator(selector).first().click()
  const value = () => p.textContent('#percent')
  assert.equal(await value(), '40.0%')
  await shot('workspace')
  const checkProjection = async () => {
    const error = await p.evaluate(() => window.birds.roundTrip())
    assert.ok(error !== null && error < 1e-7)
  }
  await checkProjection()
  await click('[data-state="closed"]')
  assert.equal(await value(), '0.0%')
  await click('[data-state="open"]')
  await click('[data-mode="compare"]')
  assert.ok(await p.isVisible('#split'))
  await checkProjection()
  assert.equal(await p.locator('.point:visible').count(), 2)
  const pt = await p.locator('.point').first().boundingBox()
  await p.mouse.move(pt.x + 8, pt.y + 8)
  await p.mouse.down()
  await p.mouse.move(pt.x + 52, pt.y - 48)
  await p.mouse.up()
  assert.notEqual(await value(), '40.0%')
  await click('#reset')
  await click('#evidence')
  await click('#records [data-source="open"]')
  assert.match(await p.textContent('dialog'), /Sullivan/)
  await p.keyboard.press('Escape')
  await click('#analysis')
  assert.ok(await p.isVisible('#plot'))
  await click('#scene')
  await click('[data-layer="furniture"]')
  assert.equal(await p.getAttribute('[data-layer="furniture"]', 'aria-pressed'), 'false')
  await click('[data-layer="furniture"]')
  for (const id of ['png', 'json', 'csv']) {
    await click('#export')
    const [download] = await Promise.all([p.waitForEvent('download'), click('#' + id)])
    const data = await readFile(await download.path())
    if (id === 'png') assert.equal(data.readUInt32BE(), 0x89504e47)
    if (id === 'csv') assert.equal(data.toString().split('\n').length, 122)
    if (id === 'json') assert.equal(JSON.parse(data).rooms.units, 'relative')
  }
  await click('#play')
  await p.waitForTimeout(460)
  await click('#play')
  assert.ok(await p.isVisible('#caption'))
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.textContent('#time'), '0:12')
  for (const [width, height] of [
    [1440, 900],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height })
    for (const t of [4, 21, 33, 48, 65, 83]) {
      await seek(t)
      await shot('review-' + width + '-' + t)
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
  }
  await p.setViewportSize({ width: 390, height: 844 })
  await click('#reset')
  await click('[data-mode="compare"]')
  await click('#choose [data-state="closed"]')
  assert.equal(await value(), '0.0%')
  await shot('phone')
  await p.setViewportSize({ width: 1440, height: 900 })
  await p.context().setOffline(true)
  await ready(p, pathToFileURL(resolve('dist/Birds.html')).href + '?capture=1')
  await click('[data-mode="plan"]')
  assert.equal(await value(), '40.0%')
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (k, ...args) {
      return k === 'webgl2' ? null : get.call(this, k, ...args)
    }
  })
  await p.reload()
  await p.waitForSelector('#fallback')
  await click('[data-state="closed"]')
  assert.equal(await value(), '0.0%')
  await shot('fallback')
  assert.deepEqual(errors, [])
  console.log(
    'PASS — workspace, A/B, drag, sources, analysis, layers, exports, tour, keyboard, 12 chapter frames, mobile, offline HTML, fallback',
  )
})

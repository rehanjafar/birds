import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('captures', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--enable-unsafe-swiftshader', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(7500)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e)
    console.error(e)
  })
  page.on('console', (e) => {
    if (e.type() === 'error') console.error(e.text())
  })
  await page.context().setOffline(true)
  await page.goto(pathToFileURL('dist/Birds.html').href)
  await page.waitForFunction(() => window.birds !== undefined)
  const act = (key) => page.locator('[data-act="' + key + '"]').click()
  const shot = async (name) => {
    await page.waitForTimeout(200)
    await page.screenshot({ path: 'captures/' + name + '.png' })
  }
  await shot('workspace')
  await act('person=0')
  await act('personRoute')
  assert.equal(await page.evaluate(() => window.birds.state.field), 1)
  await shot('density')
  await act('reset')
  assert.equal(await page.isVisible('#failure'), false)
  await act('compare')
  await shot('paired')
  assert.equal(await page.evaluate(() => window.birds.results.length), 2)
  await act('compare')
  for (let i = 1; i <= 5; i++) {
    await act('mode=' + i)
    await shot('mode' + i)
    if (i === 1) {
      await page.locator('[data-key=levelId]').first().selectOption('0')
      await act('compare')
      assert.equal(await page.evaluate(() => window.birds.results[1][1].rays.hits), 0)
      await shot('door')
      await act('compare')
    }
    if (i === 4) {
      await page
        .locator('#trace')
        .setInputFiles({
          name: 'fixture.csv',
          mimeType: 'text/csv',
          buffer: Buffer.from('ms,N\n-2,1\n-1,1\n0,1\n10,101\n20,1'),
        })
      await page.waitForFunction(() =>
        document.querySelector('#traceout').textContent.includes('1.0000'),
      )
    }
  }
  await page.locator('[data-key=levelId]').first().selectOption('3')
  await act('view=2')
  await shot('site')
  await act('reset')
  await act('export')
  for (const id of ['json', 'csv']) {
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#' + id)])
    assert.ok(await download.path())
    if (id === 'json') await page.locator('#restore').setInputFiles(await download.path())
    if (id === 'json') await act('export')
  }
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('mobile')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  assert.deepEqual(errors, [])
  console.log('Offline Chromium checks passed')
} finally {
  await browser.close()
}

import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
export async function withBrowser(run) {
  const server = await preview({ preview: { host: '127.0.0.1', port: 4180 } })
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    await mkdir('captures', { recursive: true })
    await run(browser, server.resolvedUrls.local[0])
  } finally {
    await browser.close()
    await server.close()
  }
}
export async function ready(page, url) {
  await page.goto(url)
  await page.waitForFunction(() => window.birds)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => document.querySelector('#world').clientWidth > 0)
}

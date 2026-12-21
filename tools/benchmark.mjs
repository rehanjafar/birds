import { withBrowser, ready } from './browser.mjs'
await withBrowser(async (browser, url) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  await ready(page, url + '?capture=1')
  await page.click('[data-mode="compare"]')
  console.log(
    await page.evaluate(async () => {
      const canvas = document.querySelector('#world'),
        gl = canvas.getContext('webgl2')
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unavailable'
      let frames = 0
      const start = performance.now()
      do {
        await new Promise(requestAnimationFrame)
        window.birds.orbit(-1 + ((performance.now() - start) * Math.PI) / 15000)
        frames++
      } while (performance.now() - start < 30000)
      const elapsed = (performance.now() - start) / 1000
      return { gpu, frames, elapsed, fps: frames / elapsed }
    }),
  )
})

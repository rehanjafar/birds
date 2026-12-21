import { withBrowser, ready } from './browser.mjs'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { shot } from '../src/analysis.ts'
const fps = Number(process.env.FPS || 24)
if (!Number.isInteger(fps) || fps < 1 || fps > 60) throw Error('Use integer FPS from 1 to 60')
await withBrowser(async (browser, url) => {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 810 },
    deviceScaleFactor: 4 / 3,
  })
  await ready(page, url + '?capture=film')
  if (await page.isVisible('#fallback')) throw Error('Film requires WebGL 2')
  const times = [3, 21, 32, 50, 65, 83]
  for (const [i, t] of times.entries()) {
    await page.evaluate((t) => window.birds.seek(t), t)
    await page.screenshot({ path: 'captures/study-' + (i + 1) + '.png' })
  }
  if (process.argv.includes('--stills')) return
  const proc = spawn(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-vcodec',
      'mjpeg',
      '-i',
      'pipe:0',
      '-pix_fmt',
      'yuv420p',
      '-c:v',
      'libx264',
      '-threads',
      '3',
      '-preset',
      'veryfast',
      '-crf',
      '17',
      '-movflags',
      '+faststart',
      'captures/Birds.mp4',
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
  const done = once(proc, 'close')
  let prev, frame
  for (let i = 0; i < 90 * fps; i++) {
    const t = i / fps
    const { time, ...shotState } = shot(t)
    const key = JSON.stringify(shotState)
    if (prev !== key) {
      await page.evaluate((t) => window.birds.seek(t), t)
      frame = await page.screenshot({ type: 'jpeg', quality: 95 })
      prev = key
    }
    if (!proc.stdin.write(frame)) await once(proc.stdin, 'drain')
    if (i % (fps * 5) === 0) console.log('Rendered through', t, 'seconds', new Date().toISOString())
  }
  proc.stdin.end()
  if ((await done)[0] !== 0) throw Error('Encoder failed')
})

// Replayable walkthrough. Capture the browser states and assemble a short local film.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import './check.mjs'
if (!process.argv.includes('--stills')) {
  const scenes = ['workspace', 'paired', 'mode1', 'mode2', 'mode3', 'mode4', 'mode5', 'site']
  writeFileSync(
    'captures/film.txt',
    scenes.map((k) => "file '" + k + ".png'\nduration 5\n").join('') + "file 'site.png'\n",
  )
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    'captures/film.txt',
    '-vf',
    'fps=24',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    'captures/Birds.mp4',
  ])
}

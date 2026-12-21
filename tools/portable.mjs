// Produce a double-clickable offline copy. Vite keeps all application code in a single module.
import { readFileSync, writeFileSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
let html = read('dist/index.html')
const licenses = [
  'three',
  'lucide',
  '@fontsource-variable/inter',
  '@fontsource-variable/source-serif-4',
  '@fontsource/ibm-plex-mono',
]
  .map((name) => name + '\n' + read('node_modules/' + name + '/LICENSE'))
  .join('\n\n')
html = html
  .replace(
    /<script type="module" crossorigin src="\.\/(.*?)"><\/script>/,
    (_, p) =>
      '<script type="module">' + read('dist/' + p).replaceAll('</script', '<\\/script') + '</script>',
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="\.\/(.*?)">/,
    (_, p) =>
      '<style>' +
      read('dist/' + p).replace(
        /url\(\.\/(.*?)\)/g,
        (_, asset) =>
          'url(data:font/' +
          asset.split('.').pop() +
          ';base64,' +
          readFileSync('dist/assets/' + asset).toString('base64') +
          ')',
      ) +
      '</style>',
  )
  .replace(
    '</body>',
    () => '<pre hidden>' + licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</pre></body>',
  )
if (html.includes('./assets/') || !html.includes('<style>') || !html.includes('<script type="module">'))
  throw Error('Expected one portable bundle')
writeFileSync('dist/Birds.html', html)
writeFileSync('dist/NOTICES.txt', licenses)

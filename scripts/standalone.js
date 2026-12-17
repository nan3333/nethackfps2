import { build } from 'vite'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
// A single local file for playtesting. The normal Vite build stays split for Pages.
const result = await build({
  configFile: false,
  build: {
    write: false,
    assetsInlineLimit: Infinity,
    cssCodeSplit: false,
    rollupOptions: { input: 'src/main.js', output: { format: 'iife', inlineDynamicImports: true } },
    chunkSizeWarningLimit: 650,
  },
})
const js = result.output.find((v) => v.type === 'chunk').code
const css = result.output.find((v) => v.fileName.endsWith('.css')).source
const logo = (await readFile('sigil.svg')).toString('base64')
const license = await readFile('node_modules/three/LICENSE', 'utf8')
const fontLicense = await readFile('public/Jersey-15-LICENSE.txt', 'utf8')
const template = await readFile('index.html', 'utf8')
const entry = /<script type="module" id="game-entry">[\s\S]*?<\/script>/
if (!entry.test(template)) throw new Error('Missing game entry in index.html')
const html = template
  .replace('./sigil.svg', 'data:image/svg+xml;base64,' + logo)
  .replace(
    entry,
    () =>
      '<style>' +
      css +
      '</style>\n<!-- Three.js\n' +
      license +
      '\nJersey 15\n' +
      fontLicense +
      '-->\n<script>' +
      js.replaceAll(/<\/script/gi, '<\\/script') +
      '</script>'
  )
await mkdir('play', { recursive: true })
await writeFile('play/NetHack FPS II.html', html)

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const html = await readFile(resolve(dist, 'index.html'), 'utf8')
const jsTag = html.match(/<script[^>]*src="([^"]+\.js)"[^>]*><\/script>/)
const cssTag = html.match(/<link[^>]*href="([^"]+\.css)"[^>]*>/)
if (!jsTag || !cssTag) throw new Error('Missing bundle in Vite output')
const js = await readFile(resolve(dist, jsTag[1]), 'utf8')
const css = await readFile(resolve(dist, cssTag[1]), 'utf8')
const license = await readFile(resolve(root, 'node_modules/three/LICENSE'), 'utf8')
const inlined = html
  .replace(
    jsTag[0],
    () =>
      '<script type="module">\n/*! Three.js\n' +
      license +
      '\n*/\n' +
      js.replace(/<\/script/gi, '<\\/script') +
      '\n</script>'
  )
  .replace(cssTag[0], () => '<style>\n' + css + '\n</style>')
if (/<(script|link)[^>]+(src|href)="(?!data:)[^"]+"/.test(inlined)) throw new Error('Found external dependency')
const output = resolve(root, 'artifacts/WINDSEEKER.html')
await mkdir(dirname(output), { recursive: true })
await writeFile(output, inlined)
const release = resolve(root, 'release')
await mkdir(release, { recursive: true })
await writeFile(resolve(release, 'WINDSEEKER.html'), inlined)
await writeFile(resolve(release, '试玩说明.txt'), '\ufeff' + (await readFile(resolve(root, 'PLAY.txt'), 'utf8')))
await writeFile(resolve(dist, 'THREE-LICENSE.txt'), license)
console.log('Offline game at', output, '(' + Math.ceil(Buffer.byteLength(inlined) / 1024) + ' KiB)')

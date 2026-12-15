/** Build both halves, wrap the client for the module table, and typecheck. */

import { build } from 'esbuild'
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const dist = join(root, 'dist')

const check = spawnSync(join(root, 'node_modules', '.bin', 'tsc'), ['--noEmit'], { cwd: root, stdio: 'inherit' })
if (check.status !== 0) process.exit(check.status ?? 1)

rmSync(dist, { recursive: true, force: true })
mkdirSync(dist, { recursive: true })

await build({
  entryPoints: [join(root, 'src/host/index.ts')],
  outfile: join(dist, 'index.js'),
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node20',
  packages: 'external',
  sourcemap: true,
  logLevel: 'warning',
})

const tmp = join(dist, 'client.body.cjs')
await build({
  entryPoints: [join(root, 'src/client/main.ts')],
  outfile: tmp,
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  jsx: 'transform',
  external: ['react', 'react-dom', 'react-dom/client'],
  sourcemap: false,
  logLevel: 'warning',
})

const body = readFileSync(tmp, 'utf8')
rmSync(tmp)
const wrapped = `window.__ModuleLoader__.load({
  id: ${JSON.stringify(pkg.name)},
  factory(require) {
    const module = { exports: {} }
    const exports = module.exports
${body}
    return module.exports
  },
})
`
writeFileSync(join(dist, 'client.js'), wrapped)
console.log('built dist/index.js and dist/client.js')

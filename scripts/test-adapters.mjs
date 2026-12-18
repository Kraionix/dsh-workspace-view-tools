/** Bundle the jsdom tests (TSX + React) and run them with node --test. */

import { build } from 'esbuild'
import { spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outdir = join(root, 'test', '.build')
rmSync(outdir, { recursive: true, force: true })
mkdirSync(outdir, { recursive: true })

const entries = readdirSync(join(root, 'test/adapters'))
  .filter(name => name.endsWith('.test.ts'))
  .map(name => name.slice(0, -'.test.ts'.length))
  .sort()
for (const name of entries) {
  await build({
    entryPoints: [join(root, `test/adapters/${name}.test.ts`)],
    outfile: join(outdir, `${name}.test.mjs`),
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    jsx: 'transform',
    external: ['react', 'react-dom', 'react-dom/client', 'jsdom'],
    sourcemap: 'inline',
    logLevel: 'warning',
  })
}

const run = spawnSync(process.execPath, [
  '--max-old-space-size=512',
  '--import', join(root, 'scripts/test-jsdom-setup.mjs'),
  '--test', ...entries.map(name => join(outdir, `${name}.test.mjs`)),
], { cwd: root, stdio: 'inherit' })
process.exit(run.status ?? 1)

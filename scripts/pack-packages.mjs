// Builds the two packages a client outside this repository needs, ready to
// publish (RFC 0116): @tekio/core (the reads and the shapes) and @tekio/client
// (the typed API calls). They are published to npm, in public, as
// @petrovsco/tekio-core and @petrovsco/tekio-client, at this repository's
// version; a client installs them under their own names with an npm alias
// ("@tekio/core": "npm:@petrovsco/tekio-core@2.2.89"), so its imports read as
// they do here.
//
// Inside this repository both stay TypeScript source with no build step. Here
// esbuild compiles every file to ESM (Node cannot load the source's
// extensionless imports) and tsc writes the declarations beside it.
//
//   node scripts/pack-packages.mjs          → .packages/core, .packages/client
//   cd .packages/core && npm publish        (the workflow does this)
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { copyFile, readdir, readFile, rm, writeFile } from 'node:fs/promises'

const root = JSON.parse(await readFile('package.json', 'utf8'))
const OUT = '.packages'

const packages = [
  {
    dir: 'core',
    name: '@petrovsco/tekio-core',
    description: 'Tekiō reads: coverage, readiness, set validation and the grounded constants they stand on',
    exports: { '.': 'index', './catalogue': 'catalogue/index' },
  },
  {
    dir: 'client',
    name: '@petrovsco/tekio-client',
    description: 'Typed client of the Tekiō API, generated from its OpenAPI description',
    exports: { '.': 'index' },
    extra: ['openapi.json'],
  },
]

const sources = async dir => (await readdir(dir, { recursive: true }))
  .filter(f => f.endsWith('.ts') && !f.endsWith('.d.ts'))
  .map(f => `${dir}/${f}`)

await rm(OUT, { recursive: true, force: true })
for (const p of packages) {
  const src = `packages/${p.dir}`
  const out = `${OUT}/${p.dir}`
  const own = JSON.parse(await readFile(`${src}/package.json`, 'utf8'))
  const deps = own.dependencies ?? {}

  // Every source file is its own entry, so the output keeps one module per
  // file and a client's bundler drops what it does not import, as it did when
  // it read the source (one bundled file put all of core on the first paint).
  await build({
    entryPoints: await sources(`${src}/src`),
    outbase: `${src}/src`,
    outdir: `${out}/dist`,
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2020',
    external: Object.keys(deps),
    logLevel: 'warning',
  })
  execFileSync('npx', [
    'tsc', '-p', src, '--noEmit', 'false', '--emitDeclarationOnly', '--declaration',
    '--outDir', `${out}/types`, '--rootDir', `${src}/src`, '--incremental', 'false', '--tsBuildInfoFile', 'null',
  ], { stdio: 'inherit' })

  const exportsMap = Object.fromEntries(Object.entries(p.exports).map(([key, path]) =>
    [key, { types: `./types/${path}.d.ts`, import: `./dist/${path}.js` }]))
  await writeFile(`${out}/package.json`, JSON.stringify({
    name: p.name,
    version: root.version,
    description: p.description,
    license: root.license,
    type: 'module',
    sideEffects: false,
    exports: exportsMap,
    files: ['dist', 'types', ...(p.extra ?? [])],
    ...(Object.keys(deps).length ? { dependencies: deps } : {}),
    repository: { type: 'git', url: 'git+https://github.com/petrovsco/tekio.api.git', directory: src },
    publishConfig: { access: 'public' },
  }, null, 2) + '\n')
  for (const f of ['LICENSE', 'NOTICE']) await copyFile(f, `${out}/${f}`)
  for (const f of p.extra ?? []) await copyFile(`${src}/${f}`, `${out}/${f}`)
  console.log(`${p.name}@${root.version} → ${out}`)
}

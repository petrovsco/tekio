// Builds the two packages a client outside this repository needs, ready to
// publish (RFC 0116): @tekio/core (the reads and the shapes) and @tekio/client
// (the typed API calls). They are published to GitHub Packages as
// @petrovsco/tekio-core and @petrovsco/tekio-client, at this repository's
// version; a client installs them under their own names with an npm alias
// ("@tekio/core": "npm:@petrovsco/tekio-core@2.2.89"), so its imports read as
// they do here.
//
// Inside this repository both stay TypeScript source with no build step. Here
// esbuild bundles each entry into ESM (Node cannot load the source's
// extensionless imports) and tsc writes the declarations beside it.
//
//   node scripts/pack-packages.mjs          → .packages/core, .packages/client
//   cd .packages/core && npm publish        (the workflow does this)
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { copyFile, readFile, rm, writeFile } from 'node:fs/promises'

const root = JSON.parse(await readFile('package.json', 'utf8'))
const OUT = '.packages'

const packages = [
  {
    dir: 'core',
    name: '@petrovsco/tekio-core',
    description: 'Tekiō reads: coverage, readiness, set validation and the grounded constants they stand on',
    entries: { index: 'src/index.ts', catalogue: 'src/catalogue/index.ts' },
    // export → [the bundled entry, its declaration under types/]
    exports: { '.': ['index', 'index'], './catalogue': ['catalogue', 'catalogue/index'] },
  },
  {
    dir: 'client',
    name: '@petrovsco/tekio-client',
    description: 'Typed client of the Tekiō API, generated from its OpenAPI description',
    entries: { index: 'src/index.ts' },
    exports: { '.': ['index', 'index'] },
    extra: ['openapi.json'],
  },
]

await rm(OUT, { recursive: true, force: true })
for (const p of packages) {
  const src = `packages/${p.dir}`
  const out = `${OUT}/${p.dir}`
  const own = JSON.parse(await readFile(`${src}/package.json`, 'utf8'))
  const deps = own.dependencies ?? {}

  await build({
    entryPoints: Object.fromEntries(Object.entries(p.entries).map(([k, v]) => [k, `${src}/${v}`])),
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

  const exportsMap = Object.fromEntries(Object.entries(p.exports).map(([key, [entry, types]]) =>
    [key, { types: `./types/${types}.d.ts`, import: `./dist/${entry}.js` }]))
  await writeFile(`${out}/package.json`, JSON.stringify({
    name: p.name,
    version: root.version,
    description: p.description,
    license: root.license,
    type: 'module',
    exports: exportsMap,
    files: ['dist', 'types', ...(p.extra ?? [])],
    ...(Object.keys(deps).length ? { dependencies: deps } : {}),
    repository: { type: 'git', url: 'git+https://github.com/petrovsco/tekio.git', directory: src },
    publishConfig: { registry: 'https://npm.pkg.github.com' },
  }, null, 2) + '\n')
  for (const f of ['LICENSE', 'NOTICE']) await copyFile(f, `${out}/${f}`)
  for (const f of p.extra ?? []) await copyFile(`${src}/${f}`, `${out}/${f}`)
  console.log(`${p.name}@${root.version} → ${out}`)
}

import { build } from 'esbuild'
const common = { bundle: true, platform: 'node', target: 'node22', format: 'cjs', logLevel: 'warning', minify: true, define: { __STORE__: String(process.env.STORE === '1') } }
await Promise.all([
  build({ ...common, entryPoints: ['src/main/main.ts'], outfile: 'dist/main/main.cjs', external: ['electron', 'koffi'] }),
  build({ ...common, entryPoints: ['src/preload/preload.ts'], outfile: 'dist/main/preload.cjs', external: ['electron'] }),
])

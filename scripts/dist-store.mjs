/* Builds release/store/AmbientDisplay-Store-<version>.appx for Partner Center. Microsoft signs it during publishing. */
import { execSync } from 'node:child_process'
import fs from 'node:fs'
const run = (cmd) => execSync(cmd, { stdio: 'inherit', env: { ...process.env, STORE: '1' } })
run('npm run build')
run('npx electron-builder --win --x64 --config store/electron-builder.cjs')
if (/0{8}-0{4}/.test(JSON.parse(fs.readFileSync('store/identity.json', 'utf8')).publisher)) {
  console.warn('\nThis package is for testing only. Put the values from Partner Center, Product identity, into store/identity.json before you upload it.')
}

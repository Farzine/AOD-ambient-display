/* Builds release/store/AmbientDisplay-Store-<version>.appx for Partner Center. Microsoft signs it during publishing. */
import { execSync } from 'node:child_process'
import fs from 'node:fs'
const run = (cmd) => execSync(cmd, { stdio: 'inherit', env: { ...process.env, STORE: '1' } })
// Partner Center makes the identity name from the reserved name, without spaces and signs. It refuses a package with another display name.
const { identityName, displayName } = JSON.parse(fs.readFileSync('store/identity.json', 'utf8'))
if (identityName.split('.').pop() !== displayName.replace(/[^a-z0-9]/gi, '')) console.warn(`\nstore/identity.json: check that displayName "${displayName}" is exactly the name you reserved. It does not match ${identityName}.\n`)
run('npm run build')
run('npx electron-builder --win --x64 --config store/electron-builder.cjs')
if (/0{8}-0{4}/.test(JSON.parse(fs.readFileSync('store/identity.json', 'utf8')).publisher)) {
  console.warn('\nThis package is for testing only. Put the values from Partner Center, Product identity, into store/identity.json before you upload it.')
}

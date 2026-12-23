/* The Microsoft Store package: the normal settings of electron-builder.yml, with what differs in the Store. */
const fs = require('node:fs')
const path = require('node:path')
const yaml = require('js-yaml')

const { nsis, portable, publish, extraFiles, ...base } = yaml.load(fs.readFileSync(path.join(__dirname, '..', 'electron-builder.yml'), 'utf8'))
module.exports = {
  ...base, // without extraFiles, because a Store app cannot be the Windows screensaver
  directories: { ...base.directories, output: 'release/store' },
  files: [...base.files, '!assets/wallpapers/**/night-lake.jpg'],
  win: { ...base.win, target: [{ target: 'appx', arch: ['x64'] }] },
  publish: null,
  toolsets: { ...base.toolsets, winCodeSign: '1.1.0' }, // Windows kit 10.0.26100: the default one does not know uap10
  appx: {
    ...require('./identity.json'),
    applicationId: 'AmbientDisplay',
    backgroundColor: 'transparent',
    languages: ['en-US'],
    minVersion: '10.0.19041.0',
    maxVersionTested: '10.0.26100.0',
    customExtensionsPath: 'store/extensions.xml',
    artifactName: 'AmbientDisplay-Store-${version}.${ext}',
  },
}

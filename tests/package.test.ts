import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { THEMES, WALLPAPERS, sanitize } from '../src/shared/settings'

describe('packaged files', () => {
  it('has a screensaver file that starts the app under its current name', () => {
    const { productName } = JSON.parse(fs.readFileSync('package.json', 'utf8'))
    expect(fs.readFileSync('build/AmbientDisplay.scr').includes(Buffer.from(`\\${productName}.exe"`, 'utf16le'))).toBe(true)
  })
  it('has the picture and a unique name for every theme', () => {
    for (const t of THEMES) expect(fs.existsSync(`assets/wallpapers/${t.look.background.wallpaper}.jpg`)).toBe(true)
    for (const w of WALLPAPERS) expect(fs.existsSync(`assets/wallpapers/thumbs/${w.id}.jpg`)).toBe(true)
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(THEMES.length)
    expect(new Set(THEMES.map((t) => t.name)).size).toBe(THEMES.length)
  })
})
describe('Microsoft Store', () => {
  it('keeps every listing text within the limits of Partner Center', () => {
    const parts = fs.readFileSync('store/README.md', 'utf8').replaceAll('\r', '').split(/^#{2,3} /m).map((p) => /^(.+) \(max (\d+)\)\n([^]*)$/.exec(p)).filter((m) => m !== null)
    expect(parts).toHaveLength(10)
    for (const [, name, max, body] of parts) {
      const items = body.trim().split('\n').map((l) => l.replace(/^- /, ''))
      if (name === 'Search terms') expect(items.length, name).toBeLessThanOrEqual(Number(max))
      else for (const text of body.trim().startsWith('- ') ? items : [body.trim()]) expect(text.length, `${name}: ${text.slice(0, 40)}`).toBeLessThanOrEqual(Number(max))
      if (name === 'Product features') expect(items.length).toBeLessThanOrEqual(20)
      if (name === 'Description') expect(body).not.toMatch(/https?:|www\.|<|`|\*\*/)
    }
  })
  it('starts the app under its current name when Windows starts, and has all pictures', () => {
    const { productName } = JSON.parse(fs.readFileSync('package.json', 'utf8'))
    expect(fs.readFileSync('store/extensions.xml', 'utf8')).toContain(`Executable="app\\${productName}.exe"`)
    for (const name of ['StoreLogo', 'Square44x44Logo', 'Square150x150Logo', 'Wide310x150Logo']) expect(fs.existsSync(`build/appx/${name}.scale-200.png`), name).toBe(true)
  })
  it('counts the themes that the texts mention', () => {
    for (const f of ['store/README.md', 'scripts/demo/film.html']) expect(fs.readFileSync(f, 'utf8')).toContain(`${THEMES.length} themes`)
  })
})
describe('calendar fonts', () => {
  it('follow the panels until one is chosen, also in settings saved by an older version', () => {
    expect(sanitize({ calendar: { weekStart: 1 } }).calendar.fonts).toEqual({ gregorian: '', bangla: '', hijri: '' })
    expect(sanitize({ calendar: { fonts: { bangla: 'Noto Serif Bengali', hijri: 5 } } }).calendar.fonts).toEqual({ gregorian: '', bangla: 'Noto Serif Bengali', hijri: '' })
  })
})

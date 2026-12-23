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
describe('calendar fonts', () => {
  it('follow the panels until one is chosen, also in settings saved by an older version', () => {
    expect(sanitize({ calendar: { weekStart: 1 } }).calendar.fonts).toEqual({ gregorian: '', bangla: '', hijri: '' })
    expect(sanitize({ calendar: { fonts: { bangla: 'Noto Serif Bengali', hijri: 5 } } }).calendar.fonts).toEqual({ gregorian: '', bangla: 'Noto Serif Bengali', hijri: '' })
  })
})

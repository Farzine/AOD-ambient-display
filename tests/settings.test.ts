import { describe, expect, it } from 'vitest'
import { DEFAULTS, LAYOUTS, THEMES, applyLook, lookOf, mergePatch, sanitize } from '../src/shared/settings'

describe('settings', () => {
  it('survives a save and load', () => {
    const s = applyLook(mergePatch(DEFAULTS, { calendar: { weekend: [5], hijriOffset: -2 }, learning: { items: [{ id: 'a', category: 'custom', en: 'x', bn: 'ক' }] } }), 'nature', THEMES[2].look)
    expect(sanitize(JSON.parse(JSON.stringify(s)))).toEqual(s)
  })
  it('has valid defaults, themes and layouts', () => {
    expect(sanitize(DEFAULTS)).toEqual(DEFAULTS)
    for (const t of THEMES) { const s = applyLook(DEFAULTS, t.id, t.look); expect(sanitize(s)).toEqual(s) }
    for (const l of LAYOUTS) for (const b of Object.values(l.boxes)) { expect(b.x + b.w).toBeLessThanOrEqual(100); expect(b.y + b.h).toBeLessThanOrEqual(100) }
  })
  it('repairs broken values', () => {
    const s = sanitize({ clock: { format: '13', scale: 99, color: 'url(x)' }, calendar: { hijriOffset: -9, weekend: [9, 5, 5] }, effects: 'x', windows: { idleMinutes: '5', engine: null }, layout: { boxes: { clock: { x: -4, w: 900 } } }, extra: 1 })
    expect(s.clock).toMatchObject({ format: '12', scale: 1.6, color: '#ffffff' })
    expect(s.calendar).toMatchObject({ hijriOffset: -3, weekend: [5] })
    expect(s.effects).toEqual(DEFAULTS.effects)
    expect(s.windows).toMatchObject({ idleMinutes: 5, engine: 'app' })
    expect(s.layout.boxes.clock).toMatchObject({ x: 0, w: 100 })
    expect('extra' in s).toBe(false)
    expect(sanitize(null)).toEqual(DEFAULTS)
  })
  it('keeps layout, dark mode and slideshow when a theme is applied, and saves custom looks', () => {
    const mine = mergePatch(DEFAULTS, { effects: { darkMode: 'on' }, layout: { boxes: { clock: { x: 9 } } }, background: { slideshow: { minutes: 7 } } })
    const s = applyLook(mine, 'amoled-dark', THEMES[3].look)
    expect([s.effects.darkMode, s.layout.boxes.clock.x, s.background.slideshow.minutes, s.background.solid]).toEqual(['on', 9, 7, '#000000'])
    const saved = sanitize({ ...s, themes: { active: 'q', saved: [{ id: 'q', name: 'Mine', look: lookOf(s) }] } })
    expect(saved.themes.saved[0].look).toEqual(lookOf(s))
  })
})

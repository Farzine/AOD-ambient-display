import { describe, expect, it } from 'vitest'
import { CATEGORIES, exportJson, importItems, itemsFor, parseCsv, pickIndex } from '../src/shared/content'

describe('learning content', () => {
  it('has bilingual items without duplicates in every built-in category', () => {
    for (const { id } of CATEGORIES) {
      if (id === 'custom') continue
      const items = itemsFor(id, [])
      expect(items.length).toBeGreaterThanOrEqual(15)
      expect(new Set(items.map((i) => i.en)).size).toBe(items.length)
      for (const i of items) { expect(i.en).toMatch(/[a-z]/i); expect(i.bn).toMatch(/[\u0980-\u09ff]/) }
    }
  })
  it('exports and imports without loss, and skips repeats', () => {
    const a = importItems('category,english,bangla,note\nvocabulary,"Calm, quiet","শান্ত ""নীরব""",Be calm.\ncustom,Hello,,\n,,,', [])
    expect(a.added).toBe(2)
    expect(a.items[0]).toMatchObject({ category: 'vocabulary', en: 'Calm, quiet', bn: 'শান্ত "নীরব"', note: 'Be calm.' })
    const b = importItems(exportJson(a.items), [])
    expect(b.items.map(({ id, ...x }) => x)).toEqual(a.items.map(({ id, ...x }) => x))
    expect(importItems(exportJson(a.items), a.items)).toMatchObject({ added: 0, skipped: 2 })
    expect(itemsFor('vocabulary', a.items).at(-1)?.en).toBe('Calm, quiet')
    expect(() => importItems('{oops', [])).toThrow(/valid JSON/)
  })
  it('reads quoted CSV with line breaks', () => expect(parseCsv('\uFEFFa,"b\nc"\r\nd,e')).toEqual([['a', 'b\nc'], ['d', 'e']]))
  it('shows every item once before repeating, in both directions', () => {
    for (const o of ['shuffle', 'sequence', 'daily'] as const) for (const from of [0, -37]) {
      expect(new Set(Array.from({ length: 80 }, (_, i) => pickIndex(o, 80, from + i, 20810))).size).toBe(80)
    }
    expect(pickIndex('shuffle', 0, 1, 1)).toBe(-1)
    expect(pickIndex('daily', 80, 0, 5)).not.toBe(pickIndex('daily', 80, 0, 6))
  })
})

import { RAW } from './content.data'

export type Category = 'vocabulary' | 'phrases' | 'idioms' | 'motivation' | 'thoughts' | 'jokes' | 'facts' | 'lessons' | 'famous' | 'custom'
export interface LearningItem { en: string; bn: string; note?: string }
export interface CustomItem extends LearningItem { id: string; category: Category }

export const CATEGORIES: { id: Category; label: string; bn: string }[] = [
  { id: 'vocabulary', label: 'English vocabulary', bn: 'বাংলা অর্থ' },
  { id: 'phrases', label: 'English phrases', bn: 'বাংলা অর্থ' },
  { id: 'idioms', label: 'English idioms', bn: 'বাংলা অর্থ' },
  { id: 'motivation', label: 'Motivational quotes', bn: '' },
  { id: 'thoughts', label: 'Inspirational thoughts', bn: '' },
  { id: 'jokes', label: 'Funny jokes', bn: '' },
  { id: 'facts', label: 'Interesting facts', bn: '' },
  { id: 'lessons', label: 'Daily life lessons', bn: '' },
  { id: 'famous', label: 'Famous quotes', bn: '' },
  { id: 'custom', label: 'My own messages', bn: '' },
]
const isCategory = (v: unknown): v is Category => CATEGORIES.some((c) => c.id === v)

const parsed = new Map<string, LearningItem[]>()
export function itemsFor(category: Category, custom: CustomItem[]): LearningItem[] {
  const own = custom.filter((c) => c.category === category)
  if (category === 'custom') return own
  let base = parsed.get(category)
  if (!base) {
    base = RAW[category].trim().split('\n').map((line) => {
      const [en, bn, note] = line.split('|').map((s) => s.trim())
      return { en, bn, note }
    })
    parsed.set(category, base)
  }
  return [...base, ...own]
}

const newId = () => globalThis.crypto.randomUUID()
const clean = (v: unknown, max = 600) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export const exportJson = (items: CustomItem[]) =>
  JSON.stringify({ schema: 1, type: 'ambient-learning', items: items.map(({ category, en, bn, note }) => ({ category, en, bn, note })) }, null, 2)

/** Splits CSV text into rows, with quoted fields and embedded newlines. */
export function parseCsv(raw: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cell = '', quoted = false
  const s = raw.replace(/^\uFEFF/, '')
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++ } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"' && !cell) quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter((r) => r.some((c) => c.trim()))
}

/** Accepts this app's JSON export or a CSV with the columns category, english, bangla, note. */
export function importItems(raw: string, existing: CustomItem[]): { items: CustomItem[]; added: number; skipped: number } {
  let rows: any[]
  const t = raw.replace(/^\uFEFF/, '').trim()
  if (t.startsWith('{') || t.startsWith('[')) {
    let j: any
    try { j = JSON.parse(t) } catch { throw new Error('This file is not valid JSON.') }
    rows = Array.isArray(j) ? j : j.items
    if (!Array.isArray(rows)) throw new Error('This JSON file has no list of items.')
  } else {
    const csv = parseCsv(t)
    if (/^category$/i.test(csv[0]?.[0]?.trim() ?? '')) csv.shift()
    rows = csv.map(([category, en, bn, note]) => ({ category: category?.trim().toLowerCase(), en, bn, note }))
  }
  const seen = new Set(existing.map((x) => `${x.category}|${x.en}|${x.bn}`))
  const items = [...existing]
  let added = 0, skipped = 0
  for (const r of rows) {
    const item: CustomItem = { id: newId(), category: isCategory(r?.category) ? r.category : 'custom', en: clean(r?.en), bn: clean(r?.bn), note: clean(r?.note) || undefined }
    const k = `${item.category}|${item.en}|${item.bn}`
    if ((!item.en && !item.bn) || seen.has(k)) { skipped++; continue }
    seen.add(k); items.push(item); added++
  }
  if (!added && !skipped) throw new Error('No items were found in this file.')
  return { items, added, skipped }
}

/** Same item all day in "daily" order, otherwise a stable shuffle per day so that restarts do not repeat items. */
export function pickIndex(order: 'daily' | 'shuffle' | 'sequence', length: number, step: number, dayNumber: number): number {
  if (length <= 0) return -1
  const mod = (n: number) => ((n % length) + length) % length
  if (order === 'sequence') return mod(step)
  if (order === 'daily') return mod(dayNumber + step)
  const idx = Array.from({ length }, (_, i) => i)
  let seed = dayNumber * 2654435761 + length
  for (let i = length - 1; i > 0; i--) {
    seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9) | 0
    const j = (seed >>> 0) % (i + 1)
    ;[idx[i], idx[j]] = [idx[j], idx[i]]
  }
  return idx[mod(step)]
}

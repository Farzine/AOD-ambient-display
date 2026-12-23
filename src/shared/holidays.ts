import bundled from './holidays.data.json'
import { HijriConfig, hijriMonthStart, banglaMonthStart, toHijri } from './calendars'
import { addDays, isValidKey, key, parseKey, weekday } from './dates'

export type HolidayKind = 'public' | 'executive' | 'optional' | 'national' | 'international' | 'islamic' | 'personal'
export interface Occasion {
  date: string
  en: string
  bn: string
  kind: HolidayKind
  /** Community an optional holiday applies to. */
  group?: string
  /** Applies to some districts only. */
  regional?: boolean
  /** Projected by the app because no official list exists for that year yet, or subject to moon sighting. */
  expected?: boolean
}
interface DayEntry { date: string; until?: string; en: string; bn: string; kind: 'public' | 'executive' | 'optional'; group?: string; moon?: boolean; regional?: boolean }
interface Observance { on: string; en: string; bn: string; scope: 'national' | 'international' }
export interface HolidayData {
  schema: 1
  version: string
  hijriMonthStarts: Record<string, string>
  years: Record<string, { source: string; days: DayEntry[] }>
  observances: Observance[]
}
export interface PersonalDay { id: string; date: string; name: string; yearly: boolean }

export const BUNDLED = bundled as HolidayData

const text = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** Checks and cleans a holiday file from the internet or from disk. Throws with a readable reason. */
export function parseHolidayFile(raw: string): HolidayData {
  let j: any
  try { j = JSON.parse(raw) } catch { throw new Error('This is not a valid JSON file.') }
  if (!j || j.schema !== 1 || typeof j.years !== 'object' || !j.years) throw new Error('This is not a holiday data file (it needs "schema": 1 and "years").')
  const years: HolidayData['years'] = {}
  for (const [y, v] of Object.entries<any>(j.years)) {
    if (!/^\d{4}$/.test(y) || !Array.isArray(v?.days)) throw new Error(`Year "${y}" is not in the expected format.`)
    years[y] = {
      source: text(v.source),
      days: v.days.map((d: any, i: number): DayEntry => {
        if (!isValidKey(d?.date) || !text(d.en ?? d.bn)) throw new Error(`Entry ${i + 1} of ${y} needs a real "date" (YYYY-MM-DD) and a name.`)
        if (d.until !== undefined && (!isValidKey(d.until) || d.until < d.date)) throw new Error(`Entry ${i + 1} of ${y} has a wrong "until" date.`)
        return {
          date: d.date, until: d.until, en: text(d.en) || text(d.bn), bn: text(d.bn) || text(d.en),
          kind: d.kind === 'executive' || d.kind === 'optional' ? d.kind : 'public', group: text(d.group) || undefined, moon: !!d.moon, regional: !!d.regional,
        }
      }),
    }
  }
  const hijriMonthStarts: Record<string, string> = {}
  for (const [k, v] of Object.entries(j.hijriMonthStarts ?? {})) if (/^\d{4}-(0[1-9]|1[0-2])$/.test(k) && isValidKey(v)) hijriMonthStarts[k] = v
  const observances: Observance[] = (Array.isArray(j.observances) ? j.observances : [])
    .filter((o: any) => typeof o?.on === 'string' && text(o.en ?? o.bn) && resolveRule(o.on, 2027) !== null)
    .map((o: any) => ({ on: o.on, en: text(o.en) || text(o.bn), bn: text(o.bn) || text(o.en), scope: o.scope === 'international' ? 'international' : 'national' }))
  return { schema: 1, version: text(j.version, 40) || 'unknown', hijriMonthStarts, years, observances }
}

/** Reads the all-day events of an iCalendar (.ics) feed as public holidays. */
export function parseIcs(raw: string, source: string): HolidayData {
  if (!/BEGIN:VCALENDAR/.test(raw)) throw new Error('This is not a calendar (.ics) file.')
  const years: HolidayData['years'] = {}
  const unfolded = raw.replace(/\r?\n[ \t]/g, '')
  for (const block of unfolded.split('BEGIN:VEVENT').slice(1)) {
    const date = /^DTSTART[^:\r\n]*:(\d{4})(\d{2})(\d{2})/m.exec(block)
    const name = /^SUMMARY[^:\r\n]*:(.+)$/m.exec(block)?.[1].trim().replace(/\\([,;\\])/g, '$1')
    if (!date || !name) continue
    const k = `${date[1]}-${date[2]}-${date[3]}`
    if (!isValidKey(k)) continue
    const observance = /^DESCRIPTION[^:\r\n]*:\s*Observance/im.test(block)
    ;(years[date[1]] ??= { source, days: [] }).days.push({ date: k, en: name.slice(0, 200), bn: name.slice(0, 200), kind: observance ? 'optional' : 'public', moon: false })
  }
  if (!Object.keys(years).length) throw new Error('No holidays were found in this calendar.')
  for (const y of Object.values(years)) y.days.sort((a, b) => a.date.localeCompare(b.date))
  return { schema: 1, version: 'ics', hijriMonthStarts: {}, years, observances: [] }
}

/** An update replaces whole years and adds month starts. An .ics feed only fills years without an official list. */
export function mergeHolidayData(base: HolidayData, update: HolidayData | null): HolidayData {
  if (!update) return base
  const years = update.version === 'ics' ? { ...update.years, ...base.years } : { ...base.years, ...update.years }
  return {
    schema: 1,
    version: update.version === 'ics' ? base.version : update.version,
    hijriMonthStarts: { ...base.hijriMonthStarts, ...update.hijriMonthStarts },
    years,
    observances: update.observances.length ? update.observances : base.observances,
  }
}

/** "MM-DD", "bangla:month-day" or "nth:month-weekday-n" (weekday 0 = Sunday). */
function resolveRule(on: string, year: number): string | null {
  let m = /^(\d{2})-(\d{2})$/.exec(on)
  if (m) { const k = `${year}-${on}`; return isValidKey(k) ? k : null }
  m = /^bangla:(\d{1,2})-(\d{1,2})$/.exec(on)
  if (m && +m[1] >= 1 && +m[1] <= 12) return addDays(banglaMonthStart(+m[1] >= 10 ? year - 594 : year - 593, +m[1]), +m[2] - 1)
  m = /^nth:(\d{1,2})-([0-6])-([1-5])$/.exec(on)
  if (m) {
    const first = key({ y: year, m: +m[1], d: 1 })
    return addDays(first, ((+m[2] - weekday(first) + 7) % 7) + (+m[3] - 1) * 7)
  }
  return null
}

const ISLAMIC_EVENTS: { m: number; d: number; en: string; bn: string; holiday?: 'public' | 'executive' }[] = [
  { m: 1, d: 1, en: 'Hijri New Year', bn: 'হিজরি নববর্ষ' },
  { m: 1, d: 10, en: 'Ashura', bn: 'পবিত্র আশুরা', holiday: 'executive' },
  { m: 3, d: 12, en: 'Eid-e-Miladunnabi', bn: 'ঈদে মিলাদুন্নবী (সা.)', holiday: 'public' },
  { m: 7, d: 27, en: 'Shab-e-Meraj', bn: 'শবে মেরাজ' },
  { m: 8, d: 15, en: 'Shab-e-Barat', bn: 'শবে বরাত', holiday: 'executive' },
  { m: 9, d: 1, en: 'Ramadan begins', bn: 'রমজান শুরু' },
  { m: 9, d: 27, en: 'Shab-e-Qadr', bn: 'শবে কদর', holiday: 'executive' },
  { m: 10, d: 1, en: 'Eid-ul-Fitr', bn: 'পবিত্র ঈদুল ফিতর', holiday: 'public' },
  { m: 12, d: 9, en: 'Day of Arafah', bn: 'আরাফার দিন' },
  { m: 12, d: 10, en: 'Eid-ul-Adha', bn: 'পবিত্র ঈদুল আজহা', holiday: 'public' },
]
const FIXED_PUBLIC = new Set(['02-21', '03-26', '05-01', '08-05', '11-07', '12-16', '12-25', 'bangla:1-1'])

/** Every occasion in a Gregorian year, sorted by date. */
export function occasionsInYear(year: number, data: HolidayData, hijri: HijriConfig, personal: PersonalDay[] = []): Occasion[] {
  const out: Occasion[] = []
  const official = data.years[year]
  for (const d of official?.days ?? []) {
    // The user's moon-sighting correction moves the holidays that depend on the moon as well.
    const shift = d.moon ? -hijri.offset : 0
    for (let k = d.date; k <= (d.until ?? d.date); k = addDays(k, 1)) {
      out.push({ date: addDays(k, shift), en: d.en, bn: d.bn, kind: d.kind, group: d.group, regional: d.regional || undefined })
    }
  }
  // An optional holiday does not hide the occasion itself, because optional holidays can be turned off.
  const has = (date: string, en: string) => out.some((o) => o.date === date && o.kind !== 'optional' && (o.en === en || o.en.includes(en)))

  const from = `${year}-01-01`
  const firstHijriYear = toHijri(from, hijri).year
  for (let hy = firstHijriYear; hy <= firstHijriYear + 1; hy++) {
    for (const e of ISLAMIC_EVENTS) {
      const date = addDays(hijriMonthStart(hy, e.m, hijri), e.d - 1)
      if (parseKey(date).y !== year) continue
      if (!official && e.holiday) out.push({ date, en: e.en, bn: e.bn, kind: e.holiday, expected: true })
      if (!has(date, e.en)) out.push({ date, en: e.en, bn: e.bn, kind: 'islamic', expected: true })
    }
  }
  for (const o of data.observances) {
    const date = resolveRule(o.on, year)
    if (!date || has(date, o.en)) continue
    out.push({ date, en: o.en, bn: o.bn, kind: !official && FIXED_PUBLIC.has(o.on) ? 'public' : o.scope, expected: !official && FIXED_PUBLIC.has(o.on) ? true : undefined })
  }
  for (const p of personal) {
    const date = p.yearly ? `${year}${p.date.slice(4)}` : p.date
    if (parseKey(date).y === year && isValidKey(date)) out.push({ date, en: p.name, bn: p.name, kind: 'personal' })
  }
  const rank: Record<HolidayKind, number> = { public: 0, executive: 1, personal: 2, islamic: 3, national: 4, optional: 5, international: 6 }
  return out.sort((a, b) => a.date.localeCompare(b.date) || rank[a.kind] - rank[b.kind])
}

export const isDayOff = (o: Occasion) => (o.kind === 'public' || o.kind === 'executive') && !o.regional
export const ALL_KINDS: HolidayKind[] = ['public', 'executive', 'optional', 'national', 'international', 'islamic', 'personal']
export const KIND_LABEL: Record<HolidayKind, string> = {
  public: 'General public holidays', executive: 'Holidays by executive order', optional: 'Optional holidays (by religion or community)',
  national: 'National observance days', international: 'International observance days', islamic: 'Islamic occasions', personal: 'My own dates',
}

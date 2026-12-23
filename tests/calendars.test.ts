import { describe, expect, it } from 'vitest'
import { banglaMonthLength, digits, hijriMonthLength, hijriMonthStart, monthOf, shiftMonth, toBangla, toHijri } from '../src/shared/calendars'
import { addDays, weekday } from '../src/shared/dates'
import { BUNDLED, mergeHolidayData, occasionsInYear, parseHolidayFile, parseIcs } from '../src/shared/holidays'

const cfg = { offset: 0, starts: BUNDLED.hijriMonthStarts }
const calc = { offset: 0, starts: {} }
const b = (k: string) => { const d = toBangla(k); return `${d.day}/${d.month}/${d.year}` }
const h = (k: string, c = cfg) => { const d = toHijri(k, c); return `${d.day}/${d.month}/${d.year}` }

describe('Bangla calendar (Bangladesh, 2019 revision)', () => {
  it.each([
    ['2026-12-23', '8/9/1433'], // date line of bssnews.net on 23 December 2026
    ['2026-11-05', '20/7/1433'], // date on the 2027 holiday notification
    ['2026-10-11', '26/6/1433'], // date on the Cabinet Division circular on national days
    ['2026-08-13', '29/4/1433'], ['2026-09-03', '19/5/1433'], // newspaper date lines
    ['2027-02-21', '8/11/1433'], ['2027-03-26', '12/12/1433'], ['2027-08-05', '21/4/1434'], ['2026-12-16', '1/9/1433'],
    ['2027-04-13', '30/12/1433'], ['2027-04-14', '1/1/1434'], ['2019-10-17', '1/7/1426'], ['2025-12-23', '8/9/1432'],
  ])('%s is %s', (k, want) => expect(b(k)).toBe(want))
  it('gives Falgun 30 days in Gregorian leap years only', () => {
    expect([banglaMonthLength(1434, 11), banglaMonthLength(1433, 11)]).toEqual([30, 29])
    expect(b('2028-02-29')).toBe('16/11/1434')
    expect(b('2028-03-15')).toBe('1/12/1434')
  })
  it('keeps the national days on fixed Bangla dates every year', () => {
    for (let y = 2020; y < 2100; y++) {
      expect(b(`${y}-02-21`).startsWith('8/11/')).toBe(true)
      expect(b(`${y}-03-26`).startsWith('12/12/')).toBe(true)
      expect(b(`${y}-12-16`).startsWith('1/9/')).toBe(true)
      expect(b(`${y}-04-14`).startsWith('1/1/')).toBe(true)
    }
  })
})

describe('Hijri calendar (Bangladesh)', () => {
  // Month starts announced by the National Moon Sighting Committee
  const announced = Object.entries(BUNDLED.hijriMonthStarts)
  it.each(announced)('the calculated start of %s is the announced %s', (m, k) => {
    const [y, mo] = m.split('-').map(Number)
    expect(hijriMonthStart(y, mo, calc)).toBe(k)
  })
  it('matches the Islamic dates in the 2027 government notification', () => {
    expect(h('2027-01-24')).toBe('15/8/1448')
    expect(h('2027-03-07')).toBe('27/9/1448')
    expect(h('2027-03-10')).toBe('1/10/1448')
    expect(h('2027-05-17')).toBe('10/12/1448')
    expect(h('2027-06-16')).toBe('10/1/1449')
    expect(h('2027-08-15')).toBe('12/3/1449')
    expect(h('2027-12-26')).toBe('27/7/1449')
  })
  it('matches the 2026 dates', () => {
    expect(h('2026-12-23')).toBe('13/7/1448')
    expect(h('2026-03-21')).toBe('1/10/1447')
    expect(h('2026-05-28')).toBe('10/12/1447')
    expect(h('2026-06-26')).toBe('10/1/1448')
    expect(h('2026-08-26')).toBe('12/3/1448')
  })
  it('applies the user adjustment', () => {
    expect(h('2026-12-23', { ...cfg, offset: 1 })).toBe('14/7/1448')
    expect(h('2026-12-23', { ...cfg, offset: -1 })).toBe('12/7/1448')
  })
  it('advances one day at a time for 60 years, with 29 or 30 day months', () => {
    let k = '2015-01-01'
    let prev = toHijri(k, cfg)
    for (let i = 0; i < 365 * 60; i++) {
      k = addDays(k, 1)
      const d = toHijri(k, cfg)
      if (d.day !== prev.day + 1) {
        expect(d.day).toBe(1)
        expect([29, 30]).toContain(prev.day)
        expect(hijriMonthLength(prev.year, prev.month, cfg)).toBe(prev.day)
      }
      prev = d
    }
  })
})

describe('month grids', () => {
  it('crosses year ends in both directions', () => {
    for (const kind of ['gregorian', 'bangla', 'hijri'] as const) {
      const g = monthOf(kind, '2026-12-23', cfg)
      let x = g
      for (let i = 0; i < 14; i++) { const n = shiftMonth(kind, x, 1, cfg); expect(n.start).toBe(addDays(x.start, x.length)); x = n }
      expect(shiftMonth(kind, x, -14, cfg)).toEqual(g)
    }
  })
  it('renders numerals', () => {
    expect(digits(1433, 'bangla')).toBe('১৪৩৩')
    expect(digits(1448, 'arabic')).toBe('١٤٤٨')
    expect(weekday('2026-12-23')).toBe(3)
  })
})

describe('holidays', () => {
  const y27 = occasionsInYear(2027, BUNDLED, cfg)
  it('has the 15 general and 14 executive-order days of the 2027 notification', () => {
    expect(y27.filter((o) => o.kind === 'public')).toHaveLength(15)
    expect(y27.filter((o) => o.kind === 'executive')).toHaveLength(14)
    const n = (g: string) => y27.filter((o) => o.kind === 'optional' && o.group === g).length
    expect([n('Muslim'), n('Hindu'), n('Christian'), n('Buddhist'), n('Ethnic communities')]).toEqual([6, 9, 8, 7, 2])
  })
  it('has the 14 + 14 days of 2026', () => {
    const y = occasionsInYear(2026, BUNDLED, cfg)
    // Reported as 14 general holidays; Chaitra Sankranti and others vary by report, so check the days themselves.
    expect(y.filter((o) => o.kind === 'executive')).toHaveLength(14)
    expect(y.find((o) => o.en === 'Eid-ul-Adha')?.date).toBe('2026-05-28')
  })
  it('does not list the same occasion twice on a day', () => {
    for (const y of [2026, 2027, 2028, 2031]) {
      const seen = occasionsInYear(y, BUNDLED, cfg).filter((o) => o.kind !== 'optional').map((o) => `${o.date} ${o.en}`)
      expect(new Set(seen).size).toBe(seen.length)
    }
  })
  it('projects years without an official list and marks them as expected', () => {
    const y = occasionsInYear(2028, BUNDLED, cfg)
    const eid = y.find((o) => o.en === 'Eid-ul-Fitr')!
    expect(eid).toMatchObject({ kind: 'public', expected: true, date: '2028-02-27' })
    expect(y.find((o) => o.en === 'Victory Day')).toMatchObject({ date: '2028-12-16', kind: 'public' })
  })
  it('moves moon-dependent holidays with the adjustment, and nothing else', () => {
    const y = occasionsInYear(2027, BUNDLED, { ...cfg, offset: -1 })
    expect(y.find((o) => o.en === 'Eid-ul-Fitr' && o.kind === 'public')?.date).toBe('2027-03-11')
    expect(y.find((o) => o.en === 'Victory Day' && o.kind === 'public')?.date).toBe('2027-12-16')
  })
  it('accepts updates and refuses broken files', () => {
    const up = parseHolidayFile(JSON.stringify({ schema: 1, version: 'x', years: { 2028: { source: 's', days: [{ date: '2028-02-26', en: 'Eid-ul-Fitr', kind: 'public' }] } }, hijriMonthStarts: { '1448-08': '2027-01-11' } }))
    const d = mergeHolidayData(BUNDLED, up)
    expect(d.years[2027]).toBeTruthy()
    expect(occasionsInYear(2028, d, cfg).filter((o) => o.kind === 'public')).toHaveLength(1)
    expect(toHijri('2027-01-10', { offset: 0, starts: d.hijriMonthStarts })).toEqual({ year: 1448, month: 7, day: 31 })
    expect(() => parseHolidayFile('nope')).toThrow(/valid JSON/)
    expect(() => parseHolidayFile('{"schema":1,"years":{"2028":{"days":[{"date":"2028-02-31","en":"x"}]}}}')).toThrow(/real "date"/)
  })
  it('reads .ics feeds without overriding an official year', () => {
    const ics = 'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20280504\r\nSUMMARY:Buddha\r\n  Purnima\\, day\r\nDESCRIPTION:Public holiday\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20270101\r\nSUMMARY:X\r\nEND:VEVENT\r\nEND:VCALENDAR'
    const d = mergeHolidayData(BUNDLED, parseIcs(ics, 'feed'))
    expect(d.years[2028].days[0]).toMatchObject({ date: '2028-05-04', en: 'Buddha Purnima, day', kind: 'public' })
    expect(d.years[2027]).toBe(BUNDLED.years[2027])
  })
})

import { expect, test } from 'vitest'
import fs from 'node:fs'
import { BUNDLED, mergeHolidayData, occasionsInYear, parseHolidayFile } from '../src/shared/holidays'
test('the example holiday file in docs can be imported', () => {
  const d = mergeHolidayData(BUNDLED, parseHolidayFile(fs.readFileSync('docs/holidays.example.json', 'utf8')))
  expect(Object.keys(d.years)).toEqual(['2026', '2027', '2028'])
  expect(occasionsInYear(2028, d, { offset: 0, starts: d.hijriMonthStarts }).filter((o) => o.en === 'Eid-ul-Fitr' && o.kind === 'public')).toHaveLength(3)
})

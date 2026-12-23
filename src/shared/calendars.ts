import { DAY, addDays, diffDays, fromUtc, isLeap, key, parseKey, toUtc } from './dates'

export type Numerals = 'latin' | 'bangla' | 'arabic'
const DIGITS: Record<Exclude<Numerals, 'latin'>, string> = { bangla: '০১২৩৪৫৬৭৮৯', arabic: '٠١٢٣٤٥٦٧٨٩' }
export const digits = (v: number | string, n: Numerals): string =>
  n === 'latin' ? String(v) : String(v).replace(/\d/g, (c) => DIGITS[n][Number(c)])

export const GREGORIAN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const WEEKDAYS_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার']
export const WEEKDAYS_BN_SHORT = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি']
export const WEEKDAYS_AR_SHORT = ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت']

/* ---------- Bangla calendar (Bangladesh, as revised by Bangla Academy, in force since October 2019) ----------
 * Boishakh to Ashwin have 31 days, Falgun has 29 (30 when the Gregorian year it falls in is a leap year),
 * the other months have 30. Every month therefore starts on a fixed Gregorian date and 1 Boishakh is 14 April. */
export const BANGLA_MONTHS = ['বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন', 'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র']
export const BANGLA_MONTHS_EN = ['Boishakh', 'Joishtho', 'Asharh', 'Srabon', 'Bhadro', 'Ashwin', 'Kartik', 'Ogrohayon', 'Poush', 'Magh', 'Falgun', 'Choitro']

export interface CalDate { year: number; month: number; day: number }

export function banglaMonthLength(year: number, month: number): number {
  if (month <= 6) return 31
  if (month === 11) return isLeap(year + 594) ? 30 : 29
  return 30
}
export function banglaMonthStart(year: number, month: number): string {
  let k = key({ y: year + 593, m: 4, d: 14 })
  for (let m = 1; m < month; m++) k = addDays(k, banglaMonthLength(year, m))
  return k
}
export function toBangla(k: string): CalDate {
  const { y } = parseKey(k)
  const year = k >= key({ y, m: 4, d: 14 }) ? y - 593 : y - 594
  let day = diffDays(k, key({ y: year + 593, m: 4, d: 14 })) + 1
  let month = 1
  while (day > banglaMonthLength(year, month)) day -= banglaMonthLength(year, month++)
  return { year, month, day }
}

/* ---------- Hijri calendar ----------
 * Bangladesh sets each month by local moon sighting, normally one day after Saudi Arabia's Umm al-Qura calendar.
 * Announced month starts (bundled, or delivered by a holiday-data update) win; other months use Umm al-Qura plus one day.
 * The user's own adjustment is added on top. */
export const HIJRI_MONTHS_EN = ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Awwal', 'Jumada al-Thani', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qadah', 'Dhu al-Hijjah']
export const HIJRI_MONTHS_AR = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة']
export const HIJRI_MONTHS_BN = ['মুহররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি', 'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ']

const uaq = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
function ummAlQura(t: number): CalDate {
  const out = { year: 0, month: 0, day: 0 }
  for (const p of uaq.formatToParts(t)) if (p.type === 'year' || p.type === 'month' || p.type === 'day') out[p.type] = parseInt(p.value, 10)
  return out
}

const EPOCH = Date.UTC(2000, 0, 8) // around the start of Shawwal 1420
const EPOCH_INDEX = 1420 * 12 + 9
const LUNATION = 29.530588
const uaqStartCache = new Map<number, string>()

/** First day of a month in Umm al-Qura. `index` is year * 12 + (month - 1). */
function ummAlQuraStart(index: number): string {
  const hit = uaqStartCache.get(index)
  if (hit) return hit
  let t = EPOCH + Math.round((index - EPOCH_INDEX) * LUNATION + 15) * DAY
  for (let i = 0; i < 6; i++) {
    const h = ummAlQura(t)
    const delta = h.year * 12 + h.month - 1 - index
    if (delta === 0) {
      const start = key(fromUtc(t - (h.day - 1) * DAY))
      uaqStartCache.set(index, start)
      return start
    }
    t -= Math.round(delta * LUNATION) * DAY
  }
  throw new Error(`Hijri month ${index} is out of range`)
}

/** Announced month starts, keyed "1448-07" → Gregorian date. */
export type MonthStarts = Record<string, string>

export interface HijriConfig { offset: number; starts: MonthStarts }
const BD_LAG = 1

const monthKey = (index: number) => `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
function hijriStart(index: number, cfg: HijriConfig): string {
  const base = cfg.starts[monthKey(index)] ?? addDays(ummAlQuraStart(index), BD_LAG)
  return cfg.offset ? addDays(base, -cfg.offset) : base
}
export const hijriMonthStart = (year: number, month: number, cfg: HijriConfig) => hijriStart(year * 12 + month - 1, cfg)
export const hijriMonthLength = (year: number, month: number, cfg: HijriConfig) => {
  const i = year * 12 + month - 1
  return diffDays(hijriStart(i + 1, cfg), hijriStart(i, cfg))
}
export function toHijri(k: string, cfg: HijriConfig): CalDate {
  const h = ummAlQura(toUtc(parseKey(k)))
  let i = h.year * 12 + h.month - 1
  while (hijriStart(i, cfg) > k) i--
  while (hijriStart(i + 1, cfg) <= k) i++
  return { year: Math.floor(i / 12), month: (i % 12) + 1, day: diffDays(k, hijriStart(i, cfg)) + 1 }
}

/* ---------- Month grids ---------- */
export type CalendarKind = 'gregorian' | 'bangla' | 'hijri'
export interface MonthGrid { year: number; month: number; start: string; length: number }

export function monthOf(kind: CalendarKind, k: string, cfg: HijriConfig): MonthGrid {
  const c = kind === 'bangla' ? toBangla(k) : kind === 'hijri' ? toHijri(k, cfg) : (({ y, m, d }) => ({ year: y, month: m, day: d }))(parseKey(k))
  return grid(kind, c.year, c.month, cfg)
}
export function shiftMonth(kind: CalendarKind, g: MonthGrid, by: number, cfg: HijriConfig): MonthGrid {
  const i = g.year * 12 + g.month - 1 + by
  return grid(kind, Math.floor(i / 12), (i % 12) + 1, cfg)
}
function grid(kind: CalendarKind, year: number, month: number, cfg: HijriConfig): MonthGrid {
  if (kind === 'bangla') return { year, month, start: banglaMonthStart(year, month), length: banglaMonthLength(year, month) }
  if (kind === 'hijri') return { year, month, start: hijriMonthStart(year, month, cfg), length: hijriMonthLength(year, month, cfg) }
  return { year, month, start: key({ y: year, m: month, d: 1 }), length: new Date(Date.UTC(year, month, 0)).getUTCDate() }
}

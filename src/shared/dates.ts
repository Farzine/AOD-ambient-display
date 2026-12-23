/** Calendar dates are handled as "YYYY-MM-DD" keys and UTC-midnight timestamps, so daylight saving never matters. */
export const DAY = 86_400_000

export interface YMD { y: number; m: number; d: number }

const pad = (n: number, w = 2) => String(n).padStart(w, '0')

export const key = ({ y, m, d }: YMD) => `${pad(y, 4)}-${pad(m)}-${pad(d)}`
export const parseKey = (k: string): YMD => {
  const [y, m, d] = k.split('-').map(Number)
  return { y, m, d }
}
export const toUtc = ({ y, m, d }: YMD) => Date.UTC(y, m - 1, d)
export const fromUtc = (t: number): YMD => {
  const x = new Date(t)
  return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate() }
}
export const addDays = (k: string, n: number) => key(fromUtc(toUtc(parseKey(k)) + n * DAY))
export const diffDays = (a: string, b: string) => Math.round((toUtc(parseKey(a)) - toUtc(parseKey(b))) / DAY)
/** 0 = Sunday */
export const weekday = (k: string) => new Date(toUtc(parseKey(k))).getUTCDay()
export const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
export const localKey = (date: Date) => key({ y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() })
export const isValidKey = (k: unknown): k is string =>
  typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && key(fromUtc(toUtc(parseKey(k)))) === k

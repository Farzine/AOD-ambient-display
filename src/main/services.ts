import { net } from 'electron'
import path from 'node:path'
import type { HolidayState, WeatherState } from '../shared/api'
import { BUNDLED, HolidayData, mergeHolidayData, parseHolidayFile, parseIcs } from '../shared/holidays'
import type { Settings } from '../shared/settings'
import { Place, Weather, openMeteoUrl, owmUrl, readOpenMeteo, readOwm } from '../shared/weather'
import { readJson, writeAtomic } from './store'

const HOUR = 3_600_000
const GOOGLE_BD = 'https://calendar.google.com/calendar/ical/en.bd%23holiday%40group.v.calendar.google.com/public/basic.ics'

async function get(url: string, max = 5_000_000): Promise<{ status: number; text: string }> {
  let r: Response
  try { r = await net.fetch(url, { signal: AbortSignal.timeout(15_000), credentials: 'omit' }) } catch { throw new Error('No internet connection, or the service did not answer.') }
  const text = await r.text()
  if (text.length > max) throw new Error('The answer was too large.')
  return { status: r.status, text }
}
async function getJson(url: string): Promise<any> {
  const { status, text } = await get(url)
  if (status === 401 || status === 403) throw new Error('The weather service refused the API key. Check it in Weather settings. New keys can take a few hours to work.')
  if (status === 429) throw new Error('The weather service limit was reached. It will be tried again later.')
  if (status !== 200) throw new Error(`The weather service answered with error ${status}.`)
  try { return JSON.parse(text) } catch { throw new Error('The weather service sent an unreadable answer.') }
}

export class WeatherService {
  state: WeatherState
  private file: string
  private keyFile: string
  private retryAt = 0
  constructor(dir: string, private settings: () => Settings, private changed: () => void) {
    this.file = path.join(dir, 'weather.json')
    this.keyFile = path.join(dir, 'secrets.json')
    const saved = readJson(this.file) as Weather | undefined
    this.state = { data: saved?.current && Array.isArray(saved.daily) ? saved : null, error: null, busy: false }
  }
  key(): string { return this.keys()[this.settings().weather.provider] ?? '' }
  private keys(): Record<string, string> { return (readJson(this.keyFile) as Record<string, string>) ?? {} }
  setKey(k: string) { writeAtomic(this.keyFile, JSON.stringify({ ...this.keys(), [this.settings().weather.provider]: k.trim().slice(0, 200) })) }

  private matches() {
    const w = this.settings().weather, d = this.state.data
    return !!d && Math.abs(d.lat - w.place.lat) < 0.01 && Math.abs(d.lon - w.place.lon) < 0.01 && d.provider === (w.provider === 'open-meteo' ? 'Open-Meteo' : 'OpenWeatherMap')
  }
  /** Refreshes only when the saved data is old, belongs to another place, or `force` is set. */
  async refresh(force = false) {
    const now = Date.now()
    if (this.state.busy) return
    if (!force && now < this.retryAt) return
    if (!force && this.matches() && now - this.state.data!.fetchedAt < this.settings().weather.refreshMinutes * 60_000) return
    this.state = { ...this.state, busy: true }; this.changed()
    const w = this.settings().weather
    const place = { ...w.place }
    try {
      const key = this.key()
      let data: Weather
      if (w.provider === 'openweathermap') {
        if (!key) throw new Error('OpenWeatherMap needs an API key. Add it in Weather settings.')
        const [cur, fc] = await Promise.all([getJson(owmUrl('weather', place, key)), getJson(owmUrl('forecast', place, key))])
        data = readOwm(cur, fc, place, Date.now())
      } else data = readOpenMeteo(await getJson(openMeteoUrl(place, key)), place, Date.now())
      writeAtomic(this.file, JSON.stringify(data))
      this.retryAt = 0
      this.state = { data, error: null, busy: false }
    } catch (e) {
      this.retryAt = Date.now() + 5 * 60_000
      this.state = { data: this.state.data, error: (e as Error).message, busy: false }
    }
    this.changed()
    const next = this.settings().weather
    if (next.place.lat !== place.lat || next.place.lon !== place.lon || next.provider !== w.provider) await this.refresh(true)
  }
  async search(q: string): Promise<Place[]> {
    const j = await getJson(`https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({ name: q, count: '8', language: /[\u0980-\u09FF]/.test(q) ? 'bn' : 'en', format: 'json' })}`)
    return (j.results ?? []).map((r: any) => ({ name: String(r.name), region: [r.admin1, r.country].filter(Boolean).join(', '), lat: Number(r.latitude), lon: Number(r.longitude) }))
  }
}

export class HolidayService {
  state: HolidayState
  private file: string
  constructor(dir: string, private settings: () => Settings, private changed: () => void) {
    this.file = path.join(dir, 'holidays.json')
    this.state = this.load()
  }
  private load(error: string | null = null): HolidayState {
    const s = readJson(this.file) as { updatedAt: number; origin: string; raw: string; ics: boolean } | undefined
    if (s?.raw) {
      try {
        const up: HolidayData = s.ics ? parseIcs(s.raw, s.origin) : parseHolidayFile(s.raw)
        return { data: mergeHolidayData(BUNDLED, up), updatedAt: s.updatedAt, origin: s.origin, error }
      } catch { /* fall back to the built-in list */ }
    }
    return { data: BUNDLED, updatedAt: null, origin: 'Built-in list', error }
  }
  apply(raw: string, origin: string) {
    const ics = /^\s*BEGIN:VCALENDAR/.test(raw.replace(/^\uFEFF/, ''))
    if (ics) parseIcs(raw, origin); else parseHolidayFile(raw)
    writeAtomic(this.file, JSON.stringify({ updatedAt: Date.now(), origin, raw, ics }))
    this.state = this.load(); this.changed()
  }
  reset() { writeAtomic(this.file, '{}'); this.state = this.load(); this.changed() }
  url(): string { const h = this.settings().holidays; return h.source === 'google' ? GOOGLE_BD : h.source === 'custom' ? h.url.trim() : '' }
  async update() {
    const url = this.url()
    if (!url) throw new Error('Choose an online source first.')
    if (!/^https:\/\//i.test(url)) throw new Error('The web address must start with https://')
    try {
      const { status, text } = await get(url)
      if (status !== 200) throw new Error(`The holiday source answered with error ${status}.`)
      this.apply(text, this.settings().holidays.source === 'google' ? 'Google public holiday calendar' : url)
    } catch (e) {
      this.state = { ...this.state, error: (e as Error).message }; this.changed()
      throw e
    }
  }
  private triedAt = 0
  async autoUpdate() {
    if (!this.settings().holidays.autoUpdate || !this.url()) return
    if (Date.now() - (this.state.updatedAt ?? 0) < 7 * 24 * HOUR || Date.now() - this.triedAt < 12 * HOUR) return
    this.triedAt = Date.now()
    await this.update().catch(() => undefined)
  }
}

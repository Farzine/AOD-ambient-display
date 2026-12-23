import { _electron } from 'playwright-core'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** Weather in the app's own file format, made up for the tests. */
export function sampleWeather(age = 60_000, place = { name: 'Dhaka', lat: 23.8103, lon: 90.4125 }) {
  const day = (n) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  const skies = ['partly', 'clear', 'partly', 'clear', 'rain', 'cloudy', 'thunder', 'clear']
  return { fetchedAt: Date.now() - age, provider: 'Open-Meteo', place: place.name, lat: place.lat, lon: place.lon, current: { temp: 19.2, feels: 18.6, humidity: 72, wind: 12.1, pressure: 1016.2, sky: 'partly', text: 'Partly cloudy', day: false }, daily: skies.map((sky, i) => ({ date: day(i), max: 26 + (i % 3), min: 16 + (i % 3), sky, rain: 5 * i })) }
}
/** Starts the app. `weather: null` leaves the weather file as it is, or missing in a new folder. */
export async function launch({ dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ambient-')), args = [], settings, weather = sampleWeather(), exe } = {}) {
  if (settings) fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify(settings))
  if (weather) fs.writeFileSync(path.join(dir, 'weather.json'), JSON.stringify(weather))
  const linux = process.platform === 'linux' ? ['--no-sandbox', '--disable-gpu'] : []
  const app = await _electron.launch({ executablePath: exe, args: exe ? args : [...linux, '.', ...args], env: { ...process.env, AMBIENT_DATA_DIR: dir, AMBIENT_TEST: '1' } })
  running.add(app)
  app.once('close', () => running.delete(app))
  app.process().stderr?.on('data', (d) => { if (/Uncaught Exception|App threw an error|UnhandledPromiseRejection/.test(String(d))) crashes.push(String(d).slice(0, 600)) })
  return { app, dir }
}
const running = new Set()
/** Ends what a failed check left open, so that it cannot disturb the next one. */
export const closeAll = () => Promise.all([...running].map((app) => app.close().catch(() => undefined)))
/** Errors of the main process, which must stay empty. */
export const crashes = []
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
export async function waitFor(fn, what, ms = 10_000) {
  const end = Date.now() + ms
  for (;;) {
    const v = await fn()
    if (v) return v
    if (Date.now() > end) throw new Error(`Timed out: ${what}`)
    await sleep(100)
  }
}

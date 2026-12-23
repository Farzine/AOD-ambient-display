import type { Settings } from './settings'

export type Sky = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'heavy-rain' | 'thunder' | 'snow'
export interface Weather {
  fetchedAt: number
  provider: string
  place: string
  lat: number
  lon: number
  current: { temp: number; feels: number; humidity: number; wind: number; pressure: number; sky: Sky; text: string; day: boolean }
  daily: { date: string; max: number; min: number; sky: Sky; rain: number | null }[]
}
export interface Place { name: string; region: string; lat: number; lon: number }

const WMO: [number[], Sky, string][] = [
  [[0], 'clear', 'Clear'], [[1], 'clear', 'Mostly clear'], [[2], 'partly', 'Partly cloudy'], [[3], 'cloudy', 'Cloudy'], [[45, 48], 'fog', 'Foggy'],
  [[51, 53, 55, 56, 57], 'drizzle', 'Drizzle'], [[61, 80], 'rain', 'Light rain'], [[63, 81], 'rain', 'Rain'], [[65, 82], 'heavy-rain', 'Heavy rain'], [[66, 67], 'rain', 'Freezing rain'],
  [[71, 73, 75, 77, 85, 86], 'snow', 'Snow'], [[95, 96, 99], 'thunder', 'Thunderstorm'],
]
export function fromWmo(code: number): { sky: Sky; text: string } {
  const hit = WMO.find(([c]) => c.includes(code))
  return hit ? { sky: hit[1], text: hit[2] } : { sky: 'cloudy', text: 'Cloudy' }
}
export function fromOwm(id: number, text: string): { sky: Sky; text: string } {
  const label = text ? text[0].toUpperCase() + text.slice(1) : ''
  const sky: Sky = id < 300 ? 'thunder' : id < 400 ? 'drizzle' : id < 600 ? (id === 502 || id === 503 || id === 504 || id === 522 ? 'heavy-rain' : 'rain') : id < 700 ? 'snow' : id < 800 ? 'fog' : id === 800 ? 'clear' : id <= 802 ? 'partly' : 'cloudy'
  return { sky, text: label || sky }
}
const num = (v: unknown, what: string): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`The weather service did not return ${what}.`)
  return v
}

export function openMeteoUrl(p: Place, key: string) {
  const q = new URLSearchParams({
    latitude: String(p.lat), longitude: String(p.lon), timezone: 'auto', forecast_days: '8',
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,pressure_msl,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
  })
  if (key) q.set('apikey', key)
  return `https://${key ? 'customer-' : ''}api.open-meteo.com/v1/forecast?${q}`
}
export function readOpenMeteo(j: any, p: Place, now: number): Weather {
  const c = j?.current, d = j?.daily
  if (!c || !Array.isArray(d?.time)) throw new Error('The weather service sent an unexpected answer.')
  return {
    fetchedAt: now, provider: 'Open-Meteo', place: p.name, lat: p.lat, lon: p.lon,
    current: { temp: num(c.temperature_2m, 'a temperature'), feels: num(c.apparent_temperature ?? c.temperature_2m, 'a temperature'), humidity: num(c.relative_humidity_2m, 'humidity'), wind: num(c.wind_speed_10m, 'wind'), pressure: num(c.pressure_msl, 'pressure'), day: c.is_day !== 0, ...fromWmo(c.weather_code) },
    daily: d.time.map((date: string, i: number) => ({ date, max: num(d.temperature_2m_max[i], 'a forecast'), min: num(d.temperature_2m_min[i], 'a forecast'), sky: fromWmo(d.weather_code[i]).sky, rain: d.precipitation_probability_max?.[i] ?? null })),
  }
}
export const owmUrl = (kind: 'weather' | 'forecast', p: Place, key: string) => `https://api.openweathermap.org/data/2.5/${kind}?${new URLSearchParams({ lat: String(p.lat), lon: String(p.lon), units: 'metric', appid: key })}`
export function readOwm(cur: any, fc: any, p: Place, now: number): Weather {
  const w = cur?.weather?.[0]
  if (!cur?.main || !w || !Array.isArray(fc?.list)) throw new Error('The weather service sent an unexpected answer.')
  const zone = (fc.city?.timezone ?? cur.timezone ?? 0) * 1000
  const days = new Map<string, any[]>()
  for (const e of fc.list) {
    const date = new Date(e.dt * 1000 + zone).toISOString().slice(0, 10)
    days.set(date, [...(days.get(date) ?? []), e])
  }
  const today = new Date(now + zone).toISOString().slice(0, 10)
  const daily = [...days].map(([date, list]) => {
    const mid = list.reduce((a, b) => (Math.abs(new Date(b.dt * 1000 + zone).getUTCHours() - 13) < Math.abs(new Date(a.dt * 1000 + zone).getUTCHours() - 13) ? b : a))
    const extra = date === today ? [cur.main.temp] : []
    return { date, max: Math.max(...list.map((e) => e.main.temp_max), ...extra), min: Math.min(...list.map((e) => e.main.temp_min), ...extra), sky: fromOwm(mid.weather[0].id, '').sky, rain: Math.round(Math.max(...list.map((e) => e.pop ?? 0)) * 100) }
  })
  return {
    fetchedAt: now, provider: 'OpenWeatherMap', place: p.name, lat: p.lat, lon: p.lon,
    current: { temp: num(cur.main.temp, 'a temperature'), feels: cur.main.feels_like ?? cur.main.temp, humidity: num(cur.main.humidity, 'humidity'), wind: num(cur.wind?.speed, 'wind') * 3.6, pressure: num(cur.main.pressure, 'pressure'), day: String(w.icon).endsWith('d'), ...fromOwm(w.id, w.description ?? '') },
    daily,
  }
}

export const showTemp = (c: number, u: Settings['weather']['temperature']) => `${Math.round(u === 'F' ? c * 1.8 + 32 : c)}°`.replace('-0°', '0°')
export const showWind = (kmh: number, u: Settings['weather']['wind']) => u === 'ms' ? `${(kmh / 3.6).toFixed(1)} m/s` : u === 'mph' ? `${Math.round(kmh / 1.609344)} mph` : `${Math.round(kmh)} km/h`
export const showPressure = (hpa: number, u: Settings['weather']['pressure']) => (u === 'inhg' ? `${(hpa * 0.02953).toFixed(2)} inHg` : `${Math.round(hpa)} hPa`)

/** Cities that work without an internet search. */
export const CITIES: Place[] = ([
  ['Dhaka', 23.8103, 90.4125], ['Chattogram', 22.3569, 91.7832], ['Sylhet', 24.8949, 91.8687], ['Rajshahi', 24.3745, 88.6042], ['Khulna', 22.8456, 89.5403], ['Barishal', 22.701, 90.3535], ['Rangpur', 25.7439, 89.2752], ['Mymensingh', 24.7471, 90.4203],
  ['Cumilla', 23.4607, 91.1809], ['Gazipur', 23.9999, 90.4203], ['Narayanganj', 23.6238, 90.5], ['Cox’s Bazar', 21.4272, 92.0058], ['Jashore', 23.1664, 89.2081], ['Bogura', 24.8465, 89.3773], ['Dinajpur', 25.6217, 88.6354], ['Saidpur', 25.7772, 88.8915], ['Tangail', 24.2513, 89.9167],
  ['Faridpur', 23.607, 89.8429], ['Kushtia', 23.9013, 89.1205], ['Pabna', 24.0064, 89.2372], ['Noakhali', 22.8696, 91.0995], ['Feni', 23.0159, 91.3976], ['Brahmanbaria', 23.9571, 91.1119], ['Rangamati', 22.6533, 92.1789], ['Bandarban', 22.1953, 92.2184], ['Srimangal', 24.3065, 91.7296], ['Satkhira', 22.7185, 89.0705], ['Patuakhali', 22.3596, 90.3299], ['Kuakata', 21.8167, 90.1194],
] as [string, number, number][]).map(([name, lat, lon]) => ({ name, region: 'Bangladesh', lat, lon }))

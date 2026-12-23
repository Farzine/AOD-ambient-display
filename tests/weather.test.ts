import { describe, expect, it } from 'vitest'
import { fromWmo, openMeteoUrl, readOpenMeteo, readOwm, showPressure, showTemp, showWind } from '../src/shared/weather'

const dhaka = { name: 'Dhaka', region: 'Bangladesh', lat: 23.8103, lon: 90.4125 }
describe('weather', () => {
  it('reads an Open-Meteo answer', () => {
    const w = readOpenMeteo({
      current: { time: '2026-12-23T22:00', temperature_2m: 18.4, relative_humidity_2m: 74, apparent_temperature: 18.1, is_day: 0, weather_code: 2, pressure_msl: 1015.6, wind_speed_10m: 6.2 },
      daily: { time: ['2026-12-23', '2026-12-24'], weather_code: [2, 61], temperature_2m_max: [26.1, 25.2], temperature_2m_min: [15.3, 14.9], precipitation_probability_max: [0, null] },
    }, dhaka, 5)
    expect(w.current).toMatchObject({ temp: 18.4, sky: 'partly', text: 'Partly cloudy', day: false })
    expect(w.daily[1]).toEqual({ date: '2026-12-24', max: 25.2, min: 14.9, sky: 'rain', rain: null })
    expect(() => readOpenMeteo({ current: {}, daily: { time: [] } }, dhaka, 5)).toThrow(/temperature/)
    expect(() => readOpenMeteo({ error: true }, dhaka, 5)).toThrow(/unexpected/)
  })
  it('groups an OpenWeatherMap forecast by local day', () => {
    const at = (iso: string) => Date.parse(iso) / 1000
    const e = (iso: string, min: number, max: number, id: number) => ({ dt: at(iso), main: { temp_min: min, temp_max: max }, weather: [{ id }], pop: 0.4 })
    const w = readOwm({ main: { temp: 19, feels_like: 18, humidity: 70, pressure: 1016 }, wind: { speed: 2 }, weather: [{ id: 801, description: 'few clouds', icon: '02n' }], timezone: 21600 },
      { city: { timezone: 21600 }, list: [e('2026-12-23T15:00Z', 18, 20, 800), e('2026-12-23T18:00Z', 16, 17, 800), e('2026-12-24T06:00Z', 24, 26, 500)] }, dhaka, Date.parse('2026-12-23T14:00Z'))
    expect(w.current).toMatchObject({ wind: 7.2, sky: 'partly', text: 'Few clouds', day: false })
    expect(w.daily).toEqual([{ date: '2026-12-23', max: 20, min: 18, sky: 'clear', rain: 40 }, { date: '2026-12-24', max: 26, min: 16, sky: 'rain', rain: 40 }])
  })
  it('converts units', () => {
    expect([showTemp(20, 'F'), showTemp(-0.3, 'C'), showWind(36, 'ms'), showWind(16.1, 'mph'), showPressure(1013.25, 'inhg')]).toEqual(['68°', '0°', '10.0 m/s', '10 mph', '29.92 inHg'])
  })
  it('uses the paid address only with a key', () => {
    expect(openMeteoUrl(dhaka, '')).toMatch(/^https:\/\/api\.open-meteo\.com\/.*latitude=23\.8103/)
    expect(openMeteoUrl(dhaka, 'k')).toMatch(/^https:\/\/customer-api\..*apikey=k/)
    expect(fromWmo(95).sky).toBe('thunder')
  })
})

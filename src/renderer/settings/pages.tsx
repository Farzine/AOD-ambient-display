import { useEffect, useState } from 'react'
import type { AppInfo, DisplayInfo, SaverStatus, UpdateState } from '../../shared/api'
import { WEEKDAYS_EN } from '../../shared/calendars'
import { CATEGORIES, Category } from '../../shared/content'
import { isValidKey, localKey, parseKey } from '../../shared/dates'
import { ALL_KINDS, KIND_LABEL, occasionsInYear } from '../../shared/holidays'
import { FONTS, LAYOUTS, THEMES, WALLPAPERS, WIDGETS, applyLook, lookOf } from '../../shared/settings'
import { PRIVACY_URL, STORE } from '../../shared/store'
import { CITIES, Place } from '../../shared/weather'
import { SKIES, daylight } from '../Background'
import { ago, dateTexts, fontStack } from '../Dashboard'
import type { PageProps } from './SettingsApp'
import { Button, Choice, Color, Field, Section, Slider, Text, Toggle, inputClass, pct, useMessage } from './ui'

const api = window.ambient
const uid = () => crypto.randomUUID()
const NUMERALS = [['latin', '0123'], ['bangla', '০১২৩'], ['arabic', '٠١٢٣']] as const

export function General({ s, edit }: PageProps) {
  const g = s.general
  const file = useMessage(), upd = useUpdate()
  return (
    <>
      <Section title="Saving">
        <Toggle label="Save changes right away" hint="When off, changes stay in the preview until you choose Apply." value={g.applyInstantly} onChange={(applyInstantly) => edit({ general: { applyInstantly } })} />
        <Field label="Settings file" hint="Take your setup to another PC, or keep a copy. Weather keys and image files are not included.">
          <div className="flex gap-2"><Button onClick={() => void file.run(api.importSettings)}>Import</Button><Button onClick={() => void file.run(api.exportSettings)}>Export</Button></div>
        </Field>
        {file.view}
        <Field label="Restore everything" hint="Puts every setting back to how it was at first. Your own words and dates are removed too."><Confirm label="Restore all defaults" onConfirm={() => void api.reset('all')} /></Field>
      </Section>
      <Section title="Behavior">
        <Toggle label="Animations" hint="Turn off to use the least processor time." value={g.animations} onChange={(animations) => edit({ general: { animations } })} />
        <Toggle label="Keep running in the system tray" hint="Needed for the automatic display. When off, the app ends when you close it." value={g.closeToTray} onChange={(closeToTray) => edit({ general: { closeToTray } })} />
      </Section>
      {!STORE && <Section title="App updates" hint="The app can update itself from a web folder that holds the new installer and its latest.yml file. The README explains how to set one up.">
        <Field label="Update address" stack><Text label="Update address" className="w-full" placeholder="https://example.com/ambient-display/" value={g.updateFeed} onCommit={(updateFeed) => edit({ general: { updateFeed } })} /></Field>
        {g.updateFeed && <>
          <Toggle label="Check when the app starts" value={g.autoUpdate} onChange={(autoUpdate) => edit({ general: { autoUpdate } })} />
          <div className="flex items-center gap-3">
            {upd.state?.status === 'ready' ? <Button kind="primary" onClick={() => void api.installUpdate()}>Restart and install</Button> : <Button disabled={!upd.state?.supported || upd.state.status === 'checking' || upd.state.status === 'downloading'} onClick={upd.check}>Check now</Button>}
            <span className="text-[14px] text-slate-300">{upd.state?.message}</span>
          </div>
        </>}
      </Section>}
    </>
  )
}
function useUpdate() {
  const [state, set] = useState<UpdateState | null>(null)
  useEffect(() => { void api.updateState().then(set); return api.onUpdate(set) }, [])
  return { state, check: () => void api.checkUpdate().then(set) }
}
function Confirm({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [ask, set] = useState(false)
  useEffect(() => { if (!ask) return; const t = setTimeout(() => set(false), 5000); return () => clearTimeout(t) }, [ask])
  return <Button kind="danger" onClick={() => { if (ask) onConfirm(); set(!ask) }}>{ask ? 'Click again to confirm' : label}</Button>
}

/** One or more font lists that share the button for the fonts on this PC. `inherit` names the choice of no own font. */
function FontChoice({ fonts, inherit }: { fonts: { label: string; value: string; onChange: (v: string) => void }[]; inherit?: string }) {
  const [system, setSystem] = useState<string[] | null>(null)
  const [error, setError] = useState('')
  const load = async () => {
    try { const list = await (window as any).queryLocalFonts(); setSystem([...new Set<string>(list.map((f: any) => f.family))].sort()) } catch { setError('Windows did not share its font list.') }
  }
  return (
    <>
      {fonts.map(({ label, value, onChange }) => <Choice key={label} label={label} value={value} options={[...(inherit ? [['', inherit] as const] : []), ...[...new Set([value, ...FONTS, ...(system ?? [])])].filter(Boolean).map((f) => [f, f] as const)]} onChange={onChange} />)}
      {!system && <div className="flex items-center justify-end gap-3"><span className="text-[13px] text-rose-300">{error}</span><Button onClick={() => void load()}>Add the fonts on this PC</Button></div>}
    </>
  )
}

export function ClockPage({ s, app, edit }: PageProps) {
  const c = s.clock, d = s.date
  const t = dateTexts({ ...s, date: { ...d, weekday: true, english: true } }, localKey(new Date()), { offset: s.calendar.hijriOffset, starts: app.holidays.data.hijriMonthStarts })
  return (
    <>
      <Section title="Time">
        <Choice label="Format" value={c.format} options={[['12', '12-hour'], ['24', '24-hour']]} onChange={(format) => edit({ clock: { format } })} />
        {c.format === '12' && <Toggle label="AM and PM" value={c.ampm} onChange={(ampm) => edit({ clock: { ampm } })} />}
        {c.format === '12' && <Toggle label="Leading zero" hint="09:24 instead of 9:24" value={c.leadingZero} onChange={(leadingZero) => edit({ clock: { leadingZero } })} />}
        <Toggle label="Seconds" value={c.seconds} onChange={(seconds) => edit({ clock: { seconds } })} />
        <Toggle label="Blinking colon" value={c.blink} onChange={(blink) => edit({ clock: { blink } })} />
        <Choice label="Digits" value={c.numerals} options={NUMERALS} onChange={(numerals) => edit({ clock: { numerals } })} />
        <Choice label="When a digit changes" value={c.transition} options={[['fade', 'Fade'], ['slide', 'Slide'], ['none', 'No animation']]} onChange={(transition) => edit({ clock: { transition } })} />
      </Section>
      <Section title="Look">
        <Choice label="Style" value={c.style} options={[['gradient', 'Gradient'], ['solid', 'Solid color'], ['outline', 'Outline'], ['glow', 'Glow']]} onChange={(style) => edit({ clock: { style } })} />
        <FontChoice fonts={[{ label: 'Font', value: c.font, onChange: (font) => edit({ clock: { font } }) }]} />
        <Slider label="Weight" min={100} max={900} step={100} value={c.weight} onChange={(weight) => edit({ clock: { weight } })} />
        <Slider label="Size" hint="At 100% the clock fills its panel. Resize the panel in Display and layout." min={0.4} max={1.6} step={0.05} value={c.scale} format={pct} onChange={(scale) => edit({ clock: { scale } })} />
        <Color label="Color" value={c.color} onChange={(color) => edit({ clock: { color } })} />
        {(c.style === 'gradient' || c.style === 'glow') && <Color label={c.style === 'glow' ? 'Glow color' : 'Second color'} value={c.color2} onChange={(color2) => edit({ clock: { color2 } })} />}
      </Section>
      <Section title="Date bar">
        <Toggle label="English date" value={d.english} onChange={(english) => edit({ date: { english } })} />
        <Toggle label="Day of the week" value={d.weekday} onChange={(weekday) => edit({ date: { weekday } })} />
        <Toggle label="Bangla date" hint={t.bangla} value={d.bangla} onChange={(bangla) => edit({ date: { bangla } })} />
        <Toggle label="Hijri date" hint={t.hijri} value={d.hijri} onChange={(hijri) => edit({ date: { hijri } })} />
        <Choice label="English date format" value={d.format} options={[['short', 'Dec 23, 2026'], ['long', 'December 23, 2026'], ['dmy', '23 December 2026']]} onChange={(format) => edit({ date: { format } })} />
      </Section>
    </>
  )
}

export function CalendarPage({ s, app, edit }: PageProps) {
  const c = s.calendar
  const t = dateTexts(s, localKey(new Date()), { offset: c.hijriOffset, starts: app.holidays.data.hijriMonthStarts })
  return (
    <>
      <Section title="Hijri date" hint="Months follow the dates announced in Bangladesh where known, and otherwise the Umm al-Qura calendar plus one day. If the moon is sighted earlier or later, correct it here. Holidays that depend on the moon move with it.">
        <Slider label="Adjust the date" hint={<span className="text-sky-200">Today is {t.hijri}</span>} min={-3} max={3} value={c.hijriOffset} format={(v) => (v === 0 ? 'None' : `${v > 0 ? '+' : ''}${v} day${Math.abs(v) > 1 ? 's' : ''}`)} onChange={(hijriOffset) => edit({ calendar: { hijriOffset } })} />
        <Choice label="Month names" value={c.hijriMonth} options={[['english', 'Rajab'], ['arabic', 'رجب'], ['bangla', 'রজব']]} onChange={(hijriMonth) => edit({ calendar: { hijriMonth } })} />
        <Choice label="Digits" value={c.hijriNumerals} options={NUMERALS} onChange={(hijriNumerals) => edit({ calendar: { hijriNumerals } })} />
      </Section>
      <Section title="Week">
        <Choice label="Week starts on" value={c.weekStart} options={[[0, 'Sunday'], [1, 'Monday'], [6, 'Saturday']]} onChange={(weekStart) => edit({ calendar: { weekStart } })} />
        <Field label="Weekend days" stack>
          <div className="flex flex-wrap gap-2">{WEEKDAYS_EN.map((n, i) => { const on = c.weekend.includes(i); return <button key={n} type="button" aria-pressed={on} onClick={() => edit({ calendar: { weekend: on ? c.weekend.filter((x) => x !== i) : [...c.weekend, i].sort() } })} className={`h-9 rounded-lg px-3 text-[14px] focus-visible:outline-2 focus-visible:outline-sky-400 ${on ? 'bg-sky-500 text-white' : 'bg-white/10 text-slate-300'}`}>{n.slice(0, 3)}</button> })}</div>
        </Field>
        <Color label="First weekend day" value={c.weekendColor} onChange={(weekendColor) => edit({ calendar: { weekendColor } })} />
        <Color label="Other weekend days" value={c.weekendColor2} onChange={(weekendColor2) => edit({ calendar: { weekendColor2 } })} />
      </Section>
      <Section title="Text font" hint="Letters that a font does not have, such as Bangla in an English font, are shown in Hind Siliguri or Noto Naskh Arabic.">
        <FontChoice inherit="Same as the other panels" fonts={([['gregorian', 'English calendar font'], ['bangla', 'Bangla calendar font'], ['hijri', 'Islamic calendar font']] as const).map(([k, label]) => ({ label, value: c.fonts[k], onChange: (font) => edit({ calendar: { fonts: { [k]: font } } }) }))} />
      </Section>
      <Section title="Look">
        <Toggle label="Mark holidays and occasions" value={c.markOccasions} onChange={(markOccasions) => edit({ calendar: { markOccasions } })} />
        <Toggle label="Colored month bar" value={c.colorHeader} onChange={(colorHeader) => edit({ calendar: { colorHeader } })} />
        <Slider label="Day size" min={0.7} max={1.4} step={0.05} value={c.textScale} format={pct} onChange={(textScale) => edit({ calendar: { textScale } })} />
        <Color label="English calendar color" value={s.panels.accent} onChange={(accent) => edit({ panels: { accent } })} />
        <Color label="Bangla calendar color" value={s.panels.accentBangla} onChange={(accentBangla) => edit({ panels: { accentBangla } })} />
        <Color label="Islamic calendar color" value={s.panels.accentHijri} onChange={(accentHijri) => edit({ panels: { accentHijri } })} />
        <Color label="Holiday color" value={s.panels.holidayColor} onChange={(holidayColor) => edit({ panels: { holidayColor } })} />
      </Section>
    </>
  )
}

export function HolidayPage({ s, app, edit }: PageProps) {
  const h = s.holidays, data = app.holidays.data
  const online = useMessage(), file = useMessage()
  const [year, setYear] = useState(new Date().getFullYear())
  const [name, setName] = useState(''), [date, setDate] = useState(''), [yearly, setYearly] = useState(true)
  const list = occasionsInYear(year, data, { offset: s.calendar.hijriOffset, starts: data.hijriMonthStarts }, h.personal).filter((o) => h.show.includes(o.kind))
  const official = data.years[year]
  return (
    <>
      <Section title="What to show">
        {ALL_KINDS.map((k) => <Toggle key={k} label={KIND_LABEL[k]} value={h.show.includes(k)} onChange={(on) => edit({ holidays: { show: on ? [...h.show, k] : h.show.filter((x) => x !== k) } })} />)}
        <Slider label="Upcoming days in the list" min={1} max={12} value={h.upcoming} onChange={(upcoming) => edit({ holidays: { upcoming } })} />
        <Choice label="Names" value={h.language} options={[['both', 'English and Bangla'], ['english', 'English'], ['bangla', 'বাংলা']]} onChange={(language) => edit({ holidays: { language } })} />
      </Section>
      <Section title="My own dates" hint="Birthdays, anniversaries or days off. They are marked on all three calendars.">
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="Name" placeholder="Name" className={`${inputClass} min-w-32 flex-1`} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
          <input aria-label="Date" type="date" className={`${inputClass} [color-scheme:dark]`} value={date} onChange={(e) => setDate(e.target.value)} />
          <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" className="accent-sky-500" checked={yearly} onChange={(e) => setYearly(e.target.checked)} />Every year</label>
          <Button kind="primary" disabled={!name.trim() || !isValidKey(date)} onClick={() => { edit({ holidays: { personal: [...h.personal, { id: uid(), name: name.trim(), date, yearly }] } }); setName(''); setDate('') }}>Add</Button>
        </div>
        {h.personal.map((p) => <div key={p.id} className="flex items-center justify-between gap-3 text-[14px]"><span>{p.name}<span className="ml-2 text-slate-400">{p.yearly ? p.date.slice(5) : p.date}</span></span><Button onClick={() => edit({ holidays: { personal: h.personal.filter((x) => x.id !== p.id) } })}>Remove</Button></div>)}
      </Section>
      <Section title="Holiday data" hint="2026 and 2027 follow the government lists. Later years are worked out from fixed and Hijri dates and marked with * until an update brings the official list.">
        <Choice label="Online source" hint="Google’s calendar only fills years that have no government list in the app." value={h.source} options={[['google', 'Google holiday calendar'], ['custom', 'My own address'], ['none', 'None']]} onChange={(source) => edit({ holidays: { source } })} />
        {h.source === 'custom' && <Field label="Address of a .json or .ics file" stack><Text label="Holiday data address" className="w-full" placeholder="https://example.com/holidays.json" value={h.url} onCommit={(url) => edit({ holidays: { url } })} /></Field>}
        {h.source !== 'none' && <>
          <Toggle label="Update once a week" value={h.autoUpdate} onChange={(autoUpdate) => edit({ holidays: { autoUpdate } })} />
          <Button disabled={online.busy} onClick={() => void online.run(api.updateHolidays)}>{online.busy ? 'Updating…' : 'Update now'}</Button>
        </>}
        {online.view}
        <Field label="Holiday file" hint={app.holidays.updatedAt ? `In use: ${app.holidays.origin}, ${ago(Date.now() - app.holidays.updatedAt)}` : 'In use: built-in list'}>
          <div className="flex gap-2"><Button onClick={() => void file.run(api.importHolidays)}>Import</Button>{app.holidays.updatedAt && <Button onClick={() => void file.run(api.resetHolidays)}>Use built-in list</Button>}</div>
        </Field>
        {file.view}
      </Section>
      <Section title={`List for ${year}`} action={<div className="flex gap-2"><Button onClick={() => setYear(year - 1)}>{year - 1}</Button><Button onClick={() => setYear(year + 1)}>{year + 1}</Button></div>} hint={official ? `Source: ${official.source}` : 'There is no official list in the app for this year yet. Dates marked with * are expected.'}>
        <ul className="text-[14px]">{list.map((o, i) => { const d = parseKey(o.date); return <li key={i} className="grid grid-cols-[64px_1fr] gap-3 border-t border-white/[.07] py-1.5"><span className="tabular-nums text-slate-400">{d.d} {new Date(2000, d.m - 1).toLocaleString('en', { month: 'short' })}{o.expected ? '*' : ''}</span><span className={o.kind === 'public' || o.kind === 'executive' ? 'text-amber-200' : ''}>{o.en}{o.bn !== o.en && <span className="ml-2 text-slate-400">{o.bn}</span>}{o.group && <span className="ml-2 text-slate-500">{o.group}</span>}</span></li> })}</ul>
      </Section>
    </>
  )
}

export function WeatherPage({ s, app, edit }: PageProps) {
  const w = s.weather
  const [q, setQ] = useState(''), [found, setFound] = useState<Place[] | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const [lat, setLat] = useState(''), [lon, setLon] = useState(''), [name, setName] = useState('')
  const [hasKey, setHasKey] = useState(false), [key, setKey] = useState('')
  const msg = useMessage()
  useEffect(() => { void api.hasWeatherKey().then(setHasKey) }, [app.settings.weather.provider, msg.busy])
  const pick = (place: Place) => { edit({ weather: { place } }); setFound(null); setQ('') }
  const search = async () => {
    const local = CITIES.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()))
    setBusy(true); setError('')
    const r = await api.searchPlaces(q.trim())
    setBusy(false)
    setFound([...local, ...r.places.filter((p) => !local.some((l) => Math.abs(l.lat - p.lat) < 0.1 && Math.abs(l.lon - p.lon) < 0.1))])
    if (r.error) setError(r.error)
  }
  const known = CITIES.some((c) => c.name === w.place.name && c.lat === w.place.lat)
  const la = Number(lat), lo = Number(lon)
  const valid = lat.trim() !== '' && lon.trim() !== '' && Math.abs(la) <= 90 && Math.abs(lo) <= 180 && !!name.trim()
  return (
    <>
      <Section title="Place" action={<Button disabled={app.weather.busy} onClick={() => void api.refreshWeather()}>{app.weather.busy ? 'Updating…' : 'Refresh now'}</Button>}>
        <p className="text-[14px] text-slate-300">{app.weather.error ?? (app.weather.data ? `${app.weather.data.place}, updated ${ago(Date.now() - app.weather.data.fetchedAt)}` : 'No weather yet.')}</p>
        <Choice label="City" value={known ? w.place.name : ''} options={[...(known ? [] : [['', `${w.place.name}${w.place.region ? `, ${w.place.region}` : ''}`] as const]), ...CITIES.map((c) => [c.name, c.name] as const)]} onChange={(n) => { const c = CITIES.find((x) => x.name === n); if (c) pick(c) }} />
        <Field label="Find another place" stack>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (q.trim().length > 1) void search() }}>
            <input aria-label="Find another place" className={`${inputClass} flex-1`} placeholder="Town or city" value={q} onChange={(e) => setQ(e.target.value)} />
            <Button disabled={busy || q.trim().length < 2} onClick={() => void search()}>{busy ? 'Searching…' : 'Search'}</Button>
          </form>
        </Field>
        {error && <p className="text-[14px] text-rose-300">{error}</p>}
        {found && !found.length && !error && <p className="text-[14px] text-slate-400">No place found with this name.</p>}
        {found?.map((p) => <button key={`${p.lat}${p.lon}`} type="button" onClick={() => pick(p)} className="block w-full rounded-lg bg-white/[.06] px-3 py-2 text-left text-[14px] hover:bg-white/15">{p.name}<span className="ml-2 text-slate-400">{p.region}</span></button>)}
        <Field label="Or enter coordinates" stack>
          <div className="flex gap-2">
            <input aria-label="Place name" placeholder="Name" className={`${inputClass} min-w-0 flex-1`} value={name} onChange={(e) => setName(e.target.value)} />
            <input aria-label="Latitude" placeholder="Latitude" className={`${inputClass} w-28`} value={lat} onChange={(e) => setLat(e.target.value)} />
            <input aria-label="Longitude" placeholder="Longitude" className={`${inputClass} w-28`} value={lon} onChange={(e) => setLon(e.target.value)} />
            <Button disabled={!valid} onClick={() => { pick({ name: name.trim(), region: '', lat: la, lon: lo }); setName(''); setLat(''); setLon('') }}>Use</Button>
          </div>
        </Field>
      </Section>
      <Section title="Layout and units">
        <Choice label="Layout" value={w.layout} options={[['full', 'Full'], ['compact', 'Compact, no forecast'], ['wide', 'Wide']]} onChange={(layout) => edit({ weather: { layout } })} />
        <Toggle label="Humidity, wind and pressure" value={w.details} onChange={(details) => edit({ weather: { details } })} />
        <Toggle label="Feels-like temperature" value={w.feelsLike} onChange={(feelsLike) => edit({ weather: { feelsLike } })} />
        <Slider label="Forecast days" min={2} max={7} value={w.days} onChange={(days) => edit({ weather: { days } })} />
        <Choice label="Temperature" value={w.temperature} options={[['C', 'Celsius'], ['F', 'Fahrenheit']]} onChange={(temperature) => edit({ weather: { temperature } })} />
        <Choice label="Wind" value={w.wind} options={[['kmh', 'km/h'], ['ms', 'm/s'], ['mph', 'mph']]} onChange={(wind) => edit({ weather: { wind } })} />
        <Choice label="Pressure" value={w.pressure} options={[['hpa', 'hPa'], ['inhg', 'inHg']]} onChange={(pressure) => edit({ weather: { pressure } })} />
        <Choice label="Refresh every" value={w.refreshMinutes} options={[[15, '15 minutes'], [30, '30 minutes'], [60, '1 hour'], [180, '3 hours'], ...([15, 30, 60, 180].includes(w.refreshMinutes) ? [] : [[w.refreshMinutes, `${w.refreshMinutes} minutes`] as const])]} onChange={(refreshMinutes) => edit({ weather: { refreshMinutes } })} />
      </Section>
      <Section title="Weather service" hint={w.provider === 'open-meteo' ? 'Open-Meteo is free without a key for personal, non-commercial use. A key is only needed for its paid plans.' : 'OpenWeatherMap needs a free account and an API key. New keys can take a few hours to work.'}>
        <Choice label="Service" value={w.provider} options={[['open-meteo', 'Open-Meteo'], ['openweathermap', 'OpenWeatherMap']]} onChange={(provider) => edit({ weather: { provider } })} />
        <Field label="API key" hint={hasKey ? 'A key is saved on this PC.' : 'No key saved.'}>
          <div className="flex gap-2">
            <input aria-label="API key" type="password" autoComplete="off" className={`${inputClass} w-44`} value={key} onChange={(e) => setKey(e.target.value)} />
            <Button disabled={!key.trim() || msg.busy} onClick={() => { void msg.run(() => api.setWeatherKey(key)); setKey('') }}>{msg.busy ? 'Checking…' : 'Save'}</Button>
            {hasKey && <Button onClick={() => void msg.run(() => api.setWeatherKey(''))}>Remove</Button>}
          </div>
        </Field>
        {msg.view}
        <Button onClick={() => void api.openLink(w.provider === 'open-meteo' ? 'https://open-meteo.com/' : 'https://openweathermap.org/api')}>Open the website</Button>
      </Section>
    </>
  )
}

const tile = (on: boolean) => `overflow-hidden rounded-lg text-left ring-2 transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 ${on ? 'ring-sky-400' : 'ring-transparent hover:ring-white/40'}`
export function BackgroundPage({ s, edit }: PageProps) {
  const b = s.background, sl = b.slideshow
  const [images, setImages] = useState<string[]>([])
  const load = () => void api.listImages().then(setImages)
  useEffect(load, [])
  const add = async () => { const n = await api.addImages(); load(); if (n.length && b.type !== 'slideshow') edit({ background: { type: 'image', image: n[0] } }) }
  const gallery = (
    <div className="grid grid-cols-3 gap-3">
      {images.map((n) => <div key={n} className="group relative"><button type="button" aria-label={`Use ${n.slice(9)}`} className={`${tile(b.type === 'image' && b.image === n)} block w-full`} onClick={() => edit({ background: { type: 'image', image: n } })}><img src={`app://image/${encodeURIComponent(n)}`} alt="" loading="lazy" className="aspect-video w-full object-cover" /></button>
        <button type="button" aria-label={`Remove ${n.slice(9)}`} className="absolute right-1.5 top-1.5 rounded bg-black/70 px-2 text-[12px] leading-6 opacity-0 focus-visible:opacity-100 group-hover:opacity-100" onClick={() => void api.removeImage(n).then(load)}>Remove</button></div>)}
    </div>
  )
  return (
    <>
      <Section title="Type">
        <Choice label="Background" value={b.type} options={[['wallpaper', 'Built-in wallpaper'], ['image', 'My image'], ['slideshow', 'Slideshow'], ['dynamic', 'Moving scene'], ['gradient', 'Gradient'], ['solid', 'Solid color']]} onChange={(type) => edit({ background: { type } })} />
        {['wallpaper', 'image', 'slideshow'].includes(b.type) && <Choice label="Fit" value={b.fit} options={[['cover', 'Fill the screen'], ['contain', 'Show the whole image']]} onChange={(fit) => edit({ background: { fit } })} />}
      </Section>
      {b.type === 'solid' && <Section title="Color"><Color label="Background color" value={b.solid} onChange={(solid) => edit({ background: { solid } })} /></Section>}
      {b.type === 'gradient' && <Section title="Gradient">
        <Color label="Start" value={b.gradient.from} onChange={(from) => edit({ background: { gradient: { from } } })} />
        <Color label="Middle" value={b.gradient.via} onChange={(via) => edit({ background: { gradient: { via } } })} />
        <Color label="End" value={b.gradient.to} onChange={(to) => edit({ background: { gradient: { to } } })} />
        <Slider label="Angle" min={0} max={360} step={5} value={b.gradient.angle} format={(v) => `${v}°`} onChange={(angle) => edit({ background: { gradient: { angle } } })} />
      </Section>}
      {b.type === 'dynamic' && <Section title="Moving scene"><Choice label="Scene" value={b.dynamic} options={[['stars', 'Night stars'], ['aurora', 'Aurora'], ['rain', 'Monsoon rain'], ['fireflies', 'Fireflies'], ['daylight', 'Sky that follows the time of day']]} onChange={(dynamic) => edit({ background: { dynamic } })} /></Section>}
      {b.type === 'slideshow' && <Section title="Slideshow">
        <Choice label="Pictures from" value={sl.source} options={[['wallpapers', 'Built-in wallpapers'], ['images', 'My images'], ['folder', 'A folder on this PC']]} onChange={(source) => edit({ background: { slideshow: { source } } })} />
        {sl.source === 'folder' && <Field label="Folder" hint={sl.folder || 'No folder chosen'}><Button onClick={() => void api.chooseFolder().then((folder) => { if (folder) edit({ background: { slideshow: { folder } } }) })}>Choose folder</Button></Field>}
        <Choice label="Change every" value={sl.minutes} options={([[0.5, '30 seconds'], [1, '1 minute'], [5, '5 minutes'], [10, '10 minutes'], [30, '30 minutes'], [60, '1 hour'], [360, '6 hours'], [1440, 'Day']] as [number, string][])} onChange={(minutes) => edit({ background: { slideshow: { minutes } } })} />
        <Toggle label="Random order" value={sl.shuffle} onChange={(shuffle) => edit({ background: { slideshow: { shuffle } } })} />
      </Section>}
      {b.type === 'wallpaper' && <Section title="Built-in wallpapers"><div className="grid grid-cols-3 gap-3">{WALLPAPERS.map((w) => <button key={w.id} type="button" className={tile(b.wallpaper === w.id)} onClick={() => edit({ background: { wallpaper: w.id } })}><img src={`app://wallpaper/thumbs/${w.id}.jpg`} alt="" className="aspect-video w-full object-cover" /><span className="block bg-white/[.06] px-2 py-1 text-[13px]">{w.label}</span></button>)}</div></Section>}
      {(b.type === 'image' || (b.type === 'slideshow' && sl.source === 'images')) && <Section title="My images" hint="Images are copied into the app, so they keep working if you move the originals." action={<Button kind="primary" onClick={() => void add()}>Add images</Button>}>{images.length ? gallery : <p className="text-[14px] text-slate-400">No images yet.</p>}</Section>}
    </>
  )
}

export function EffectsPage({ s, edit }: PageProps) {
  const e = s.effects
  const px = (v: number) => `${v}px`
  return (
    <>
      <Section title="Background">
        <Slider label="Blur" min={0} max={40} value={e.blur} format={px} onChange={(blur) => edit({ effects: { blur } })} />
        <Slider label="Brightness" min={0.2} max={1.5} step={0.05} value={e.brightness} format={pct} onChange={(brightness) => edit({ effects: { brightness } })} />
        <Slider label="Color strength" min={0} max={2} step={0.05} value={e.saturation} format={pct} onChange={(saturation) => edit({ effects: { saturation } })} />
        <Slider label="Dimming" min={0} max={0.95} step={0.05} value={e.dim} format={pct} onChange={(dim) => edit({ effects: { dim } })} />
        <Slider label="Overlay" min={0} max={1} step={0.05} value={e.overlay} format={pct} onChange={(overlay) => edit({ effects: { overlay } })} />
        <Color label="Overlay color" value={e.overlayColor} onChange={(overlayColor) => edit({ effects: { overlayColor } })} />
      </Section>
      <Section title="Glass">
        <Slider label="Panel transparency" min={0} max={1} step={0.05} value={Math.round((1 - s.panels.opacity) * 100) / 100} format={pct} onChange={(v) => edit({ panels: { opacity: Math.round((1 - v) * 100) / 100 } })} />
        <Slider label="Blur behind panels" min={0} max={40} value={s.panels.blur} format={px} onChange={(blur) => edit({ panels: { blur } })} />
      </Section>
      <Section title="Dark mode" hint="Darkens the picture and softens the text, for a bedroom or a dark room.">
        <Choice label="Dark mode" value={e.darkMode} options={[['off', 'Off'], ['on', 'On'], ['schedule', 'At set times']]} onChange={(darkMode) => edit({ effects: { darkMode } })} />
        {e.darkMode === 'schedule' && <Field label="From and until"><div className="flex items-center gap-2">
          <input type="time" aria-label="Dark mode from" className={`${inputClass} [color-scheme:dark]`} value={e.darkFrom} onChange={(x) => x.target.value && edit({ effects: { darkFrom: x.target.value } })} />
          <input type="time" aria-label="Dark mode until" className={`${inputClass} [color-scheme:dark]`} value={e.darkTo} onChange={(x) => x.target.value && edit({ effects: { darkTo: x.target.value } })} />
        </div></Field>}
      </Section>
    </>
  )
}

export function LearningPage({ s, edit }: PageProps) {
  const l = s.learning
  const [cat, setCat] = useState<Category>('vocabulary'), [en, setEn] = useState(''), [bn, setBn] = useState(''), [note, setNote] = useState('')
  const msg = useMessage()
  const cats = CATEGORIES.map((c) => [c.id, c.label] as const)
  return (
    <>
      <Section title="Content">
        <Toggle label="Show this section" value={s.layout.boxes.learning.visible} onChange={(visible) => edit({ layout: { boxes: { learning: { visible } } } })} />
        <Choice label="Show" value={l.mode} options={[['single', 'One category'], ['rotate', 'Several categories in turn']]} onChange={(mode) => edit({ learning: { mode } })} />
        {l.mode === 'single' ? <Choice label="Category" value={l.category} options={cats} onChange={(category) => edit({ learning: { category } })} />
          : <Field label="Categories" stack><div className="grid grid-cols-2 gap-2">{cats.map(([id, name]) => <label key={id} className="flex items-center gap-2 text-[14px]"><input type="checkbox" className="accent-sky-500" checked={l.rotate.includes(id)} disabled={l.rotate.length === 1 && l.rotate[0] === id} onChange={(e) => edit({ learning: { rotate: e.target.checked ? [...l.rotate, id] : l.rotate.filter((x) => x !== id) } })} />{name}</label>)}</div></Field>}
        <Choice label="Order" value={l.order} options={[['shuffle', 'Shuffled'], ['sequence', 'In order'], ['daily', 'One item per day']]} onChange={(order) => edit({ learning: { order } })} />
        {l.order !== 'daily' && <Choice label="Change every" value={l.seconds} options={[[15, '15 seconds'], [30, '30 seconds'], [60, '1 minute'], [300, '5 minutes'], [900, '15 minutes'], [3600, '1 hour'], ...([15, 30, 60, 300, 900, 3600].includes(l.seconds) ? [] : [[l.seconds, `${l.seconds} seconds`] as const])]} onChange={(seconds) => edit({ learning: { seconds } })} />}
        <Choice label="Language" value={l.language} options={[['both', 'English and Bangla'], ['english', 'English only'], ['bangla', 'Bangla only']]} onChange={(language) => edit({ learning: { language } })} />
        <Toggle label="Example sentences and authors" value={l.notes} onChange={(notes) => edit({ learning: { notes } })} />
      </Section>
      <Section title="Look">
        <Slider label="Text size" min={0.6} max={1.8} step={0.05} value={l.textScale} format={pct} onChange={(textScale) => edit({ learning: { textScale } })} />
        <Color label="English text" value={l.color} onChange={(color) => edit({ learning: { color } })} />
        <Color label="Bangla text" value={l.color2} onChange={(color2) => edit({ learning: { color2 } })} />
      </Section>
      <Section title="My own content" hint="Your items join the category you choose. Import a file exported from here, or a CSV file with the columns category, english, bangla, note."
        action={<div className="flex gap-2"><Button onClick={() => void msg.run(api.importLearning)}>Import</Button><Button disabled={!l.items.length} onClick={() => void msg.run(api.exportLearning)}>Export</Button></div>}>
        {msg.view}
        <Choice label="Category" value={cat} options={cats} onChange={setCat} />
        <input aria-label="English" placeholder="English word, phrase or quote" className={`${inputClass} w-full`} value={en} maxLength={600} onChange={(e) => setEn(e.target.value)} />
        <input aria-label="Bangla" placeholder="বাংলা অর্থ" className={`${inputClass} w-full`} value={bn} maxLength={600} onChange={(e) => setBn(e.target.value)} />
        <div className="flex gap-2">
          <input aria-label="Example or author" placeholder="Example or author (optional)" className={`${inputClass} flex-1`} value={note} maxLength={600} onChange={(e) => setNote(e.target.value)} />
          <Button kind="primary" disabled={!en.trim() && !bn.trim()} onClick={() => { edit({ learning: { items: [...l.items, { id: uid(), category: cat, en: en.trim(), bn: bn.trim(), note: note.trim() || undefined }] } }); setEn(''); setBn(''); setNote('') }}>Add</Button>
        </div>
        {l.items.slice(-200).reverse().map((x) => <div key={x.id} className="flex items-center justify-between gap-3 border-t border-white/[.07] pt-2 text-[14px]"><span className="min-w-0">{x.en}<span className="ml-2 text-slate-300">{x.bn}</span><span className="ml-2 text-slate-500">{CATEGORIES.find((c) => c.id === x.category)?.label}</span></span><Button onClick={() => edit({ learning: { items: l.items.filter((y) => y.id !== x.id) } })}>Remove</Button></div>)}
        {l.items.length > 200 && <p className="text-[13px] text-slate-400">The newest 200 of {l.items.length} items are listed.</p>}
      </Section>
    </>
  )
}

export function LayoutPage({ s, edit }: PageProps) {
  const p = s.panels
  return (
    <>
      <Section title="Panels">
        {WIDGETS.map(({ id, label }) => <Toggle key={id} label={label} value={s.layout.boxes[id].visible} onChange={(visible) => edit({ layout: { boxes: { [id]: { visible } } } })} />)}
      </Section>
      <Section title="Arrangement" hint="Start from one of these, then move and resize panels in the preview.">
        <div className="flex flex-wrap gap-2">{LAYOUTS.map((l) => <Button key={l.id} onClick={() => edit({ layout: { boxes: l.boxes } })}>{l.label}</Button>)}</div>
        <Toggle label="Portrait layout on upright screens" value={s.layout.portraitAuto} onChange={(portraitAuto) => edit({ layout: { portraitAuto } })} />
      </Section>
      <Section title="Text">
        <FontChoice fonts={[{ label: 'Font', value: p.font, onChange: (font) => edit({ panels: { font } }) }]} />
        <Slider label="Text size" min={0.7} max={1.4} step={0.05} value={p.textScale} format={pct} onChange={(textScale) => edit({ panels: { textScale } })} />
        <Color label="Text" value={p.textColor} onChange={(textColor) => edit({ panels: { textColor } })} />
        <Color label="Secondary text" value={p.mutedColor} onChange={(mutedColor) => edit({ panels: { mutedColor } })} />
      </Section>
      <Section title="Panel style">
        <Color label="Panel color" value={p.color} onChange={(color) => edit({ panels: { color } })} />
        <Toggle label="Tint each panel with its own color" value={p.tinted} onChange={(tinted) => edit({ panels: { tinted } })} />
        <Slider label="Transparency" min={0} max={1} step={0.05} value={Math.round((1 - p.opacity) * 100) / 100} format={pct} onChange={(v) => edit({ panels: { opacity: Math.round((1 - v) * 100) / 100 } })} />
        <Slider label="Opacity of panels with their text" min={0.1} max={1} step={0.05} value={p.widgetOpacity} format={pct} onChange={(widgetOpacity) => edit({ panels: { widgetOpacity } })} />
        <Slider label="Padding inside" min={0.4} max={2} step={0.1} value={p.padding} format={pct} onChange={(padding) => edit({ panels: { padding } })} />
        <Slider label="Extra space between" min={0} max={3} step={0.1} value={p.margin} format={(v) => `${Math.round(v * 8)}px`} onChange={(margin) => edit({ panels: { margin } })} />
        <Slider label="Rounded corners" min={0} max={48} value={p.radius} format={(v) => `${v}px`} onChange={(radius) => edit({ panels: { radius } })} />
        <Color label="Border" value={p.borderColor} onChange={(borderColor) => edit({ panels: { borderColor } })} />
        <Slider label="Border width" min={0} max={6} step={0.5} value={p.borderWidth} format={(v) => `${v}px`} onChange={(borderWidth) => edit({ panels: { borderWidth } })} />
        <Slider label="Border strength" min={0} max={1} step={0.05} value={p.borderOpacity} format={pct} onChange={(borderOpacity) => edit({ panels: { borderOpacity } })} />
        <Slider label="Glow" min={0} max={1} step={0.05} value={p.glow} format={pct} onChange={(glow) => edit({ panels: { glow } })} />
        <Slider label="Shadow" min={0} max={1} step={0.05} value={p.shadow} format={pct} onChange={(shadow) => edit({ panels: { shadow } })} />
      </Section>
    </>
  )
}

function Shortcut({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [rec, setRec] = useState(false)
  useEffect(() => {
    if (!rec) return
    const f = (e: KeyboardEvent) => {
      e.preventDefault(); e.stopPropagation()
      if (e.key === 'Escape') { setRec(false); return }
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return
      const k = /^Key([A-Z])$/.exec(e.code)?.[1] ?? /^Digit(\d)$/.exec(e.code)?.[1] ?? (/^F\d{1,2}$/.test(e.key) ? e.key : ({ Space: 'Space', Home: 'Home', End: 'End', Insert: 'Insert', PageUp: 'PageUp', PageDown: 'PageDown' } as Record<string, string>)[e.code])
      const mods = [e.ctrlKey && 'Control', e.altKey && 'Alt', e.shiftKey && 'Shift'].filter(Boolean)
      if (!k || (!mods.length && !/^F\d/.test(k))) return
      onChange([...mods, k].join('+')); setRec(false)
    }
    window.addEventListener('keydown', f, true)
    return () => window.removeEventListener('keydown', f, true)
  }, [rec, onChange])
  return <div className="flex gap-2"><Button onClick={() => setRec(!rec)}>{rec ? 'Press the keys…' : value ? value.replace('Control', 'Ctrl').replaceAll('+', ' + ') : 'Set shortcut'}</Button>{value && <Button onClick={() => onChange('')}>Clear</Button>}</div>
}
export function WindowsPage({ s, app, edit }: PageProps) {
  const w = s.windows
  const [list, setList] = useState<DisplayInfo[]>([]), [saver, setSaver] = useState<SaverStatus | null>(null), [keyOk, setKeyOk] = useState(true)
  const msg = useMessage()
  useEffect(() => { void api.displays().then(setList) }, [])
  useEffect(() => { void api.saver().then(setSaver) }, [app.settings.windows.engine, msg.busy])
  useEffect(() => { const t = setTimeout(() => void api.shortcutOk().then(setKeyOk), 400); return () => clearTimeout(t) }, [app.settings.windows.shortcut])
  const portable = saver && !saver.supported
  return (
    <>
      <Section title="When the PC is idle">
        <Choice label="Show the display with" value={w.engine === 'windows' ? 'windows' : w.engine} options={[['app', 'This app, from the tray'], ...(portable ? [] : [['windows', 'The Windows screensaver'] as const]), ['off', 'Nothing']]}
          onChange={(engine) => { if (engine === 'windows') void msg.run(() => api.setSaver(true)); else if (w.engine === 'windows') void msg.run(async () => { const r = await api.setSaver(false); edit({ windows: { engine } }); return r }); else edit({ windows: { engine } }) }} />
        {portable && <p className="text-[13px] text-slate-400">{saver.reason}</p>}
        {msg.view}
        <Toggle label="Stay closed while an app window is open" hint={`The display opens by itself only when its monitor shows just the desktop, also after locking or sleep. Minimized windows do not count. The shortcut and the tray icon always open it.${w.engine === 'windows' ? ' Windows starts its screensaver without looking at this.' : ''}`} value={w.emptyOnly} onChange={(emptyOnly) => edit({ windows: { emptyOnly } })} />
        {w.engine !== 'off' && <Slider label="Idle time" min={1} max={60} value={w.idleMinutes} format={(v) => `${v} min`} onChange={(idleMinutes) => edit({ windows: { idleMinutes } })} />}
        {w.engine === 'app' && <>
          <Toggle label="Wait while a video, game or presentation is on" value={w.respectBusy} onChange={(respectBusy) => edit({ windows: { respectBusy } })} />
          <Toggle label="Also on battery power" value={w.onBattery} onChange={(onBattery) => edit({ windows: { onBattery } })} />
          <Choice label="Close the display with" value={w.exitOn} options={[['any', 'Mouse, click or key'], ['click', 'Click or key'], ['key', 'Any key only']]} onChange={(exitOn) => edit({ windows: { exitOn } })} />
        </>}
        {w.engine === 'windows' && <Toggle label="Ask for the password afterwards" hint="Windows shows its sign-in screen when the screensaver closes." value={w.screensaverSecure} onChange={(screensaverSecure) => edit({ windows: { screensaverSecure } })} />}
        <Toggle label="Keep the screen on while the display is showing" hint={`Without this, Windows turns the screen off after its usual time.${portable ? '' : ' It also applies while this display is the Windows screensaver.'} It never holds back ${portable ? 'a' : 'another'} password-protected screensaver.`} value={w.keepAwake} onChange={(keepAwake) => edit({ windows: { keepAwake } })} />
      </Section>
      <Section title="Lock and sleep" hint={`Windows does not let any app draw over its lock screen, or while the PC sleeps.${portable ? '' : ' It does show a screensaver on a locked PC, so the button below uses that.'}`}>
        {!portable && <Field label="Lock the PC and show the display" hint="Also in the tray menu. It turns on the Windows screensaver above, with a password. In the first few seconds Windows still lets you back in without one."><Button disabled={msg.busy} onClick={() => void msg.run(api.lockNow)}>Lock now</Button></Field>}
        <Toggle label="Show after unlocking" value={w.onUnlock} onChange={(onUnlock) => edit({ windows: { onUnlock } })} />
        <Toggle label="Open when the PC is locked" hint="After Windows + L it waits behind the lock screen, so it is there as soon as you unlock." value={w.onLock} onChange={(onLock) => edit({ windows: { onLock } })} />
        <Choice label="After sleep" value={w.onWake} options={[['restore', 'Show it again if it was open'], ['always', 'Always show it'], ['off', 'Do nothing']]} onChange={(onWake) => edit({ windows: { onWake } })} />
      </Section>
      <Section title="Starting">
        {STORE ? <Field label="Start with Windows" hint="Turn on Ambient Display in the list of startup apps."><Button onClick={() => void api.openStartup()}>Open Windows settings</Button></Field>
          : <Toggle label="Start with Windows" value={w.autostart} onChange={(autostart) => edit({ windows: { autostart } })} />}
        {(STORE || w.autostart) && <Toggle label="Start quietly in the tray" value={w.startHidden} onChange={(startHidden) => edit({ windows: { startHidden } })} />}
        <Field label="Shortcut to open and close" hint={keyOk ? 'Works in every program. F11 always switches full screen inside the display.' : <span className="text-rose-300">Another program already uses these keys. Choose others.</span>}><Shortcut value={w.shortcut} onChange={(shortcut) => edit({ windows: { shortcut } })} /></Field>
      </Section>
      <Section title="Monitors">
        <Choice label="Show on" value={w.monitor === 'primary' || w.monitor === 'cursor' || list.some((d) => d.id === w.monitor) ? w.monitor : 'missing'} options={[...(w.monitor !== 'primary' && w.monitor !== 'cursor' && !list.some((d) => d.id === w.monitor) ? [['missing', `${w.monitor.split('|')[0]} (not connected)`] as const] : []), ['primary', 'Main monitor'], ['cursor', 'The monitor with the mouse'], ...list.map((d) => [d.id, `${d.label}, ${d.width} × ${d.height}`] as const)]} onChange={(monitor) => { if (monitor !== 'missing') edit({ windows: { monitor } }) }} />
        <Choice label="Other monitors" value={w.allMonitors} options={[['one', 'Leave as they are'], ['all', 'Show the display there too'], ['black', 'Make them black']]} onChange={(allMonitors) => edit({ windows: { allMonitors } })} />
      </Section>
    </>
  )
}

export function ThemesPage({ s, edit }: PageProps) {
  const [name, setName] = useState('')
  const card = (id: string, label: string, look: (typeof THEMES)[number]['look']) => {
    const b = look.background
    const bg = b.type === 'wallpaper' ? `url(app://wallpaper/thumbs/${b.wallpaper}.jpg) center/cover` : b.type === 'image' && b.image ? `url("app://image/${encodeURIComponent(b.image)}") center/cover` : b.type === 'gradient' ? `linear-gradient(${b.gradient.angle}deg, ${b.gradient.from}, ${b.gradient.via}, ${b.gradient.to})` : b.type === 'dynamic' ? (b.dynamic === 'daylight' ? daylight(new Date()) : SKIES[b.dynamic]) : b.solid
    return (
      <button key={id} type="button" aria-pressed={s.themes.active === id} className={`${tile(s.themes.active === id)} w-full`} onClick={() => edit(applyLook(s, id, look), true)}>
        <div className="relative aspect-video" style={{ background: bg }}>
          <b className="absolute inset-x-0 top-[12%] text-center text-[26px] leading-none" style={{ fontFamily: fontStack(look.clock.font), fontWeight: look.clock.weight, color: look.clock.color }}>9:24</b>
          <div className="absolute inset-x-[8%] bottom-[12%] flex h-[38%] gap-[4%]">{[look.panels.accent, look.panels.accentBangla, look.panels.accentHijri].map((c, i) => <i key={i} className="flex-1 overflow-hidden" style={{ background: `${look.panels.color}${Math.round(look.panels.opacity * 255).toString(16).padStart(2, '0')}`, borderRadius: look.panels.radius / 4, border: `1px solid ${look.panels.borderColor}66` }}><i className="m-1 block h-1.5 rounded-sm" style={{ background: c }} /></i>)}</div>
        </div>
        <span className="block bg-white/[.06] px-3 py-1.5 text-[14px]">{label}</span>
      </button>
    )
  }
  return (
    <>
      <Section title="Built-in themes" hint="Choose one to preview it, then select Apply. Your layout and content stay as they are."><div className="grid grid-cols-2 gap-4">{THEMES.map((t) => card(t.id, t.name, t.look))}</div></Section>
      <Section title="Custom themes" hint="Change colors, background and panels on the other pages, then save the result here.">
        <div className="flex gap-2">
          <input aria-label="Theme name" className={`${inputClass} flex-1`} placeholder="Theme name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
          <Button kind="primary" disabled={!name.trim()} onClick={() => { const id = uid(); edit({ themes: { active: id, saved: [...s.themes.saved, { id, name: name.trim(), look: lookOf(s) }] } }); setName('') }}>Save current look</Button>
        </div>
        <div className="grid grid-cols-2 gap-4">{s.themes.saved.map((t) => <div key={t.id} className="space-y-2">{card(t.id, t.name, t.look)}<Button onClick={() => edit({ themes: { active: s.themes.active === t.id ? 'custom' : s.themes.active, saved: s.themes.saved.filter((x) => x.id !== t.id) } })}>Delete</Button></div>)}</div>
      </Section>
    </>
  )
}

export function AboutPage(_: PageProps) {
  const [i, set] = useState<AppInfo | null>(null)
  useEffect(() => { void api.info().then(set) }, [])
  return (
    <>
      <Section title="Ambient Display">
        <p className="max-w-[60ch] text-[15px] text-slate-300">A clock, three calendars, Bangladesh holidays, weather and daily English for an idle Windows PC.</p>
        {i && <p className="text-[14px] text-slate-400">Version {i.version}{i.portable ? ', portable' : ''}</p>}
        <Field label="App data" hint={i?.dataFolder}><Button onClick={() => void api.openData()}>Open folder</Button></Field>
      </Section>
      <Section title="Sources">
        <ul className="space-y-2 text-[14px] text-slate-300">
          <li>Weather: Open-Meteo.com, licensed under CC BY 4.0, or OpenWeatherMap.</li>
          <li>Holidays: lists of the Ministry of Public Administration for 2026 and 2027. Observance days: Cabinet Division circular of 11 October 2026.</li>
          <li>Bangla calendar: Bangla Academy revision in use since October 2019.</li>
          <li>Hijri months: announcements of the National Moon Sighting Committee, and the Umm al-Qura calendar.</li>
          <li>Fonts: Hind Siliguri, Noto, Inter, Figtree, Outfit, Montserrat, Rajdhani, Orbitron and Playfair Display, under the SIL Open Font License.</li>
        </ul>
        <div className="flex gap-2"><Button onClick={() => void api.openLink('https://open-meteo.com/')}>Open-Meteo</Button><Button onClick={() => void api.openLink('https://openweathermap.org/')}>OpenWeatherMap</Button></div>
      </Section>
      <Section title="Privacy"><p className="max-w-[60ch] text-[14px] text-slate-300">Settings stay on this PC. The app only contacts the weather service{STORE ? ' and the holiday source' : ', the holiday source and the update address'} you choose.</p><Button onClick={() => void api.openLink(PRIVACY_URL)}>Privacy policy</Button></Section>
    </>
  )
}

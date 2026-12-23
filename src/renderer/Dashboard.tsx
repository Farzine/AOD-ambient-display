import { CSSProperties, Fragment, ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import type { AppState } from '../shared/api'
import {
  BANGLA_MONTHS, CalendarKind, GREGORIAN_MONTHS, HIJRI_MONTHS_AR, HIJRI_MONTHS_BN, HIJRI_MONTHS_EN, HijriConfig, MonthGrid, WEEKDAYS_AR_SHORT, WEEKDAYS_BN, WEEKDAYS_BN_SHORT, WEEKDAYS_EN,
  digits, monthOf, shiftMonth, toBangla, toHijri,
} from '../shared/calendars'
import { CATEGORIES, Category, itemsFor, pickIndex } from '../shared/content'
import { DAY, addDays, diffDays, localKey, parseKey, toUtc, weekday } from '../shared/dates'
import { Occasion, isDayOff, occasionsInYear } from '../shared/holidays'
import { Box, PORTRAIT, Settings, WidgetId } from '../shared/settings'
import { showPressure, showTemp, showWind } from '../shared/weather'
import { Backdrop } from './Background'
import { useFit, useNow } from './hooks'
import { CalendarIcon, DropIcon, FlagIcon, GaugeIcon, LeafIcon, LeftIcon, MosqueIcon, PinIcon, RightIcon, WeatherIcon, WindIcon } from './icons'

const plain = (f: string) => f.replace(/["\\]/g, '')
/** The bundled variable fonts carry "Variable" in their family name. */
export const fontStack = (f: string) => `"${plain(f)} Variable", "${plain(f)}", "Hind Siliguri", "Noto Naskh Arabic", "Nirmala UI", "Segoe UI", sans-serif`
const alpha = (hex: string, a: number) => `${hex}${Math.round(Math.min(1, Math.max(0, a)) * 255).toString(16).padStart(2, '0')}`

export function isDark(s: Settings, now: Date): boolean {
  const { darkMode, darkFrom, darkTo } = s.effects
  if (darkMode !== 'schedule') return darkMode === 'on'
  const t = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  return darkFrom <= darkTo ? t >= darkFrom && t < darkTo : t >= darkFrom || t < darkTo
}

interface Ctx { s: Settings; app: AppState; now: Date; today: string; hijri: HijriConfig; occasions: Map<string, Occasion[]>; interactive: boolean; unit: number; grow: (id: WidgetId, w: number, h: number) => number }

export function Dashboard({ app, settings: s, width, height, interactive }: { app: AppState; settings: Settings; width: number; height: number; interactive: boolean }) {
  const now = useNow(s.clock.seconds || s.clock.blink)
  const today = localKey(now)
  const unit = Math.min(width / 1600, height / 900)
  const hijri = useMemo<HijriConfig>(() => ({ offset: s.calendar.hijriOffset, starts: app.holidays.data.hijriMonthStarts }), [s.calendar.hijriOffset, app.holidays.data])
  const occasions = useOccasions(s, app, hijri)
  const dark = isDark(s, now)
  const p = s.panels
  const portrait = height > width && s.layout.portraitAuto
  const vars = {
    '--u': `${unit}px`, '--text': p.textColor, '--muted': p.mutedColor, '--accent': p.accent, '--accent-bn': p.accentBangla, '--accent-hj': p.accentHijri, '--holiday': p.holidayColor,
    '--we1': s.calendar.weekendColor, '--we2': s.calendar.weekendColor2, '--radius': `calc(${p.radius} * var(--u))`, '--pad': p.padding, '--panel-font': fontStack(p.font),
  } as CSSProperties
  const boxes = s.layout.boxes
  const place = portrait ? PORTRAIT : boxes
  // How much larger than its design size (in units) a panel is, so that text can grow with it.
  const grow: Ctx['grow'] = (id, w, h) => Math.min(2.6, Math.max(1, Math.min(((place[id].w / 100) * width) / (w * unit), ((place[id].h / 100) * height) / (h * unit))))
  const ctx: Ctx = { s, app, now, today, hijri, occasions, interactive, unit, grow }
  const wx = place.weather
  const wxLayout = s.weather.layout === 'full' && (wx.w * width) / (wx.h * height) > 1.7 ? 'wide' : s.weather.layout
  const widget = (id: WidgetId, design: [number, number] | null, tint: string | null, child: ReactNode) => {
    const b: Box = place[id]
    if (!boxes[id].visible) return null
    const w = (b.w / 100) * width, h = (b.h / 100) * height
    const em = design ? Math.min(w / design[0], h / design[1]) * 16 * p.textScale : 16 * unit
    return (
      <Fragment key={id}>
        <section className={`widget widget-${id}`} data-widget={id}
          style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%`, padding: `calc(${p.margin * 8} * var(--u))`, fontSize: em, opacity: p.widgetOpacity }}>
          {tint === null ? child : <Panel s={s} tint={tint}>{child}</Panel>}
        </section>
      </Fragment>
    )
  }
  return (
    <div className={`dashboard ${s.general.animations ? 'animated' : ''}`} style={{ ...vars, width, height, fontFamily: 'var(--panel-font)' }}>
      <Backdrop settings={s} now={now} dark={dark} animate={s.general.animations} small={width < 900 && !interactive} />
      <div className="absolute inset-0" style={{ filter: dark ? 'brightness(.72)' : undefined }}>
        {widget('clock', null, null, <Clock {...ctx} box={place.clock} w={width} h={height} />)}
        {widget('date', null, null, <DateBar {...ctx} />)}
        {widget('gregorian', [403, 376], p.accent, <MonthPanel {...ctx} kind="gregorian" />)}
        {widget('bangla', [396, 376], p.accentBangla, <MonthPanel {...ctx} kind="bangla" />)}
        {widget('hijri', [402, 376], p.accentHijri, <MonthPanel {...ctx} kind="hijri" />)}
        {widget('weather', wxLayout === 'wide' ? [560, 230] : wxLayout === 'compact' ? [327, 230] : [327, 376], p.accent, <WeatherPanel {...ctx} layout={wxLayout} />)}
        {widget('holidays', null, p.accent, <HolidayPanel {...ctx} />)}
        {widget('learning', null, p.accent, <LearningPanel {...ctx} />)}
      </div>
    </div>
  )
}

function Panel({ s, tint, children }: { s: Settings; tint: string; children: ReactNode }) {
  const p = s.panels
  const border = p.tinted ? `color-mix(in oklab, ${p.borderColor} 62%, ${tint})` : p.borderColor
  const line = `color-mix(in srgb, ${border} ${p.borderOpacity * 100}%, transparent)`
  const glow = p.glow ? `0 0 calc(${18 * p.glow} * var(--u)) color-mix(in srgb, ${border} ${p.glow * 55}%, transparent), inset 0 0 calc(${26 * p.glow} * var(--u)) color-mix(in srgb, ${tint} ${p.glow * 45}%, transparent)` : ''
  const shadow = p.shadow ? `0 calc(10 * var(--u)) calc(34 * var(--u)) rgb(0 0 0 / ${p.shadow * 0.7})` : ''
  return (
    <div className="panel" style={{
      background: p.tinted ? `linear-gradient(170deg, color-mix(in srgb, ${alpha(p.color, p.opacity)} 88%, ${alpha(tint, p.opacity * 0.9)}), ${alpha(p.color, p.opacity)} 55%)` : alpha(p.color, p.opacity),
      border: p.borderWidth ? `calc(${p.borderWidth} * var(--u)) solid ${line}` : 'none', borderRadius: 'var(--radius)', boxShadow: [glow, shadow].filter(Boolean).join(', ') || undefined,
      backdropFilter: p.blur && p.opacity < 1 ? `blur(calc(${p.blur} * var(--u)))` : undefined,
    }}>{children}</div>
  )
}

function useOccasions(s: Settings, app: AppState, hijri: HijriConfig) {
  const { show, personal } = s.holidays
  const data = app.holidays.data
  return useMemo(() => {
    const cache = new Map<number, Map<string, Occasion[]>>()
    const load = (y: number) => {
      const map = new Map<string, Occasion[]>()
      for (const o of occasionsInYear(y, data, hijri, personal)) {
        const day = map.get(o.date) ?? []
        if (show.includes(o.kind) && !day.some((x) => x.en === o.en)) map.set(o.date, [...day, o])
      }
      cache.set(y, map)
      return map
    }
    // Loads a year the first time a day in it is asked for.
    return { get: (k: string) => { const y = parseKey(k).y; return (cache.get(y) ?? load(y)).get(k) } } as unknown as Map<string, Occasion[]>
  }, [show, personal, data, hijri])
}

/* ---------- Clock ---------- */
function Clock({ s, now, box, w, h }: Ctx & { box: Box; w: number; h: number }) {
  const c = s.clock
  const h24 = now.getHours()
  const hour = c.format === '24' ? h24 : h24 % 12 || 12
  const pad = (n: number) => String(n).padStart(2, '0')
  const time = `${c.leadingZero || c.format === '24' ? pad(hour) : hour}:${pad(now.getMinutes())}${c.seconds ? `:${pad(now.getSeconds())}` : ''}`
  const text = digits(time, c.numerals)
  const font = fontStack(c.font)
  // The size depends on the widest possible digits, so the clock does not jump as time passes.
  const ref = useRef<HTMLDivElement>(null)
  const boxW = (box.w / 100) * w, boxH = (box.h / 100) * h
  const [size, setSize] = useState(boxH)
  useEffect(() => {
    let live = true
    const fit = () => {
      const el = ref.current
      if (!live || !el) return
      const natural = el.firstElementChild as HTMLElement
      const px = parseFloat(getComputedStyle(el).fontSize)
      setSize(Math.min((boxW / (natural.offsetWidth / px)) * 0.98, boxH * 1.12) * c.scale)
    }
    fit()
    void document.fonts.load(`${c.weight} 100px "${plain(c.font)} Variable", "${plain(c.font)}"`).then(fit, fit)
    return () => { live = false }
  }, [boxW, boxH, c.font, c.weight, c.scale, c.format, c.seconds, c.ampm, c.numerals, text.length])
  const paint: CSSProperties = c.style === 'gradient' ? { backgroundImage: `linear-gradient(${c.color} 35%, ${c.color2} 85%)`, WebkitBackgroundClip: 'text', color: 'transparent' }
    : c.style === 'outline' ? { color: 'transparent', WebkitTextStroke: `0.018em ${c.color}` } : { color: c.color }
  const wrap: CSSProperties = c.style === 'glow' ? { filter: `drop-shadow(0 0 0.05em ${c.color2}) drop-shadow(0 0 0.16em ${c.color2})` } : { filter: 'drop-shadow(0 .03em .06em rgb(0 0 0 / .45))' }
  return (
    <div ref={ref} className="clock" style={{ fontFamily: font, fontWeight: c.weight, fontSize: size, ...wrap }} role="timer" aria-label={time}>
      <span className="clock-row">
        {[...text].map((ch, i) => ch === ':'
          ? <span key={`c${i}`} className="clock-colon" style={{ ...paint, opacity: c.blink && now.getSeconds() % 2 ? 0.25 : undefined }}>:</span>
          : <span key={text.length - i} className="clock-digit"><span key={ch} className={`clock-glyph ${s.general.animations && c.transition !== 'none' ? `tick-${c.transition}` : ''}`} style={paint}>{ch}</span></span>)}
        {c.format === '12' && c.ampm && <span className="clock-ampm" style={{ color: c.style === 'gradient' ? c.color2 : c.color }}>{h24 < 12 ? 'AM' : 'PM'}</span>}
      </span>
    </div>
  )
}

/* ---------- Date bar ---------- */
const hijriMonthName = (m: number, s: Settings) => (s.calendar.hijriMonth === 'arabic' ? HIJRI_MONTHS_AR : s.calendar.hijriMonth === 'bangla' ? HIJRI_MONTHS_BN : HIJRI_MONTHS_EN)[m - 1]
export function dateTexts(s: Settings, today: string, hijri: HijriConfig) {
  const g = parseKey(today), wd = weekday(today), b = toBangla(today), hj = toHijri(today, hijri)
  const month = GREGORIAN_MONTHS[g.m - 1]
  const english = s.date.format === 'dmy' ? `${g.d} ${month} ${g.y}` : `${s.date.format === 'long' ? month : month.slice(0, 3)} ${g.d}, ${g.y}`
  return {
    english: [s.date.weekday ? WEEKDAYS_EN[wd] : '', s.date.english ? english : ''].filter(Boolean).join(', '),
    bangla: `${s.date.weekday ? `${WEEKDAYS_BN[wd]}, ` : ''}${digits(b.day, 'bangla')} ${BANGLA_MONTHS[b.month - 1]} ${digits(b.year, 'bangla')}`,
    hijri: `${digits(hj.day, s.calendar.hijriNumerals)} ${hijriMonthName(hj.month, s)} ${digits(hj.year, s.calendar.hijriNumerals)}`,
  }
}
function DateBar({ s, today, hijri, unit, grow }: Ctx) {
  const t = dateTexts(s, today, hijri)
  const parts = [t.english && <span key="e" className="font-semibold">{t.english}</span>, s.date.bangla && <span key="b">{t.bangla}</span>, s.date.hijri && <span key="h" dir="auto">{t.hijri}</span>].filter(Boolean)
  const box = useFit(30 * unit * grow('date', 960, 61) * s.panels.textScale, [t.english, t.bangla, t.hijri, parts.length, s.panels.font])
  if (!parts.length) return null
  return (
    <div ref={box} className="datebar">
      <div className="datebar-in">
        <i className="datebar-line" />
        <span className="datebar-pill" style={{ background: alpha(s.panels.color, Math.min(1, s.panels.opacity * 0.85)), borderColor: alpha(s.panels.borderColor, s.panels.borderOpacity) }}>
          <CalendarIcon className="datebar-icon" />
          {parts.map((x, i) => <Fragment key={i}>{i > 0 && <i className="datebar-dot" />}{x}</Fragment>)}
        </span>
        <i className="datebar-line flip" />
      </div>
    </div>
  )
}

/* ---------- Calendars ---------- */
function MonthPanel({ kind, s, today, hijri, occasions, interactive }: Ctx & { kind: CalendarKind }) {
  const [offset, setOffset] = useState(0)
  useEffect(() => { setOffset(0) }, [today])
  // Goes back to the current month after a minute.
  useEffect(() => { if (!offset) return; const t = setTimeout(() => setOffset(0), 60_000); return () => clearTimeout(t) }, [offset])
  const current = monthOf(kind, today, hijri)
  const g: MonthGrid = offset ? shiftMonth(kind, current, offset, hijri) : current
  const cal = s.calendar
  const numerals = kind === 'bangla' ? 'bangla' : kind === 'hijri' ? cal.hijriNumerals : 'latin'
  const names = kind === 'bangla' ? WEEKDAYS_BN_SHORT : kind === 'hijri' && cal.hijriMonth === 'bangla' ? WEEKDAYS_BN_SHORT : kind === 'hijri' && cal.hijriMonth === 'arabic' ? WEEKDAYS_AR_SHORT : WEEKDAYS_EN.map((d) => d.slice(0, 2))
  const lead = (weekday(g.start) - cal.weekStart + 7) % 7
  const weeks = Math.ceil((lead + g.length) / 7)
  const heading = kind === 'gregorian' ? `${GREGORIAN_MONTHS[g.month - 1]} ${g.year}` : kind === 'bangla' ? `${BANGLA_MONTHS[g.month - 1]} ${digits(g.year, 'bangla')}` : `${hijriMonthName(g.month, s)} ${digits(g.year, cal.hijriMonth === 'english' ? 'latin' : numerals)}`
  const tone = (d: number) => { const i = cal.weekend.indexOf(d); return i < 0 ? '' : i === 0 ? 'we1' : 'we2' }
  const Icon = kind === 'bangla' ? LeafIcon : kind === 'hijri' ? MosqueIcon : CalendarIcon
  return (
    <div className={`cal cal-${kind}`} style={cal.fonts[kind] ? { fontFamily: fontStack(cal.fonts[kind]) } : undefined}>
      <header className="cal-title"><Icon /><span>{kind === 'bangla' ? 'বাংলা ক্যালেন্ডার' : kind === 'hijri' ? (cal.hijriMonth === 'arabic' ? 'التقويم الهجري' : cal.hijriMonth === 'bangla' ? 'হিজরি ক্যালেন্ডার' : 'Islamic (Hijri) Calendar') : 'Gregorian Calendar'}</span></header>
      <div className={`cal-nav ${cal.colorHeader ? 'tinted' : ''}`}>
        <button type="button" disabled={!interactive} aria-label="Previous month" onClick={() => setOffset((o) => o - 1)}><LeftIcon /></button>
        <strong onDoubleClick={() => setOffset(0)} dir="auto">{heading}</strong>
        <button type="button" disabled={!interactive} aria-label="Next month" onClick={() => setOffset((o) => o + 1)}><RightIcon /></button>
      </div>
      <div className="cal-grid" style={{ gridTemplateRows: `repeat(${weeks + 1}, minmax(0, 1fr))`, fontSize: `${cal.textScale}em` }}>
        {Array.from({ length: 7 }, (_, i) => { const d = (cal.weekStart + i) % 7; return <span key={d} className={`cal-head ${tone(d)}`}>{names[d]}</span> })}
        {Array.from({ length: g.length }, (_, i) => {
          const k = addDays(g.start, i)
          const list = cal.markOccasions ? occasions.get(k) : undefined
          const off = list?.some(isDayOff)
          return (
            <span key={k} data-date={k} className={`cal-day ${tone(weekday(k))} ${k === today ? 'today' : ''} ${off ? 'off' : ''}`} style={i === 0 ? { gridColumnStart: lead + 1 } : undefined} title={list?.map((o) => (o.en === o.bn ? o.en : `${o.en} · ${o.bn}`)).join('\n')}>
              <b>{digits(i + 1, numerals)}</b>{list && <i className={off ? 'dot off' : 'dot'} />}
            </span>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- Weather ---------- */
export function ago(ms: number): string {
  const m = Math.round(ms / 60_000)
  return m < 2 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`
}
function WeatherPanel({ s, app, now, today, interactive, layout }: Ctx & { layout: Settings['weather']['layout'] }) {
  const { data, error, busy } = app.weather
  const w = s.weather
  const here = data && Math.abs(data.lat - w.place.lat) < 0.01 && Math.abs(data.lon - w.place.lon) < 0.01 ? data : null
  const place = <header className="wx-place"><PinIcon /><span>{w.place.name}{w.place.region && <small>{w.place.region}</small>}</span></header>
  if (!here) return (
    <div className="wx wx-empty">{place}
      <p>{busy ? 'Getting the weather…' : error ?? 'No weather yet.'}</p>
      {interactive && !busy && <button type="button" onClick={() => void window.ambient.refreshWeather()}>Try again</button>}
    </div>
  )
  const c = here.current
  const age = now.getTime() - here.fetchedAt
  const old = age > Math.max(90, w.refreshMinutes * 2) * 60_000
  const days = here.daily.filter((d) => d.date > today).slice(0, w.days)
  const now0 = here.daily.find((d) => d.date === today)
  return (
    <div className={`wx wx-${layout}`}>
      <div className="wx-main">
        {place}
        <div className="wx-now">
          <WeatherIcon sky={c.sky} day={c.day} className="wx-icon" />
          <div><strong>{showTemp(c.temp, w.temperature)}{w.temperature}</strong><span>{c.text}</span>
            <small>{now0 && <>H {showTemp(now0.max, w.temperature)}  L {showTemp(now0.min, w.temperature)}</>}{w.feelsLike && <> · Feels {showTemp(c.feels, w.temperature)}</>}</small>
          </div>
        </div>
      </div>
      <div className="wx-more">
        {w.details && <div className="wx-stats">
          <div><DropIcon /><span>Humidity</span><b>{Math.round(c.humidity)}%</b></div>
          <div><WindIcon /><span>Wind</span><b>{showWind(c.wind, w.wind)}</b></div>
          <div><GaugeIcon /><span>Pressure</span><b>{showPressure(c.pressure, w.pressure)}</b></div>
        </div>}
        {layout !== 'compact' && days.length > 0 && <div className="wx-days">
          {days.map((d) => <div key={d.date}><span>{WEEKDAYS_EN[weekday(d.date)].slice(0, 3)}</span><WeatherIcon sky={d.sky} day /><b>{showTemp(d.max, w.temperature)}</b><small>{showTemp(d.min, w.temperature)}</small></div>)}
        </div>}
      </div>
      {(old || (error && age > w.refreshMinutes * 60_000)) && <footer className="wx-old" title={error ?? ''}>Offline · updated {ago(age)}</footer>}
    </div>
  )
}

/* ---------- Holidays ---------- */
export const relative = (n: number) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`)
function HolidayPanel({ s, today, occasions, unit, grow }: Ctx) {
  const list = useMemo(() => {
    const out: Occasion[] = []
    const seen = new Set<string>()
    for (let i = 0; i < 400 && out.length < s.holidays.upcoming; i++) for (const o of occasions.get(addDays(today, i)) ?? []) {
      const once = `${o.en}|${parseKey(o.date).y}`
      if (out.length < s.holidays.upcoming && !seen.has(once)) { seen.add(once); out.push(o) }
    }
    return out
  }, [occasions, today, s.holidays.upcoming])
  const box = useFit(17 * unit * grow('holidays', 400, 170) * s.panels.textScale, [list, s.holidays.language, s.panels.font, s.panels.padding])
  return (
    <div ref={box} className="hol">
      <div className="hol-in">
        <header><FlagIcon /><span>{s.holidays.language === 'bangla' ? 'আসন্ন দিবস ও ছুটি' : 'Upcoming holidays'}</span></header>
        {!list.length && <p>Nothing to show. Choose holiday types in Settings.</p>}
        <ol>{list.map((o) => {
          const g = parseKey(o.date), n = diffDays(o.date, today)
          return (
            <li key={`${o.date}${o.en}`} className={isDayOff(o) ? 'off' : ''}>
              <time>{g.d} {GREGORIAN_MONTHS[g.m - 1].slice(0, 3)}</time>
              <span className="hol-name">{s.holidays.language === 'bangla' ? o.bn : o.en}{s.holidays.language === 'both' && o.bn !== o.en && <small>{o.bn}</small>}</span>
              <em>{relative(n)}{o.expected ? '*' : ''}</em>
            </li>
          )
        })}</ol>
      </div>
    </div>
  )
}

/* ---------- Learning ---------- */
function LearningPanel({ s, now, today, interactive, unit, grow }: Ctx) {
  const l = s.learning
  const day = Math.floor(toUtc(parseKey(today)) / DAY)
  const secondsToday = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()
  const [step, setStep] = useState(() => (l.order === 'daily' ? 0 : Math.floor(secondsToday / l.seconds)))
  const [menu, setMenu] = useState(false)
  useEffect(() => {
    if (l.order === 'daily') { setStep(0); return }
    const t = setTimeout(() => setStep((n) => n + 1), l.seconds * 1000)
    return () => clearTimeout(t)
  }, [step, l.seconds, l.order, l.mode, l.category])
  const rotating = l.mode === 'rotate' && l.rotate.length > 0
  const n = rotating ? l.rotate.length : 1
  const category: Category = rotating ? l.rotate[((step % n) + n) % n] : l.category
  const items = useMemo(() => itemsFor(category, l.items), [category, l.items])
  const item = items[pickIndex(l.order, items.length, Math.floor(step / n), day)]
  const meta = CATEGORIES.find((c) => c.id === category)!
  const word = category === 'vocabulary' || category === 'phrases' || category === 'idioms'
  const showEn = l.language !== 'bangla' || !item?.bn, showBn = l.language !== 'english' || !item?.en
  const box = useFit(20 * unit * grow('learning', 440, 99) * l.textScale * s.panels.textScale, [item, l.language, l.notes, s.panels.font, s.panels.padding])
  return (
    <div className="learn">
      {interactive && <button type="button" className="learn-nav" aria-label="Previous item" onClick={() => setStep((x) => x - 1)}><LeftIcon /></button>}
      <div ref={box} className="learn-box">
        <div key={`${category}${item?.en}${item?.bn}`} className="learn-in">
          {interactive
            ? <button type="button" className="learn-cat" aria-expanded={menu} onClick={() => setMenu(!menu)}>{meta.label} ▾</button>
            : <span className="learn-cat">{meta.label}</span>}
          {!item && <p className="learn-bn" style={{ color: l.color2 }}>Nothing here yet. Add your own in Settings, English Learning.</p>}
          {item?.en && showEn && <p className={word ? 'learn-en word' : 'learn-en'} style={{ color: l.color }}>{item.en}</p>}
          {item?.bn && showBn && <p className="learn-bn" style={{ color: l.color2 }}>{meta.bn && <b>{meta.bn}: </b>}{item.bn}</p>}
          {item?.note && l.notes && (word ? l.language !== 'bangla' : true) && <p className="learn-note">{word ? item.note : `— ${item.note}`}</p>}
        </div>
      </div>
      {interactive && <button type="button" className="learn-nav" aria-label="Next item" onClick={() => setStep((x) => x + 1)}><RightIcon /></button>}
      {menu && interactive && <div className="learn-menu" role="menu">
        {CATEGORIES.map((c) => <button type="button" role="menuitem" key={c.id} className={c.id === category ? 'on' : ''} onClick={() => { setMenu(false); setStep(0); void window.ambient.patch({ learning: { category: c.id, mode: 'single' } }) }}>{c.label}</button>)}
      </div>}
    </div>
  )
}

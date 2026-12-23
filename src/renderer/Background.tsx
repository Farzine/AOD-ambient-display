import { useEffect, useRef, useState } from 'react'
import { WALLPAPERS, type Background as Bg, type DynamicScene, type Settings } from '../shared/settings'

export const SKIES: Record<Exclude<DynamicScene, 'daylight'>, string> = {
  stars: 'radial-gradient(120% 90% at 70% 0%, #1b2f6b 0%, #0a1536 45%, #040818 100%)',
  aurora: 'linear-gradient(#030a1c 0%, #06182f 55%, #0b2a3a 100%)',
  rain: 'linear-gradient(#101a29 0%, #1d2d40 60%, #2b3f50 100%)',
  fireflies: 'radial-gradient(110% 90% at 50% 100%, #1c4230 0%, #0a1f1b 45%, #04100f 100%)',
}
/** Sky colors from top to bottom at a given hour. */
const DAY: [number, string, string, string][] = [
  [0, '#030614', '#0a1433', '#18244c'], [4.5, '#081030', '#22305f', '#5b4a78'], [6, '#27407f', '#b3799a', '#ffbd84'], [8, '#2f74c0', '#79b2e2', '#d9ecf5'], [12, '#1a66bd', '#5aa3e0', '#b9dcf2'],
  [16, '#2a6fbd', '#86aeda', '#f1d9b0'], [17.7, '#33457f', '#c9727b', '#ffac62'], [19, '#0f1a44', '#3a3468', '#86506f'], [21, '#050a20', '#0d1940', '#1d2a55'], [24, '#030614', '#0a1433', '#18244c'],
]
function mix(a: string, b: string, t: number) {
  const f = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16)
  return `rgb(${[1, 3, 5].map((i) => Math.round(f(a, i) + (f(b, i) - f(a, i)) * t)).join(' ')})`
}
export function daylight(now: Date): string {
  const h = now.getHours() + now.getMinutes() / 60
  const i = DAY.findIndex((d, n) => n > 0 && h <= d[0])
  const a = DAY[i - 1], b = DAY[i], t = (h - a[0]) / (b[0] - a[0])
  return `linear-gradient(${mix(a[1], b[1], t)}, ${mix(a[2], b[2], t)} 55%, ${mix(a[3], b[3], t)})`
}

const FRAME = 1000 / 24 // enough for slow scenes and easy on the processor
function Scene({ scene, animate }: { scene: Exclude<DynamicScene, 'daylight'>; animate: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!
    let raf = 0, timer = 0, w = 0, h = 0, k = 1
    const rnd = Math.random
    const dots = Array.from({ length: scene === 'stars' ? 260 : scene === 'rain' ? 220 : 46 }, () => ({ x: rnd(), y: rnd(), z: rnd(), p: rnd() * 6.283 }))
    const size = () => { w = c.width = Math.max(1, Math.min(1920, c.clientWidth)); h = c.height = Math.max(1, Math.round((w * c.clientHeight) / Math.max(1, c.clientWidth))); k = w / 1600 }
    const draw = (t: number) => {
      g.clearRect(0, 0, w, h)
      if (scene === 'stars') for (const d of dots) {
        g.globalAlpha = (0.25 + 0.75 * d.z) * (0.6 + 0.4 * Math.sin(t * (0.4 + d.z) + d.p))
        g.fillStyle = d.z > 0.8 ? '#ffe9c9' : '#ffffff'
        g.beginPath(); g.arc((((d.x + t * 0.0004 * (0.3 + d.z)) % 1) * w), d.y * h, (0.5 + d.z * 1.4) * k, 0, 6.283); g.fill()
      } else if (scene === 'rain') {
        g.strokeStyle = '#b9d4ee'
        for (const d of dots) {
          const y = ((d.y + t * (0.5 + d.z * 0.7)) % 1.1) * h, l = (14 + 26 * d.z) * k, x = d.x * w * 1.05 - y * 0.05
          g.globalAlpha = 0.1 + 0.28 * d.z; g.lineWidth = (0.7 + d.z) * k
          g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.08, y + l); g.stroke()
        }
      } else if (scene === 'fireflies') for (const d of dots) {
        const x = (d.x + 0.04 * Math.sin(t * 0.13 * (1 + d.z) + d.p)) * w, y = (0.25 + 0.72 * d.y + 0.05 * Math.sin(t * 0.17 + d.p * 2)) * h, r = (7 + 12 * d.z) * k
        const a = Math.max(0, Math.sin(t * (0.5 + 0.5 * d.z) + d.p))
        const q = g.createRadialGradient(x, y, 0, x, y, r)
        q.addColorStop(0, '#fbffb8'); q.addColorStop(0.2, '#d8f56a99'); q.addColorStop(1, '#a6e04a00')
        g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2)
      } else {
        g.globalCompositeOperation = 'lighter'
        ;[['#1fe0a0', 0.32, 0], ['#28b4d8', 0.42, 2], ['#7b5cff', 0.25, 4]].forEach(([color, base, p]) => {
          for (let x = 0; x < w; x += 6) {
            const u = x / w
            const y = h * ((base as number) + 0.07 * Math.sin(u * 5 + t * 0.12 + (p as number)) + 0.04 * Math.sin(u * 13 - t * 0.17))
            const l = h * (0.24 + 0.1 * Math.sin(u * 9 + t * 0.21 + (p as number)))
            const q = g.createLinearGradient(0, y - l, 0, y + l * 0.35)
            q.addColorStop(0, `${color}00`); q.addColorStop(0.75, `${color}`); q.addColorStop(1, `${color}00`)
            g.globalAlpha = 0.16 + 0.1 * Math.sin(u * 21 + t * 0.4 + (p as number)); g.fillStyle = q; g.fillRect(x, y - l, 6, l * 1.35)
          }
        })
        g.globalCompositeOperation = 'source-over'
      }
      g.globalAlpha = 1
    }
    const loop = () => { raf = requestAnimationFrame(() => { draw(performance.now() / 1000); timer = window.setTimeout(loop, FRAME) }) }
    size()
    const o = new ResizeObserver(() => { size(); draw(performance.now() / 1000) })
    o.observe(c)
    if (animate) loop(); else draw(1)
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); o.disconnect() }
  }, [scene, animate])
  return <canvas ref={ref} className="absolute inset-0 size-full" />
}

const layerUrl = (b: Bg, small: boolean) => (b.type === 'image' && b.image ? `app://image/${encodeURIComponent(b.image)}` : `app://wallpaper/${small ? 'thumbs/' : ''}${encodeURIComponent(b.wallpaper)}.jpg`)

function useSlides(b: Bg): string | null {
  const [i, setI] = useState(0)
  const [list, setList] = useState<string[]>([])
  const { source, folder, minutes, shuffle } = b.slideshow
  const on = b.type === 'slideshow'
  useEffect(() => {
    if (!on) return
    let live = true
    void window.ambient.slides().then((l) => {
      if (!live) return
      setList(shuffle ? l.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((x) => x[1]) : l)
      setI(0)
    })
    return () => { live = false }
  }, [on, source, folder, shuffle])
  useEffect(() => {
    if (!on || list.length < 2) return
    const t = setInterval(() => setI((n) => n + 1), minutes * 60_000)
    return () => clearInterval(t)
  }, [on, list, minutes])
  return on && list.length ? list[i % list.length] : null
}

/** Shows an image only once it has loaded, and fades from the one before it. */
function Picture({ url, fit, fade }: { url: string; fit: string; fade: boolean }) {
  const [shown, setShown] = useState<string[]>([])
  useEffect(() => {
    let live = true
    const img = new Image()
    const done = () => { if (live) setShown((s) => [...s.filter((u) => u !== url).slice(-1), url]) }
    img.onload = () => void img.decode().then(done, done)
    img.onerror = () => { if (live && !shown.length) setShown([`app://wallpaper/${WALLPAPERS[0].id}.jpg`]) }
    img.src = url
    return () => { live = false }
  }, [url]) // eslint-disable-line
  return <>{shown.map((u, i) => <div key={u} className={`absolute inset-0 bg-center bg-no-repeat ${fade && i === shown.length - 1 ? 'fade-in' : ''}`} style={{ backgroundImage: `url("${u}")`, backgroundSize: fit }} />)}</>
}

export function Backdrop({ settings, now, dark, animate, small }: { settings: Settings; now: Date; dark: boolean; animate: boolean; small: boolean }) {
  const b = settings.background, e = settings.effects
  const slide = useSlides(b)
  const css = b.type === 'solid' ? b.solid : b.type === 'gradient' ? `linear-gradient(${b.gradient.angle}deg, ${b.gradient.from}, ${b.gradient.via}, ${b.gradient.to})`
    : b.type === 'dynamic' ? (b.dynamic === 'daylight' ? daylight(now) : SKIES[b.dynamic]) : '#000'
  const picture = b.type === 'wallpaper' || (b.type === 'image' && b.image) ? layerUrl(b, small && b.type === 'wallpaper') : b.type === 'slideshow' ? slide : b.type === 'image' ? layerUrl({ ...b, type: 'wallpaper' }, small) : null
  const bright = e.brightness * (dark ? 0.45 : 1)
  const filter = [e.blur ? `blur(calc(${e.blur} * var(--u)))` : '', bright !== 1 ? `brightness(${bright})` : '', e.saturation !== 1 ? `saturate(${e.saturation})` : ''].join(' ').trim()
  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      <div className="absolute" style={{ background: css, filter: filter || undefined, inset: e.blur ? `calc(${-2 * e.blur} * var(--u))` : 0 }}>
        {picture && <Picture url={picture} fit={b.fit} fade={animate} />}
        {b.type === 'dynamic' && b.dynamic !== 'daylight' && <Scene scene={b.dynamic} animate={animate} />}
      </div>
      {e.overlay > 0 && <div className="absolute inset-0" style={{ background: e.overlayColor, opacity: e.overlay }} />}
      {e.dim > 0 && <div className="absolute inset-0 bg-black" style={{ opacity: e.dim }} />}
    </div>
  )
}

import { RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { AppState } from '../shared/api'

/** The current time, updated exactly when the second or minute changes. */
export function useNow(everySecond: boolean): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let t: number
    const step = everySecond ? 1000 : 60_000
    const plan = () => { t = window.setTimeout(() => { setNow(new Date()); plan() }, step - (Date.now() % step) + 8) }
    setNow(new Date())
    plan()
    const wake = () => { clearTimeout(t); setNow(new Date()); plan() }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('focus', wake)
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', wake); window.removeEventListener('focus', wake) }
  }, [everySecond])
  return now
}
export function useAppState(): AppState | null {
  const [s, set] = useState<AppState | null>(null)
  useEffect(() => { void window.ambient.state().then(set); return window.ambient.onState(set) }, [])
  return s
}
export function useSize(ref: RefObject<HTMLElement | null>) {
  const [size, set] = useState({ w: 0, h: 0 })
  const [el, setEl] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => { if (ref.current !== el) setEl(ref.current) }) // the element may appear later than this hook
  useLayoutEffect(() => {
    if (!el) return
    const read = () => set({ w: el.clientWidth, h: el.clientHeight })
    read()
    const o = new ResizeObserver(read)
    o.observe(el)
    return () => o.disconnect()
  }, [el])
  return size
}
/** Finds the largest font size, up to `max`, at which the content of the box fits. Re-runs when `deps` change. */
export function useFit(max: number, deps: unknown[]) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el || max <= 0) return
    let live = true
    const fit = () => {
      if (!live || !el.clientWidth) return
      const inner = el.firstElementChild as HTMLElement
      const css = getComputedStyle(el)
      const padX = parseFloat(css.paddingLeft) + parseFloat(css.paddingRight), padY = parseFloat(css.paddingTop) + parseFloat(css.paddingBottom)
      const fits = (px: number) => { el.style.fontSize = `${px}px`; return inner.scrollWidth <= el.clientWidth - padX + 1 && inner.offsetHeight <= el.clientHeight - padY + 1 }
      if (fits(max)) return
      let lo = 4, hi = max
      while (hi - lo > 0.4) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid }
      fits(lo)
    }
    fit()
    void document.fonts.ready.then(fit)
    const o = new ResizeObserver(fit)
    o.observe(el)
    return () => { live = false; o.disconnect() }
  }, [max, ...deps]) // eslint-disable-line
  return box
}

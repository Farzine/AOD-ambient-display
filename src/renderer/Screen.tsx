import { useCallback, useEffect, useRef, useState } from 'react'
import { Dashboard } from './Dashboard'
import { useAppState, useSize } from './hooks'
import { CloseIcon, ExpandIcon, GearIcon } from './icons'

const { view, mode, exit } = window.ambient

/** The full-screen window: the dashboard, or a plain black screen on the other monitors. */
export function Screen() {
  const app = useAppState()
  const root = useRef<HTMLDivElement>(null)
  const { w, h } = useSize(root)
  const [active, setActive] = useState(false)
  const hide = useRef(0)
  const exitOn = app?.settings.windows.exitOn ?? 'any'
  // A screensaver has to close on any input. After unlock the mouse is still moving, so there it takes a click or a key.
  const rule = mode === 'manual' ? 'none' : mode === 'screensaver' ? 'any' : mode === 'welcome' && exitOn === 'any' ? 'click' : exitOn
  const manual = mode === 'manual'
  const interactive = view === 'dashboard' && (manual || rule === 'key')

  const wake = useCallback(() => {
    setActive(true)
    clearTimeout(hide.current)
    hide.current = window.setTimeout(() => setActive(false), 3500)
  }, [])

  useEffect(() => {
    const born = performance.now()
    let from: { x: number; y: number } | null = null
    const move = (e: MouseEvent) => {
      if (rule === 'any') {
        from ??= { x: e.screenX, y: e.screenY }
        if (performance.now() - born < 1000) from = { x: e.screenX, y: e.screenY }
        else if (Math.hypot(e.screenX - from.x, e.screenY - from.y) > 12) exit()
      } else wake()
    }
    const press = () => { if ((rule === 'any' || rule === 'click') && performance.now() - born > 300) exit() }
    const key = (e: KeyboardEvent) => {
      if (rule !== 'none') { exit(); return }
      if (e.key === 'Escape') exit()
      else if (e.key === 'F11') { e.preventDefault(); window.ambient.toggleFullscreen() }
      else if (e.key === ',' && e.ctrlKey) window.ambient.openSettings()
    }
    const wheel = () => { if (rule === 'any') exit() }
    window.addEventListener('mousemove', move); window.addEventListener('mousedown', press); window.addEventListener('touchstart', press); window.addEventListener('keydown', key); window.addEventListener('wheel', wheel)
    return () => { window.removeEventListener('mousemove', move); window.removeEventListener('mousedown', press); window.removeEventListener('touchstart', press); window.removeEventListener('keydown', key); window.removeEventListener('wheel', wheel) }
  }, [rule, wake])

  const first = app?.settings.general.firstRun
  useEffect(() => { if (first && manual) { wake(); void window.ambient.patch({ general: { firstRun: false } }); clearTimeout(hide.current); hide.current = window.setTimeout(() => setActive(false), 12_000) } }, [first, manual, wake])

  return (
    <div ref={root} className={`screen ${active ? '' : 'quiet'}`}>
      {view === 'dashboard' && app && w > 0 && <Dashboard app={app} settings={app.settings} width={w} height={h} interactive={interactive} />}
      {manual && view === 'dashboard' && (
        <nav className={`toolbar ${active ? 'on' : ''}`} aria-label="Display controls">
          <span>Esc closes · F11 full screen{app?.settings.windows.shortcut ? ` · ${app.settings.windows.shortcut.replace('Control', 'Ctrl').replaceAll('+', ' + ')} opens it from anywhere` : ''}</span>
          <button type="button" title="Settings" aria-label="Settings" onClick={() => window.ambient.openSettings()}><GearIcon /></button>
          <button type="button" title="Full screen or window (F11)" aria-label="Full screen or window" onClick={() => window.ambient.toggleFullscreen()}><ExpandIcon /></button>
          <button type="button" title="Close (Esc)" aria-label="Close" onClick={exit}><CloseIcon /></button>
        </nav>
      )}
    </div>
  )
}

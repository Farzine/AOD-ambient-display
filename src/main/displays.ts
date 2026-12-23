import { BrowserWindow, Display, powerSaveBlocker, screen } from 'electron'
import path from 'node:path'
import type { DisplayInfo, DisplayMode } from '../shared/api'
import type { Settings } from '../shared/settings'
import { locksWithSaver } from './saver'
import { appWindows } from './win32'

export const PRELOAD = path.join(__dirname, 'preload.cjs')
const LEVEL = 'screen-saver'
/** Survives restarts better than Windows' display id, which can change when a cable is moved. */
const idOf = (d: Display) => `${d.label || 'Display'}|${d.bounds.width}x${d.bounds.height}|${d.bounds.x},${d.bounds.y}`

export function displayInfo(): DisplayInfo[] {
  const primary = screen.getPrimaryDisplay().id
  return screen.getAllDisplays().map((d, i) => ({ id: idOf(d), label: d.label || `Display ${i + 1}`, width: Math.round(d.size.width * d.scaleFactor), height: Math.round(d.size.height * d.scaleFactor), primary: d.id === primary }))
}

/** Owns the full-screen dashboard windows. They exist only while the dashboard is showing, so a hidden app stays light. */
export class Displays {
  mode: DisplayMode | null = null
  /** Set while the PC is locked. Nobody sees the display then, so the screen may turn off as usual. */
  locked = false
  private windows = new Map<number, BrowserWindow>()
  private blocker: number | null = null
  private rebuild: NodeJS.Timeout | null = null
  constructor(private settings: () => Settings, private onVisible: (visible: boolean) => void) {
    const changed = () => {
      if (!this.mode) return
      if (this.rebuild) clearTimeout(this.rebuild)
      this.rebuild = setTimeout(() => { const m = this.mode; if (m) { this.close(); this.show(m) } }, 700)
    }
    screen.on('display-added', changed); screen.on('display-removed', changed)
    screen.on('display-metrics-changed', (_e, _d, what) => { if (what.includes('bounds') || what.includes('scaleFactor') || what.includes('rotation')) changed() })
  }
  get visible() { return this.mode !== null }
  list() { return [...this.windows.values()].filter((w) => !w.isDestroyed()) }

  private target(): Display {
    const want = this.settings().windows.monitor
    const all = screen.getAllDisplays()
    if (want === 'cursor') return screen.getDisplayNearestPoint(screen.getCursorScreenPoint())
    const [label, size] = want.split('|')
    return all.find((d) => idOf(d) === want) ?? (want === 'primary' ? undefined : all.find((d) => idOf(d).startsWith(`${label}|${size}|`))) ?? screen.getPrimaryDisplay()
  }
  /** True if another program has a window open on a monitor that the display would cover. */
  appOpen(): boolean {
    const open = appWindows()
    if (!open.length) return false
    const areas = (this.settings().windows.allMonitors === 'one' ? [this.target()] : screen.getAllDisplays()).map((d) => screen.dipToScreenRect(null, d.bounds))
    const EDGE = 16 // a window next to a monitor may reach a few pixels into it
    return open.some((w) => areas.some((a) => Math.min(w.right, a.x + a.width) - Math.max(w.left, a.x) > EDGE && Math.min(w.bottom, a.y + a.height) - Math.max(w.top, a.y) > EDGE))
  }
  show(mode: DisplayMode) {
    if (this.mode) {
      if (this.mode !== mode && mode === 'manual') { this.close(); this.show(mode); return }
      this.list().find((w) => !w.getTitle().endsWith('(blank)'))?.show()
      return
    }
    this.mode = mode
    const { allMonitors } = this.settings().windows
    const main = this.target()
    // A Windows screensaver has to cover every monitor.
    const others = allMonitors === 'one' ? (mode === 'screensaver' ? 'blank' : null) : allMonitors === 'all' ? 'dashboard' : 'blank'
    if (others) for (const d of screen.getAllDisplays()) if (d.id !== main.id) this.open(d, others, mode)
    this.open(main, 'dashboard', mode).once('show', function (this: BrowserWindow) { this.focus() })
    this.onVisible(true)
    void this.hold()
  }
  private open(d: Display, view: 'dashboard' | 'blank', mode: DisplayMode): BrowserWindow {
    const w = new BrowserWindow({
      ...d.bounds, show: false, frame: false, backgroundColor: '#000000', skipTaskbar: mode !== 'manual', fullscreen: true, fullscreenable: true, minWidth: 480, minHeight: 300,
      title: view === 'blank' ? 'Ambient Display (blank)' : 'Ambient Display',
      webPreferences: { preload: PRELOAD, sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false, additionalArguments: [`--view=${view}`, `--mode=${mode}`] },
    })
    w.setMenu(null)
    if (mode !== 'manual') w.setAlwaysOnTop(true, LEVEL)
    this.windows.set(d.id, w)
    w.once('ready-to-show', () => { if (!w.isDestroyed()) w.show() })
    w.on('closed', () => {
      if (this.windows.get(d.id) === w) { this.windows.delete(d.id); if (this.mode && view === 'dashboard') this.close() }
    })
    w.webContents.on('render-process-gone', () => this.close())
    void w.loadURL('app://ambient/index.html')
    return w
  }
  close() {
    if (!this.mode) return
    this.mode = null
    const open = this.list()
    this.windows.clear()
    for (const w of open) w.destroy()
    if (this.blocker !== null) { powerSaveBlocker.stop(this.blocker); this.blocker = null }
    this.onVisible(false)
  }
  toggleFullscreen(sender: BrowserWindow | null) {
    const w = sender ?? this.list()[0]
    if (!w || this.mode !== 'manual') return
    if (w.isFullScreen()) {
      w.setFullScreen(false)
      const a = screen.getDisplayMatching(w.getBounds()).workArea
      const width = Math.round(a.width * 0.75), height = Math.round(a.height * 0.75)
      w.setBounds({ x: a.x + Math.round((a.width - width) / 2), y: a.y + Math.round((a.height - height) / 2), width, height })
    } else w.setFullScreen(true)
  }
  /** A running screensaver may stay on: it has already started, so its lock cannot be stopped any more. */
  async hold() {
    if (this.blocker !== null) { powerSaveBlocker.stop(this.blocker); this.blocker = null }
    if (!this.settings().windows.keepAwake || (this.mode !== 'screensaver' && (await locksWithSaver()))) return
    if (this.mode && !this.locked && this.blocker === null) this.blocker = powerSaveBlocker.start('prevent-display-sleep')
  }
}

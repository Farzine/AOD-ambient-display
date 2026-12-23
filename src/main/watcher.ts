import { powerMonitor } from 'electron'
import type { Settings } from '../shared/settings'
import type { Displays } from './displays'
import { saverRunning, userIsBusy } from './win32'

const POLL = 5_000

/** Decides when the dashboard opens by itself: after idle time, on lock, after unlock and after sleep. */
export class Watcher {
  pausedUntil = 0
  private pending = false
  private wasOpen = false
  private timer: NodeJS.Timeout
  constructor(private settings: () => Settings, private displays: Displays, private refresh: () => void, private idleSeconds = () => powerMonitor.getSystemIdleTime(), private appOpen = () => displays.appOpen()) {
    powerMonitor.on('lock-screen', () => this.onLock())
    powerMonitor.on('unlock-screen', () => this.onUnlock())
    powerMonitor.on('suspend', () => { this.wasOpen ||= displays.visible })
    powerMonitor.on('resume', () => this.onResume())
    this.timer = setInterval(() => this.tick(), POLL)
  }
  get locked() { return this.displays.locked }
  stop() { clearInterval(this.timer) }
  /** The display never opens by itself over an app window that somebody left open. */
  private get inTheWay() { return this.settings().windows.emptyOnly && this.appOpen() }
  tick() {
    const w = this.settings().windows
    if (w.engine !== 'app' || this.locked || this.displays.visible || Date.now() < this.pausedUntil) return
    if (this.idleSeconds() < w.idleMinutes * 60) return
    if (!w.onBattery && powerMonitor.isOnBatteryPower()) return
    if (w.respectBusy && userIsBusy()) return
    if (this.inTheWay) return
    this.displays.show('idle')
  }
  private onLock() {
    this.displays.locked = true
    if (this.displays.visible) { this.wasOpen = true; void this.displays.hold() }
    // Not after a screensaver that locks the PC: that has already shown the display.
    else if (this.settings().windows.onLock && !saverRunning() && !this.inTheWay) this.displays.show('welcome') // sits under the lock screen, never over it
  }
  private onUnlock() {
    this.displays.locked = false
    const w = this.settings().windows
    if (w.onUnlock || this.pending) this.reopen()
    // Windows may keep a window hidden or without the keyboard if it was opened during the lock.
    const { mode } = this.displays
    if (mode && mode !== 'manual') this.displays.show(mode)
    void this.displays.hold()
    this.pending = false
    this.wasOpen = false
    this.refresh()
  }
  private onResume() {
    this.refresh()
    const { onWake } = this.settings().windows
    if (onWake === 'off' || (onWake === 'restore' && !this.wasOpen)) { this.wasOpen = false; return }
    // Windows usually asks for a password after sleep, so the dashboard waits for the unlock.
    if (this.locked) this.pending = true
    else { this.reopen(); this.wasOpen = false }
  }
  private reopen() {
    if ((this.displays.visible && this.displays.mode !== 'idle') || this.inTheWay) return
    this.displays.close()
    this.displays.show('welcome')
  }
}

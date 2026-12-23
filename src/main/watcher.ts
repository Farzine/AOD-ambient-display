import { powerMonitor } from 'electron'
import type { Settings } from '../shared/settings'
import type { Displays } from './displays'
import { userIsBusy } from './win32'

const POLL = 5_000

/** Decides when the dashboard opens by itself: after idle time, on lock, after unlock and after sleep. */
export class Watcher {
  locked = false
  pausedUntil = 0
  private pending = false
  private wasOpen = false
  private timer: NodeJS.Timeout
  constructor(private settings: () => Settings, private displays: Displays, private refresh: () => void, private idleSeconds = () => powerMonitor.getSystemIdleTime()) {
    powerMonitor.on('lock-screen', () => this.onLock())
    powerMonitor.on('unlock-screen', () => this.onUnlock())
    powerMonitor.on('suspend', () => { this.wasOpen ||= displays.visible })
    powerMonitor.on('resume', () => this.onResume())
    this.timer = setInterval(() => this.tick(), POLL)
  }
  stop() { clearInterval(this.timer) }
  tick() {
    const w = this.settings().windows
    if (w.engine !== 'app' || this.locked || this.displays.visible || Date.now() < this.pausedUntil) return
    if (this.idleSeconds() < w.idleMinutes * 60) return
    if (!w.onBattery && powerMonitor.isOnBatteryPower()) return
    if (w.respectBusy && userIsBusy()) return
    this.displays.show('idle')
  }
  private onLock() {
    this.locked = true
    if (this.displays.visible) this.wasOpen = true
    else if (this.settings().windows.onLock) this.displays.show('welcome') // sits under the lock screen, never over it
  }
  private onUnlock() {
    this.locked = false
    const w = this.settings().windows
    if (w.onUnlock || this.pending) this.reopen()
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
    if (this.displays.visible && this.displays.mode !== 'idle') return
    this.displays.close()
    this.displays.show('welcome')
  }
}

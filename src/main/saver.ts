import fs from 'node:fs'
import path from 'node:path'
import type { SaverStatus } from '../shared/api'
import { STORE } from '../shared/store'
import { applySaver, nativeReady, regDelete, regRead, regWrite } from './win32'

/* Registers the bundled .scr as the Windows screensaver of the current user, and puts the old one back when turned off. */
const DESKTOP = 'Control Panel\\Desktop'
const BACKUP = 'Software\\AmbientDisplay'
const NAMES = ['SCRNSAVE.EXE', 'ScreenSaveActive', 'ScreenSaveTimeOut', 'ScreenSaverIsSecure'] as const

export const scrPath = () => path.join(path.dirname(process.execPath), 'AmbientDisplay.scr')
const same = (a: string | null) => a !== null && path.win32.normalize(a.replace(/^"|"$/g, '')).toLowerCase() === scrPath().toLowerCase()

export async function saverStatus(): Promise<SaverStatus> {
  if (process.platform !== 'win32') return { supported: false, reason: 'This option needs Windows.', active: false }
  if (STORE) return { supported: false, reason: 'The Microsoft Store version opens by itself from the tray. Windows does not let Store apps set the Windows screensaver.', active: false }
  if (process.env.PORTABLE_EXECUTABLE_FILE) return { supported: false, reason: 'The portable version cannot be a Windows screensaver, because it has no fixed folder. Use the installer version for this.', active: false }
  if (!fs.existsSync(scrPath())) return { supported: false, reason: 'AmbientDisplay.scr is missing from the app folder. Install the app again.', active: false }
  return { supported: true, reason: '', active: same(regRead(DESKTOP, 'SCRNSAVE.EXE')) && regRead(DESKTOP, 'ScreenSaveActive') !== '0' }
}
export async function enableSaver(minutes: number, secure: boolean) {
  if (!nativeReady()) throw new Error('Windows could not be reached to change the screensaver.')
  if (!same(regRead(DESKTOP, 'SCRNSAVE.EXE'))) for (const n of NAMES) regWrite(BACKUP, n, regRead(DESKTOP, n) ?? '')
  const seconds = Math.max(60, Math.round(minutes * 60))
  regWrite(DESKTOP, 'SCRNSAVE.EXE', scrPath())
  regWrite(DESKTOP, 'ScreenSaveActive', '1')
  regWrite(DESKTOP, 'ScreenSaveTimeOut', String(seconds))
  regWrite(DESKTOP, 'ScreenSaverIsSecure', secure ? '1' : '0')
  applySaver(true, seconds, secure)
}
export async function disableSaver() {
  if (!same(regRead(DESKTOP, 'SCRNSAVE.EXE'))) return
  const old: Record<string, string> = {}
  for (const n of NAMES) old[n] = regRead(BACKUP, n) ?? ''
  // Before the registry values, because Windows writes its own ones here.
  applySaver(!!old['SCRNSAVE.EXE'] && old.ScreenSaveActive !== '0', Number(old.ScreenSaveTimeOut) || 900, old.ScreenSaverIsSecure === '1')
  for (const n of NAMES) { if (old[n]) regWrite(DESKTOP, n, old[n]); else regDelete(DESKTOP, n) }
}
/** True if Windows locks this PC through a password-protected screensaver. Keeping the display awake would stop that lock. */
export async function locksWithSaver(): Promise<boolean> {
  for (const k of ['Software\\Policies\\Microsoft\\Windows\\Control Panel\\Desktop', DESKTOP]) {
    if (regRead(k, 'ScreenSaverIsSecure') === '1' && regRead(k, 'ScreenSaveActive') !== '0' && regRead(k, 'SCRNSAVE.EXE')) return true
  }
  return false
}

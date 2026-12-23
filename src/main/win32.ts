import { createRequire } from 'node:module'

/* Small Windows API surface. Everything returns a harmless value on other systems or if a call is unavailable. */
const isWin = process.platform === 'win32'
export interface AppWindow { title: string; left: number; top: number; right: number; bottom: number }
interface Native { appWindows(): AppWindow[]; busy(): boolean; displayRequested(): boolean; applySaver(active: boolean, seconds: number, secure: boolean): void; saverRunning(): boolean; startSaver(): void; read(key: string, name: string): string | null; write(key: string, name: string, value: string): void; remove(key: string, name: string): void }
let native: Native | null | undefined

function load(): Native | null {
  if (native !== undefined) return native
  native = null
  if (!isWin) return native
  try {
    const koffi = createRequire(__filename)('koffi')
    const shell32 = koffi.load('shell32.dll'), powrprof = koffi.load('powrprof.dll'), user32 = koffi.load('user32.dll'), advapi32 = koffi.load('advapi32.dll')
    const queryState = shell32.func('int32_t __stdcall SHQueryUserNotificationState(_Out_ int32_t *state)')
    const powerInfo = powrprof.func('int32_t __stdcall CallNtPowerInformation(int32_t level, void *in, uint32_t inLen, _Out_ uint32_t *out, uint32_t outLen)')
    const spi = user32.func('int32_t __stdcall SystemParametersInfoW(uint32_t action, uint32_t param, void *pv, uint32_t flags)')
    const desktop = user32.func('intptr_t __stdcall GetDesktopWindow()')
    const post = user32.func('int32_t __stdcall PostMessageW(intptr_t window, uint32_t message, uintptr_t w, intptr_t l)')
    // The registry is used directly, not through reg.exe, so that folder names in Bangla survive the console code page.
    const getValue = advapi32.func('int32_t __stdcall RegGetValueW(intptr_t root, str16 key, str16 name, uint32_t flags, void *type, _Out_ uint8_t *data, _Inout_ uint32_t *size)')
    const setValue = advapi32.func('int32_t __stdcall RegSetKeyValueW(intptr_t root, str16 key, str16 name, uint32_t type, str16 data, uint32_t size)')
    const deleteValue = advapi32.func('int32_t __stdcall RegDeleteKeyValueW(intptr_t root, str16 key, str16 name)')
    const dwmapi = koffi.load('dwmapi.dll')
    koffi.proto('int32_t __stdcall AmbientEachWindow(intptr_t window, intptr_t data)')
    const eachWindow = user32.func('int32_t __stdcall EnumWindows(AmbientEachWindow *each, intptr_t data)')
    const isVisible = user32.func('int32_t __stdcall IsWindowVisible(intptr_t window)'), isMinimized = user32.func('int32_t __stdcall IsIconic(intptr_t window)')
    const styleOf = user32.func('int32_t __stdcall GetWindowLongW(intptr_t window, int32_t index)')
    const ownerOf = user32.func('uint32_t __stdcall GetWindowThreadProcessId(intptr_t window, _Out_ uint32_t *process)')
    const titleOf = user32.func('int32_t __stdcall GetWindowTextW(intptr_t window, _Out_ uint8_t *text, int32_t max)'), classOf = user32.func('int32_t __stdcall GetClassNameW(intptr_t window, _Out_ uint8_t *text, int32_t max)')
    const attribute = dwmapi.func('int32_t __stdcall DwmGetWindowAttribute(intptr_t window, uint32_t name, _Out_ uint8_t *value, uint32_t size)')
    const HKCU = -2147483647, TEXT = 2 // REG_SZ, and REG_EXPAND_SZ after its variables are filled in
    native = {
      appWindows() {
        const found: AppWindow[] = [], pid = [0], value = Buffer.alloc(16), text = Buffer.alloc(512)
        eachWindow((w: number) => {
          if (!isVisible(w) || isMinimized(w)) return 1
          // Tool windows, overlays that let clicks through and windows that never take the keyboard are no app windows, unless they ask for a taskbar button.
          const style = styleOf(w, -20)
          if (style & 0x20 || (style & 0x08000080 && !(style & 0x40000))) return 1
          ownerOf(w, pid)
          if (pid[0] === process.pid) return 1
          // Cloaked: hidden by Windows, such as a suspended Store app or a window on another virtual desktop.
          if (attribute(w, 14, value, 4) === 0 && value.readInt32LE(0) !== 0) return 1
          const title = text.toString('utf16le', 0, titleOf(w, text, 256) * 2)
          // The desktop itself, and the parts of Windows such as the lock screen, Start and Search.
          if (!title || /^(Progman|WorkerW|Shell_\w*TrayWnd|Windows\.UI\.Core\.CoreWindow)$/.test(text.toString('utf16le', 0, classOf(w, text, 256) * 2))) return 1
          if (attribute(w, 9, value, 16) !== 0) return 1 // the visible frame, without the invisible border
          found.push({ title, left: value.readInt32LE(0), top: value.readInt32LE(4), right: value.readInt32LE(8), bottom: value.readInt32LE(12) })
          return 1
        }, 0)
        return found
      },
      // 2 = a full-screen app is running, 3 = full-screen Direct3D, 4 = presentation mode
      busy() { const s = [0]; return queryState(s) === 0 && s[0] >= 2 && s[0] <= 4 },
      // SystemExecutionState (16): bit 2 is set while a program, such as a video player, asks to keep the display on
      displayRequested() { const s = [0]; return powerInfo(16, null, 0, s, 4) === 0 && (s[0] & 2) !== 0 },
      applySaver(active, seconds, secure) {
        const save = 3 // update the profile and tell other programs
        spi(15, seconds, null, save); spi(119, secure ? 1 : 0, null, save); spi(17, active ? 1 : 0, null, save)
      },
      saverRunning() { const b = Buffer.alloc(4); return spi(114, 0, b, 0) !== 0 && b.readInt32LE(0) !== 0 },
      startSaver() { if (!post(desktop(), 0x112, 0xf140, 0)) throw new Error('Windows did not start the screensaver.') }, // WM_SYSCOMMAND, SC_SCREENSAVE
      read(key, name) {
        const data = Buffer.alloc(4096), size = [data.length]
        return getValue(HKCU, key, name, TEXT, null, data, size) === 0 ? data.toString('utf16le', 0, size[0]).replace(/\0+$/, '') : null
      },
      write(key, name, value) {
        const code = setValue(HKCU, key, name, 1, value, (value.length + 1) * 2)
        if (code !== 0) throw new Error(`Windows refused to save ${name} (error ${code}).`)
      },
      remove(key, name) { deleteValue(HKCU, key, name) },
    }
  } catch (e) { console.warn('Windows API is not available:', e) }
  return native
}
export const nativeReady = () => load() !== null
export const userIsBusy = () => { try { const n = load(); return !!n && (n.busy() || n.displayRequested()) } catch { return false } }
/** Windows of other programs that are open, not minimized, in physical pixels. */
export const appWindows = (): AppWindow[] => { try { return load()?.appWindows() ?? [] } catch { return [] } }
export const applySaver = (active: boolean, seconds: number, secure: boolean) => { try { load()?.applySaver(active, seconds, secure) } catch { /* the registry values still apply at next sign-in */ } }

export const saverRunning = () => { try { return load()?.saverRunning() ?? false } catch { return false } }
export const startSaver = () => load()?.startSaver()

/* Text values under HKEY_CURRENT_USER. */
export const regRead = (key: string, name: string) => load()?.read(key, name) ?? null
export const regWrite = (key: string, name: string, value: string) => load()?.write(key, name, value)
export const regDelete = (key: string, name: string) => load()?.remove(key, name)

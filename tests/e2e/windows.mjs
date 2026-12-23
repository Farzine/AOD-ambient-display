/* Checks that need real Windows: the installer, real idle time and mouse input, the registry, the screensaver file, a real
 * lock and live online services. It installs and removes the app for the current user, so run it on a test PC.
 *   node tests/e2e/windows.mjs --setup release/AmbientDisplay-Setup-1.0.0.exe */
import { execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { closeAll, crashes, launch, sampleWeather, sleep, waitFor } from './helper.mjs'

if (process.platform !== 'win32') { console.error('These checks need Windows.'); process.exit(2) }
const at = process.argv.indexOf('--setup')
if (at < 0) { console.error('Add --setup <path of the installer>.'); process.exit(2) }
const setup = path.resolve(process.argv[at + 1])
const folder = path.join(fs.realpathSync.native(os.tmpdir()), 'ambient-installed', 'Ambient ঘড়ি') // a Bangla folder name on purpose
const exe = path.join(folder, 'Ambient Display.exe'), scr = path.join(folder, 'AmbientDisplay.scr')
const shots = path.resolve('test-results'); fs.mkdirSync(shots, { recursive: true })

const koffi = createRequire(import.meta.url)('koffi')
const user32 = koffi.load('user32.dll')
const mouseEvent = user32.func('void __stdcall mouse_event(uint32_t flags, int32_t dx, int32_t dy, uint32_t data, uintptr_t extra)')
/** There and back, because a pointer that already rests in a corner of the screen cannot move further into it. */
const moveMouse = async () => { for (let i = 0; i < 12; i++) { const way = i < 6 ? 1 : -1; mouseEvent(1, way * (i % 2 ? 60 : 40), way * 30, 0, 0); await sleep(40) } }

const DESKTOP = 'HKCU:\\Control Panel\\Desktop', RUN = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run'
const ps = (code) => execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `[Console]::OutputEncoding=[Text.Encoding]::UTF8; ${code}`], { encoding: 'utf8' }).trim()
const reg = (key, name) => ps(`(Get-ItemProperty -LiteralPath '${key}' -ErrorAction SilentlyContinue).'${name}'`)
const processes = (text) => Number(ps(`@(Get-CimInstance Win32_Process -Filter "Name='Ambient Display.exe'" | Where-Object { $_.CommandLine -like '*${text}*' }).Count`))
const yes = (v, what) => { if (!v) throw new Error(what) }
const eq = (a, b, what) => yes(a === b, `${what}: got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`)
const start = async (o = {}) => {
  const r = await launch({ exe, ...o, settings: { general: { firstRun: false }, ...o.settings } })
  await waitFor(() => r.app.evaluate(() => !!globalThis.ambientTest), 'the app did not start', 30_000)
  return r
}
const mode = (app) => app.evaluate(() => globalThis.ambientTest.displays.mode)
const change = (app, windows) => app.evaluate((_e, windows) => globalThis.ambientTest.change({ windows }), windows)

class Skip extends Error {}
const checks = [
  ['installs silently', async () => {
    execFileSync(setup, ['/S', `/D=${folder}`], { windowsVerbatimArguments: true, timeout: 180_000 })
    yes(fs.existsSync(exe) && fs.existsSync(scr), 'the app files are missing')
    const entry = ps("Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' | Where-Object DisplayName -like 'Ambient Display*' | ForEach-Object DisplayName")
    yes(entry, 'it is not in the list of installed apps')
    yes(ps("(Get-ChildItem ([Environment]::GetFolderPath('Programs')),([Environment]::GetFolderPath('Desktop')) -Recurse -Filter 'Ambient Display.lnk').Count") >= 2, 'a shortcut is missing')
  }],
  ['shows the dashboard full screen', async () => {
    const { app } = await start()
    const p = await app.firstWindow(); await p.waitForSelector('.dashboard'); await p.evaluate(() => document.fonts.ready); await sleep(2500)
    yes(await app.evaluate(({ BrowserWindow, screen }) => { const b = BrowserWindow.getAllWindows()[0].getBounds(), d = screen.getPrimaryDisplay().bounds; return b.width >= d.width && b.height >= d.height }), 'the window does not cover the screen')
    await p.screenshot({ path: path.join(shots, 'dashboard.png') })
    await app.close()
  }],
  ['opens after one real minute without input and closes on a real mouse movement', async () => {
    const { app } = await start({ args: ['--hidden'], settings: { windows: { idleMinutes: 1, onBattery: true, respectBusy: false, emptyOnly: false } } })
    await moveMouse()
    const t = Date.now()
    await sleep(40_000); eq(await mode(app), null, 'too early')
    await waitFor(async () => (await mode(app)) === 'idle', 'it did not open', 50_000)
    console.log(`     opened after ${Math.round((Date.now() - t) / 1000)} s`)
    await sleep(2500); await moveMouse()
    await waitFor(async () => (await mode(app)) === null, 'it did not close')
    await app.close()
  }],
  ['starts with Windows only while that is turned on', async () => {
    const { app } = await start({ args: ['--hidden'] })
    const entry = () => ps(`(Get-Item '${RUN}').Property | ForEach-Object { (Get-ItemProperty '${RUN}').$_ } | Where-Object { $_ -like '*Ambient Display*' }`)
    eq(entry(), '', 'before')
    await change(app, { autostart: true }); await sleep(500)
    yes(entry().includes(exe) && entry().includes('--hidden'), `wrong start-up entry: ${entry()}`)
    await change(app, { autostart: false }); await sleep(500); eq(entry(), '', 'after turning it off')
    await app.close()
  }],
  ['registers the Windows screensaver and puts the old one back', async () => {
    ps(`Set-ItemProperty '${DESKTOP}' SCRNSAVE.EXE 'C:\\Windows\\System32\\Mystify.scr'; Set-ItemProperty '${DESKTOP}' ScreenSaveTimeOut 1200; Set-ItemProperty '${DESKTOP}' ScreenSaverIsSecure 1; Set-ItemProperty '${DESKTOP}' ScreenSaveActive 1`)
    const { app } = await start({ args: ['--hidden'] })
    await change(app, { idleMinutes: 7, engine: 'windows' }); await sleep(1500)
    eq(reg(DESKTOP, 'SCRNSAVE.EXE'), scr, 'screensaver file'); eq(reg(DESKTOP, 'ScreenSaveTimeOut'), '420', 'time'); eq(reg(DESKTOP, 'ScreenSaverIsSecure'), '1', 'password')
    await change(app, { engine: 'app' }); await sleep(1500)
    eq(reg(DESKTOP, 'SCRNSAVE.EXE'), 'C:\\Windows\\System32\\Mystify.scr', 'old file'); eq(reg(DESKTOP, 'ScreenSaveTimeOut'), '1200', 'old time'); eq(reg(DESKTOP, 'ScreenSaverIsSecure'), '1', 'old password setting')
    await app.close()
  }],
  ['the .scr file starts the display and ends with it', async () => {
    const env = { ...process.env, AMBIENT_DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'ambient-')) }
    fs.writeFileSync(path.join(env.AMBIENT_DATA_DIR, 'weather.json'), JSON.stringify(sampleWeather()))
    let s = spawn(scr, ['/s'], { env })
    await waitFor(() => processes('--screensaver') > 0, 'the display did not start', 20_000)
    s.kill() // what Windows does when the user signs in
    await waitFor(() => processes('--screensaver') === 0, 'the display kept running after the screensaver was ended', 15_000)
    s = spawn(scr, ['/s'], { env }); let ended = false; s.once('exit', () => { ended = true })
    await waitFor(() => processes('--screensaver') > 0, 'the display did not start again', 20_000)
    await sleep(6000); await moveMouse()
    await waitFor(() => ended, 'mouse movement did not end the screensaver', 15_000)
  }],
  ['gets live weather, finds places and reads the online holiday calendar', async () => {
    const { app } = await start({ weather: null })
    const w = await waitFor(() => app.evaluate(() => { const s = globalThis.ambientTest.weather.state; return s.data ?? (s.error ? s : null) }), 'no weather', 30_000)
    yes(!w.error, `weather: ${w.error}`)
    yes(w.current.temp > -5 && w.current.temp < 50 && w.daily.length >= 5, `strange weather: ${JSON.stringify(w)}`)
    console.log(`     Dhaka: ${w.current.temp} °C, ${w.current.text}, ${w.daily.length} days`)
    const found = await app.evaluate(() => globalThis.ambientTest.weather.search('Sylhet'))
    yes(found.some((x) => Math.abs(x.lat - 24.9) < 0.3 && Math.abs(x.lon - 91.87) < 0.3), `Sylhet was not found: ${JSON.stringify(found)}`)
    const h = await app.evaluate(async () => { const { holidays, settings } = globalThis.ambientTest; settings().holidays.source = 'google'; await holidays.update(); return { origin: holidays.state.origin, years: Object.keys(holidays.state.data.years) } })
    console.log(`     ${h.origin}: ${h.years.join(', ')}`)
    const p = app.windows()[0]; if (p) { await sleep(1000); await p.screenshot({ path: path.join(shots, 'live-weather.png') }) }
    await app.close()
  }],
  ['opens behind the lock screen after a real lock', async () => {
    const { app } = await start({ args: ['--hidden'], settings: { windows: { emptyOnly: false } } })
    execFileSync('rundll32.exe', ['user32.dll,LockWorkStation'])
    const seen = await waitFor(() => app.evaluate(() => globalThis.ambientTest.watcher.locked), 'lock', 8000).catch(() => false)
    if (!seen) throw new Skip('this computer did not lock its session')
    eq(await mode(app), 'welcome', 'the display behind the lock screen')
    await app.close()
  }],
  ['uninstalls and leaves nothing behind in Windows', async () => {
    const { app } = await start({ args: ['--hidden'] })
    await change(app, { engine: 'windows', autostart: true }); await sleep(1500); await app.close()
    eq(reg(DESKTOP, 'SCRNSAVE.EXE'), scr, 'screensaver before removal')
    execFileSync(path.join(folder, 'Uninstall Ambient Display.exe'), ['/S'], { timeout: 120_000 })
    await waitFor(() => !fs.existsSync(exe) && !fs.existsSync(scr), 'the files are still there', 60_000)
    await waitFor(() => reg(DESKTOP, 'SCRNSAVE.EXE') === 'C:\\Windows\\System32\\Mystify.scr', 'the old screensaver did not come back', 15_000)
    eq(reg(DESKTOP, 'ScreenSaverIsSecure'), '1', 'old password setting'); eq(reg(DESKTOP, 'ScreenSaveTimeOut'), '1200', 'old time')
    yes(!ps(`(Get-Item '${RUN}').Property | ForEach-Object { (Get-ItemProperty '${RUN}').$_ } | Where-Object { $_ -like '*Ambient Display*' }`), 'the start-up entry is still there')
  }],
]
let failed = 0, skipped = 0
for (const [name, fn] of checks) {
  const t = Date.now()
  try {
    await fn()
    if (crashes.length) throw new Error(`errors in the main process: ${crashes.splice(0).join('\n')}`)
    console.log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`)
  } catch (e) {
    if (e instanceof Skip) { skipped++; console.log(`SKIP ${name}: ${e.message}`) } else { failed++; console.log(`FAIL ${name}\n     ${String(e.message).split('\n').slice(0, 6).join('\n     ')}`) }
  }
  await closeAll()
}
console.log(`${checks.length - failed - skipped} passed, ${failed} failed, ${skipped} could not run, on ${os.version()} ${os.release()}`)
process.exit(failed ? 1 : 0)

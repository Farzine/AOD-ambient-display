import { BrowserWindow, Menu, Tray, app, dialog, globalShortcut, ipcMain, nativeImage, net, protocol, shell } from 'electron'
import { autoUpdater } from 'electron-updater'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { AppState, DisplayMode, Result, UpdateState } from '../shared/api'
import { exportJson, importItems } from '../shared/content'
import { DEFAULTS, DeepPartial, Settings, WALLPAPERS, mergePatch, sanitize } from '../shared/settings'
import { PRIVACY_URL, STORE } from '../shared/store'
import { Displays, PRELOAD, displayInfo } from './displays'
import { disableSaver, enableSaver, saverStatus } from './saver'
import { HolidayService, WeatherService } from './services'
import { readJson, writeAtomic } from './store'
import { Watcher } from './watcher'
import { appWindows, nativeReady, startSaver } from './win32'

const args = process.argv.slice(1).map((a) => a.toLowerCase())
/** Started by AmbientDisplay.scr. Runs beside the tray app, because Windows may use a separate secure desktop. */
const asSaver = args.includes('--screensaver')
const NAME = 'Ambient Display'
const IMAGE = /\.(jpe?g|png|webp|avif|gif|bmp)$/i

app.setName(NAME)
if (!STORE) app.setAppUserModelId('com.farzine.ambientdisplay') // a Store package brings its own
const dataDir = process.env.AMBIENT_DATA_DIR || path.join(app.getPath('appData'), NAME)
app.setPath('userData', dataDir)
app.setPath('sessionData', path.join(dataDir, asSaver ? 'saver-session' : 'session'))
// Chromium would otherwise download a spelling dictionary at the first start, which this app never uses.
app.on('session-created', (s) => { s.setSpellCheckerLanguages([]); s.setSpellCheckerEnabled(false) })
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }])

if (!asSaver && !app.requestSingleInstanceLock()) app.exit(0)
else void app.whenReady().then(start)

const settingsFile = path.join(dataDir, 'settings.json')
const imagesDir = path.join(dataDir, 'images')
let settings: Settings = sanitize(readJson(settingsFile))
let weather: WeatherService
let holidays: HolidayService
let displays: Displays
let watcher: Watcher | null = null
let settingsWindow: BrowserWindow | null = null
let tray: Tray | null = null
let shortcutOk = true
let update: UpdateState = { supported: false, status: 'idle', message: '' }

const state = (): AppState => ({ settings, weather: weather.state, holidays: holidays.state })
const windows = () => [...(displays?.list() ?? []), ...(settingsWindow ? [settingsWindow] : [])]
let queued = false
function broadcast() {
  if (queued) return
  queued = true
  setImmediate(() => { queued = false; for (const w of windows()) if (!w.isDestroyed()) w.webContents.send('state', state()) })
}

let saveTimer: NodeJS.Timeout | null = null
function saveNow() {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = null
  try { writeAtomic(settingsFile, JSON.stringify(settings, null, 2)) } catch (e) { console.error('Settings could not be saved:', e) }
}
function setSettings(next: Settings) {
  const before = settings
  settings = sanitize(next)
  if (!saveTimer) saveTimer = setTimeout(saveNow, 300)
  const a = before.windows, b = settings.windows
  if (a.shortcut !== b.shortcut) bindShortcut()
  if (a.autostart !== b.autostart || a.startHidden !== b.startHidden) applyAutostart()
  if (a.engine !== b.engine || (b.engine === 'windows' && (a.idleMinutes !== b.idleMinutes || a.screensaverSecure !== b.screensaverSecure))) void syncSaver(a.engine)
  if (JSON.stringify([before.weather.place, before.weather.provider]) !== JSON.stringify([settings.weather.place, settings.weather.provider])) void weather.refresh(true)
  broadcast()
}
let saverWork: Promise<Result> = Promise.resolve({ ok: true, message: '' })
function syncSaver(previous: Settings['windows']['engine']): Promise<Result> {
  saverWork = saverWork.then(async () => {
    const w = settings.windows
    try {
      if (w.engine === 'windows') {
        const s = await saverStatus()
        if (!s.supported) { setSettings(mergePatch(settings, { windows: { engine: previous === 'windows' ? 'app' : previous } })); return { ok: false, message: s.reason } }
        await enableSaver(w.idleMinutes, w.screensaverSecure)
        return { ok: true, message: 'The Windows screensaver now shows this display.' }
      }
      if (process.platform === 'win32') await disableSaver()
      return { ok: true, message: 'The Windows screensaver was set back to what it was before.' }
    } catch (e) { return { ok: false, message: `Windows did not accept the screensaver setting: ${(e as Error).message}` } }
  })
  return saverWork
}
/** Windows only lets a password-protected screensaver show on a locked PC, so this turns that on and starts it. */
async function lockNow(): Promise<Result> {
  const { engine, screensaverSecure } = settings.windows
  if (engine === 'windows' && screensaverSecure) void syncSaver(engine)
  else setSettings(mergePatch(settings, { windows: { engine: 'windows', screensaverSecure: true } }))
  const r = await saverWork
  try { if (r.ok) startSaver() } catch (e) { return fail(e) }
  return r
}
function applyAutostart() {
  if (STORE || process.platform !== 'win32' || !app.isPackaged) return // store/extensions.xml does this for the Store
  app.setLoginItemSettings({ openAtLogin: settings.windows.autostart, path: process.env.PORTABLE_EXECUTABLE_FILE || process.execPath, args: settings.windows.startHidden ? ['--hidden'] : ['--show'] })
}
function bindShortcut() {
  globalShortcut.unregisterAll()
  const s = settings.windows.shortcut
  shortcutOk = true
  if (!s) return
  try { shortcutOk = globalShortcut.register(s, () => (displays.visible ? displays.close() : displays.show('manual'))) } catch { shortcutOk = false }
}

/* ---------- app:// ---------- */
const MIME: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', woff: 'font/woff', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif', bmp: 'image/bmp' }
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src app: data: blob:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
const inside = (root: string, name: string) => { const f = path.resolve(root, name); return f.startsWith(path.resolve(root) + path.sep) ? f : null }
async function serve(req: Request): Promise<Response> {
  const u = new URL(req.url)
  const name = decodeURIComponent(u.pathname.slice(1))
  const file = u.host === 'ambient' ? inside(path.join(__dirname, '..', 'renderer'), name || 'index.html')
    : u.host === 'wallpaper' ? inside(path.join(app.getAppPath(), 'assets', 'wallpapers'), name)
    : u.host === 'image' && IMAGE.test(name) ? inside(imagesDir, name)
    : u.host === 'folder' && IMAGE.test(name) && settings.background.slideshow.folder ? inside(settings.background.slideshow.folder, name) : null
  if (!file) return new Response('Not found', { status: 404 })
  try {
    const body = await fs.promises.readFile(file)
    return new Response(new Uint8Array(body), { headers: { 'content-type': MIME[path.extname(file).slice(1).toLowerCase()] ?? 'application/octet-stream', 'content-security-policy': CSP, 'cache-control': u.host === 'ambient' ? 'no-cache' : 'max-age=3600' } })
  } catch { return new Response('Not found', { status: 404 }) }
}
const imagesIn = (dir: string) => { try { return fs.readdirSync(dir).filter((f) => IMAGE.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) } catch { return [] } }

/* ---------- windows and tray ---------- */
function openSettings() {
  if (settingsWindow) { if (settingsWindow.isMinimized()) settingsWindow.restore(); settingsWindow.show(); settingsWindow.focus(); return }
  if (displays.visible) displays.close()
  const w = new BrowserWindow({
    width: 1280, height: 820, minWidth: 980, minHeight: 640, show: false, title: `${NAME} settings`, backgroundColor: '#0b1220', icon: iconPath(),
    webPreferences: { preload: PRELOAD, sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false, additionalArguments: ['--view=settings', '--mode=manual'] },
  })
  settingsWindow = w
  w.setMenu(null)
  w.once('ready-to-show', () => w.show())
  w.on('closed', () => { settingsWindow = null; maybeQuit() })
  // Lets the font list show what is installed on this PC.
  w.webContents.session.setPermissionRequestHandler((_c, p, done) => done((p as string) === 'local-fonts'))
  w.webContents.session.setPermissionCheckHandler((_c, p) => (p as string) === 'local-fonts')
  void w.loadURL('app://ambient/index.html')
}
const iconPath = () => path.join(app.getAppPath(), 'build', 'icon.png')
function maybeQuit() { if (!settings.general.closeToTray && !settingsWindow && !displays.visible) app.quit() }
function buildTray() {
  if (!tray) {
    tray = new Tray(nativeImage.createFromPath(iconPath()).resize({ width: 32, height: 32, quality: 'best' }))
    tray.setToolTip(NAME)
    tray.on('click', () => (displays.visible ? displays.close() : displays.show('manual')))
  }
  const paused = !!watcher && Date.now() < watcher.pausedUntil
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Show display', click: () => displays.show('manual') },
    ...(STORE ? [] : [{ label: 'Lock PC and show display', click: () => void lockNow().then((r) => { if (!r.ok) void dialog.showMessageBox({ type: 'info', title: NAME, message: r.message }) }) }]),
    { label: 'Settings', click: openSettings },
    { type: 'separator' },
    { label: paused ? 'Turn automatic display back on' : 'Pause automatic display for 1 hour', click: () => { watcher!.pausedUntil = paused ? 0 : Date.now() + 3_600_000; buildTray(); if (!paused) setTimeout(buildTray, 3_600_500) } },
    { label: 'Refresh weather', click: () => void weather.refresh(true) },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]))
}

/* ---------- updates ---------- */
function setUpdate(status: UpdateState['status'], message: string) {
  update = { ...update, status, message }
  for (const w of windows()) w.webContents.send('update', update)
}
function setupUpdates() {
  update.supported = process.platform === 'win32' && app.isPackaged && !STORE && !process.env.PORTABLE_EXECUTABLE_FILE
  if (!update.supported) { update.message = 'Automatic updates work in the installed Windows version.'; return }
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.on('update-not-available', () => setUpdate('none', 'You have the latest version.'))
  autoUpdater.on('update-available', (i) => setUpdate('downloading', `Downloading version ${i.version}.`))
  autoUpdater.on('update-downloaded', (i) => setUpdate('ready', `Version ${i.version} is ready to install.`))
  autoUpdater.on('error', (e) => setUpdate('error', `The update check failed: ${e.message.split('\n')[0]}`))
  setTimeout(() => { if (settings.general.autoUpdate && settings.general.updateFeed) void checkUpdate() }, 60_000)
}
async function checkUpdate(): Promise<UpdateState> {
  const url = settings.general.updateFeed.trim()
  if (!update.supported) return update
  if (!/^https:\/\//i.test(url)) { setUpdate('error', 'Enter an update address that starts with https://'); return update }
  setUpdate('checking', 'Checking for updates.')
  autoUpdater.setFeedURL({ provider: 'generic', url })
  await autoUpdater.checkForUpdates().catch(() => undefined)
  return update
}

/* ---------- requests from the windows ---------- */
const ok = (message: string): Result => ({ ok: true, message })
const fail = (e: unknown): Result => ({ ok: false, message: (e as Error).message })
const CANCELLED: Result = { ok: false, message: '' }
async function pickFile(name: string, extensions: string[]): Promise<string | null> {
  const r = await dialog.showOpenDialog(settingsWindow!, { properties: ['openFile'], filters: [{ name, extensions }] })
  if (r.canceled) return null
  if (fs.statSync(r.filePaths[0]).size > 20_000_000) throw new Error('This file is too large.')
  return fs.readFileSync(r.filePaths[0], 'utf8')
}
async function saveFile(defaultPath: string, text: string): Promise<Result> {
  const r = await dialog.showSaveDialog(settingsWindow!, { defaultPath: path.join(app.getPath('documents'), defaultPath), filters: [{ name: 'JSON', extensions: ['json'] }] })
  if (r.canceled || !r.filePath) return CANCELLED
  fs.writeFileSync(r.filePath, text, 'utf8')
  return ok(`Saved to ${r.filePath}`)
}
/** Windows keeps the files of a Store app in the folder of its package. Other programs, such as Explorer, only find them there. */
const realDataDir = () => { try { return fs.realpathSync.native(dataDir) } catch { return dataDir } }
function handlers() {
  const on = (name: string, fn: (...a: any[]) => unknown) => ipcMain.handle(name, (e, ...a) => {
    if (!e.senderFrame?.url.startsWith('app://ambient/')) throw new Error('Not allowed')
    return fn(...a)
  })
  on('state', state)
  on('patch', (p: DeepPartial<Settings>) => setSettings(mergePatch(settings, p)))
  on('reset', (section: string) => {
    if (section === 'all') setSettings({ ...DEFAULTS, general: { ...DEFAULTS.general, firstRun: false } })
    else if (section in DEFAULTS) setSettings({ ...settings, [section]: section === 'general' ? { ...DEFAULTS.general, firstRun: false } : DEFAULTS[section as keyof Settings] })
  })
  on('export-settings', () => saveFile('ambient-display-settings.json', JSON.stringify({ type: 'ambient-display-settings', version: app.getVersion(), settings }, null, 2)))
  on('import-settings', async () => {
    try {
      const raw = await pickFile('Settings', ['json'])
      if (raw === null) return CANCELLED
      let j: any
      try { j = JSON.parse(raw) } catch { throw new Error('This is not a valid settings file.') }
      if (j?.type !== 'ambient-display-settings') throw new Error('This is not a settings file from this app.')
      setSettings(sanitize(j.settings))
      return ok('Settings imported.')
    } catch (e) { return fail(e) }
  })
  on('show', () => displays.show('manual'))
  on('refresh-weather', () => weather.refresh(true))
  on('search-places', async (q: string) => { try { return { places: await weather.search(String(q).slice(0, 100)), error: null } } catch (e) { return { places: [], error: (e as Error).message } } })
  on('weather-key', async (k: string) => {
    weather.setKey(String(k))
    await weather.refresh(true)
    return weather.state.error ? { ok: false, message: weather.state.error } : ok(k ? 'The key works.' : 'The key was removed.')
  })
  on('has-weather-key', () => !!weather.key())
  on('update-holidays', async () => { try { await holidays.update(); return ok('Holiday data updated.') } catch (e) { return fail(e) } })
  on('import-holidays', async () => {
    try {
      const raw = await pickFile('Holiday data', ['json', 'ics'])
      if (raw === null) return CANCELLED
      holidays.apply(raw, 'Imported file')
      return ok('Holiday data imported.')
    } catch (e) { return fail(e) }
  })
  on('reset-holidays', () => { holidays.reset(); return ok('Back to the built-in holiday list.') })
  on('add-images', async () => {
    const r = await dialog.showOpenDialog(settingsWindow!, { properties: ['openFile', 'multiSelections'], filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp'] }] })
    if (r.canceled) return []
    fs.mkdirSync(imagesDir, { recursive: true })
    return r.filePaths.filter((f) => IMAGE.test(f)).map((f) => { const n = `${randomUUID().slice(0, 8)}-${path.basename(f)}`; fs.copyFileSync(f, path.join(imagesDir, n)); return n })
  })
  on('list-images', () => imagesIn(imagesDir))
  on('remove-image', (n: string) => {
    const f = inside(imagesDir, String(n))
    if (f && IMAGE.test(f)) fs.rmSync(f, { force: true })
    if (settings.background.image === n) setSettings(mergePatch(settings, { background: { image: '', type: settings.background.type === 'image' ? 'wallpaper' : settings.background.type } }))
  })
  on('choose-folder', async () => {
    const r = await dialog.showOpenDialog(settingsWindow!, { properties: ['openDirectory'] })
    return r.canceled ? null : r.filePaths[0]
  })
  on('slides', () => {
    const s = settings.background.slideshow
    if (s.source === 'wallpapers') return WALLPAPERS.map((w) => `app://wallpaper/${w.id}.jpg`)
    return s.source === 'images' ? imagesIn(imagesDir).map((f) => `app://image/${encodeURIComponent(f)}`) : s.folder ? imagesIn(s.folder).map((f) => `app://folder/${encodeURIComponent(f)}`) : []
  })
  on('import-learning', async () => {
    try {
      const raw = await pickFile('Learning content', ['json', 'csv', 'txt'])
      if (raw === null) return CANCELLED
      const r = importItems(raw, settings.learning.items)
      setSettings(mergePatch(settings, { learning: { items: r.items } }))
      return ok(`${r.added} added${r.skipped ? `, ${r.skipped} skipped because they were empty or already there` : ''}.`)
    } catch (e) { return fail(e) }
  })
  on('export-learning', () => saveFile('ambient-display-learning.json', exportJson(settings.learning.items)))
  on('displays', displayInfo)
  on('saver', saverStatus)
  on('set-saver', async (enable: boolean) => {
    const before = settings.windows.engine
    const want = enable ? 'windows' : 'app'
    if (before === want) return syncSaver(before)
    setSettings(mergePatch(settings, { windows: { engine: want } }))
    return saverWork
  })
  on('lock-now', lockNow)
  on('open-startup', () => shell.openExternal('ms-settings:startupapps'))
  on('shortcut-ok', () => shortcutOk)
  on('info', () => ({ version: app.getVersion(), electron: process.versions.electron, portable: !!process.env.PORTABLE_EXECUTABLE_FILE, platform: process.platform, dataFolder: realDataDir() }))
  on('update-state', () => update)
  on('check-update', checkUpdate)
  on('install-update', () => { if (update.status === 'ready') autoUpdater.quitAndInstall() })
  on('open-data', () => shell.openPath(realDataDir()))
  on('open-link', (u: string) => { if (['https://open-meteo.com/', 'https://openweathermap.org/api', 'https://openweathermap.org/', PRIVACY_URL].includes(u)) return shell.openExternal(u) })
  ipcMain.on('exit', () => { if (asSaver) app.exit(0); else { displays.close(); maybeQuit() } })
  ipcMain.on('fullscreen', (e) => displays.toggleFullscreen(BrowserWindow.fromWebContents(e.sender)))
  ipcMain.on('settings', () => { if (!asSaver) openSettings() })
}

function open(argv: string[]) {
  if (argv.includes('--settings')) openSettings()
  else if (!argv.includes('--hidden') && !(argv.includes('--startup') && settings.windows.startHidden)) displays.show('manual')
}

async function start() {
  protocol.handle('app', serve)
  app.on('web-contents-created', (_e, c) => {
    c.setWindowOpenHandler(() => ({ action: 'deny' }))
    c.on('will-navigate', (e) => e.preventDefault())
  })
  weather = new WeatherService(dataDir, () => settings, broadcast)
  holidays = new HolidayService(dataDir, () => settings, broadcast)
  displays = new Displays(() => settings, (visible) => { if (visible) void weather.refresh(); else if (asSaver) app.exit(0) })
  handlers()
  app.on('window-all-closed', () => { if (asSaver) app.quit() }) // otherwise the tray keeps the app running

  if (asSaver) { displays.show('screensaver' satisfies DisplayMode); setInterval(() => void weather.refresh(), 60_000); return }

  watcher = new Watcher(() => settings, displays, () => void weather.refresh())
  buildTray()
  bindShortcut()
  setupUpdates()
  applyAutostart()
  app.on('second-instance', (_e, argv) => open(argv.map((a) => a.toLowerCase())))
  app.on('before-quit', () => { if (saveTimer) saveNow() })
  app.on('will-quit', () => globalShortcut.unregisterAll())
  // Weather is only fetched while something can show it, which keeps the hidden app quiet.
  setInterval(() => { if (windows().length) void weather.refresh() }, 60_000)
  setInterval(() => void holidays.autoUpdate(), 3_600_000)
  setTimeout(() => void holidays.autoUpdate(), 20_000)
  open(args)
  // Only for the automated tests, which start the app with a separate data folder.
  if (process.env.AMBIENT_TEST === '1') Object.assign(globalThis, { ambientTest: { displays, watcher, weather, holidays, nativeReady, appWindows, settings: () => settings, change: (p: DeepPartial<Settings>) => setSettings(mergePatch(settings, p)), net } })
}

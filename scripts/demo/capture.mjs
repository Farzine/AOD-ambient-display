/* Takes the pictures for the demo video, the Store and the README from the packaged Store app.
 *   node scripts/demo/capture.mjs <output folder>   (after npm run dist:store) */
import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { launch, sleep, waitFor } from '../../tests/e2e/helper.mjs'

const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true })
const exe = path.resolve('release/store/win-unpacked/Ambient Display.exe')
const { outputFiles } = await build({ entryPoints: ['src/shared/settings.ts'], bundle: true, format: 'esm', write: false, define: { __STORE__: 'true' } })
const { THEMES } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

// Bangla New Year's Day of 2027, a quarter to eight in the evening, with typical weather for that week.
const now = new Date(2027, 3, 14, 19, 45)
const date = (n) => `2027-04-${14 + n}`
const weather = {
  fetchedAt: now.getTime() - 4 * 60_000, provider: 'Open-Meteo', place: 'Dhaka', lat: 23.8103, lon: 90.4125,
  current: { temp: 28.4, feels: 31, humidity: 68, wind: 11.2, pressure: 1008.4, sky: 'partly', text: 'Partly cloudy', day: false },
  daily: [['partly', 34, 25], ['clear', 35, 25], ['thunder', 32, 24], ['rain', 30, 23], ['partly', 33, 24], ['clear', 34, 25]].map(([sky, max, min], i) => ({ date: date(i), max, min, sky, rain: 10 * i })),
}
const settings = { general: { firstRun: false }, holidays: { source: 'none' }, learning: { order: 'daily' }, windows: { idleMinutes: 240 } }
const args = ['--proxy-server=127.0.0.1:9'] // no live data, so that every run gives the same pictures

async function view(extra, ready, width, height) {
  const { app } = await launch({ exe, args: [...args, ...extra], settings, weather })
  await waitFor(() => app.evaluate(() => !!globalThis.ambientTest), 'start')
  const p = await waitFor(() => app.windows()[0], 'window')
  await p.waitForSelector(ready)
  await p.clock.setFixedTime(now); await p.reload(); await p.waitForSelector(ready)
  const cdp = await app.context().newCDPSession(p)
  const size = (scale) => cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false })
  const shot = async (name, clip) => {
    const type = name.endsWith('.png') ? 'png' : 'jpeg'
    const { data } = await cdp.send('Page.captureScreenshot', { format: type, quality: type === 'jpeg' ? 93 : undefined, clip: clip && { ...clip, scale: 1 }, captureBeyondViewport: false })
    fs.writeFileSync(path.join(out, name), Buffer.from(data, 'base64'))
  }
  const change = async (c) => { await app.evaluate((_e, c) => globalThis.ambientTest.change(c), c); await sleep(1900); await p.evaluate(() => document.fonts.ready) }
  return { app, p, cdp, size, shot, change }
}

async function display() {
  const { app, p, cdp, size, shot, change } = await view([], '.dashboard', 1920, 1080)
  await size(2); await sleep(1500)
  await p.addStyleTag({ content: '*{cursor:none!important}.toolbar{display:none!important}' })
  await shot('full-midnight-blue.jpg')
  // Every panel alone on a transparent ground, so that the video can move them one by one.
  await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
  const only = await p.addStyleTag({ content: 'html,body,#root,#root>*,.dashboard{background:transparent!important}.dashboard>.bg-black{display:none!important}.widget{visibility:hidden}.widget.solo,.widget.solo *{visibility:visible}' })
  const boxes = {}
  for (const id of await p.$$eval('.widget', (all) => all.map((w) => w.dataset.widget))) {
    const box = await p.evaluate((id) => {
      for (const w of document.querySelectorAll('.widget')) w.classList.toggle('solo', w.dataset.widget === id)
      const b = document.querySelector(`.widget-${id}`).getBoundingClientRect(), m = 26
      const x = Math.max(0, Math.floor(b.x - m)), y = Math.max(0, Math.floor(b.y - m))
      return { x, y, width: Math.min(1920, Math.ceil(b.right + m)) - x, height: Math.min(1080, Math.ceil(b.bottom + m)) - y }
    }, id)
    boxes[id] = box; await sleep(120); await shot(`panel-${id}.png`, box)
  }
  fs.writeFileSync(path.join(out, 'data.js'), `window.BOXES = ${JSON.stringify(boxes)}\nwindow.THEMES = ${JSON.stringify(THEMES.map(({ id, name }) => ({ id, name })))}\n`)
  await only.evaluate((e) => e.remove()); await cdp.send('Emulation.setDefaultBackgroundColorOverride', {})
  await size(1.5)
  for (const t of THEMES) if (t.id !== 'midnight-blue') { await change({ ...t.look, themes: { active: t.id } }); await shot(`full-${t.id}.jpg`) }
  await app.close()
}

async function settingsWindow() {
  const { app, p, size, shot, change } = await view(['--settings'], 'nav button', 1280, 760)
  await size(2)
  await app.evaluate(() => { globalThis.ambientTest.watcher.idleSeconds = () => 0 }); await change({ windows: { idleMinutes: 5 } })
  const go = async (n) => { await p.locator('nav').getByRole('button', { name: n, exact: true }).click(); await sleep(900) }
  const spots = {}
  const spot = async (key, target) => { const b = await target.boundingBox(); spots[key] = [Math.round(b.x + b.width / 2), Math.round(b.y + b.height / 2)] }
  await go('Themes'); await spot('themes', p.locator('nav').getByRole('button', { name: 'Themes', exact: true })); await shot('set-themes-0.jpg')
  for (const [i, name] of ['Nature', 'Modern Gradient', 'Glassmorphism'].entries()) {
    const b = p.getByRole('button', { name }); await b.scrollIntoViewIfNeeded(); await spot(`theme${i}`, b); await b.click(); await sleep(1300); await shot(`set-themes-${i + 1}.jpg`)
  }
  const apply = p.getByRole('button', { name: 'Apply' }); await spot('apply', apply); await apply.click(); await sleep(900); await shot('set-themes-4.jpg')
  await change({ ...THEMES[0].look, themes: { active: 'midnight-blue' } })
  await go('Calendars'); await p.getByLabel('Bangla calendar font').scrollIntoViewIfNeeded(); await sleep(400); await shot('set-calendars.jpg')
  await go('Display and layout'); await shot('set-layout.jpg')
  await go('Windows integration'); await shot('set-windows.jpg')
  fs.writeFileSync(path.join(out, 'spots.js'), `window.SPOTS = ${JSON.stringify(spots)}\n`)
  await app.close()
}
await Promise.all([display(), settingsWindow()])
process.exit(0)

/* Renders film.html. Needs Microsoft Edge and ffmpeg.
 *   node scripts/demo/render.mjs <shots> <music.wav> <out.mp4>       the whole video, 1920 x 1080 at 60 frames a second
 *   node scripts/demo/render.mjs <shots> --at 1,6.5,12 <folder>      single pictures, for a quick look */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const FPS = 60, WORKERS = 4
const [shots, music, ...rest] = process.argv.slice(2)
const film = `${pathToFileURL(path.join(import.meta.dirname, 'film.html')).href}?shots=${encodeURIComponent(pathToFileURL(path.resolve(shots)).href)}`
const browser = await chromium.launch({ channel: 'msedge', args: ['--allow-file-access-from-files', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force-color-profile=srgb'] })
async function open() {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  page.on('pageerror', (e) => { console.error(e.message); process.exit(1) })
  await page.goto(film)
  const length = await page.evaluate(() => window.ready)
  const cdp = await page.context().newCDPSession(page)
  const frame = async (t, file) => {
    await page.evaluate((t) => new Promise((done) => { window.seek(t); requestAnimationFrame(() => done()) }), t)
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96, optimizeForSpeed: true })
    await fs.promises.writeFile(file, Buffer.from(data, 'base64'))
  }
  return { length, frame }
}

if (music === '--at') {
  const [times, folder] = rest; fs.mkdirSync(folder, { recursive: true })
  const { frame } = await open()
  for (const t of times.split(',')) await frame(Number(t), path.join(folder, `${String(Number(t).toFixed(2)).padStart(5, '0')}.jpg`))
} else {
  const out = path.resolve(rest[0]), frames = `${out}.frames`
  fs.mkdirSync(frames, { recursive: true })
  const pages = await Promise.all(Array.from({ length: WORKERS }, open)), total = Math.round(pages[0].length * FPS)
  let next = 0
  await Promise.all(pages.map(async ({ frame }) => { while (next < total) { const n = next++; await frame(n / FPS, path.join(frames, `${String(n).padStart(5, '0')}.jpg`)) } }))
  // What Partner Center asks for: H.264 High, 4:2:0, AAC-LC at 48 kHz and 384 kbit/s, about -16 LUFS.
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(frames, '%05d.jpg'), '-i', music,
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '15', '-maxrate', '50M', '-bufsize', '60M', '-g', '60', '-bf', '2',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000', '-c:a', 'aac', '-b:a', '384k', '-ac', '2', '-t', String(pages[0].length), '-movflags', '+faststart', out], { stdio: 'inherit' })
  fs.rmSync(frames, { recursive: true }) // only what this run made
}
await browser.close()

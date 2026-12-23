/* Makes everything there is to see: the trailer and pictures for the Store in release/store/media, and the pictures of the
 * README in docs/media. Needs the packaged Store app (npm run dist:store), Microsoft Edge, ffmpeg and Python with numpy.
 *   node scripts/demo/make.mjs [--keep-video]    with the option, only the pictures are made again */
import { execFile, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import { chromium } from 'playwright-core'

const media = path.resolve('release/store/media'), shots = path.join(media, 'source'), docs = path.resolve('docs/media')
for (const d of [shots, docs]) fs.mkdirSync(d, { recursive: true })
const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: ['ignore', 'ignore', 'inherit'] })
const ff = (...args) => run('ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', ...args)
const trailer = path.join(media, 'trailer.mp4')

const video = !process.argv.includes('--keep-video'), music = path.join(shots, 'music.wav'), start = promisify(execFile)
await Promise.all([start('node', ['scripts/demo/capture.mjs', shots]), video && start('python', ['scripts/demo/music.py', music])])
if (video) run('node', 'scripts/demo/render.mjs', shots, music, trailer)

/* Store: PNG pictures without added text, as Partner Center asks for. */
const pictures = [['1-display', 'full-midnight-blue'], ['2-aurora', 'full-aurora'], ['3-bangladesh-night', 'full-bangladesh-night'], ['4-glassmorphism', 'full-glassmorphism'], ['5-themes', 'set-themes-3'], ['6-calendars', 'set-calendars'], ['7-layout', 'set-layout'], ['8-windows', 'set-windows']]
for (const [name, from] of pictures) ff('-i', path.join(shots, `${from}.jpg`), '-vf', from.startsWith('full') ? 'scale=1920:1080:flags=lanczos' : 'null', path.join(media, `${name}.png`))
ff('-ss', '33.5', '-i', trailer, '-frames:v', '1', path.join(media, 'trailer-thumbnail.png'))
fs.copyFileSync('store/images/app-tile-300.png', path.join(media, 'app-tile-300.png'))

/* Hero art: the moon of the wallpaper becomes the clock of the icon. No words, which is a rule of the Store. */
const b64 = (f, type) => `data:${type};base64,${fs.readFileSync(f).toString('base64')}`
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
await page.setContent(`<style>body{margin:0;background:url(${b64('assets/wallpapers/moonlit-river.jpg', 'image/jpeg')}) 0 0/cover}svg{position:absolute;left:1284px;top:-130px;width:760px;height:760px}</style>
<svg viewBox="0 0 512 512"><defs><radialGradient id="m" cx=".4" cy=".32" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#e9effc"/><stop offset="1" stop-color="#b9c9ea"/></radialGradient>
<radialGradient id="h"><stop offset=".5" stop-color="#bcd6ff" stop-opacity=".5"/><stop offset="1" stop-color="#bcd6ff" stop-opacity="0"/></radialGradient></defs>
<circle cx="256" cy="256" r="250" fill="url(#h)"/><circle cx="256" cy="256" r="150" fill="url(#m)"/>
<g stroke="#14306f" stroke-linecap="round" fill="none"><path d="M256 134v20M256 358v20M134 256h20M358 256h20" stroke-width="12"/><path d="M256 256L196 210" stroke-width="22"/><path d="M256 256L330 182" stroke-width="16"/></g><circle cx="256" cy="256" r="20" fill="#f42a41"/></svg>`)
await page.screenshot({ path: path.join(media, 'super-hero-art.png') })
await browser.close()

/* README */
for (const [name, from] of [['display', 'full-midnight-blue'], ['aurora', 'full-aurora'], ['bangladesh-night', 'full-bangladesh-night'], ['golden-sunset', 'full-golden-sunset'], ['neon-city', 'full-neon-city'], ['settings-themes', 'set-themes-3'], ['settings-calendars', 'set-calendars'], ['settings-windows', 'set-windows']]) ff('-i', path.join(shots, `${from}.jpg`), '-vf', 'scale=1600:-2:flags=lanczos', '-q:v', '4', path.join(docs, `${name}.jpg`))
ff('-i', trailer, '-vf', 'scale=1280:-2:flags=lanczos,fps=30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', path.join(docs, 'demo.mp4'))
// A silent preview of the best moments: the display appears, the calendars, themes on the beat, the settings.
const parts = [[5, 7.9], [14.8, 16.4], [25, 30], [31.4, 32.6], [36.2, 39]]
const cut = parts.map(([a, b], i) => `[0:v]trim=${a}:${b},setpts=PTS-STARTPTS[v${i}]`).join(';')
ff('-i', trailer, '-filter_complex', `${cut};${parts.map((_, i) => `[v${i}]`).join('')}concat=n=${parts.length}:v=1,fps=10,scale=720:-2:flags=lanczos,hqdn3d=3:3:8:8,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`, path.join(docs, 'demo.gif'))
fs.rmSync(shots, { recursive: true }) // only what this run made

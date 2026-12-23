/* Draws the package icons in build/appx and the Store tile from build/icon.svg. Needs Microsoft Edge. */
import fs from 'node:fs'
import { chromium } from 'playwright-core'

const svg = fs.readFileSync('build/icon.svg', 'utf8')
const jobs = [] // file, width, height, icon size as a part of the height
const scaled = (name, w, h, part, scales) => { for (const s of scales) jobs.push([`build/appx/${name}.scale-${s}.png`, Math.round((w * s) / 100), Math.round((h * s) / 100), part]) }
scaled('StoreLogo', 50, 50, 1, [100, 125, 150, 200, 400])
scaled('Square44x44Logo', 44, 44, 1, [100, 125, 150, 200, 400])
scaled('SmallTile', 71, 71, 0.72, [100, 125, 150, 200, 400])
scaled('Square150x150Logo', 150, 150, 0.6, [100, 125, 150, 200, 400])
scaled('Wide310x150Logo', 310, 150, 0.6, [100, 125, 150, 200, 400])
scaled('LargeTile', 310, 310, 0.56, [100, 125, 150, 200, 400])
for (const n of [16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 80, 96, 256]) for (const form of ['', '_altform-unplated', '_altform-lightunplated']) jobs.push([`build/appx/Square44x44Logo.targetsize-${n}${form}.png`, n, n, 1])
jobs.push(['store/images/app-tile-300.png', 300, 300, 1])

fs.mkdirSync('build/appx', { recursive: true })
fs.mkdirSync('store/images', { recursive: true })
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage()
for (const [file, width, height, part] of jobs) {
  await page.setViewportSize({ width, height })
  const size = Math.round(height * part)
  await page.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;overflow:hidden}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`)
  await page.screenshot({ path: file, omitBackground: true })
}
await browser.close()
console.log(`${jobs.length} images`)

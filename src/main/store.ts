import fs from 'node:fs'
import path from 'node:path'

/** Writes to a temporary file first, so a crash or power cut never leaves half a file behind. */
export function writeAtomic(file: string, text: string) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  fs.writeFileSync(tmp, text, 'utf8')
  try { fs.renameSync(tmp, file) } catch (e) { fs.rmSync(tmp, { force: true }); throw e }
}
export function readJson(file: string): unknown {
  let text: string
  try { text = fs.readFileSync(file, 'utf8') } catch { return undefined }
  try { return JSON.parse(text) } catch {
    // Keep the unreadable file for inspection and carry on with defaults.
    try { fs.renameSync(file, `${file}.damaged`) } catch { /* the folder may be read-only */ }
    return undefined
  }
}

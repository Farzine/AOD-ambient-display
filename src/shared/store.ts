declare const __STORE__: boolean | undefined
/** True in the Microsoft Store build (`npm run dist:store`). Its package keeps registry changes to itself, so it cannot be the
 *  Windows screensaver or use the usual start-up entry, and the Store delivers its updates. */
export const STORE = typeof __STORE__ !== 'undefined' && __STORE__
export const PRIVACY_URL = 'https://github.com/Farzine/bangladesh-ambient-display/blob/main/docs/PRIVACY.md'

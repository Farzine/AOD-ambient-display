import { contextBridge, ipcRenderer } from 'electron'
import type { AmbientApi, AppState, UpdateState } from '../shared/api'

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1]
const call = (name: string) => (...a: unknown[]) => ipcRenderer.invoke(name, ...a) as Promise<any>
const listen = <T,>(name: string) => (cb: (v: T) => void) => {
  const f = (_e: unknown, v: T) => cb(v)
  ipcRenderer.on(name, f)
  return () => { ipcRenderer.removeListener(name, f) }
}
const api: AmbientApi = {
  view: (arg('view') as AmbientApi['view']) ?? 'dashboard',
  mode: (arg('mode') as AmbientApi['mode']) ?? 'manual',
  state: call('state'), onState: listen<AppState>('state'), onUpdate: listen<UpdateState>('update'),
  patch: call('patch'), reset: call('reset'), exportSettings: call('export-settings'), importSettings: call('import-settings'),
  show: call('show'), exit: () => ipcRenderer.send('exit'), toggleFullscreen: () => ipcRenderer.send('fullscreen'), openSettings: () => ipcRenderer.send('settings'),
  refreshWeather: call('refresh-weather'), searchPlaces: call('search-places'), setWeatherKey: call('weather-key'), hasWeatherKey: call('has-weather-key'),
  updateHolidays: call('update-holidays'), importHolidays: call('import-holidays'), resetHolidays: call('reset-holidays'),
  addImages: call('add-images'), listImages: call('list-images'), removeImage: call('remove-image'), chooseFolder: call('choose-folder'), slides: call('slides'),
  importLearning: call('import-learning'), exportLearning: call('export-learning'),
  displays: call('displays'), saver: call('saver'), setSaver: call('set-saver'), lockNow: call('lock-now'), openSaverPanel: call('open-saver-panel'), shortcutOk: call('shortcut-ok'),
  info: call('info'), updateState: call('update-state'), checkUpdate: call('check-update'), installUpdate: call('install-update'), openData: call('open-data'), openLink: call('open-link'),
}
contextBridge.exposeInMainWorld('ambient', api)

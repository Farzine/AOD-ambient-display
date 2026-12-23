import type { HolidayData } from './holidays'
import type { DeepPartial, Settings } from './settings'
import type { Place, Weather } from './weather'

/** manual: opened by the user. idle and screensaver: closes on input. welcome: after unlock or wake, stays until a click or key. */
export type DisplayMode = 'manual' | 'idle' | 'screensaver' | 'welcome'
export interface WeatherState { data: Weather | null; error: string | null; busy: boolean }
export interface HolidayState { data: HolidayData; updatedAt: number | null; error: string | null; origin: string }
export interface AppState { settings: Settings; weather: WeatherState; holidays: HolidayState }
export interface DisplayInfo { id: string; label: string; width: number; height: number; primary: boolean }
export interface SaverStatus { supported: boolean; reason: string; active: boolean }
export interface UpdateState { supported: boolean; status: 'idle' | 'checking' | 'none' | 'downloading' | 'ready' | 'error'; message: string }
export interface AppInfo { version: string; electron: string; portable: boolean; platform: string; dataFolder: string }
export interface Result { ok: boolean; message: string }

export interface AmbientApi {
  view: 'dashboard' | 'settings' | 'blank'
  mode: DisplayMode
  state(): Promise<AppState>
  onState(cb: (s: AppState) => void): () => void
  onUpdate(cb: (s: UpdateState) => void): () => void
  patch(p: DeepPartial<Settings>): Promise<void>
  reset(section: keyof Settings | 'all'): Promise<void>
  exportSettings(): Promise<Result>
  importSettings(): Promise<Result>
  show(): Promise<void>
  exit(): void
  toggleFullscreen(): void
  openSettings(): void
  refreshWeather(): Promise<void>
  searchPlaces(q: string): Promise<{ places: Place[]; error: string | null }>
  setWeatherKey(key: string): Promise<Result>
  hasWeatherKey(): Promise<boolean>
  updateHolidays(): Promise<Result>
  importHolidays(): Promise<Result>
  resetHolidays(): Promise<Result>
  addImages(): Promise<string[]>
  listImages(): Promise<string[]>
  removeImage(name: string): Promise<void>
  chooseFolder(): Promise<string | null>
  slides(): Promise<string[]>
  importLearning(): Promise<Result>
  exportLearning(): Promise<Result>
  displays(): Promise<DisplayInfo[]>
  saver(): Promise<SaverStatus>
  setSaver(on: boolean): Promise<Result>
  lockNow(): Promise<Result>
  openSaverPanel(): Promise<void>
  shortcutOk(): Promise<boolean>
  info(): Promise<AppInfo>
  updateState(): Promise<UpdateState>
  checkUpdate(): Promise<UpdateState>
  installUpdate(): Promise<void>
  openData(): Promise<void>
  openLink(url: string): Promise<void>
}
declare global { interface Window { ambient: AmbientApi } }

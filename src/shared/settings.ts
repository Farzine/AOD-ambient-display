import type { Category, CustomItem } from './content'
import type { HolidayKind, PersonalDay } from './holidays'
import type { Numerals } from './calendars'
import { STORE } from './store'

export type WidgetId = 'clock' | 'date' | 'gregorian' | 'bangla' | 'hijri' | 'weather' | 'holidays' | 'learning'
export const WIDGETS: { id: WidgetId; label: string }[] = [
  { id: 'clock', label: 'Clock' }, { id: 'date', label: 'Date bar' }, { id: 'gregorian', label: 'English calendar' }, { id: 'bangla', label: 'Bangla calendar' },
  { id: 'hijri', label: 'Islamic calendar' }, { id: 'weather', label: 'Weather' }, { id: 'holidays', label: 'Upcoming holidays' }, { id: 'learning', label: 'English learning' },
]
/** Position and size in percent of the screen. */
export interface Box { visible: boolean; x: number; y: number; w: number; h: number }
export type Layout = Record<WidgetId, Box>
const box = (x: number, y: number, w: number, h: number, visible = true): Box => ({ visible, x, y, w, h })

export const LAYOUTS: { id: string; label: string; boxes: Layout }[] = [
  { id: 'classic', label: 'Classic', boxes: { clock: box(25, 4, 50, 21), date: box(20, 25.2, 60, 6.8), gregorian: box(1.4, 33.8, 25.2, 41.8), bangla: box(27.2, 33.8, 24.7, 41.8), hijri: box(52.5, 33.8, 25.1, 41.8), weather: box(78.3, 33.8, 20.4, 41.8), holidays: box(72.6, 77.6, 26.1, 19.6), learning: box(28, 86.6, 43.6, 11) } },
  { id: 'learning', label: 'Learning first', boxes: { clock: box(3, 4, 40, 21), date: box(3, 26, 40, 6.5), learning: box(46, 6, 51, 26), gregorian: box(3, 37, 22.8, 38), bangla: box(26.8, 37, 22.8, 38), hijri: box(50.6, 37, 22.8, 38), weather: box(74.4, 37, 22.6, 38), holidays: box(3, 78, 94, 17) } },
  { id: 'clock', label: 'Clock and weather', boxes: { clock: box(12, 16, 76, 38), date: box(18, 56, 64, 8), weather: box(60, 70, 34, 24), learning: box(6, 74, 50, 16), gregorian: box(3, 34, 22, 38, false), bangla: box(27, 34, 22, 38, false), hijri: box(51, 34, 22, 38, false), holidays: box(75, 5, 22, 26, false) } },
  { id: 'side', label: 'Clock on the side', boxes: { clock: box(3, 8, 44, 24), date: box(3, 33, 44, 7), weather: box(3, 45, 22, 42), holidays: box(26, 45, 21, 42), gregorian: box(50, 6, 23, 40), bangla: box(74, 6, 23, 40), hijri: box(50, 49, 23, 38), learning: box(74, 49, 23, 38) } },
]
/** Used on screens that are taller than wide. */
export const PORTRAIT: Layout = { clock: box(6, 3, 88, 13), date: box(5, 16.5, 90, 5), gregorian: box(4, 23, 45, 21), bangla: box(51, 23, 45, 21), hijri: box(4, 45.5, 45, 21), weather: box(51, 45.5, 45, 21), holidays: box(4, 68, 92, 14), learning: box(4, 84, 92, 12) }

export type BackgroundType = 'solid' | 'gradient' | 'wallpaper' | 'image' | 'dynamic' | 'slideshow'
export type DynamicScene = 'stars' | 'aurora' | 'rain' | 'fireflies' | 'daylight'
export interface Background {
  type: BackgroundType
  solid: string
  gradient: { from: string; via: string; to: string; angle: number }
  wallpaper: string
  image: string
  dynamic: DynamicScene
  slideshow: { source: 'wallpapers' | 'images' | 'folder'; folder: string; minutes: number; shuffle: boolean }
  fit: 'cover' | 'contain'
}
export interface Effects { blur: number; brightness: number; saturation: number; dim: number; overlayColor: string; overlay: number; darkMode: 'off' | 'on' | 'schedule'; darkFrom: string; darkTo: string }
export interface Panels {
  color: string; opacity: number; blur: number; borderColor: string; borderWidth: number; borderOpacity: number; glow: number; radius: number; shadow: number
  padding: number; margin: number; textColor: string; mutedColor: string; accent: string; accentBangla: string; accentHijri: string; holidayColor: string; font: string; textScale: number; widgetOpacity: number; tinted: boolean
}
export interface Clock {
  format: '12' | '24'; seconds: boolean; ampm: boolean; leadingZero: boolean; blink: boolean; numerals: Numerals; font: string; scale: number; weight: number
  color: string; color2: string; style: 'gradient' | 'solid' | 'outline' | 'glow'; transition: 'fade' | 'slide' | 'none'
}
export interface Look { background: Background; effects: Effects; panels: Panels; clock: Pick<Clock, 'font' | 'weight' | 'color' | 'color2' | 'style'> }
export interface SavedTheme { id: string; name: string; look: Look }

export interface Settings {
  general: { applyInstantly: boolean; animations: boolean; closeToTray: boolean; updateFeed: string; autoUpdate: boolean; firstRun: boolean }
  clock: Clock
  date: { english: boolean; weekday: boolean; bangla: boolean; hijri: boolean; format: 'short' | 'long' | 'dmy' }
  calendar: { weekStart: 0 | 1 | 6; weekend: number[]; weekendColor: string; weekendColor2: string; hijriOffset: number; hijriMonth: 'english' | 'arabic' | 'bangla'; hijriNumerals: Numerals; markOccasions: boolean; colorHeader: boolean; textScale: number; /** Empty: the font of the panels. */ fonts: { gregorian: string; bangla: string; hijri: string } }
  holidays: { show: HolidayKind[]; upcoming: number; language: 'english' | 'bangla' | 'both'; source: 'none' | 'google' | 'custom'; url: string; autoUpdate: boolean; personal: PersonalDay[] }
  weather: { provider: 'open-meteo' | 'openweathermap'; place: { name: string; region: string; lat: number; lon: number }; temperature: 'C' | 'F'; wind: 'kmh' | 'ms' | 'mph'; pressure: 'hpa' | 'inhg'; refreshMinutes: number; layout: 'full' | 'compact' | 'wide'; days: number; details: boolean; feelsLike: boolean }
  background: Background
  effects: Effects
  panels: Panels
  learning: { category: Category; rotate: Category[]; mode: 'single' | 'rotate'; order: 'daily' | 'shuffle' | 'sequence'; seconds: number; language: 'both' | 'english' | 'bangla'; notes: boolean; textScale: number; color: string; color2: string; items: CustomItem[] }
  layout: { boxes: Layout; portraitAuto: boolean }
  windows: {
    engine: 'app' | 'windows' | 'off'; idleMinutes: number; exitOn: 'any' | 'click' | 'key'; respectBusy: boolean; /** Never opens by itself over an open app window. */ emptyOnly: boolean; onBattery: boolean; keepAwake: boolean; autostart: boolean; startHidden: boolean
    onLock: boolean; onUnlock: boolean; onWake: 'off' | 'restore' | 'always'; shortcut: string; screensaverSecure: boolean; monitor: string; allMonitors: 'one' | 'all' | 'black'
  }
  themes: { active: string; saved: SavedTheme[] }
}

const NAVY: Panels = {
  color: '#020b24', opacity: 0.74, blur: 8, borderColor: '#8fb8ff', borderWidth: 1.5, borderOpacity: 0.75, glow: 0.45, radius: 18, shadow: 0.45,
  padding: 1, margin: 0, textColor: '#ffffff', mutedColor: '#c9d6f0', accent: '#1e7bff', accentBangla: '#1fa35a', accentHijri: '#6a3fe0', holidayColor: '#ffc24b', font: 'Hind Siliguri', textScale: 1, widgetOpacity: 1, tinted: true,
}
const NIGHT_BG: Background = {
  type: 'wallpaper', solid: '#0a1630', gradient: { from: '#0b1f4d', via: '#1d2a6b', to: '#4b2a7b', angle: 135 }, wallpaper: STORE ? 'moonlit-river' : 'night-lake', image: '', dynamic: 'stars',
  slideshow: { source: 'wallpapers', folder: '', minutes: 10, shuffle: false }, fit: 'cover',
}
const FX: Effects = { blur: 0, brightness: 1, saturation: 1, dim: 0, overlayColor: '#000000', overlay: 0, darkMode: 'off', darkFrom: '22:00', darkTo: '06:00' }
const CLOCK: Look['clock'] = { font: 'Hind Siliguri', weight: 700, color: '#ffffff', color2: '#b5d3ff', style: 'gradient' }

export const THEMES: { id: string; name: string; look: Look }[] = [
  { id: 'midnight-blue', name: 'Midnight Blue', look: { background: NIGHT_BG, effects: FX, panels: NAVY, clock: CLOCK } },
  { id: 'minimal-black', name: 'Minimal Black', look: { background: { ...NIGHT_BG, wallpaper: 'black-silk' }, effects: FX, clock: { font: 'Figtree', weight: 300, color: '#f5f5f5', color2: '#f5f5f5', style: 'solid' },
    panels: { ...NAVY, color: '#0c0d10', opacity: 0.55, blur: 0, borderColor: '#ffffff', borderWidth: 1, borderOpacity: 0.12, glow: 0, radius: 14, shadow: 0, mutedColor: '#b3b6bd', accent: '#4a4d55', accentBangla: '#4a4d55', accentHijri: '#4a4d55', holidayColor: '#e8c37a', tinted: false } } },
  { id: 'nature', name: 'Nature', look: { background: { ...NIGHT_BG, wallpaper: 'tea-garden' }, effects: { ...FX, brightness: 0.82 }, clock: { font: 'Outfit', weight: 600, color: '#ffffff', color2: '#e3f6d5', style: 'gradient' },
    panels: { ...NAVY, color: '#08281b', opacity: 0.72, borderColor: '#c8f0c4', borderOpacity: 0.45, glow: 0.15, radius: 22, mutedColor: '#cfe6d3', accent: '#3a8f5c', accentBangla: '#6d8f2a', accentHijri: '#23828a', holidayColor: '#ffd166' } } },
  { id: 'amoled-dark', name: 'AMOLED Dark', look: { background: { ...NIGHT_BG, type: 'solid', solid: '#000000' }, effects: FX, clock: { font: 'Rajdhani', weight: 600, color: '#e8f1ff', color2: '#e8f1ff', style: 'solid' },
    panels: { ...NAVY, color: '#000000', opacity: 1, blur: 0, borderColor: '#5c6b85', borderWidth: 1, borderOpacity: 0.45, glow: 0, radius: 12, shadow: 0, mutedColor: '#a9b4c6', tinted: false } } },
  { id: 'glassmorphism', name: 'Glassmorphism', look: { background: { ...NIGHT_BG, wallpaper: 'river-sunset' }, effects: { ...FX, brightness: 0.85 }, clock: { font: 'Montserrat', weight: 600, color: '#ffffff', color2: '#ffe3cf', style: 'gradient' },
    panels: { ...NAVY, color: '#2b1a3f', opacity: 0.5, blur: 24, borderColor: '#ffffff', borderWidth: 1, borderOpacity: 0.4, glow: 0, radius: 26, shadow: 0.35, mutedColor: '#ece1f0', accent: '#ef6f6c', accentBangla: '#2f9e77', accentHijri: '#8b5cf6', holidayColor: '#ffd166', tinted: false } } },
  { id: 'modern-gradient', name: 'Modern Gradient', look: { background: { ...NIGHT_BG, wallpaper: 'modern-gradient' }, effects: FX, clock: { font: 'Outfit', weight: 700, color: '#ffffff', color2: '#b9c4ff', style: 'gradient' },
    panels: { ...NAVY, color: '#120b34', opacity: 0.6, blur: 18, borderColor: '#b9b4ff', borderWidth: 1, borderOpacity: 0.4, glow: 0.25, radius: 24, mutedColor: '#d5d2f2', accent: '#0ea5c6', accentBangla: '#12a37a', accentHijri: '#b13bd1', holidayColor: '#ffcf5c' } } },
  { id: 'bangladesh-night', name: 'Bangladesh Night', look: { background: { ...NIGHT_BG, wallpaper: 'bangladesh-night' }, effects: FX, clock: { font: 'Hind Siliguri', weight: 700, color: '#ffffff', color2: '#ffd3d3', style: 'gradient' },
    panels: { ...NAVY, color: '#011a12', opacity: 0.74, borderColor: '#7fe0b4', borderOpacity: 0.5, glow: 0.3, mutedColor: '#cbe8da', accent: '#d92b3c', accentBangla: '#0b8a5b', accentHijri: '#0f766e', holidayColor: '#ffcf5c' } } },
  { id: 'aurora', name: 'Aurora', look: { background: { ...NIGHT_BG, type: 'dynamic', dynamic: 'aurora' }, effects: FX, clock: { font: 'Outfit', weight: 600, color: '#ffffff', color2: '#9ff5d4', style: 'gradient' },
    panels: { ...NAVY, color: '#031a24', opacity: 0.64, blur: 14, borderColor: '#7df0cf', borderWidth: 1, borderOpacity: 0.4, glow: 0.3, radius: 20, mutedColor: '#c4e4e2', accent: '#0e8f80', accentBangla: '#2f9152', accentHijri: '#6d5ae0', holidayColor: '#ffd27a' } } },
  { id: 'deep-space', name: 'Deep Space', look: { background: { ...NIGHT_BG, wallpaper: 'milky-way' }, effects: FX, clock: { font: 'Montserrat', weight: 300, color: '#f4f7ff', color2: '#f4f7ff', style: 'solid' },
    panels: { ...NAVY, color: '#070b1f', opacity: 0.76, blur: 14, borderColor: '#9fb4e8', borderWidth: 1, borderOpacity: 0.35, glow: 0.1, radius: 16, mutedColor: '#c3cde8', accent: '#3b6fd8', accentBangla: '#25806d', accentHijri: '#8a4fd0', holidayColor: '#ffcf70' } } },
  { id: 'rainy-evening', name: 'Rainy Evening', look: { background: { ...NIGHT_BG, type: 'dynamic', dynamic: 'rain' }, effects: FX, clock: { font: 'Figtree', weight: 400, color: '#f2f8fd', color2: '#a9cbe4', style: 'gradient' },
    panels: { ...NAVY, color: '#0f1a26', opacity: 0.66, blur: 10, borderColor: '#9cc3e0', borderWidth: 1, borderOpacity: 0.3, glow: 0, radius: 16, mutedColor: '#c0d0dd', accent: '#377497', accentBangla: '#3f7f70', accentHijri: '#6669ad', holidayColor: '#f4c76a' } } },
  { id: 'firefly-forest', name: 'Firefly Forest', look: { background: { ...NIGHT_BG, type: 'dynamic', dynamic: 'fireflies' }, effects: FX, clock: { font: 'Playfair Display', weight: 600, color: '#fdfbe8', color2: '#d8f08a', style: 'gradient' },
    panels: { ...NAVY, color: '#06180f', opacity: 0.7, blur: 6, borderColor: '#cdeb8b', borderWidth: 1, borderOpacity: 0.35, glow: 0.15, radius: 22, mutedColor: '#d0dfc4', accent: '#5a821e', accentBangla: '#2a8250', accentHijri: '#28777a', holidayColor: '#ffd75e' } } },
  { id: 'living-sky', name: 'Living Sky', look: { background: { ...NIGHT_BG, type: 'dynamic', dynamic: 'daylight' }, effects: FX, clock: { font: 'Outfit', weight: 500, color: '#ffffff', color2: '#ffffff', style: 'solid' },
    panels: { ...NAVY, color: '#0b1830', opacity: 0.74, blur: 16, borderColor: '#ffffff', borderWidth: 1, borderOpacity: 0.35, glow: 0, radius: 24, shadow: 0.3, mutedColor: '#d5e0f2', accent: '#2f74d0', accentBangla: '#24855a', accentHijri: '#7a58d6', holidayColor: '#ffd166' } } },
  { id: 'golden-sunset', name: 'Golden Sunset', look: { background: { ...NIGHT_BG, type: 'gradient', gradient: { from: '#2b1055', via: '#a8385b', to: '#ee8648', angle: 160 } }, effects: FX, clock: { font: 'Montserrat', weight: 700, color: '#ffffff', color2: '#ffd9a8', style: 'gradient' },
    panels: { ...NAVY, color: '#2a0f2e', opacity: 0.7, blur: 0, borderColor: '#ffd0b0', borderWidth: 1, borderOpacity: 0.4, glow: 0.1, radius: 24, mutedColor: '#f0d9dc', accent: '#cf4a33', accentBangla: '#2b8464', accentHijri: '#9a4fd0', holidayColor: '#ffd166' } } },
  { id: 'ocean', name: 'Ocean', look: { background: { ...NIGHT_BG, type: 'gradient', gradient: { from: '#021b34', via: '#045a7d', to: '#0f9c9c', angle: 170 } }, effects: FX, clock: { font: 'Figtree', weight: 600, color: '#ffffff', color2: '#a8ecf5', style: 'gradient' },
    panels: { ...NAVY, color: '#02182b', opacity: 0.7, blur: 0, borderColor: '#8fe3f0', borderWidth: 1, borderOpacity: 0.35, glow: 0.15, radius: 20, mutedColor: '#c3dfe8', accent: '#0b78b5', accentBangla: '#13846a', accentHijri: '#4f63d2', holidayColor: '#ffd27a' } } },
  { id: 'neon-city', name: 'Neon City', look: { background: { ...NIGHT_BG, type: 'gradient', gradient: { from: '#05010f', via: '#1c0640', to: '#02202e', angle: 145 } }, effects: FX, clock: { font: 'Orbitron', weight: 700, color: '#e9fbff', color2: '#00b8e6', style: 'glow' },
    panels: { ...NAVY, color: '#0a0518', opacity: 0.8, blur: 0, borderColor: '#19e3ff', borderOpacity: 0.6, glow: 0.8, radius: 8, shadow: 0, mutedColor: '#c2c8ea', accent: '#0880a0', accentBangla: '#0b855c', accentHijri: '#b423c6', holidayColor: '#ffe14d' } } },
  { id: 'royal-gold', name: 'Royal Gold', look: { background: { ...NIGHT_BG, wallpaper: 'black-silk' }, effects: FX, clock: { font: 'Playfair Display', weight: 600, color: '#fff3d0', color2: '#d4a640', style: 'gradient' },
    panels: { ...NAVY, color: '#14100a', opacity: 0.74, blur: 0, borderColor: '#d9b45b', borderWidth: 1, borderOpacity: 0.55, glow: 0.1, radius: 10, textColor: '#fbf4e2', mutedColor: '#d8c9a5', accent: '#8f6c1e', accentBangla: '#55702a', accentHijri: '#8a4b2a', holidayColor: '#ffd166' } } },
  { id: 'rose-quartz', name: 'Rose Quartz', look: { background: { ...NIGHT_BG, type: 'gradient', gradient: { from: '#3a1230', via: '#8e3b6b', to: '#dd93aa', angle: 150 } }, effects: FX, clock: { font: 'Outfit', weight: 300, color: '#fff5f8', color2: '#fff5f8', style: 'solid' },
    panels: { ...NAVY, color: '#2b0f26', opacity: 0.68, blur: 0, borderColor: '#ffd3e0', borderWidth: 1, borderOpacity: 0.4, glow: 0, radius: 28, shadow: 0.3, mutedColor: '#f0d6e0', accent: '#b83a74', accentBangla: '#357f66', accentHijri: '#7d5bd0', holidayColor: '#ffd58a' } } },
]

const LEARN = { color: '#ffffff', color2: '#cfe2ff' }
export const DEFAULTS: Settings = {
  general: { applyInstantly: true, animations: true, closeToTray: true, updateFeed: '', autoUpdate: true, firstRun: true },
  clock: { format: '12', seconds: false, ampm: true, leadingZero: false, blink: false, numerals: 'latin', scale: 1, transition: 'fade', ...CLOCK },
  date: { english: true, weekday: true, bangla: true, hijri: true, format: 'short' },
  calendar: { weekStart: 0, weekend: [5, 6], weekendColor: '#ff5468', weekendColor2: '#35c6ff', hijriOffset: 0, hijriMonth: 'english', hijriNumerals: 'arabic', markOccasions: true, colorHeader: true, textScale: 1, fonts: { gregorian: '', bangla: '', hijri: '' } },
  holidays: { show: ['public', 'executive', 'national', 'international', 'islamic', 'personal'], upcoming: 3, language: 'both', source: 'google', url: '', autoUpdate: true, personal: [] },
  weather: { provider: 'open-meteo', place: { name: 'Dhaka', region: 'Bangladesh', lat: 23.8103, lon: 90.4125 }, temperature: 'C', wind: 'kmh', pressure: 'hpa', refreshMinutes: 30, layout: 'full', days: 4, details: true, feelsLike: false },
  background: NIGHT_BG,
  effects: FX,
  panels: NAVY,
  learning: { category: 'vocabulary', rotate: ['vocabulary', 'phrases', 'idioms', 'motivation'], mode: 'single', order: 'shuffle', seconds: 60, language: 'both', notes: true, textScale: 1, ...LEARN, items: [] },
  layout: { boxes: LAYOUTS[0].boxes, portraitAuto: true },
  windows: { engine: 'app', idleMinutes: 5, exitOn: 'any', respectBusy: true, emptyOnly: true, onBattery: true, keepAwake: true, autostart: false, startHidden: true, onLock: true, onUnlock: false, onWake: 'restore', shortcut: 'Control+Alt+D', screensaverSecure: true, monitor: 'primary', allMonitors: 'one' },
  themes: { active: 'midnight-blue', saved: [] },
}

type Range = [number, number]
const RANGES: Record<string, Range> = {
  'clock.scale': [0.4, 1.6], 'clock.weight': [100, 900], 'calendar.hijriOffset': [-3, 3], 'calendar.textScale': [0.7, 1.4], 'holidays.upcoming': [1, 12],
  'weather.refreshMinutes': [15, 360], 'weather.days': [2, 7], 'weather.place.lat': [-90, 90], 'weather.place.lon': [-180, 180],
  'effects.blur': [0, 40], 'effects.brightness': [0.2, 1.5], 'effects.saturation': [0, 2], 'effects.dim': [0, 0.95], 'effects.overlay': [0, 1],
  'panels.opacity': [0, 1], 'panels.blur': [0, 40], 'panels.borderWidth': [0, 6], 'panels.borderOpacity': [0, 1], 'panels.glow': [0, 1], 'panels.radius': [0, 48], 'panels.shadow': [0, 1],
  'panels.padding': [0.4, 2], 'panels.margin': [0, 3], 'panels.textScale': [0.7, 1.4], 'panels.widgetOpacity': [0.1, 1], 'learning.seconds': [5, 86400], 'learning.textScale': [0.6, 1.8],
  'background.gradient.angle': [0, 360], 'background.slideshow.minutes': [0.5, 1440], 'windows.idleMinutes': [1, 240],
}
const ENUMS: Record<string, readonly unknown[]> = {
  'clock.format': ['12', '24'], 'clock.numerals': ['latin', 'bangla', 'arabic'], 'clock.style': ['gradient', 'solid', 'outline', 'glow'], 'clock.transition': ['fade', 'slide', 'none'],
  'date.format': ['short', 'long', 'dmy'], 'calendar.weekStart': [0, 1, 6], 'calendar.hijriMonth': ['english', 'arabic', 'bangla'], 'calendar.hijriNumerals': ['latin', 'bangla', 'arabic'],
  'holidays.language': ['english', 'bangla', 'both'], 'holidays.source': ['none', 'google', 'custom'], 'weather.provider': ['open-meteo', 'openweathermap'], 'weather.temperature': ['C', 'F'],
  'weather.wind': ['kmh', 'ms', 'mph'], 'weather.pressure': ['hpa', 'inhg'], 'weather.layout': ['full', 'compact', 'wide'],
  'background.type': ['solid', 'gradient', 'wallpaper', 'image', 'dynamic', 'slideshow'], 'background.dynamic': ['stars', 'aurora', 'rain', 'fireflies', 'daylight'], 'background.slideshow.source': ['wallpapers', 'images', 'folder'], 'background.fit': ['cover', 'contain'],
  'effects.darkMode': ['off', 'on', 'schedule'], 'learning.category': ['vocabulary', 'phrases', 'idioms', 'motivation', 'thoughts', 'jokes', 'facts', 'lessons', 'famous', 'custom'],
  'learning.mode': ['single', 'rotate'], 'learning.order': ['daily', 'shuffle', 'sequence'], 'learning.language': ['both', 'english', 'bangla'],
  'windows.engine': STORE ? ['app', 'off'] : ['app', 'windows', 'off'], 'windows.onWake': ['off', 'restore', 'always'], 'windows.exitOn': ['any', 'click', 'key'], 'windows.allMonitors': ['one', 'all', 'black'],
}
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const COLOR = /^#[0-9a-f]{6}$/i

/** Lays `input` over `base`, keeping only known keys with values of the right type, range and choice. */
function overlay(base: any, input: any, path: string): any {
  if (isObj(base)) {
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(base)) out[k] = overlay(base[k], isObj(input) ? input[k] : undefined, path ? `${path}.${k}` : k)
    return out
  }
  if (input === undefined || input === null) return base
  if (Array.isArray(base)) return Array.isArray(input) ? list(path, input, base) : base
  if (typeof input !== typeof base) return base
  if (typeof base === 'number') {
    if (!Number.isFinite(input)) return base
    if (ENUMS[path]) return ENUMS[path].includes(input) ? input : base
    const boxed = /^layout\.boxes\.\w+\.([xywh])$/.exec(path)
    const [lo, hi] = RANGES[path] ?? (boxed ? (boxed[1] === 'w' || boxed[1] === 'h' ? [3, 100] : [0, 97]) : [-1e9, 1e9])
    return Math.min(hi, Math.max(lo, input))
  }
  if (typeof base === 'string') {
    if (ENUMS[path]) return ENUMS[path].includes(input) ? input : base
    if (COLOR.test(base)) return COLOR.test(input) ? input : base
    if (/dark(From|To)$/.test(path)) return /^([01]\d|2[0-3]):[0-5]\d$/.test(input) ? input : base
    return input.slice(0, 2000)
  }
  return input
}
const str = (v: unknown, n = 600) => (typeof v === 'string' ? v.slice(0, n) : '')
function list(path: string, v: any[], base: any[]): any[] {
  switch (path) {
    case 'calendar.weekend': return [...new Set(v.filter((x) => Number.isInteger(x) && x >= 0 && x <= 6))]
    case 'holidays.show': return ['public', 'executive', 'optional', 'national', 'international', 'islamic', 'personal'].filter((k) => v.includes(k))
    case 'learning.rotate': { const r = v.filter((c) => ENUMS['learning.category'].includes(c)); return r.length ? [...new Set(r)] : base }
    case 'learning.items': return v.filter(isObj).filter((x) => str(x.en) || str(x.bn)).slice(0, 20000).map((x) => ({ id: str(x.id, 60) || globalThis.crypto.randomUUID(), category: ENUMS['learning.category'].includes(x.category) ? x.category : 'custom', en: str(x.en), bn: str(x.bn), note: str(x.note) || undefined }))
    case 'holidays.personal': return v.filter(isObj).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(str(x.date)) && str(x.name)).slice(0, 1000).map((x) => ({ id: str(x.id, 60) || globalThis.crypto.randomUUID(), date: x.date, name: str(x.name, 120), yearly: !!x.yearly }))
    case 'themes.saved': return v.filter(isObj).filter((x) => str(x.name) && isObj(x.look)).slice(0, 100).map((x) => ({ id: str(x.id, 60) || globalThis.crypto.randomUUID(), name: str(x.name, 60), look: sanitizeLook(x.look) }))
    default: return base
  }
}
export const sanitize = (input: unknown, base: Settings = DEFAULTS): Settings => overlay(base, input, '')
function sanitizeLook(look: any): Look {
  const s = sanitize({ background: look.background, effects: look.effects, panels: look.panels, clock: look.clock })
  return lookOf(s)
}
export const lookOf = (s: Settings): Look => ({
  background: s.background, effects: s.effects, panels: s.panels,
  clock: { font: s.clock.font, weight: s.clock.weight, color: s.clock.color, color2: s.clock.color2, style: s.clock.style },
})
export const applyLook = (s: Settings, id: string, look: Look): Settings => ({
  ...s, background: { ...look.background, slideshow: s.background.slideshow, image: look.background.image || s.background.image },
  effects: { ...look.effects, darkMode: s.effects.darkMode, darkFrom: s.effects.darkFrom, darkTo: s.effects.darkTo },
  panels: look.panels, clock: { ...s.clock, ...look.clock }, themes: { ...s.themes, active: id },
})

export type DeepPartial<T> = T extends any[] ? T : T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T
/** Merges a partial change. Lists are replaced as a whole. */
export function mergePatch<T>(base: T, patch: DeepPartial<NoInfer<T>>): T {
  if (!isObj(base) || !isObj(patch)) return (patch === undefined ? base : patch) as T
  const out: any = { ...base }
  for (const k of Object.keys(patch)) if (k in base) out[k] = mergePatch((base as any)[k], (patch as any)[k])
  return out
}

export const WALLPAPERS = [
  // Rebuilt from a picture whose owner is not known, so the Store build leaves it out.
  ...(STORE ? [] : [{ id: 'night-lake', label: 'Moonlit lake' }]),
  { id: 'moonlit-river', label: 'Moonlit river' }, { id: 'river-sunset', label: 'River sunset' }, { id: 'tea-garden', label: 'Tea garden hills' }, { id: 'bangladesh-night', label: 'Bangladesh night' },
  { id: 'milky-way', label: 'Milky Way' }, { id: 'modern-gradient', label: 'Modern gradient' }, { id: 'black-silk', label: 'Black silk' },
]
export const FONTS = ['Hind Siliguri', 'Figtree', 'Inter', 'Outfit', 'Montserrat', 'Rajdhani', 'Orbitron', 'Playfair Display', 'Noto Sans Bengali', 'Noto Serif Bengali', 'Noto Naskh Arabic']

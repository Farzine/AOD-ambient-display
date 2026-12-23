import { ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import type { AppState } from '../../shared/api'
import { DeepPartial, Settings, mergePatch } from '../../shared/settings'
import { Dashboard } from '../Dashboard'
import { useSize } from '../hooks'
import { LayoutEditor } from './LayoutEditor'
import * as P from './pages'
import { Button } from './ui'

export type Edit = (p: DeepPartial<Settings>, preview?: boolean) => void
export interface PageProps { s: Settings; app: AppState; edit: Edit }

const PAGES: [string, string, (p: PageProps) => ReactNode, (keyof Settings)[]][] = [
  ['general', 'General', P.General, ['general']],
  ['clock', 'Clock', P.ClockPage, ['clock', 'date']],
  ['calendar', 'Calendars', P.CalendarPage, ['calendar']],
  ['holidays', 'Bangladesh holidays', P.HolidayPage, ['holidays']],
  ['weather', 'Weather', P.WeatherPage, ['weather']],
  ['background', 'Background and wallpaper', P.BackgroundPage, ['background']],
  ['effects', 'Visual effects', P.EffectsPage, ['effects']],
  ['learning', 'English learning', P.LearningPage, ['learning']],
  ['layout', 'Display and layout', P.LayoutPage, ['layout', 'panels']],
  ['windows', 'Windows integration', P.WindowsPage, ['windows']],
  ['themes', 'Themes', P.ThemesPage, []],
  ['about', 'About', P.AboutPage, []],
]
const LOOK_KEYS = ['background', 'effects', 'panels'] as const
const CLOCK_LOOK = ['font', 'weight', 'color', 'color2', 'style'] as const

export default function SettingsApp() {
  const [app, setApp] = useState<AppState | null>(null)
  const [draft, setDraft] = useState<Settings | null>(null)
  const [page, setPage] = useState('general')
  const editedAt = useRef(0)
  const sync = useRef(0)

  useEffect(() => {
    void window.ambient.state().then(setApp)
    // While a slider is being dragged, the local value leads and the saved state catches up afterwards.
    return window.ambient.onState((n) => setApp((old) => (old && performance.now() - editedAt.current < 500 ? { ...n, settings: old.settings } : n)))
  }, [])

  const edit = useCallback<Edit>((patch, preview = false) => {
    const p: DeepPartial<Settings> = { ...patch }
    if (!p.themes && (LOOK_KEYS.some((k) => p[k]) || CLOCK_LOOK.some((k) => p.clock && k in p.clock))) p.themes = { active: 'custom' }
    setApp((a) => {
      if (!a) return a
      if (draft || preview || !(p.general?.applyInstantly ?? a.settings.general.applyInstantly)) { setDraft(mergePatch(draft ?? a.settings, p)); return a }
      editedAt.current = performance.now()
      void window.ambient.patch(p)
      clearTimeout(sync.current)
      sync.current = window.setTimeout(() => void window.ambient.state().then(setApp), 650)
      return { ...a, settings: mergePatch(a.settings, p) }
    })
  }, [draft])

  const box = useRef<HTMLDivElement>(null)
  const { w } = useSize(box)
  if (!app) return null
  const s = draft ?? app.settings
  const [, title, Page, sections] = PAGES.find((x) => x[0] === page)!
  const ratio = window.screen.width / window.screen.height
  const pw = Math.floor(ratio >= 1 ? w : Math.min(w, 340)), ph = Math.round(pw / ratio)
  const apply = async () => { if (draft) { await window.ambient.patch(draft); setApp(await window.ambient.state()); setDraft(null) } }

  return (
    <div className="grid h-screen grid-cols-[232px_minmax(400px,1fr)_minmax(320px,46%)] bg-[#0c1322] text-slate-200" style={{ fontFamily: '"Segoe UI Variable Text", "Segoe UI", Inter, "Inter Variable", "Hind Siliguri", sans-serif' }}>
      <nav className="overflow-y-auto border-r border-white/10 bg-[#090f1c] p-3" aria-label="Settings categories">
        {PAGES.map(([id, label]) => (
          <button key={id} type="button" aria-current={id === page ? 'page' : undefined} onClick={() => setPage(id)}
            className={`block w-full rounded-lg px-3 py-2 text-left text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${id === page ? 'bg-sky-500/20 font-semibold text-white' : 'text-slate-300 hover:bg-white/[.07]'}`}>{label}</button>
        ))}
      </nav>
      <main key={page} className="overflow-y-auto px-7 py-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="text-[24px] font-semibold text-white">{title}</h1>
          {sections.length > 0 && <Button onClick={() => { setDraft(null); for (const k of sections) void window.ambient.reset(k) }}>Restore defaults</Button>}
        </div>
        <Page s={s} app={app} edit={edit} />
      </main>
      <aside className="flex flex-col gap-4 overflow-y-auto border-l border-white/10 bg-[#090f1c] p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-white">{draft ? 'Preview, not saved yet' : 'Live preview'}</h2>
          <Button onClick={() => void window.ambient.show()} disabled={!!draft}>Open full screen</Button>
        </div>
        <div ref={box} className="flex w-full justify-center">
          {pw > 0 && (
            <div className="relative overflow-hidden rounded-lg ring-1 ring-white/15" style={{ width: pw, height: ph }}>
              <Dashboard app={app} settings={s} width={pw} height={ph} interactive={false} />
              {page === 'layout' && <LayoutEditor s={s} edit={edit} width={pw} height={ph} />}
            </div>
          )}
        </div>
        {page === 'layout' && <p className="text-[13px] text-slate-400">Drag a panel to move it. Drag its bottom right corner to resize it. Arrow keys move the selected panel, and Shift with arrow keys resizes it.</p>}
        {draft && (
          <div className="flex items-center gap-3 rounded-lg bg-sky-500/15 p-3" role="status">
            <span className="flex-1 text-[14px] text-sky-100">These changes are only in the preview.</span>
            <Button onClick={() => setDraft(null)}>Discard</Button>
            <Button kind="primary" onClick={() => void apply()}>Apply</Button>
          </div>
        )}
      </aside>
    </div>
  )
}

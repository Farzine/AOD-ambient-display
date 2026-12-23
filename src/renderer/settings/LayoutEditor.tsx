import { PointerEvent, useEffect, useRef, useState } from 'react'
import { Box, PORTRAIT, Settings, WIDGETS, WidgetId } from '../../shared/settings'
import type { Edit } from './SettingsApp'

const snap = (v: number) => Math.round(v * 2) / 2
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Drag handles on top of the preview. A drag is previewed locally and saved once, on release. */
export function LayoutEditor({ s, edit, width, height }: { s: Settings; edit: Edit; width: number; height: number }) {
  const [sel, setSel] = useState<WidgetId>('clock')
  const [live, setLive] = useState<{ id: WidgetId; box: Box } | null>(null)
  const drag = useRef<{ id: WidgetId; x: number; y: number; from: Box; resize: boolean } | null>(null)
  useEffect(() => setLive(null), [s.layout.boxes])
  if (height > width && s.layout.portraitAuto) return <div className="absolute inset-0 grid place-items-center bg-black/60 p-6 text-center text-[14px]">This screen is upright, so the portrait layout is used. Turn off “Portrait layout on upright screens” to arrange panels yourself.</div>

  const down = (id: WidgetId, resize: boolean) => (e: PointerEvent) => {
    e.preventDefault(); e.stopPropagation()
    ;(e.currentTarget.closest('[data-box]') as HTMLElement).focus()
    e.currentTarget.setPointerCapture(e.pointerId)
    setSel(id)
    drag.current = { id, x: e.clientX, y: e.clientY, from: s.layout.boxes[id], resize }
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = ((e.clientX - d.x) / width) * 100, dy = ((e.clientY - d.y) / height) * 100, f = d.from
    setLive({ id: d.id, box: d.resize ? { ...f, w: clamp(snap(f.w + dx), 6, 100 - f.x), h: clamp(snap(f.h + dy), 5, 100 - f.y) } : { ...f, x: clamp(snap(f.x + dx), 0, 100 - f.w), y: clamp(snap(f.y + dy), 0, 100 - f.h) } })
  }
  const up = () => { if (drag.current && live) edit({ layout: { boxes: { [live.id]: live.box } } }); drag.current = null }
  const nudge = (id: WidgetId, b: Box) => (e: React.KeyboardEvent) => {
    const dx = e.key === 'ArrowLeft' ? -0.5 : e.key === 'ArrowRight' ? 0.5 : 0, dy = e.key === 'ArrowUp' ? -0.5 : e.key === 'ArrowDown' ? 0.5 : 0
    if (!dx && !dy) return
    e.preventDefault()
    edit({ layout: { boxes: { [id]: e.shiftKey ? { w: clamp(b.w + dx, 6, 100 - b.x), h: clamp(b.h + dy, 5, 100 - b.y) } : { x: clamp(b.x + dx, 0, 100 - b.w), y: clamp(b.y + dy, 0, 100 - b.h) } } } })
  }
  return (
    <div className="absolute inset-0" onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; setLive(null) }}>
      {WIDGETS.filter((w) => s.layout.boxes[w.id].visible && PORTRAIT[w.id]).map(({ id, label }) => {
        const b = live?.id === id ? live.box : s.layout.boxes[id]
        return (
          <div key={id} data-box={id} role="button" tabIndex={0} aria-label={`${label}, ${b.x}% from the left, ${b.y}% from the top`} onPointerDown={down(id, false)} onFocus={() => setSel(id)} onKeyDown={nudge(id, b)}
            className={`absolute cursor-move touch-none rounded border outline-none ${sel === id ? 'z-10 border-sky-300 bg-sky-400/25' : 'border-white/40 hover:bg-white/10'}`}
            style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}>
            {sel === id && <span className="absolute left-1 top-1 rounded bg-black/75 px-1.5 text-[11px] leading-4">{label}</span>}
            <i data-resize={id} onPointerDown={down(id, true)} className="absolute -bottom-0.5 -right-0.5 size-3 cursor-nwse-resize rounded-sm bg-white" />
          </div>
        )
      })}
    </div>
  )
}

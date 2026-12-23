import { ReactNode, useEffect, useId, useState } from 'react'

export function Section({ title, hint, children, action }: { title: string; hint?: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="border-b border-white/10 py-6 first:pt-0 last:border-0">
      <div className="mb-3 flex items-baseline justify-between gap-4"><h2 className="text-[17px] font-semibold text-white">{title}</h2>{action}</div>
      {hint && <p className="-mt-1 mb-4 max-w-[62ch] text-[14px] text-slate-400">{hint}</p>}
      <div className="space-y-4">{children}</div>
    </section>
  )
}
function Row({ id, label, hint, children, stack }: { id?: string; label: string; hint?: ReactNode; children: ReactNode; stack?: boolean }) {
  return (
    <div className={stack ? 'space-y-2' : 'flex items-center justify-between gap-6'}>
      <div className="min-w-0"><label htmlFor={id} className="text-[15px] text-slate-100">{label}</label>{hint && <p className="max-w-[56ch] text-[13px] leading-snug text-slate-400">{hint}</p>}</div>
      <div className={stack ? '' : 'shrink-0'}>{children}</div>
    </div>
  )
}
export const Field = Row
const box = 'h-9 rounded-lg border border-white/15 bg-white/[.06] px-3 text-[14px] text-white outline-none focus-visible:border-sky-400'

export function Toggle({ label, hint, value, onChange, disabled }: { label: string; hint?: ReactNode; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const id = useId()
  return (
    <Row id={id} label={label} hint={hint}>
      <button id={id} type="button" role="switch" aria-checked={value} aria-label={label} disabled={disabled} onClick={() => onChange(!value)}
        className={`relative h-6 w-11 rounded-full transition-colors outline-offset-2 focus-visible:outline-2 focus-visible:outline-sky-400 disabled:opacity-40 ${value ? 'bg-sky-500' : 'bg-white/20'}`}>
        <i className={`absolute top-0.5 size-5 rounded-full bg-white transition-[left] ${value ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </Row>
  )
}
export function Slider({ label, hint, value, min, max, step = 1, onChange, format }: { label: string; hint?: ReactNode; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  const id = useId()
  return (
    <Row id={id} label={label} hint={hint}>
      <div className="flex items-center gap-3">
        <input id={id} type="range" className="w-44 accent-sky-500" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
        <output className="w-16 text-right text-[14px] tabular-nums text-slate-300">{format ? format(value) : value}</output>
      </div>
    </Row>
  )
}
export const pct = (v: number) => `${Math.round(v * 100)}%`
export function Choice<T extends string | number>({ label, hint, value, options, onChange }: { label: string; hint?: ReactNode; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  const id = useId()
  return (
    <Row id={id} label={label} hint={hint}>
      <select id={id} className={`${box} max-w-64 [&>option]:bg-slate-900`} value={String(value)} onChange={(e) => onChange(options.find(([v]) => String(v) === e.target.value)![0])}>
        {options.map(([v, l]) => <option key={String(v)} value={String(v)}>{l}</option>)}
      </select>
    </Row>
  )
}
export function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId()
  return (
    <Row id={id} label={label}>
      <div className="flex items-center gap-2">
        <Text value={value} onCommit={(v) => /^#[0-9a-f]{6}$/i.test(v.trim()) && onChange(v.trim().toLowerCase())} className="w-24 font-mono" label={`${label}, hex code`} />
        <input id={id} type="color" className="h-9 w-12 cursor-pointer rounded-lg border border-white/15 bg-transparent p-1" value={value} onChange={(e) => onChange(e.target.value)} />
      </div>
    </Row>
  )
}
/** Saves when the field loses focus or Enter is pressed, not on every key. */
export function Text({ value, onCommit, className = '', placeholder, label, type = 'text' }: { value: string; onCommit: (v: string) => void; className?: string; placeholder?: string; label: string; type?: string }) {
  const [v, set] = useState(value)
  useEffect(() => set(value), [value])
  const commit = () => { if (v !== value) onCommit(v); if (v !== value) setTimeout(() => set((x) => (x === v ? value : x)), 700) }
  return <input type={type} aria-label={label} placeholder={placeholder} className={`${box} ${className}`} value={v} onChange={(e) => set(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
}
export function Button({ children, onClick, kind = 'normal', disabled, title }: { children: ReactNode; onClick: () => void; kind?: 'normal' | 'primary' | 'danger'; disabled?: boolean; title?: string }) {
  const look = kind === 'primary' ? 'bg-sky-500 text-white hover:bg-sky-400' : kind === 'danger' ? 'bg-rose-500/15 text-rose-200 hover:bg-rose-500/30' : 'bg-white/10 text-slate-100 hover:bg-white/20'
  return <button type="button" title={title} disabled={disabled} onClick={onClick} className={`h-9 shrink-0 rounded-lg px-4 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:opacity-40 ${look}`}>{children}</button>
}
export const inputClass = box
/** Runs a request and shows what came back. */
export function useMessage() {
  const [m, set] = useState<{ ok: boolean; message: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<{ ok: boolean; message: string }>) => {
    setBusy(true); set(null)
    try { set(await fn()) } catch (e) { set({ ok: false, message: (e as Error).message }) } finally { setBusy(false) }
  }
  const view = m?.message ? <p role="status" className={`text-[14px] ${m.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{m.message}</p> : null
  return { run, busy, view }
}

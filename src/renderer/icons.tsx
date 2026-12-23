import type { ReactNode, SVGProps } from 'react'
import type { Sky } from '../shared/weather'

const I = ({ children, ...p }: SVGProps<SVGSVGElement> & { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>{children}</svg>
)
type P = SVGProps<SVGSVGElement>
export const CalendarIcon = (p: P) => <I {...p}><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18M8 2.8v4M16 2.8v4" /><path d="M7.5 13.5h.01M12 13.5h.01M16.5 13.5h.01M7.5 17.3h.01M12 17.3h.01M16.5 17.3h.01" strokeWidth="2.4" /></I>
export const LeafIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M12 2.5c2.6 3.2 3.7 6.2 3.7 9 0 2.7-1.2 5.2-3.7 7.5-2.5-2.3-3.7-4.8-3.7-7.5 0-2.8 1.1-5.8 3.7-9z" />
    <path d="M4.2 6.8c2 1 3.3 2.3 3.8 3.9-.3 3 .6 5.7 2.7 8.1-4.7-.9-7.6-4.8-6.5-12zM19.8 6.8c-2 1-3.3 2.3-3.8 3.9.3 3-.6 5.7-2.7 8.1 4.7-.9 7.6-4.8 6.5-12z" opacity=".85" />
    <path d="M1.5 13.2c1.3 0 2.5.2 3.5.8 1 2.3 2.6 4 4.9 5.1-3.9 1.2-7.3-1-8.4-5.9zM22.5 13.2c-1.3 0-2.5.2-3.5.8-1 2.3-2.6 4-4.9 5.1 3.9 1.2 7.3-1 8.4-5.9z" opacity=".7" />
  </svg>
)
export const MosqueIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M11.4 1h1.2v2.3c3.9 1.9 6.7 4.6 6.7 7.7 0 .9-.2 1.7-.6 2.5H5.3c-.4-.8-.6-1.6-.6-2.5 0-3.1 2.8-5.8 6.7-7.7z" />
    <path d="M4 15h16v2H4zM3 18.5h18V22H3z" opacity=".9" />
  </svg>
)
export const PinIcon = (p: P) => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}><path d="M12 2a7.5 7.5 0 0 0-7.5 7.5C4.5 15 12 22 12 22s7.5-7 7.5-12.5A7.5 7.5 0 0 0 12 2zm0 10.3a2.9 2.9 0 1 1 0-5.8 2.9 2.9 0 0 1 0 5.8z" /></svg>
export const DropIcon = (p: P) => <I {...p}><path d="M12 3c3.5 4.3 6 7.3 6 10.7A6 6 0 0 1 6 13.7C6 10.3 8.5 7.3 12 3z" /><path d="M9.3 14.5a2.8 2.8 0 0 0 2.5 2.5" /></I>
export const WindIcon = (p: P) => <I {...p}><path d="M3 8.5h11a2.7 2.7 0 1 0-2.6-3.4M3 12.5h16a2.5 2.5 0 1 1-2.4 3.2M3 16.5h8.5a2.3 2.3 0 1 1-2.2 3" /></I>
export const GaugeIcon = (p: P) => <I {...p}><path d="M5.2 18.5a9 9 0 1 1 13.6 0z" /><path d="M12 13.5l3.5-4M7 12.5h.01M9 8.5h.01M17 13h.01" /></I>
export const LeftIcon = (p: P) => <I strokeWidth="2.6" {...p}><path d="M15 5l-7 7 7 7" /></I>
export const RightIcon = (p: P) => <I strokeWidth="2.6" {...p}><path d="M9 5l7 7-7 7" /></I>
export const GearIcon = (p: P) => <I {...p}><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8l1 2.6 2.3.9 2.5-1.2 1.6 1.6-1.2 2.5.9 2.3 2.6 1v0l-2.6 1-.9 2.3 1.2 2.5-1.6 1.6-2.5-1.2-2.3.9-1 2.6-1-2.6-2.3-.9-2.5 1.2-1.6-1.6 1.2-2.5-.9-2.3-2.6-1 2.6-1 .9-2.3-1.2-2.5 1.6-1.6 2.5 1.2 2.3-.9z" /></I>
export const CloseIcon = (p: P) => <I {...p}><path d="M6 6l12 12M18 6L6 18" /></I>
export const ExpandIcon = (p: P) => <I {...p}><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" /></I>
export const FlagIcon = (p: P) => <I {...p}><path d="M5 21.5V3.5M5 4h14v10H5" /><circle cx="11.5" cy="9" r="2.4" fill="currentColor" /></I>

const Cloud = ({ x = 0, y = 0, s = 1, dark = false }: { x?: number; y?: number; s?: number; dark?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M17 46a12 12 0 0 1-1.5-23.9A17 17 0 0 1 48 19.5 13.5 13.5 0 0 1 47 46z" fill={`url(#${dark ? 'cloud-dark' : 'cloud'})`} /></g>
)
const Moon = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 20})`}><circle r="20" fill="url(#moon)" /><g fill="#9aa3b5" opacity=".45"><circle cx="-6" cy="-7" r="5" /><circle cx="6" cy="-3" r="3.2" /><circle cx="-2" cy="7" r="4" /><circle cx="9" cy="8" r="2.6" /><circle cx="-12" cy="3" r="2.4" /></g></g>
)
const Sun = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 13})`}>{Array.from({ length: 8 }, (_, i) => <rect key={i} x="-1.7" y="-24" width="3.4" height="7.5" rx="1.7" fill="#ffb71e" transform={`rotate(${i * 45})`} />)}<circle r="13" fill="url(#sun)" /></g>
)
const drops = (xs: number[], y: number, l: number) => xs.map((x) => <path key={x} d={`M${x} ${y}l-${l * 0.4} ${l}`} stroke="#4db5ff" strokeWidth="3" strokeLinecap="round" />)

export function WeatherIcon({ sky, day, ...p }: { sky: Sky; day: boolean } & P) {
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label={sky} {...p}>
      <defs>
        <linearGradient id="cloud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#b8c6de" /></linearGradient>
        <linearGradient id="cloud-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9d3e6" /><stop offset="1" stopColor="#74839f" /></linearGradient>
        <radialGradient id="sun" cx=".4" cy=".35"><stop offset="0" stopColor="#fff0a8" /><stop offset="1" stopColor="#ffb300" /></radialGradient>
        <radialGradient id="moon" cx=".4" cy=".35"><stop offset="0" stopColor="#fffdf5" /><stop offset="1" stopColor="#ccd0db" /></radialGradient>
      </defs>
      {sky === 'clear' && (day ? <Sun x={32} y={32} r={15} /> : <Moon x={32} y={32} r={22} />)}
      {sky === 'partly' && <>{day ? <Sun x={25} y={24} r={11} /> : <Moon x={27} y={24} r={18} />}<Cloud x={8} y={17} s={0.85} /></>}
      {sky === 'cloudy' && <><Cloud x={18} y={2} s={0.7} dark /><Cloud x={1} y={11} /></>}
      {sky === 'fog' && <><Cloud x={4} y={-3} s={0.95} />{[46, 53, 60].map((y, i) => <path key={y} d={`M${10 + i * 4} ${y}h${44 - i * 6}`} stroke="#b9c6da" strokeWidth="3.2" strokeLinecap="round" />)}</>}
      {sky === 'drizzle' && <>{day && <Sun x={22} y={17} r={8} />}<Cloud x={3} y={0} s={0.95} />{drops([24, 36, 47], 49, 6)}</>}
      {sky === 'rain' && <><Cloud x={3} y={-3} s={0.95} />{drops([20, 30, 40, 50], 46, 10)}</>}
      {sky === 'heavy-rain' && <><Cloud x={3} y={-5} s={0.95} dark />{drops([18, 27, 36, 45, 53], 43, 15)}</>}
      {sky === 'thunder' && <><Cloud x={3} y={-4} s={0.95} dark /><path d="M34 38l-9 13h7l-3 12 12-16h-7.5l4-9z" fill="#ffc928" />{drops([18, 51], 45, 10)}</>}
      {sky === 'snow' && <><Cloud x={3} y={-3} s={0.95} />{[[20, 50], [32, 55], [44, 50]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill="#e6f1ff" />)}</>}
    </svg>
  )
}

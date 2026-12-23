import '@fontsource/hind-siliguri/300.css'
import '@fontsource/hind-siliguri/400.css'
import '@fontsource/hind-siliguri/500.css'
import '@fontsource/hind-siliguri/600.css'
import '@fontsource/hind-siliguri/700.css'
import '@fontsource/noto-sans-bengali/400.css'
import '@fontsource/noto-sans-bengali/700.css'
import '@fontsource/noto-serif-bengali/400.css'
import '@fontsource/noto-serif-bengali/700.css'
import '@fontsource/noto-naskh-arabic/500.css'
import '@fontsource/noto-naskh-arabic/700.css'
import '@fontsource/rajdhani/400.css'
import '@fontsource/rajdhani/600.css'
import '@fontsource/rajdhani/700.css'
import '@fontsource-variable/figtree'
import '@fontsource-variable/inter'
import '@fontsource-variable/outfit'
import '@fontsource-variable/montserrat'
import '@fontsource-variable/orbitron'
import '@fontsource-variable/playfair-display'
import './styles.css'
import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { Screen } from './Screen'

const SettingsApp = lazy(() => import('./settings/SettingsApp'))
const { view } = window.ambient
document.body.dataset.view = view
createRoot(document.getElementById('root')!).render(
  <StrictMode>{view === 'settings' ? <Suspense><SettingsApp /></Suspense> : <Screen />}</StrictMode>,
)

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { LanguageProvider } from './hooks/useLanguage'

if ('scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual'
}
const navEntry = window.performance?.getEntriesByType?.('navigation')?.[0]
if (navEntry?.type === 'reload' && window.location.hash) {
  window.history.replaceState(null, '', window.location.pathname + window.location.search)
}
if (!window.location.hash) {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  window.addEventListener(
    'load',
    () => {
      if (!window.location.hash) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      }
    },
    { once: true }
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>,
)

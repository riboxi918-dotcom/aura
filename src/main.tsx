import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import App from './App'
import './index.css'
import './buzz.css'
import './download.css'

// Dans l'app installée, une mise à jour du site se fait toute seule :
// on recharge la page dès qu'une nouvelle version est détectée.
const APP_VERSION = 'aura-v2-icon-update-check'
try {
  const seen = localStorage.getItem('aura.appVersion.v1')
  if (seen && seen !== APP_VERSION) {
    localStorage.setItem('aura.appVersion.v1', APP_VERSION)
    if (Capacitor.isNativePlatform()) window.location.reload()
  } else if (!seen) {
    localStorage.setItem('aura.appVersion.v1', APP_VERSION)
  }
} catch {}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

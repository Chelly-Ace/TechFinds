import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '')
if (window.location.hash.startsWith('#/')) {
  const legacyRoute = window.location.hash.slice(1)
  window.history.replaceState(null, '', `${basePath}${legacyRoute}`)
}

const root = document.getElementById('root')
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)

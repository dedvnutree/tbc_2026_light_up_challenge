import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { LightupDemo } from './demo/LightupDemo.tsx'

// /demo shows the calculator inside a replica of the LIGHT UP comparison view (pitch demo)
const isDemo = window.location.pathname.replace(/\/+$/, '') === '/demo'

createRoot(document.getElementById('root')!).render(
  <StrictMode>{isDemo ? <LightupDemo /> : <App />}</StrictMode>,
)

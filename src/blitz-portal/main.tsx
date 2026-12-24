import React from 'react'
import { createRoot } from 'react-dom/client'
import BlitzApp from './BlitzApp'
import './blitz.css'

const rootEl = document.getElementById('root')
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <BlitzApp portalMode={true} />
    </React.StrictMode>,
  )
}

import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './fonts'
import './index.css'
import App from './App.tsx'

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)

// The published pages already contain their text (see prerender.tsx), which React then takes over.
// During development, and on the page for unknown addresses, it starts from nothing.
if (root.dataset.page === location.pathname) hydrateRoot(root, app)
else createRoot(root).render(app)

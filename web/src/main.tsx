import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { App } from './App.tsx'
import { FournirDonnees } from './donnees/magasin.tsx'
import './styles.css'

createRoot(document.getElementById('racine')!).render(
  <StrictMode>
    <HashRouter>
      <FournirDonnees><App /></FournirDonnees>
    </HashRouter>
  </StrictMode>,
)

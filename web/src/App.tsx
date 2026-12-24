import { useEffect, useRef } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router'
import { PLATEFORME } from './config.ts'
import { lien, pages } from './pages.ts'

export function App() {
  const { pathname } = useLocation()
  const contenu = useRef<HTMLElement>(null)
  const premiereFois = useRef(true)

  // À chaque changement de page, on remonte en haut et on place le lecteur d'écran sur le contenu.
  useEffect(() => {
    const actuelle = pages.find((p) => p.chemin && pathname.startsWith(lien(p)))
    document.title = actuelle ? `${actuelle.titre} - ${PLATEFORME}` : PLATEFORME
    if (premiereFois.current) { premiereFois.current = false; return }
    contenu.current?.focus()
    window.scrollTo?.(0, 0)
  }, [pathname])

  return (
    <>
      <button type="button" className="evitement" onClick={() => contenu.current?.focus()}>Aller au contenu</button>
      <header>
        <Link to="/" className="marque">{PLATEFORME}</Link>
        <nav aria-label="Menu principal">
          {pages.map((p) => <NavLink key={p.chemin} to={lien(p)} end={p.chemin === ''}>{p.titre}</NavLink>)}
        </nav>
      </header>
      <aside aria-label="À savoir" className="bandeau">Démonstration avec des données fictives. Vos changements s'effacent quand la page est rechargée.</aside>
      <main ref={contenu} tabIndex={-1}>
        <Routes>
          {pages.map(({ chemin, Composant }) => <Route key={chemin} path={`/${chemin}`} element={<Composant />} />)}
          <Route path="*" element={<><h1>Page introuvable</h1><Link to="/">Retour à l'accueil</Link></>} />
        </Routes>
      </main>
    </>
  )
}

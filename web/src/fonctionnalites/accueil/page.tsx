import { Link } from 'react-router'
import { ENTREPRISE } from '../../config.ts'
import { lien, type Page, pages } from '../../pages.ts'

function Accueil() {
  const autres = pages.filter((p) => p !== page)
  return (
    <>
      <h1>Les achats de la {ENTREPRISE}</h1>
      <p>Trouver les fournisseurs, les mettre en concurrence, négocier et garder les prix à jour.</p>
      {autres.length === 0 && <p>Aucune fonctionnalité n'est encore ajoutée.</p>}
      <ul className="entrees">
        {autres.map((p) => (
          <li key={p.chemin}>
            <Link to={lien(p)}>{p.titre}</Link>
            <p>{p.description}</p>
          </li>
        ))}
      </ul>
    </>
  )
}

export const page: Page = { chemin: '', titre: 'Accueil', description: '', ordre: 0, Composant: Accueil }

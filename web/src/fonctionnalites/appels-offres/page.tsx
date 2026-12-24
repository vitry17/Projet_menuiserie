import { Link, Route, Routes } from 'react-router'
import { eurosRonds, jour } from '../../composants/format.ts'
import { Etiquette, Tableau } from '../../composants/interface.tsx'
import { useDonnees } from '../../donnees/magasin.tsx'
import type { Page } from '../../pages.ts'
import { Detail } from './Detail.tsx'
import { Nouveau } from './Nouveau.tsx'
import { dernieresOffres, montantReference } from './notation.ts'

function Liste() {
  const { donnees } = useDonnees()
  return (
    <>
      <h1>Appels d'offres</h1>
      <p>On demande un prix à plusieurs fournisseurs du référentiel, puis on compare leurs réponses avec la même grille.</p>
      <p><Link to="/appels-offres/nouveau">Créer un appel d'offres</Link></p>
      <Tableau titre="Tous les appels d'offres" colonnes={['Titre', 'Statut', 'Date limite', 'Réponses', 'Montant actuel HT']}>
        {donnees.appelsOffres.map((ao) => (
          <tr key={ao.id}>
            <th scope="row"><Link to={`/appels-offres/${ao.id}`}>{ao.titre}</Link></th>
            <td><Etiquette ton={ao.statut === 'attribué' ? 'bon' : 'attention'}>{ao.statut}</Etiquette></td>
            <td>{jour(ao.date_limite)}</td>
            <td>{dernieresOffres(ao, donnees.offres).length}</td>
            <td>{eurosRonds(montantReference(ao))}</td>
          </tr>
        ))}
      </Tableau>
    </>
  )
}

const AppelsOffres = () => (
  <Routes>
    <Route index element={<Liste />} />
    <Route path="nouveau" element={<Nouveau />} />
    <Route path=":id" element={<Detail />} />
  </Routes>
)

export const page: Page = {
  chemin: 'appels-offres/*', titre: 'Appels d\'offres', ordre: 20, Composant: AppelsOffres,
  description: 'Mettre les fournisseurs en concurrence et comparer leurs offres.',
}

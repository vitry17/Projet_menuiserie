import { eurosRonds, nombre, pourcent } from '../../composants/format.ts'
import { Tableau } from '../../composants/interface.tsx'
import { useDonnees } from '../../donnees/magasin.tsx'
import { type AppelOffres, type Critere, CRITERES } from '../../donnees/types.ts'
import { dernieresOffres, montantReference, noter } from './notation.ts'

const cles = Object.keys(CRITERES) as Critere[]
const unDixieme = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

export function Grille({ ao }: { ao: AppelOffres }) {
  const { donnees } = useDonnees()
  const notes = noter(ao, donnees.offres)
  const incompletes = dernieresOffres(ao, donnees.offres).length - notes.length
  const nom = (id: string) => donnees.fournisseurs.find((f) => f.id === id)?.raison_sociale
  if (notes.length === 0) return <p>Aucune réponse complète pour l'instant.</p>
  const reference = montantReference(ao)

  return (
    <>
      <Tableau titre="Comparaison des offres" colonnes={['Fournisseur', 'Note sur 100', 'Montant HT', 'Par rapport à aujourd\'hui', ...cles.map((c) => `${CRITERES[c]} (${ao.poids[c]})`)]}>
        {notes.map((n) => (
          <tr key={n.offre.fournisseur_id}>
            <th scope="row">{nom(n.offre.fournisseur_id)}<br /><small>tour {n.offre.tour}</small></th>
            <td><strong>{unDixieme(n.total)}</strong></td>
            <td>{eurosRonds(n.montant)}</td>
            <td>{pourcent(n.montant / reference - 1)}</td>
            <td>{unDixieme(n.points.prix)}</td>
            <td>{unDixieme(n.points.delai_livraison)}<br /><small>{n.offre.delai_jours} jours</small></td>
            <td>{unDixieme(n.points.delai_paiement)}<br /><small>{n.offre.delai_paiement_jours} jours</small></td>
            <td>{unDixieme(n.points.minimum_commande)}<br /><small>{nombre(n.offre.minimum_commande)}</small></td>
          </tr>
        ))}
      </Tableau>
      {incompletes > 0 && <p>{incompletes} réponse{incompletes > 1 ? 's' : ''} sans tous les prix, donc pas notée{incompletes > 1 ? 's' : ''}.</p>}
      <p><small>La meilleure offre d'un critère a tous ses points, les autres une part proportionnelle. Pour le paiement, c'est le délai le plus long qui gagne.</small></p>
    </>
  )
}

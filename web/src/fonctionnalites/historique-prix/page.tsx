import { useState } from 'react'
import { aujourdhui, euros, jour, pourcent } from '../../composants/format.ts'
import { Choix, Etiquette, Tableau } from '../../composants/interface.tsx'
import { useDonnees } from '../../donnees/magasin.tsx'
import { FAMILLES } from '../../donnees/types.ts'
import type { Page } from '../../pages.ts'
import { Courbe } from './Courbe.tsx'
import { prixEnVigueur, variations } from './evolution.ts'

function HistoriquePrix() {
  const { donnees } = useDonnees()
  const [articleId, setArticleId] = useState('art_018')
  const fin = aujourdhui()
  const article = donnees.articles.find((a) => a.id === articleId)!
  const lignes = variations(donnees.prix.filter((p) => p.article_id === articleId))
  const actuel = prixEnVigueur(lignes, fin)
  const nom = new Map(donnees.fournisseurs.map((f) => [f.id, f.raison_sociale]))

  return (
    <>
      <h1>Historique des prix</h1>
      <p>Les prix catalogue que les fournisseurs nous envoient, puis les tarifs négociés. Les prix commandés et facturés sont suivis par l'équipe Tech Lead.</p>
      <div className="filtres">
        <Choix libelle="Référence" value={articleId} onChange={(e) => setArticleId(e.target.value)}>
          {Object.entries(FAMILLES).map(([cle, famille]) => (
            <optgroup key={cle} label={famille}>
              {donnees.articles.filter((a) => a.famille === cle).map((a) => <option key={a.id} value={a.id}>{a.libelle}</option>)}
            </optgroup>
          ))}
        </Choix>
      </div>

      <h2>{article.libelle}</h2>
      {actuel && <p>Prix en vigueur : <strong>{euros(actuel.prix_ht)} HT</strong> par {article.unite}, {actuel.type === 'negocie' ? 'négocié avec' : 'au catalogue de'} {nom.get(actuel.fournisseur_id)}.</p>}
      <Courbe prix={lignes} fin={fin} />
      <p><small>Rond : prix catalogue. Carré : tarif négocié.</small></p>
      <Tableau titre="Tous les prix" colonnes={['À partir du', 'Prix HT', 'Variation', 'Type', 'Fournisseur']}>
        {lignes.toReversed().map((p) => (
          <tr key={p.date_effet + p.type}>
            <th scope="row">{jour(p.date_effet)}</th>
            <td>{euros(p.prix_ht)}</td>
            <td>{p.variation === null ? 'Premier prix' : pourcent(p.variation)}</td>
            <td><Etiquette ton={p.type === 'negocie' ? 'bon' : 'neutre'}>{p.type === 'negocie' ? 'négocié' : 'catalogue'}</Etiquette></td>
            <td>{nom.get(p.fournisseur_id)}</td>
          </tr>
        ))}
      </Tableau>
    </>
  )
}

export const page: Page = {
  chemin: 'historique-prix', titre: 'Historique des prix', ordre: 40, Composant: HistoriquePrix,
  description: 'L\'évolution du prix de chaque référence, avant et après négociation.',
}

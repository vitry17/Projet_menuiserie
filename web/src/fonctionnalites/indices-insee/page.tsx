import { pourcent } from '../../composants/format.ts'
import { Etiquette, Tableau } from '../../composants/interface.tsx'
import { useDonnees } from '../../donnees/magasin.tsx'
import type { Page } from '../../pages.ts'
import { comparer, INDICES, SEUIL } from './indices.ts'

function IndicesInsee() {
  const { donnees } = useDonnees()
  const lignes = comparer(donnees.articles, donnees.prix)
  const aDiscuter = lignes.filter((l) => l.aDiscuter).length

  return (
    <>
      <h1>Prix du marché</h1>
      <p>On compare la hausse demandée par un fournisseur sur un an à celle de son marché. Si elle est plus haute de {SEUIL * 100} points, on en discute.</p>
      <p>L'indice Insee est national, mensuel et publié avec du retard. Il sert à négocier et à écrire la clause de révision du contrat, pas à donner une alerte en temps réel.</p>

      <Tableau titre="Indices de novembre 2026" colonnes={['Famille', 'Nov. 2025', 'Nov. 2026 (provisoire)', 'Sur un an']}>
        {Object.values(INDICES).map((s) => (
          <tr key={s.nom}>
            <th scope="row"><a href={s.adresse}>{s.nom}</a></th>
            <td>{s.avant.toLocaleString('fr-FR')}</td>
            <td>{s.apres.toLocaleString('fr-FR')}</td>
            <td>{pourcent(s.apres / s.avant - 1)}</td>
          </tr>
        ))}
      </Tableau>

      <Tableau titre={`${aDiscuter} référence${aDiscuter > 1 ? 's' : ''} à discuter sur ${lignes.length}`} colonnes={['Référence', 'Hausse du prix', 'Hausse du marché', 'Écart en points', 'Avis']}>
        {lignes.map(({ article, hausse, indice, ecart, aDiscuter: oui }) => (
          <tr key={article.id}>
            <th scope="row">{article.libelle}</th>
            <td>{pourcent(hausse)}</td>
            <td>{pourcent(indice)}</td>
            <td>{pourcent(ecart).replace(' %', '')}</td>
            <td><Etiquette ton={oui ? 'attention' : 'neutre'}>{oui ? 'à discuter' : 'suit le marché'}</Etiquette></td>
          </tr>
        ))}
      </Tableau>
      <p><small>Pas d'indice retenu pour les colles, la visserie, les menuiseries extérieures et les abrasifs.</small></p>
    </>
  )
}

export const page: Page = {
  chemin: 'indices-insee', titre: 'Prix du marché', ordre: 50, Composant: IndicesInsee,
  description: 'Les hausses des fournisseurs comparées aux indices Insee.',
}

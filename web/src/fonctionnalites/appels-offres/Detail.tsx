import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { euros, eurosRonds, jour, nombre } from '../../composants/format.ts'
import { Tableau } from '../../composants/interface.tsx'
import { useDonnees } from '../../donnees/magasin.tsx'
import type { Offre } from '../../donnees/types.ts'
import { FormulaireOffre } from './FormulaireOffre.tsx'
import { Grille } from './Grille.tsx'
import { montantReference } from './notation.ts'

export function Detail() {
  const { id } = useParams()
  const { donnees, modifier } = useDonnees()
  const [message, setMessage] = useState('')
  const ao = donnees.appelsOffres.find((a) => a.id === id)
  if (!ao) return <><h1>Appel d'offres introuvable</h1><Link to="/appels-offres">Tous les appels d'offres</Link></>

  const article = (articleId: string) => donnees.articles.find((a) => a.id === articleId)!
  const nom = (fournisseurId: string) => donnees.fournisseurs.find((f) => f.id === fournisseurId)?.raison_sociale
  // On consulte seulement les fournisseurs du référentiel qui n'ont pas encore répondu, ceux de la catégorie en premier.
  const ontRepondu = new Set(donnees.offres.filter((o) => o.appel_offres_id === ao.id).map((o) => o.fournisseur_id))
  const aConsulter = donnees.fournisseurs.filter((f) => f.statut !== 'écarté' && !ontRepondu.has(f.id))
    .sort((a, b) => Number(b.categorie === ao.famille) - Number(a.categorie === ao.famille))

  function enregistrer(offre: Offre) {
    modifier((d) => ({
      ...d,
      offres: [...d.offres, offre],
      fournisseurs: d.fournisseurs.map((f) => (f.id === offre.fournisseur_id && f.statut === 'identifié' ? { ...f, statut: 'consulté' } : f)),
    }))
    setMessage(`L'offre de ${nom(offre.fournisseur_id)} est enregistrée.`)
  }

  return (
    <>
      <p><Link to="/appels-offres">Tous les appels d'offres</Link></p>
      <h1>{ao.titre}</h1>
      <p>Ouvert le {jour(ao.date_ouverture)}, réponses jusqu'au {jour(ao.date_limite)}. Aujourd'hui, ces achats coûtent {eurosRonds(montantReference(ao))} HT par an.</p>
      {ao.exigences && <p>Demandé : {ao.exigences}.</p>}
      {ao.attribution && <p><strong>Attribué à {nom(ao.attribution.fournisseur_id)}</strong> le {jour(ao.attribution.date)}. Motif : {ao.attribution.motif}.</p>}

      <h2>Offres reçues</h2>
      <Grille ao={ao} />

      <h2>Ce qui est demandé</h2>
      {ao.lots.map((lot) => (
        <Tableau key={lot.nom} titre={lot.nom} colonnes={['Référence', 'Volume par an', 'Prix actuel HT']}>
          {lot.lignes.map((l) => (
            <tr key={l.article_id}>
              <th scope="row">{article(l.article_id).libelle}</th>
              <td>{nombre(l.volume)} {article(l.article_id).unite}</td>
              <td>{euros(l.prix_reference_ht)}</td>
            </tr>
          ))}
        </Tableau>
      ))}

      {ao.statut === 'ouvert' && aConsulter.length > 0 && (
        <>
          <h2>Ajouter la réponse d'un fournisseur</h2>
          <FormulaireOffre key={ontRepondu.size} ao={ao} fournisseurs={aConsulter} titre="Réponse d'un fournisseur" surEnvoi={enregistrer} />
        </>
      )}
      <p role="status" className="info">{message}</p>
    </>
  )
}

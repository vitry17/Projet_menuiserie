import type { FormEvent } from 'react'
import { aujourdhui, euros, nombre } from '../../composants/format.ts'
import { Champ, Choix } from '../../composants/interface.tsx'
import { useDonnees } from '../../donnees/magasin.tsx'
import type { AppelOffres, Fournisseur, Offre } from '../../donnees/types.ts'
import { lignesDe } from './notation.ts'

type Props = {
  ao: AppelOffres
  fournisseurs: Fournisseur[]
  titre: string
  precedente?: Offre // remplit le formulaire avec l'offre du tour d'avant
  surEnvoi: (offre: Offre) => void
}

export function FormulaireOffre({ ao, fournisseurs, titre, precedente, surEnvoi }: Props) {
  const { donnees } = useDonnees()
  const article = (id: string) => donnees.articles.find((a) => a.id === id)!

  function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const v = new FormData(e.currentTarget)
    const prix = lignesDe(ao).flatMap(({ article_id }) => {
      const valeur = Number(v.get(`prix-${article_id}`))
      return valeur > 0 ? [[article_id, valeur] as const] : []
    })
    surEnvoi({
      appel_offres_id: ao.id, fournisseur_id: String(v.get('fournisseur')), tour: (precedente?.tour ?? 0) + 1, date: aujourdhui(), prix: Object.fromEntries(prix),
      delai_jours: Number(v.get('delai')), delai_paiement_jours: Number(v.get('paiement')), minimum_commande: Number(v.get('minimum')),
    })
    e.currentTarget.reset()
  }

  return (
    <form onSubmit={envoyer} aria-label={titre}>
      <Choix libelle="Fournisseur" name="fournisseur" required>
        {fournisseurs.map((f) => <option key={f.id} value={f.id}>{f.raison_sociale}</option>)}
      </Choix>
      <Champ libelle="Délai de livraison (jours)" name="delai" type="number" min={1} max={365} required defaultValue={precedente?.delai_jours} />
      <Champ libelle="Délai de paiement (jours)" name="paiement" type="number" min={0} max={60} required defaultValue={precedente?.delai_paiement_jours} aide="60 jours au maximum, c'est la loi." />
      <Champ libelle="Minimum de commande" name="minimum" type="number" min={1} required defaultValue={precedente?.minimum_commande} />
      <fieldset>
        <legend>Prix HT à l'unité</legend>
        {lignesDe(ao).map((l) => (
          <Champ key={l.article_id} libelle={article(l.article_id).libelle} name={`prix-${l.article_id}`} type="number" min={0.01} step={0.01} defaultValue={precedente?.prix[l.article_id]}
            aide={`Aujourd'hui ${euros(l.prix_reference_ht)}, ${nombre(l.volume)} par an`} />
        ))}
        <p><small>Laisser vide si le fournisseur n'a pas donné de prix.</small></p>
      </fieldset>
      <button type="submit">Enregistrer l'offre</button>
    </form>
  )
}

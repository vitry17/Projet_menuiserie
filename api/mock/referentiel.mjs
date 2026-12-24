// Fausse version de notre API : fournisseurs, articles et tarifs négociés. C'est l'équipe Tech Lead qui la lit.
import { charger, creerServeur, demarrerSiLance, depuis, egal } from './moteur.mjs'

const articles = charger('articles')
const famille = new Map(articles.map((a) => [a.id, a.famille]))
const modifie_depuis = depuis('modifie_le')

export const serveur = creerServeur({
  '/fournisseurs': { donnees: charger('fournisseurs'), filtres: { modifie_depuis } },
  '/articles': { donnees: articles, filtres: { famille: egal('famille'), fournisseur_id: egal('fournisseur_id'), modifie_depuis } },
  '/tarifs': {
    donnees: charger('tarifs'),
    filtres: {
      famille: { valide: () => true, garder: (tarif, valeur) => famille.get(tarif.article_id) === valeur },
      fournisseur_id: egal('fournisseur_id'),
      modifie_depuis,
    },
  },
})

demarrerSiLance(import.meta.url, serveur, 'Mock du référentiel', Number(process.env.PORT ?? 4020))

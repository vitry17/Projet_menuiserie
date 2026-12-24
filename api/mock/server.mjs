// Fausse API de l'équipe Tech Lead : le stock et la consommation. C'est nous qui la lisons.
import { charger, creerServeur, demarrerSiLance, egal, jourMax, jourMin } from './moteur.mjs'

export const serveur = creerServeur({
  '/stocks': { donnees: charger('stocks'), filtres: { article_id: egal('article_id') } },
  '/consommation': {
    donnees: charger('consommation'),
    filtres: { article_id: egal('article_id'), periode_debut: jourMin('periode_debut'), periode_fin: jourMax('periode_fin') },
  },
})

demarrerSiLance(import.meta.url, serveur, 'Mock Tech Lead', Number(process.env.PORT ?? 4010))

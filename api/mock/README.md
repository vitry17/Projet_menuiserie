# Les mocks

Un mock est une fausse API. Elle répond comme la vraie, avec des données inventées, pour qu'on avance sans attendre l'équipe Tech Lead. Quand la vraie sera prête, on changera seulement `TECHLEAD_API_URL` dans `.env`.

## Lancer

Il faut Node 20 ou plus, et rien à installer d'autre.

```sh
cd api/mock
npm start
```

Puis ouvrir http://localhost:4010/stocks dans le navigateur. `npm test` lance les tests.

Il y a deux mocks. `npm start` joue l'API de l'équipe Tech Lead, que nous lisons. `npm run referentiel` joue la nôtre sur le port 4020, pour que l'équipe Tech Lead avance aussi.

## Adresses

| Adresse | Filtres |
|---|---|
| `GET /stocks` | `article_id` |
| `GET /consommation` | `article_id`, `periode_debut`, `periode_fin` |
| `GET /fournisseurs` (port 4020) | `modifie_depuis` |
| `GET /articles` (port 4020) | `famille`, `fournisseur_id`, `modifie_depuis` |
| `GET /tarifs` (port 4020) | `famille`, `fournisseur_id`, `modifie_depuis` |

`modifie_depuis` ne renvoie que ce qui a changé après une date, par exemple `2026-12-01T09:00:00Z`.

Exemple : http://localhost:4010/consommation?article_id=art_018&periode_debut=2026-11-01

Les champs sont ceux de `Contrat-API.docx`. Il y a 30 articles, 12 mois de consommation, de décembre 2025 à novembre 2026, et 10 tarifs négociés issus des 2 appels d'offres fictifs.

## À valider avec l'équipe Tech Lead

Le contrat ne précise pas ces points, on a donc choisi :

- les listes arrivent dans `donnees`, avec `pagination` à côté (`page`, `par_page`, `total`), 50 lignes par défaut et 100 au maximum
- une erreur a la forme `{ "erreur": { "code": "...", "message": "..." } }`
- les noms des filtres
- la connexion : le mock ne demande pas de clé, la vraie API en demandera sûrement une
- `/fournisseurs` donne tous les fournisseurs à qui on achète aujourd'hui, pas seulement ceux retenus après un appel d'offres, sinon certains articles n'auraient pas de fournisseur

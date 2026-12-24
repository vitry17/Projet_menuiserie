# Jeu de données

Tout est fictif. Les entreprises n'existent pas, leurs SIREN commencent par 0000 pour ne correspondre à personne, les e-mails finissent par `.example` et les téléphones sont dans une plage réservée aux fictions.

| Fichier | Contenu |
|---|---|
| `fournisseurs.csv` | 10 fournisseurs, avec leur statut (identifié, consulté, retenu, écarté) |
| `articles.csv` | 30 références dans 7 catégories, avec le prix payé aujourd'hui et le volume annuel |
| `appels_offres.csv` | 2 appels d'offres attribués, panneaux et quincaillerie, et 1 en cours, visserie |
| `criteres.csv` | le poids de chaque critère de choix, total de 100 par appel d'offres |
| `lots.csv` | les références demandées dans chaque lot et leur volume |
| `offres.csv` | les prix proposés, au tour 1 puis au tour 2 après négociation |
| `prix.csv` | les prix catalogue de chaque référence depuis 2024 et les tarifs négociés |
| `documents.csv` | Kbis, attestations Urssaf, assurances, avec leur date d'expiration |

Les 30 références représentent environ 241 000 € d'achats par an sur les 380 000 € de Boisvelle. Les prix, les volumes et les poids des critères sont des hypothèses, à confirmer en entretien.

## Vérifier

```sh
node docs/donnees/verifier.mjs
```

Le script contrôle les liens entre les fichiers, calcule la note de chaque offre et vérifie que le fournisseur retenu est bien le mieux noté.

## Comment une offre est notée

Chaque critère donne tous ses points à la meilleure offre, et les autres en ont une part proportionnelle. Exemple avec un prix sur 50 points : si la moins chère est à 79 000 € et une autre à 82 000 €, la seconde a 50 × 79 000 / 82 000, soit 48,2 points. Pour le délai de paiement, c'est le plus long qui a tous les points.

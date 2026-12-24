# Mortaiz

Plateforme d'achats de la Menuiserie Boisvelle, une menuiserie fictive de 8 personnes. Elle sert à trouver des fournisseurs, les mettre en concurrence, négocier, signer les contrats et donner les tarifs négociés à l'atelier.

Projet semestriel Decode 2026-2027, RNCP40656BC01, volet NoCode. Carla et Anthony.

Le stock, les capteurs, les commandes et les applis mobiles sont faits par l'équipe Tech Lead (Bastien et Noah). Les deux côtés se parlent par API et webhooks.

## Où on en est

Phase de cadrage. Le développement des fonctionnalités démarre après le Go du comité de lancement et la signature du contrat d'API.

## Outils

- Supabase pour la base de données et l'API
- n8n pour les automatisations
- React et TypeScript pour le portail
- Yousign pour la signature des contrats

## Dossiers

| Dossier | Contenu |
|---|---|
| `api/` | contrat d'API, demandes de changement, mock |
| `supabase/` | migrations, données de test |
| `n8n/` | workflows exportés en JSON |
| `web/` | portail |
| `docs/` | schéma de données, jeu de données, guides, journaux de contribution |

## Installer le projet

1. Cloner le dépôt, puis `git checkout dev`.
2. Copier `.env.example`, renommer la copie `.env` et remplir les valeurs.
3. Ne jamais envoyer `.env` sur GitHub ni dans une discussion.

Pour lancer le portail, avec Node 22 ou plus :

```sh
cd web
npm install
npm run dev
```

`npm test` lance les tests. Le portail tourne pour l'instant avec les données fictives de `docs/donnees`.

## Les branches

| Branche | Rôle |
|---|---|
| `main` | version stable, celle qu'on rend |
| `staging` | version à tester avant de passer dans `main` |
| `dev` | travail en cours |
| `feature/...` | une seule fonctionnalité, créée pour `dev` et fusionnée dans `dev` |

Le code avance dans ce sens : `feature/...` → `dev` → `staging` → `main`.

Les numéros sont ceux du tableau de faisabilité des Tech Lead (J2, partie 2).

| Branche | Fonctionnalité | Avis des Tech Lead | A besoin de |
|---|---|---|---|
| `docs/jeu-de-donnees` | données fictives | | |
| `chore/mock-api` | fausse API des Tech Lead | | |
| `feature/portail-base` | menu, style et lecture des données | | `docs/jeu-de-donnees` |
| `feature/referentiel-fournisseurs` | n° 1, référentiel fournisseurs | sous conditions | `feature/portail-base` |
| `feature/historique-prix` | n° 3, historique des prix | faisable | `feature/portail-base` |
| `feature/indices-insee` | n° 4, prix du marché | sous conditions | `feature/portail-base` |
| `feature/appels-offres` | n° 6, appels d'offres et notation | sous conditions | `feature/portail-base` |
| `feature/negociation` | n° 7, négociation et attribution | faisable | `feature/appels-offres` |
| `feature/relances-documents` | n° 9, relances documentaires | faisable | `feature/portail-base` |
| `feature/echanges-tech-lead` | webhooks avec les Tech Lead | | `chore/mock-api` |

On fusionne dans cet ordre. Chaque fonctionnalité du portail a son propre dossier dans `web/src/fonctionnalites/`, donc deux branches ne modifient pas les mêmes fichiers.

## Travailler à deux

- Une branche par fonctionnalité, et une seule fonctionnalité par branche.
- On ouvre une pull request vers `dev` et l'autre relit avant de fusionner.
- Avant de reprendre une branche, on récupère les nouveautés avec `git pull origin dev`.
- Chacun commite avec son propre compte GitHub.

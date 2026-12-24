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

Les commandes pour lancer le portail seront ajoutées quand `web/` existera.

## Les branches

| Branche | Rôle |
|---|---|
| `main` | version stable, celle qu'on rend |
| `staging` | version à tester avant de passer dans `main` |
| `dev` | travail en cours, base de toutes les branches de fonctionnalité |

Le code avance dans ce sens : `feat/...` → `dev` → `staging` → `main`.

| Branche | Contenu | Quand |
|---|---|---|
| `docs/jeu-de-donnees` | fournisseurs, références et appels d'offres fictifs | cadrage |
| `chore/mock-api` | fausse API de l'équipe Tech Lead | cadrage |
| `feat/echanges-tech-lead` | webhooks et mock du référentiel, d'après l'ADR-003 des Tech Lead | à relire avant le Go |
| `feat/veille-n8n` | veille automatisée | cadrage |
| `feat/b1-fournisseurs` | fournisseurs, références, besoins d'achat | après le Go |
| `feat/b2-appels-offres` | consultations, réponses, grille comparative | après le Go |
| `feat/b3-negociation` | tours de négociation, simulation, attribution | après le Go |
| `feat/b4-contrats` | contrats, signature, échéances, documents | après le Go |
| `feat/b5-api-tarifs` | tarifs négociés exposés par API | après le Go |
| `feat/b6-roles-pilotage` | rôles et droits, tableau de bord, landing page | après le Go |

## Travailler à deux

- Une branche par fonctionnalité, créée depuis `dev`.
- On ouvre une pull request vers `dev` et l'autre relit avant de fusionner.
- Avant de reprendre une branche, on récupère les nouveautés avec `git pull origin dev`.
- Chacun commite avec son propre compte GitHub.

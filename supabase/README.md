# Échanges avec l'équipe Tech Lead

Cette partie applique l'ADR-003 du J3 des Tech Lead : les deux bases ne se touchent jamais, tout passe par API et par webhooks. Un webhook est un message qu'une application envoie à l'autre quand quelque chose vient de se passer.

## Ce qui passe

| Sens | Événements |
|---|---|
| Ils nous envoient | `price.changed`, `stock.below_threshold`, `order.status_changed`, `delivery.late` |
| On leur envoie | `tariff.updated`, `contract.signed`, `alert.created` |

Chaque message a la même forme :

```json
{ "id": "evt_1", "type": "stock.below_threshold", "survenu_le": "2026-12-07T09:00:00Z", "contenu": { "article_id": "art_018" } }
```

## Comment ça marche

| Demande de l'ADR-003 | Réponse |
|---|---|
| Message signé | Les deux équipes partagent un secret. Chaque message porte une empreinte calculée avec lui, valable 5 minutes. |
| Message reçu deux fois | L'identifiant est la clé de la table `evenement_recu`, donc le doublon est ignoré. |
| Messages dans le désordre | On garde la date de l'événement et on relit dans cet ordre. |
| Reprise après un échec | On réessaie après 1, 2, 4 minutes et ainsi de suite, 10 fois sur environ 8 h 30. |
| Journal | Chaque essai est noté dans `evenement_emis_essai`. |

- `functions/recevoir-evenement` reçoit leurs messages.
- `functions/envoyer-evenements` envoie les nôtres. Elle est à lancer toutes les minutes, avec la clé secrète du projet dans l'en-tête `apikey`.
- `migrations/` crée les trois tables. Le portail n'y a pas accès.

Pour envoyer un événement, on ajoute une ligne dans `evenement_emis` avec son `type` et son `contenu`. Pour l'instant rien ne le fait : ce sera le rôle des modules négociation et contrats.

## Tester

```sh
BASE=postgres://postgres:motdepasse@localhost:5432 supabase/tests/lancer.sh
```

Il faut Postgres, PostgREST et Deno. Le script recrée la base `mortaiz_test` à chaque lancement et fait tourner les vraies fonctions.

## À valider avec l'équipe Tech Lead

Leur J3 ne précise pas ces points, on a donc choisi :

- la forme du message, avec `id`, `type`, `survenu_le` et `contenu`
- la signature : en-tête `X-Evenement-Signature: t=<secondes>,v1=<HMAC SHA-256 de "t.corps">`
- les réponses : 200 si c'est reçu, 400 ou 401 si le message est faux, 503 s'il faut réessayer

Il reste à décider ce que contient chaque événement, qui relit l'API de l'autre et à quelle fréquence, et comment prévenir quand un tarif est résilié. Leur liste n'a pas d'événement pour ce dernier cas.

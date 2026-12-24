// Vérifie que le jeu de données est cohérent. Lancer avec : node docs/donnees/verifier.mjs
import { readFileSync } from 'node:fs'

// Lit un CSV simple : une ligne par enregistrement, guillemets autour des textes avec virgule.
function lire(nom) {
  const texte = readFileSync(new URL(`./${nom}.csv`, import.meta.url), 'utf8').trim()
  const [entete, ...lignes] = texte.split('\n').map((ligne) =>
    [...ligne.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => m[1]?.replaceAll('""', '"') ?? m[2]),
  )
  return lignes.map((valeurs) => Object.fromEntries(entete.map((champ, i) => [champ, valeurs[i]])))
}

const erreurs = []
const verifier = (ok, message) => ok || erreurs.push(message)

const [fournisseurs, articles, appels, criteres, lots, offres, prix, documents] =
  ['fournisseurs', 'articles', 'appels_offres', 'criteres', 'lots', 'offres', 'prix', 'documents'].map(lire)

const parId = (liste) => new Map(liste.map((x) => [x.id, x]))
const F = parId(fournisseurs)
const A = parId(articles)

verifier(F.size >= 10 && F.size === fournisseurs.length, 'il faut au moins 10 fournisseurs, sans doublon')
verifier(A.size >= 30 && A.size === articles.length, 'il faut au moins 30 références, sans doublon')
verifier(appels.filter((ao) => ao.statut === 'attribué').length >= 2, "il faut au moins 2 appels d'offres terminés")

for (const f of fournisseurs) verifier(Number(f.delai_paiement_jours) <= 60, `${f.id} : délai de paiement au-dessus de 60 jours`)
for (const a of articles) {
  verifier(F.has(a.fournisseur_id), `${a.id} : fournisseur inconnu`)
  verifier(Number(a.prix_actuel_ht) > 0 && Number(a.volume_annuel) > 0, `${a.id} : prix ou volume manquant`)
}
for (const l of lots) {
  verifier(A.get(l.article_id)?.volume_annuel === l.volume_estime, `${l.lot_id} ${l.article_id} : volume différent du volume annuel`)
  verifier(A.get(l.article_id)?.prix_actuel_ht === l.prix_reference_ht, `${l.lot_id} ${l.article_id} : prix de référence différent`)
}

for (const a of articles) {
  const catalogue = prix.filter((p) => p.article_id === a.id && p.type === 'catalogue').sort((x, y) => x.date_effet.localeCompare(y.date_effet))
  verifier(catalogue.at(-1)?.prix_ht === a.prix_actuel_ht, `${a.id} : le dernier prix catalogue n'est pas le prix actuel`)
}
for (const p of prix) verifier(A.has(p.article_id) && F.has(p.fournisseur_id), `prix ${p.article_id} : article ou fournisseur inconnu`)
for (const d of documents) verifier(F.has(d.fournisseur_id) && d.date_emission < d.date_expiration, `${d.id} : fournisseur inconnu ou dates inversées`)

for (const ao of appels) {
  const poids = Object.fromEntries(criteres.filter((c) => c.appel_offres_id === ao.id).map((c) => [c.critere, Number(c.poids)]))
  verifier(Object.values(poids).reduce((s, p) => s + p, 0) === 100, `${ao.id} : les poids ne font pas 100`)

  const sesLots = lots.filter((l) => l.appel_offres_id === ao.id)
  const sesOffres = offres.filter((o) => o.appel_offres_id === ao.id)

  // On garde la dernière offre de chaque fournisseur et on calcule son montant total.
  const candidats = [...new Set(sesOffres.map((o) => o.fournisseur_id))].map((id) => {
    const tour = Math.max(...sesOffres.filter((o) => o.fournisseur_id === id).map((o) => Number(o.tour)))
    const lignes = sesOffres.filter((o) => o.fournisseur_id === id && Number(o.tour) === tour)
    verifier(F.has(id), `${ao.id} : fournisseur ${id} inconnu`)
    verifier(lignes.length === sesLots.length, `${ao.id} : ${id} n'a pas répondu à toutes les lignes`)
    const montant = lignes.reduce((s, o) => s + Number(o.prix_ht) * Number(A.get(o.article_id).volume_annuel), 0)
    return { montant, ...lignes[0], id_fournisseur: id, tour }
  })

  // Note sur 100. Le moins cher, le plus rapide et le plus petit minimum ont tous les points du critère.
  // Pour le paiement, c'est le délai le plus long qui est le meilleur.
  const mini = (champ) => Math.min(...candidats.map((c) => Number(c[champ])))
  const maxPaiement = Math.max(...candidats.map((c) => Number(c.delai_paiement_jours)))
  const notes = candidats
    .map((c) => ({
      fournisseur: F.get(c.id_fournisseur)?.raison_sociale,
      id: c.id_fournisseur,
      tour: c.tour,
      montant_ht: Math.round(c.montant),
      note: Number((
        poids.prix * mini('montant') / c.montant +
        poids.delai_livraison * mini('delai_jours') / Number(c.delai_jours) +
        poids.delai_paiement * Number(c.delai_paiement_jours) / maxPaiement +
        poids.minimum_commande * mini('minimum_commande') / Number(c.minimum_commande)
      ).toFixed(1)),
    }))
    .sort((a, b) => b.note - a.note)

  const reference = sesLots.reduce((s, l) => s + Number(l.volume_estime) * Number(l.prix_reference_ht), 0)
  const economie = reference - notes[0].montant_ht
  console.log(`\n${ao.titre}. Montant aux prix actuels : ${Math.round(reference)} € HT`)
  console.table(notes)
  console.log(`Économie avec le premier : ${Math.round(economie)} € HT, soit ${((economie / reference) * 100).toFixed(1)} %`)
  if (ao.statut === 'attribué') verifier(notes[0].id === ao.fournisseur_retenu_id, `${ao.id} : le retenu (${ao.fournisseur_retenu_id}) n'est pas le mieux noté (${notes[0].id})`)
}

if (erreurs.length) {
  console.error(`\n${erreurs.length} erreur(s)\n- ${erreurs.join('\n- ')}`)
  process.exit(1)
}
console.log(`\nJeu de données cohérent : ${fournisseurs.length} fournisseurs, ${articles.length} références, ${appels.length} appels d'offres, ${offres.length} lignes d'offre.`)

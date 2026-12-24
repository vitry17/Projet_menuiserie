import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { serveur } from './referentiel.mjs'

let base
before(async () => {
  await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok))
  base = `http://127.0.0.1:${serveur.address().port}`
})
after(() => serveur.close())

const lire = async (chemin) => {
  const r = await fetch(base + chemin)
  return { statut: r.status, ...(await r.json()) }
}

test('chaque liste a exactement les champs du contrat', async () => {
  const champs = {
    '/fournisseurs': ['id', 'raison_sociale', 'siren', 'delai_livraison_jours', 'frequence_livraison', 'actif'],
    '/articles': ['id', 'reference', 'libelle', 'famille', 'unite', 'fournisseur_id'],
    '/tarifs': ['id', 'article_id', 'fournisseur_id', 'prix_ht', 'devise', 'unite', 'minimum_commande', 'delai_jours', 'date_debut_validite', 'date_fin_validite'],
  }
  for (const [chemin, attendus] of Object.entries(champs)) {
    const { donnees } = await lire(chemin)
    assert.ok(donnees.length > 0)
    for (const ligne of donnees) assert.deepEqual(Object.keys(ligne), attendus)
  }
})

test('les liens entre les trois listes existent', async () => {
  const fournisseurs = new Set((await lire('/fournisseurs')).donnees.map((f) => f.id))
  const articles = new Set((await lire('/articles')).donnees.map((a) => a.id))
  for (const a of (await lire('/articles')).donnees) assert.ok(fournisseurs.has(a.fournisseur_id), a.id)
  for (const t of (await lire('/tarifs')).donnees) assert.ok(fournisseurs.has(t.fournisseur_id) && articles.has(t.article_id), t.id)
})

test("le tarif d'exemple du contrat est là", async () => {
  const { donnees } = await lire('/tarifs?famille=panneaux&fournisseur_id=fou_001')
  assert.equal(donnees.length, 5)
  assert.equal(donnees.find((t) => t.id === 'tar_205').prix_ht, 24.9)
})

test("on peut ne demander que ce qui a changé", async () => {
  assert.equal((await lire('/tarifs?modifie_depuis=2026-11-30T00:00:00Z')).pagination.total, 10)
  assert.equal((await lire('/tarifs?modifie_depuis=2026-12-01T09:00:00Z')).pagination.total, 0)
  assert.equal((await lire('/tarifs?modifie_depuis=hier')).statut, 400)
})

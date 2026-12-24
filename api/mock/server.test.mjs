import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { serveur } from './server.mjs'

let base
before(async () => {
  await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok))
  base = `http://127.0.0.1:${serveur.address().port}`
})
after(() => serveur.close())

const lire = async (chemin, options) => {
  const r = await fetch(base + chemin, options)
  return { statut: r.status, corps: await r.json() }
}

test('le stock a les champs du contrat et reprend son exemple', async () => {
  const { statut, corps } = await lire('/stocks?article_id=art_018')
  assert.equal(statut, 200)
  assert.deepEqual(corps.donnees, [{
    article_id: 'art_018', quantite_restante: 7, unite: 'panneau',
    seuil_reappro: 10, point_commande: 15, date_mesure: '2026-12-07T09:00:00Z',
  }])
})

test('la consommation a les champs du contrat et reprend son exemple', async () => {
  const { corps } = await lire('/consommation?article_id=art_018&periode_debut=2026-11-01')
  assert.deepEqual(corps.donnees, [{
    article_id: 'art_018', quantite_consommee: 120, unite: 'panneau',
    periode_debut: '2026-11-01', periode_fin: '2026-11-30',
  }])
})

test('chaque article a un stock et 12 mois de consommation', async () => {
  const stocks = (await lire('/stocks?par_page=100')).corps
  assert.equal(stocks.pagination.total, 30)
  for (const { article_id } of stocks.donnees) {
    assert.equal((await lire(`/consommation?article_id=${article_id}`)).corps.pagination.total, 12)
  }
})

test('les pages se suivent sans doublon ni oubli', async () => {
  const vus = new Set()
  for (const page of [1, 2, 3, 4]) {
    const { corps } = await lire(`/consommation?par_page=100&page=${page}`)
    for (const l of corps.donnees) vus.add(`${l.article_id} ${l.periode_debut}`)
  }
  assert.equal(vus.size, 360)
})

test('les erreurs sont claires', async () => {
  const cas = [
    ['/inconnu', {}, 404, 'adresse_inconnue'],
    ['/constructor', {}, 404, 'adresse_inconnue'],
    ['/stocks', { method: 'POST' }, 405, 'methode_refusee'],
    ['/stocks?page=0', {}, 400, 'parametre_invalide'],
    ['/stocks?par_page=abc', {}, 400, 'parametre_invalide'],
    ['/stocks?famille=panneaux', {}, 400, 'parametre_invalide'],
    ['/consommation?periode_debut=novembre', {}, 400, 'parametre_invalide'],
  ]
  for (const [chemin, options, statut, code] of cas) {
    const r = await lire(chemin, options)
    assert.equal(r.statut, statut, chemin)
    assert.equal(r.corps.erreur.code, code, chemin)
  }
})

test('un article inconnu donne une liste vide, pas une erreur', async () => {
  const { statut, corps } = await lire('/stocks?article_id=art_999')
  assert.equal(statut, 200)
  assert.deepEqual(corps, { donnees: [], pagination: { page: 1, par_page: 50, total: 0 } })
})

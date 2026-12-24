// Fait tourner les deux fonctions pour de vrai : HTTP, signature, base Postgres.
import assert from 'node:assert/strict'
import { signatureValide, signer } from '../functions/_shared/signature.ts'

const SECRET = 'secret-de-test'
const CLE = 'cle-de-test'
const RECEVOIR = 'http://127.0.0.1:4032'
const ENVOYER = 'http://127.0.0.1:4033'
const processus: Deno.ChildProcess[] = []

async function sql(requete: string, role = ''): Promise<string> {
  const { code, stdout, stderr } = await new Deno.Command('psql', {
    args: ['-qAt', '-v', 'ON_ERROR_STOP=1', Deno.env.get('BASE_TEST')!, '-c', `${role && `set role ${role};`}${requete}`],
  }).output()
  if (code) throw new Error(new TextDecoder().decode(stderr))
  return new TextDecoder().decode(stdout).trim()
}

function lancer(fonction: string, port: number) {
  processus.push(new Deno.Command('deno', {
    args: ['run', '--quiet', '--check', '--allow-net', '--allow-env', `functions/${fonction}/index.ts`],
    stdout: 'null', stderr: 'inherit',
    env: {
      DENO_SERVE_ADDRESS: `tcp:127.0.0.1:${port}`,
      SUPABASE_URL: 'http://127.0.0.1:4030', SUPABASE_SECRET_KEYS: JSON.stringify({ default: CLE }),
      TECHLEAD_WEBHOOK_SECRET: SECRET, TECHLEAD_WEBHOOK_URL: 'http://127.0.0.1:4034/webhooks',
    },
  }).spawn())
}

async function attendre(adresse: string) {
  for (let i = 0; i < 100; i++) {
    try { await (await fetch(adresse)).body?.cancel(); return } catch { await new Promise((ok) => setTimeout(ok, 100)) }
  }
  throw new Error(`${adresse} ne démarre pas`)
}

// Supabase expose la base sous /rest/v1, ce petit relais fait pareil et vérifie la clé.
const relais = Deno.serve({ hostname: '127.0.0.1', port: 4030, onListen() {} }, (r) => {
  if (r.headers.get('apikey') !== CLE) return new Response('clé refusée', { status: 401 })
  const url = new URL(r.url)
  return fetch(`http://127.0.0.1:4031${url.pathname.replace('/rest/v1', '')}${url.search}`, { method: r.method, headers: r.headers, body: r.body })
})

// Joue l'équipe Tech Lead qui reçoit nos événements.
let reponseTechLead = 200
const recusParTechLead: { corps: string; signature: string | null }[] = []
const techLead = Deno.serve({ hostname: '127.0.0.1', port: 4034, onListen() {} }, async (r) => {
  recusParTechLead.push({ corps: await r.text(), signature: r.headers.get('x-evenement-signature') })
  return new Response(null, { status: reponseTechLead })
})

const exemple = { id: 'evt_1', type: 'stock.below_threshold', survenu_le: '2026-12-07T09:00:00Z', contenu: { article_id: 'art_018', quantite_restante: 7 } }
async function poster(message: unknown, signature?: string | null) {
  const corps = typeof message === 'string' ? message : JSON.stringify(message)
  const entete = signature === undefined ? await signer(corps, SECRET) : signature
  const r = await fetch(RECEVOIR, { method: 'POST', body: corps, headers: entete ? { 'x-evenement-signature': entete } : {} })
  return { statut: r.status, corps: await r.json() }
}
const vider = async (cle = CLE) => {
  const r = await fetch(ENVOYER, { method: 'POST', headers: { apikey: cle } })
  return { statut: r.status, corps: await r.json() }
}
const emettre = (type = 'tariff.updated') => sql(`insert into evenement_emis (type, contenu) values ('${type}', '{"tarif_id":"tar_205"}') returning id`)

Deno.test({ name: 'webhooks', sanitizeOps: false, sanitizeResources: false, fn: async (t) => {
  lancer('recevoir-evenement', 4032)
  lancer('envoyer-evenements', 4033)
  await Promise.all([attendre('http://127.0.0.1:4031'), attendre(RECEVOIR), attendre(ENVOYER)])

  try {
    await t.step('signature : bonne, modifiée, mauvais secret, trop vieille', async () => {
      const s = await signer('bonjour', SECRET)
      assert.equal(await signatureValide('bonjour', s, SECRET), true)
      assert.equal(await signatureValide('bonsoir', s, SECRET), false)
      assert.equal(await signatureValide('bonjour', s, 'autre'), false)
      assert.equal(await signatureValide('bonjour', s, SECRET, Date.now() + 301_000), false)
      assert.equal(await signatureValide('bonjour', 'nimporte quoi', SECRET), false)
      await assert.rejects(signatureValide('bonjour', s, ''))
    })

    await t.step('un message signé est enregistré, le doublon est ignoré', async () => {
      assert.deepEqual(await poster(exemple), { statut: 200, corps: { recu: true, deja_recu: false } })
      assert.deepEqual(await poster(exemple), { statut: 200, corps: { recu: true, deja_recu: true } })
      assert.equal(await sql('select count(*) from evenement_recu'), '1')
    })

    await t.step('dix envois du même message en même temps ne font qu\'une ligne', async () => {
      const r = await Promise.all(Array.from({ length: 10 }, () => poster({ ...exemple, id: 'evt_2' })))
      assert.equal(r.filter((x) => x.corps.deja_recu === false).length, 1)
    })

    await t.step('des messages dans le désordre se relisent par date', async () => {
      for (const [id, date, statut] of [['c3', '2026-12-10T10:00:00Z', 'livree'], ['c1', '2026-12-08T10:00:00Z', 'acceptee'], ['c2', '2026-12-09T10:00:00Z', 'expediee']]) {
        await poster({ id, type: 'order.status_changed', survenu_le: date, contenu: { statut } })
      }
      assert.equal(await sql("select string_agg(contenu->>'statut', ',' order by survenu_le) from evenement_recu where type = 'order.status_changed'"), 'acceptee,expediee,livree')
    })

    await t.step('les mauvais messages sont refusés et rien n\'est enregistré', async () => {
      const avant = await sql('select count(*) from evenement_recu')
      assert.equal((await poster(exemple, null)).statut, 401)
      assert.equal((await poster(exemple, await signer('autre chose', SECRET))).statut, 401)
      assert.equal((await poster('{pas du json')).statut, 400)
      assert.equal((await poster({ ...exemple, id: '' })).statut, 400)
      assert.equal((await poster({ ...exemple, id: 'x', type: 'tariff.updated' })).statut, 400)
      assert.equal((await poster({ ...exemple, id: 'x', survenu_le: 'hier' })).statut, 400)
      assert.equal((await poster({ ...exemple, id: 'x', contenu: [] })).statut, 400)
      assert.equal((await poster('x'.repeat(70_000))).statut, 413)
      const get = await fetch(RECEVOIR); await get.body?.cancel()
      assert.equal(get.status, 405)
      assert.equal(await sql('select count(*) from evenement_recu'), avant)
    })

    await t.step('un envoi réussi part signé, une seule fois', async () => {
      const id = await emettre()
      assert.equal((await vider('mauvaise')).statut, 401)
      assert.deepEqual((await vider()).corps, { envoye: 1, a_envoyer: 0, abandonne: 0 })
      assert.deepEqual((await vider()).corps, { envoye: 0, a_envoyer: 0, abandonne: 0 })
      assert.equal(recusParTechLead.length, 1)
      const { corps, signature } = recusParTechLead[0]
      assert.equal(await signatureValide(corps, signature, SECRET), true)
      assert.equal(JSON.parse(corps).id, id)
      assert.equal(JSON.parse(corps).type, 'tariff.updated')
    })

    await t.step('un échec est journalisé puis réessayé plus tard avec le même identifiant', async () => {
      recusParTechLead.length = 0
      reponseTechLead = 500
      const id = await emettre('contract.signed')
      assert.equal((await vider()).corps.a_envoyer, 1)
      assert.equal((await vider()).corps.a_envoyer, 0, 'pas de nouvel essai avant le délai')
      await sql(`update evenement_emis set prochain_essai_le = now() where id = '${id}'`)
      await vider()
      assert.equal(await sql(`select round(extract(epoch from prochain_essai_le - now()) / 60) from evenement_emis where id = '${id}'`), '2')
      reponseTechLead = 200
      await sql(`update evenement_emis set prochain_essai_le = now() where id = '${id}'`)
      assert.equal((await vider()).corps.envoye, 1)
      assert.equal(await sql(`select string_agg(statut_http::text, ',' order by id) from evenement_emis_essai where evenement_id = '${id}'`), '500,500,200')
      assert.deepEqual([...new Set(recusParTechLead.map((r) => JSON.parse(r.corps).id))], [id])
    })

    await t.step('après 10 échecs on abandonne', async () => {
      reponseTechLead = 500
      const id = await emettre('alert.created')
      for (let i = 0; i < 10; i++) {
        await sql(`update evenement_emis set prochain_essai_le = now() where id = '${id}'`)
        await vider()
      }
      assert.equal(await sql(`select statut || tentatives from evenement_emis where id = '${id}'`), 'abandonne10')
      reponseTechLead = 200
    })

    await t.step('deux envois lancés en même temps ne doublent rien', async () => {
      recusParTechLead.length = 0
      for (let i = 0; i < 12; i++) await emettre()
      await Promise.all([vider(), vider(), vider()])
      assert.equal(recusParTechLead.length, 12)
      assert.equal(new Set(recusParTechLead.map((r) => JSON.parse(r.corps).id)).size, 12)
    })

    await t.step('un visiteur ou un utilisateur connecté n\'a accès à rien', async () => {
      for (const role of ['anon', 'authenticated']) {
        for (const table of ['evenement_recu', 'evenement_emis', 'evenement_emis_essai']) {
          await assert.rejects(sql(`select * from ${table}`, role), /permission denied/)
        }
        await assert.rejects(sql('select prendre_evenements_a_envoyer()', role), /permission denied/)
        await assert.rejects(sql("select noter_essai(gen_random_uuid(), 200)", role), /permission denied/)
      }
    })

    await t.step('base en panne : on demande de réessayer, sans donner de détail', async () => {
      await relais.shutdown()
      const r = await poster({ ...exemple, id: 'evt_panne' })
      assert.equal(r.statut, 503)
      assert.equal(r.corps.erreur.code, 'indisponible')
    })
  } finally {
    for (const p of processus) p.kill()
    await techLead.shutdown()
  }
} })

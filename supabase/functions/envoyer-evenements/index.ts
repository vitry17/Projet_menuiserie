// Envoie à l'équipe Tech Lead les événements en attente. À lancer toutes les minutes.
import { appelerBase, cleSecrete, lireVariable } from '../_shared/base.ts'
import { ENTETE_SIGNATURE, signer } from '../_shared/signature.ts'

type Evenement = { id: string; type: string; survenu_le: string; contenu: unknown }

async function envoyer({ id, type, survenu_le, contenu }: Evenement, adresse: string, secret: string) {
  const corps = JSON.stringify({ id, type, survenu_le: new Date(survenu_le).toISOString(), contenu })
  try {
    const reponse = await fetch(adresse, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [ENTETE_SIGNATURE]: await signer(corps, secret) },
      body: corps,
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    })
    await reponse.body?.cancel()
    return { statut_http: reponse.status, erreur: reponse.ok ? null : `Réponse ${reponse.status}` }
  } catch (e) {
    return { statut_http: null, erreur: e instanceof Error ? e.message : String(e) }
  }
}

Deno.serve(async (requete) => {
  try {
    if (requete.headers.get('apikey') !== cleSecrete()) {
      return Response.json({ erreur: { code: 'acces_refuse', message: 'Clé absente ou fausse' } }, { status: 401 })
    }
    const adresse = lireVariable('TECHLEAD_WEBHOOK_URL')
    const secret = lireVariable('TECHLEAD_WEBHOOK_SECRET')
    const evenements = await appelerBase('rpc/prendre_evenements_a_envoyer', {}) as Evenement[]

    const bilan: Record<string, number> = { envoye: 0, a_envoyer: 0, abandonne: 0 }
    await Promise.all(evenements.map(async (evenement) => {
      const resultat = await envoyer(evenement, adresse, secret)
      const statut = await appelerBase('rpc/noter_essai', { evenement: evenement.id, ...resultat }) as string
      bilan[statut]++
    }))
    return Response.json(bilan)
  } catch (e) {
    console.error(e)
    return Response.json({ erreur: { code: 'indisponible', message: 'Voir les journaux de la fonction' } }, { status: 503 })
  }
})

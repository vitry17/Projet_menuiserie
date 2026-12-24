// Reçoit les événements de l'équipe Tech Lead et les enregistre une seule fois.
import { appelerBase, lireVariable } from '../_shared/base.ts'
import { ENTETE_SIGNATURE, signatureValide } from '../_shared/signature.ts'

const TYPES = ['price.changed', 'stock.below_threshold', 'order.status_changed', 'delivery.late']
const TAILLE_MAX = 64 * 1024
const DATE_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/

const erreur = (statut: number, code: string, message: string) =>
  Response.json({ erreur: { code, message } }, { status: statut })

function probleme(e: unknown): string | null {
  if (typeof e !== 'object' || e === null || Array.isArray(e)) return 'le message doit être un objet JSON'
  const { id, type, survenu_le, contenu } = e as Record<string, unknown>
  if (typeof id !== 'string' || id.length < 1 || id.length > 200) return 'id est obligatoire, 200 caractères au maximum'
  if (typeof type !== 'string' || !TYPES.includes(type)) return `type doit être l'un de : ${TYPES.join(', ')}`
  if (typeof survenu_le !== 'string' || !DATE_ISO.test(survenu_le) || Number.isNaN(Date.parse(survenu_le))) return 'survenu_le doit être une date comme 2026-12-07T09:00:00Z'
  if (typeof contenu !== 'object' || contenu === null || Array.isArray(contenu)) return 'contenu doit être un objet'
  return null
}

Deno.serve(async (requete) => {
  if (requete.method !== 'POST') return erreur(405, 'methode_refusee', 'Envoyer le message avec POST')
  try {
    if (Number(requete.headers.get('content-length') ?? 0) > TAILLE_MAX) return erreur(413, 'message_trop_long', '64 Ko au maximum')
    const corps = await requete.text()
    if (corps.length > TAILLE_MAX) return erreur(413, 'message_trop_long', '64 Ko au maximum')

    // La signature se vérifie avant de lire le contenu.
    if (!await signatureValide(corps, requete.headers.get(ENTETE_SIGNATURE), lireVariable('TECHLEAD_WEBHOOK_SECRET'))) {
      return erreur(401, 'signature_invalide', 'Signature absente, fausse ou trop vieille')
    }

    let evenement
    try { evenement = JSON.parse(corps) } catch { return erreur(400, 'message_invalide', 'JSON illisible') }
    const souci = probleme(evenement)
    if (souci) return erreur(400, 'message_invalide', souci)

    const { id, type, survenu_le, contenu } = evenement
    const lignes = await appelerBase('evenement_recu', { id, type, survenu_le, contenu }, 'resolution=ignore-duplicates,return=representation') as unknown[]
    return Response.json({ recu: true, deja_recu: lignes.length === 0 })
  } catch (e) {
    // On répond 503 pour que l'émetteur réessaie plus tard. Le détail reste dans nos journaux.
    console.error(e)
    return erreur(503, 'indisponible', 'Réessayer plus tard')
  }
})

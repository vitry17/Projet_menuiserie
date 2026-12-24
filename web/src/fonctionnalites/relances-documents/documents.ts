import type { Document, Famille, Fournisseur, TypeDocument } from '../../donnees/types.ts'

export const DOCUMENTS: Record<TypeDocument, string> = {
  kbis: 'Kbis',
  urssaf: 'Attestation Urssaf',
  assurance: 'Assurance professionnelle',
  formaldehyde: 'Attestation formaldéhyde',
}
export const JOURS_AVANT = 30

export type Etat = 'manquant' | 'expiré' | 'à renouveler' | 'à jour'
export type Piece = { fournisseur: Fournisseur; type: TypeDocument; etat: Etat; expiration?: string }

// L'attestation formaldéhyde concerne seulement les panneaux.
export const demandes = (famille: Famille): TypeDocument[] => ['kbis', 'urssaf', 'assurance', ...(famille === 'panneaux' ? (['formaldehyde'] as const) : [])]

const plusJours = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

// Un document est encore valable le jour de son expiration.
export function etatDe(expiration: string | undefined, jour: string): Etat {
  if (!expiration) return 'manquant'
  if (expiration < jour) return 'expiré'
  return expiration <= plusJours(jour, JOURS_AVANT) ? 'à renouveler' : 'à jour'
}

const URGENCE: Etat[] = ['expiré', 'manquant', 'à renouveler', 'à jour']

// On suit les fournisseurs retenus : sans contrat, il n'y a rien à relancer.
export function dossiers(fournisseurs: Fournisseur[], documents: Document[], jour: string): Piece[] {
  return fournisseurs.filter((f) => f.statut === 'retenu').flatMap((fournisseur) =>
    demandes(fournisseur.categorie).map((type) => {
      // Si le document a été renvoyé, on garde celui qui expire le plus tard.
      const expiration = documents.filter((d) => d.fournisseur_id === fournisseur.id && d.type === type).map((d) => d.date_expiration).sort().at(-1)
      return { fournisseur, type, etat: etatDe(expiration, jour), ...(expiration && { expiration }) }
    }),
  ).sort((a, b) => URGENCE.indexOf(a.etat) - URGENCE.indexOf(b.etat) || (a.expiration ?? '').localeCompare(b.expiration ?? ''))
}

// Un seul message par fournisseur, avec tout ce qui lui est demandé.
export function messageRelance(pieces: Piece[], entreprise: string, ecrireDate: (iso: string) => string): string {
  const lignes = pieces.map((p) => `- ${DOCUMENTS[p.type]}${p.expiration ? ` (dernière version reçue valable jusqu'au ${ecrireDate(p.expiration)})` : ''}`)
  return `Bonjour,\n\nPour garder votre dossier à jour, pouvez-vous nous envoyer en réponse à ce message :\n${lignes.join('\n')}\n\nMerci,\n${entreprise}`
}

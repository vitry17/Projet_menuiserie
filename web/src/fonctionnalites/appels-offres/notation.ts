import type { AppelOffres, Offre } from '../../donnees/types.ts'

export const lignesDe = (ao: AppelOffres) => ao.lots.flatMap((l) => l.lignes)
export const montantReference = (ao: AppelOffres) => lignesDe(ao).reduce((s, l) => s + l.volume * l.prix_reference_ht, 0)
export const montantOffre = (ao: AppelOffres, offre: Offre) => lignesDe(ao).reduce((s, l) => s + l.volume * (offre.prix[l.article_id] ?? 0), 0)
export const estComplete = (ao: AppelOffres, offre: Offre) => lignesDe(ao).every((l) => (offre.prix[l.article_id] ?? 0) > 0)

// La dernière offre de chaque fournisseur : c'est elle qui compte après une négociation.
export function dernieresOffres(ao: AppelOffres, offres: Offre[]): Offre[] {
  const parFournisseur = new Map<string, Offre>()
  for (const o of offres) {
    if (o.appel_offres_id !== ao.id) continue
    const gardee = parFournisseur.get(o.fournisseur_id)
    if (!gardee || o.tour > gardee.tour) parFournisseur.set(o.fournisseur_id, o)
  }
  return [...parFournisseur.values()]
}

export type Note = { offre: Offre; montant: number; points: AppelOffres['poids']; total: number }

// Note sur 100. La meilleure offre d'un critère a tous ses points, les autres une part proportionnelle.
// Le moins cher, le plus rapide et le plus petit minimum gagnent. Pour le paiement, c'est le délai le plus long.
// Une offre à laquelle il manque un prix n'est pas notée, sinon elle paraîtrait moins chère.
export function noter(ao: AppelOffres, offres: Offre[]): Note[] {
  const candidates = dernieresOffres(ao, offres).filter((o) => estComplete(ao, o)).map((offre) => ({ offre, montant: montantOffre(ao, offre) }))
  if (candidates.length === 0) return []
  const plusPetit = (lire: (c: (typeof candidates)[number]) => number) => Math.min(...candidates.map(lire))
  const prix = plusPetit((c) => c.montant)
  const delai = plusPetit((c) => c.offre.delai_jours)
  const minimum = plusPetit((c) => c.offre.minimum_commande)
  const paiement = Math.max(...candidates.map((c) => c.offre.delai_paiement_jours))

  return candidates.map(({ offre, montant }) => {
    const points = {
      prix: (ao.poids.prix * prix) / montant,
      delai_livraison: (ao.poids.delai_livraison * delai) / offre.delai_jours,
      delai_paiement: paiement === 0 ? ao.poids.delai_paiement : (ao.poids.delai_paiement * offre.delai_paiement_jours) / paiement,
      minimum_commande: (ao.poids.minimum_commande * minimum) / offre.minimum_commande,
    }
    return { offre, montant, points, total: Object.values(points).reduce((s, p) => s + p, 0) }
  }).sort((a, b) => b.total - a.total)
}

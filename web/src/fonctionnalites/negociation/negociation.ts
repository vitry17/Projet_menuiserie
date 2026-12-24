import type { AppelOffres, Donnees, Offre } from '../../donnees/types.ts'
import { estComplete, montantOffre, montantReference, noter } from '../appels-offres/notation.ts'

// Toutes les offres d'un fournisseur, du premier au dernier tour.
export const toursDe = (offres: Offre[], aoId: string, fournisseurId: string) =>
  offres.filter((o) => o.appel_offres_id === aoId && o.fournisseur_id === fournisseurId).sort((a, b) => a.tour - b.tour)

const arrondi = (n: number) => Math.round(n * 100) / 100

// Que se passe-t-il si ce fournisseur baisse encore ses prix de tant de pour cent ?
export function simuler(ao: AppelOffres, offres: Offre[], fournisseurId: string, remise: number) {
  const derniere = toursDe(offres, ao.id, fournisseurId).at(-1)
  if (!derniere || !estComplete(ao, derniere)) return null
  const simulee: Offre = {
    ...derniere,
    tour: derniere.tour + 1,
    prix: Object.fromEntries(Object.entries(derniere.prix).map(([id, p]) => [id, arrondi(p * (1 - remise / 100))])),
  }
  const classement = noter(ao, [...offres, simulee])
  const montant = montantOffre(ao, simulee)
  return {
    montant,
    economie: montantReference(ao) - montant,
    rang: classement.findIndex((n) => n.offre.fournisseur_id === fournisseurId) + 1,
    note: classement.find((n) => n.offre.fournisseur_id === fournisseurId)!.total,
  }
}

// Attribue l'appel d'offres. Choisir un autre fournisseur que le mieux noté reste possible, mais il faut dire pourquoi.
export function attribuer(donnees: Donnees, aoId: string, fournisseurId: string, motif: string, date: string): Donnees {
  const ao = donnees.appelsOffres.find((a) => a.id === aoId)
  if (!ao) throw new Error('Appel d\'offres introuvable')
  if (ao.statut !== 'ouvert') throw new Error('Cet appel d\'offres est déjà attribué')
  const classement = noter(ao, donnees.offres)
  if (!classement.some((n) => n.offre.fournisseur_id === fournisseurId)) throw new Error('Ce fournisseur n\'a pas d\'offre complète')
  const premier = classement[0]!.offre.fournisseur_id === fournisseurId
  if (!premier && !motif.trim()) throw new Error('Ce fournisseur n\'est pas le mieux noté. Écrivez pourquoi vous le choisissez.')
  return {
    ...donnees,
    appelsOffres: donnees.appelsOffres.map((a) => (a.id === aoId ? { ...a, statut: 'attribué', attribution: { fournisseur_id: fournisseurId, motif: motif.trim() || 'Meilleure note', date } } : a)),
    fournisseurs: donnees.fournisseurs.map((f) => (f.id === fournisseurId ? { ...f, statut: 'retenu' } : f)),
  }
}

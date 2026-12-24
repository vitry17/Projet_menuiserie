// Charge les données fictives de docs/donnees. Le jour où la base Supabase est prête,
// c'est le seul fichier à remplacer : les pages ne savent pas d'où viennent les données.
import appelsCsv from '../../../docs/donnees/appels_offres.csv?raw'
import articlesCsv from '../../../docs/donnees/articles.csv?raw'
import criteresCsv from '../../../docs/donnees/criteres.csv?raw'
import documentsCsv from '../../../docs/donnees/documents.csv?raw'
import fournisseursCsv from '../../../docs/donnees/fournisseurs.csv?raw'
import lotsCsv from '../../../docs/donnees/lots.csv?raw'
import offresCsv from '../../../docs/donnees/offres.csv?raw'
import prixCsv from '../../../docs/donnees/prix.csv?raw'
import { lireCsv } from './csv.ts'
import type { AppelOffres, Article, Document, Donnees, Fournisseur, Lot, Offre, Prix } from './types.ts'

type Ligne = Record<string, string>
// Remplace les textes par des nombres dans les colonnes indiquées.
const nombres = (ligne: Ligne, ...champs: string[]) => ({ ...ligne, ...Object.fromEntries(champs.map((c) => [c, Number(ligne[c])])) })

function lireLots(appelId: string): Lot[] {
  const lots = new Map<string, Lot>()
  for (const l of lireCsv(lotsCsv)) {
    if (l.appel_offres_id !== appelId) continue
    const lot = lots.get(l.lot_id!) ?? { nom: l.lot!, lignes: [] }
    lot.lignes.push({ article_id: l.article_id!, volume: Number(l.volume_estime), prix_reference_ht: Number(l.prix_reference_ht) })
    lots.set(l.lot_id!, lot)
  }
  return [...lots.values()]
}

function lireOffres(): Offre[] {
  const offres = new Map<string, Offre>()
  for (const o of lireCsv(offresCsv)) {
    const cle = `${o.appel_offres_id} ${o.fournisseur_id} ${o.tour}`
    const offre = offres.get(cle) ?? {
      appel_offres_id: o.appel_offres_id!, fournisseur_id: o.fournisseur_id!, tour: Number(o.tour), date: o.date_reponse!, prix: {},
      delai_jours: Number(o.delai_jours), delai_paiement_jours: Number(o.delai_paiement_jours), minimum_commande: Number(o.minimum_commande),
    }
    offre.prix[o.article_id!] = Number(o.prix_ht)
    offres.set(cle, offre)
  }
  return [...offres.values()]
}

export function chargerDonnees(): Donnees {
  const criteres = lireCsv(criteresCsv)
  const offres = lireOffres()
  return {
    fournisseurs: lireCsv(fournisseursCsv).map((f) => nombres(f, 'delai_livraison_jours', 'delai_paiement_jours') as unknown as Fournisseur),
    articles: lireCsv(articlesCsv).map((a) => nombres(a, 'prix_actuel_ht', 'volume_annuel') as unknown as Article),
    prix: lireCsv(prixCsv).map((p) => nombres(p, 'prix_ht') as unknown as Prix),
    documents: lireCsv(documentsCsv) as unknown as Document[],
    offres,
    appelsOffres: lireCsv(appelsCsv).map(({ fournisseur_retenu_id, ...a }) => ({
      ...a,
      poids: Object.fromEntries(criteres.filter((c) => c.appel_offres_id === a.id).map((c) => [c.critere, Number(c.poids)])),
      lots: lireLots(a.id!),
      ...(fournisseur_retenu_id && {
        attribution: {
          fournisseur_id: fournisseur_retenu_id,
          motif: 'Meilleure note',
          date: offres.filter((o) => o.appel_offres_id === a.id).map((o) => o.date).sort().at(-1),
        },
      }),
    }) as unknown as AppelOffres),
  }
}

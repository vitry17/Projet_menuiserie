export const FAMILLES = {
  panneaux: 'Panneaux',
  bois_massif: 'Bois massif',
  quincaillerie: 'Quincaillerie',
  colles_finitions: 'Colles et finitions',
  visserie_fixations: 'Visserie et fixations',
  menuiseries_exterieures: 'Menuiseries extérieures',
  abrasifs: 'Abrasifs',
} as const
export type Famille = keyof typeof FAMILLES

export const STATUTS_FOURNISSEUR = ['identifié', 'consulté', 'retenu', 'écarté'] as const
export type StatutFournisseur = (typeof STATUTS_FOURNISSEUR)[number]

export type Fournisseur = {
  id: string
  raison_sociale: string
  siren: string
  categorie: Famille
  statut: StatutFournisseur
  ville: string
  code_postal: string
  email: string
  telephone: string
  delai_livraison_jours: number
  frequence_livraison: string
  delai_paiement_jours: number
}

export type Article = {
  id: string
  reference: string
  libelle: string
  famille: Famille
  unite: string
  fournisseur_id: string
  prix_actuel_ht: number
  volume_annuel: number
}

export const CRITERES = {
  prix: 'Prix',
  delai_livraison: 'Délai de livraison',
  delai_paiement: 'Délai de paiement',
  minimum_commande: 'Minimum de commande',
} as const
export type Critere = keyof typeof CRITERES

export type Lot = { nom: string; lignes: { article_id: string; volume: number; prix_reference_ht: number }[] }

export type AppelOffres = {
  id: string
  titre: string
  famille: Famille
  date_ouverture: string
  date_limite: string
  statut: 'ouvert' | 'attribué'
  exigences: string
  poids: Record<Critere, number>
  lots: Lot[]
  attribution?: { fournisseur_id: string; motif: string; date: string }
}

// Une réponse d'un fournisseur à un tour donné, avec un prix par article.
export type Offre = {
  appel_offres_id: string
  fournisseur_id: string
  tour: number
  date: string
  prix: Record<string, number>
  delai_jours: number
  delai_paiement_jours: number
  minimum_commande: number
}

export type Prix = { article_id: string; date_effet: string; prix_ht: number; type: 'catalogue' | 'negocie'; fournisseur_id: string }

export type TypeDocument = 'kbis' | 'urssaf' | 'assurance' | 'formaldehyde'
export type Document = { id: string; fournisseur_id: string; type: TypeDocument; date_emission: string; date_expiration: string }

export type Donnees = {
  fournisseurs: Fournisseur[]
  articles: Article[]
  appelsOffres: AppelOffres[]
  offres: Offre[]
  prix: Prix[]
  documents: Document[]
}

import type { Article, Famille, Prix } from '../../donnees/types.ts'

// Indices de prix Insee, marché français, base 100 en 2021. Parus le 18/12/2026, novembre 2026 est provisoire.
export const INDICES: Partial<Record<Famille, { nom: string; adresse: string; avant: number; apres: number }>> = {
  panneaux: { nom: 'Panneaux et placages', adresse: 'https://www.insee.fr/fr/statistiques/serie/010764118', avant: 110.2, apres: 119.5 },
  bois_massif: { nom: 'Produits du sciage', adresse: 'https://www.insee.fr/fr/statistiques/serie/010764116', avant: 113.8, apres: 115.1 },
  quincaillerie: { nom: 'Serrures et ferrures', adresse: 'https://www.insee.fr/fr/statistiques/serie/010764210', avant: 118.4, apres: 121.1 },
}

// Écart à partir duquel une hausse mérite une discussion. C'est notre choix, à confirmer avec le gérant.
export const SEUIL = 0.03

export type Comparaison = { article: Article; hausse: number; indice: number; ecart: number; aDiscuter: boolean }

// Compare la hausse du prix catalogue sur un an à celle de l'indice de la même famille.
export function comparer(articles: Article[], prix: Prix[]): Comparaison[] {
  return articles.flatMap((article) => {
    const serie = INDICES[article.famille]
    if (!serie) return []
    const catalogue = prix.filter((p) => p.article_id === article.id && p.type === 'catalogue').sort((a, b) => a.date_effet.localeCompare(b.date_effet))
    const dernier = catalogue.at(-1)
    if (!dernier) return []
    // Le prix qui était en vigueur un an avant, avec un mois de tolérance.
    const limite = new Date(`${dernier.date_effet}T00:00:00Z`)
    limite.setUTCFullYear(limite.getUTCFullYear() - 1)
    limite.setUTCMonth(limite.getUTCMonth() + 1)
    const ancien = catalogue.findLast((p) => p.date_effet <= limite.toISOString().slice(0, 10))
    if (!ancien) return []
    const hausse = dernier.prix_ht / ancien.prix_ht - 1
    const indice = serie.apres / serie.avant - 1
    return [{ article, hausse, indice, ecart: hausse - indice, aDiscuter: hausse - indice > SEUIL }]
  }).sort((a, b) => b.ecart - a.ecart)
}

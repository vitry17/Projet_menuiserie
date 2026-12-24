import type { Prix } from '../../donnees/types.ts'

export const parDate = (prix: Prix[]) => [...prix].sort((a, b) => a.date_effet.localeCompare(b.date_effet))

// Le prix en vigueur est le dernier dont la date d'effet est passée. Un tarif négocié passe avant un prix catalogue.
export function prixEnVigueur(prix: Prix[], jour: string): Prix | undefined {
  const passes = parDate(prix.filter((p) => p.date_effet <= jour))
  return passes.findLast((p) => p.type === 'negocie') ?? passes.at(-1)
}

// Variation entre chaque prix et le précédent. La première ligne n'en a pas.
export function variations(prix: Prix[]): (Prix & { variation: number | null })[] {
  return parDate(prix).map((p, i, liste) => {
    const avant = liste[i - 1]
    return { ...p, variation: avant ? p.prix_ht / avant.prix_ht - 1 : null }
  })
}

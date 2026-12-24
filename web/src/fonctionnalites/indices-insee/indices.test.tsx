import { expect, test } from 'vitest'
import { chargerDonnees } from '../../donnees/charger.ts'
import { comparer, INDICES } from './indices.ts'

test('les hausses des indices sont celles du J2', () => {
  const sur1an = (f: keyof typeof INDICES) => Number(((INDICES[f]!.apres / INDICES[f]!.avant - 1) * 100).toFixed(1))
  expect([sur1an('panneaux'), sur1an('bois_massif'), sur1an('quincaillerie')]).toEqual([8.4, 1.1, 2.3])
})

test('un chêne à +10 % ne suit pas son marché, un panneau à +8 % oui', () => {
  const { articles, prix } = chargerDonnees()
  const lignes = comparer(articles, prix)
  const avis = (id: string) => lignes.find((l) => l.article.id === id)!
  expect(avis('art_006').hausse).toBeCloseTo(0.1, 2)
  expect(avis('art_006').aDiscuter).toBe(true)
  expect(avis('art_018').aDiscuter).toBe(false)
})

test('une famille sans indice ou un article sans historique est laissé de côté', () => {
  const { articles, prix } = chargerDonnees()
  expect(comparer(articles, prix).some((l) => l.article.famille === 'abrasifs')).toBe(false)
  expect(comparer(articles, [])).toEqual([])
  expect(comparer(articles, prix.filter((p) => p.date_effet > '2026-01-01'))).toEqual([])
})

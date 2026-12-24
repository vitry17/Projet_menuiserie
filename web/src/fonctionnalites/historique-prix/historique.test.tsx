import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test } from 'vitest'
import { FournirDonnees } from '../../donnees/magasin.tsx'
import type { Prix } from '../../donnees/types.ts'
import { prixEnVigueur, variations } from './evolution.ts'
import { page } from './page.tsx'

afterEach(cleanup)
const prix = (date_effet: string, prix_ht: number, type: Prix['type'] = 'catalogue'): Prix => ({ article_id: 'a', date_effet, prix_ht, type, fournisseur_id: 'f' })

test('le prix en vigueur ignore les prix à venir et préfère le tarif négocié', () => {
  const liste = [prix('2026-06-01', 12), prix('2025-01-01', 10), prix('2026-03-01', 9, 'negocie'), prix('2027-01-01', 8, 'negocie')]
  expect(prixEnVigueur(liste, '2025-06-01')?.prix_ht).toBe(10)
  expect(prixEnVigueur(liste, '2026-12-24')?.prix_ht).toBe(9)
  expect(prixEnVigueur(liste, '2020-01-01')).toBeUndefined()
})

test('les variations se calculent dans l\'ordre des dates', () => {
  const v = variations([prix('2026-01-01', 11), prix('2025-01-01', 10)])
  expect(v[0]!.variation).toBeNull()
  expect(v[1]!.variation).toBeCloseTo(0.1)
})

test('la page montre le tarif négocié et change de référence', async () => {
  const u = userEvent.setup()
  render(<FournirDonnees><page.Composant /></FournirDonnees>)
  expect(screen.getByText(/négocié avec Panneaux du Canal/).textContent).toContain('24,90')
  expect(screen.getAllByRole('row')).toHaveLength(6)
  await u.selectOptions(screen.getByLabelText('Référence'), 'Chêne avivé 27 mm')
  expect(screen.getByText(/au catalogue de Scierie des Trois Chênes/)).toBeTruthy()
})

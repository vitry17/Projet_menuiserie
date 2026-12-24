import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test } from 'vitest'
import { App } from './App.tsx'
import { chargerDonnees } from './donnees/charger.ts'
import { FournirDonnees } from './donnees/magasin.tsx'
import { lien, pages } from './pages.ts'

afterEach(cleanup)
const ouvrir = (adresse: string) =>
  render(<MemoryRouter initialEntries={[adresse]}><FournirDonnees><App /></FournirDonnees></MemoryRouter>)

test('les données fictives sont bien lues', () => {
  const d = chargerDonnees()
  expect(d.fournisseurs).toHaveLength(10)
  expect(d.articles).toHaveLength(30)
  expect(d.appelsOffres.map((a) => a.statut)).toEqual(['attribué', 'attribué', 'ouvert'])
  for (const a of d.appelsOffres) expect(Object.values(a.poids).reduce((s, p) => s + p, 0)).toBe(100)
  expect(d.articles.find((a) => a.id === 'art_018')).toMatchObject({ prix_actuel_ht: 27.2, famille: 'panneaux' })
  expect(d.offres.every((o) => Object.values(o.prix).every((p) => p > 0))).toBe(true)
})

test.each(pages.map((p) => [p.titre, lien(p)]))('la page %s s\'ouvre avec un seul titre principal', (_, adresse) => {
  ouvrir(adresse)
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
})

test('une adresse inconnue le dit', () => {
  ouvrir('/nimporte-quoi')
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Page introuvable')
})

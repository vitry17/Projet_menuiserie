import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test } from 'vitest'
import { chargerDonnees } from '../../donnees/charger.ts'
import { FournirDonnees } from '../../donnees/magasin.tsx'
import { attribuer, simuler, toursDe } from './negociation.ts'
import { page } from './page.tsx'

afterEach(cleanup)
const donnees = chargerDonnees()
const ao = donnees.appelsOffres.find((a) => a.id === 'ao_003')!

test('la simulation baisse le montant sans toucher aux vraies offres', () => {
  const avant = donnees.offres.length
  const sans = simuler(ao, donnees.offres, 'fou_003', 0)!
  const avec = simuler(ao, donnees.offres, 'fou_003', 10)!
  expect(sans.montant).toBeCloseTo(5059, -1)
  expect(avec.montant / sans.montant).toBeCloseTo(0.9, 2)
  expect(avec.economie).toBeGreaterThan(sans.economie)
  expect(donnees.offres).toHaveLength(avant)
  expect(simuler(ao, donnees.offres, 'fou_001', 5)).toBeNull()
})

test('les règles d\'attribution', () => {
  const choisir = (fournisseur: string, motif = '') => attribuer(donnees, 'ao_003', fournisseur, motif, '2026-12-24')
  expect(() => choisir('fou_003')).toThrow(/pas le mieux noté/)
  expect(() => choisir('fou_001')).toThrow(/pas d'offre complète/)
  expect(() => attribuer(donnees, 'ao_001', 'fou_001', '', '2026-12-24')).toThrow(/déjà attribué/)
  expect(choisir('fou_005').appelsOffres.find((a) => a.id === 'ao_003')!.attribution!.motif).toBe('Meilleure note')
  const avecMotif = choisir('fou_003', 'Un seul fournisseur pour la quincaillerie')
  expect(avecMotif.appelsOffres.find((a) => a.id === 'ao_003')).toMatchObject({ statut: 'attribué', attribution: { fournisseur_id: 'fou_003' } })
  expect(avecMotif.fournisseurs.find((f) => f.id === 'fou_003')!.statut).toBe('retenu')
})

test('un deuxième tour est enregistré, puis on attribue', async () => {
  const u = userEvent.setup()
  render(<FournirDonnees><page.Composant /></FournirDonnees>)
  await u.selectOptions(screen.getByLabelText('Fournisseur à négocier'), 'Fixations Rivoire')
  const offre = within(screen.getByRole('form', { name: 'Nouvelle offre' }))
  const premier = toursDe(donnees.offres, 'ao_003', 'fou_005')[0]!
  const vis = offre.getByLabelText('Vis agglo 4 x 40 mm, boîte de 500') as HTMLInputElement
  expect(Number(vis.value)).toBe(premier.prix.art_020)
  await u.clear(vis); await u.type(vis, '12.5')
  await u.click(offre.getByRole('button'))
  expect(screen.getByText('Le tour 2 de Fixations Rivoire est enregistré.')).toBeTruthy()
  expect(within(screen.getByRole('table', { name: 'Tous les tours' })).getAllByRole('row')).toHaveLength(5)

  const choix = within(screen.getByRole('form', { name: 'Attribution' }))
  await u.selectOptions(choix.getByLabelText('Fournisseur retenu'), 'Ferrures Atlantique')
  await u.click(choix.getByRole('button'))
  expect(screen.getByRole('alert').textContent).toMatch(/Écrivez pourquoi/)
  await u.selectOptions(choix.getByLabelText('Fournisseur retenu'), 'Fixations Rivoire')
  await u.click(choix.getByRole('button'))
  expect(screen.getByText(/est attribué à Fixations Rivoire/)).toBeTruthy()
  expect(screen.getByText('Aucun appel d\'offres en cours avec des réponses.')).toBeTruthy()
})

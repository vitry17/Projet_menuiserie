import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, test } from 'vitest'
import { App } from '../../App.tsx'
import { chargerDonnees } from '../../donnees/charger.ts'
import { FournirDonnees } from '../../donnees/magasin.tsx'
import { noter } from './notation.ts'

afterEach(cleanup)
const ouvrir = (adresse: string) => {
  render(<MemoryRouter initialEntries={[adresse]}><FournirDonnees><App /></FournirDonnees></MemoryRouter>)
  return userEvent.setup()
}
const { appelsOffres, offres } = chargerDonnees()
const resume = (id: string, liste = offres) => noter(appelsOffres.find((a) => a.id === id)!, liste).map((n) => [n.offre.fournisseur_id, Math.round(n.montant), Number(n.total.toFixed(1))])

test('les notes sont les mêmes que celles du script de vérification des données', () => {
  expect(resume('ao_001')).toEqual([['fou_001', 79076, 88.5], ['fou_009', 82569, 85.4], ['fou_008', 80956, 80.3]])
  expect(resume('ao_002')[0]).toEqual(['fou_003', 23944, 100])
  expect(resume('ao_003')).toEqual([['fou_005', 5200, 95.2], ['fou_003', 5059, 82.5], ['fou_010', 5269, 79.5]])
})

test('une offre à laquelle il manque un prix n\'est pas notée', () => {
  const sansUnPrix = offres.map((o) => (o.appel_offres_id === 'ao_003' && o.fournisseur_id === 'fou_003' ? { ...o, prix: { art_020: 1 } } : o))
  expect(resume('ao_003', sansUnPrix).map((n) => n[0])).toEqual(['fou_005', 'fou_010'])
})

test('un paiement comptant partout ne casse pas la note', () => {
  const comptant = offres.map((o) => ({ ...o, delai_paiement_jours: 0 }))
  for (const n of resume('ao_003', comptant)) expect(n[2]).toBeGreaterThan(0)
})

test('on crée un appel d\'offres, on ajoute une réponse et elle est notée', async () => {
  const u = ouvrir('/appels-offres/nouveau')
  const form = within(screen.getByRole('form', { name: 'Nouvel appel d\'offres' }))
  await u.type(form.getByLabelText('Titre'), 'Chêne 2027')
  fireEvent.change(form.getByLabelText('Date limite de réponse'), { target: { value: '2099-01-31' } })
  await u.click(form.getByRole('checkbox', { name: /Sapin/ }))

  // Les poids doivent faire 100.
  await u.clear(form.getByLabelText('Prix')); await u.type(form.getByLabelText('Prix'), '40')
  await u.click(form.getByRole('button'))
  expect(screen.getByRole('alert').textContent).toBe('Les poids font 90, il faut 100.')
  await u.clear(form.getByLabelText('Prix')); await u.type(form.getByLabelText('Prix'), '50')
  await u.click(form.getByRole('button'))

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Chêne 2027')
  expect(screen.queryByText(/Sapin/)).toBeNull()
  expect(screen.getByText('Aucune réponse complète pour l\'instant.')).toBeTruthy()

  const reponse = within(screen.getByRole('form', { name: 'Réponse d\'un fournisseur' }))
  expect(reponse.queryByRole('option', { name: 'Comptoir Bois Normand' })).toBeNull() // écarté
  for (const [champ, valeur] of [['Délai de livraison (jours)', '8'], ['Délai de paiement (jours)', '45'], ['Minimum de commande', '5'], ['Chêne avivé 27 mm', '60'], ['Chêne avivé 41 mm', '90'], ['Hêtre avivé 27 mm', '40']] as const) {
    await u.type(reponse.getByLabelText(champ), valeur)
  }
  await u.click(reponse.getByRole('button'))
  expect(screen.getByRole('status').textContent).toBe('L\'offre de Scierie des Trois Chênes est enregistrée.')
  expect(within(screen.getByRole('table', { name: 'Comparaison des offres' })).getByText('100')).toBeTruthy()
})

test('un appel d\'offres inconnu le dit', () => {
  ouvrir('/appels-offres/nimporte')
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Appel d\'offres introuvable')
})

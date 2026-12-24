import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test } from 'vitest'
import { chargerDonnees } from '../../donnees/charger.ts'
import { FournirDonnees } from '../../donnees/magasin.tsx'
import { numeroTva, sirenValide } from './identifiants.ts'
import { page } from './page.tsx'

afterEach(cleanup)
const ouvrir = () => { render(<FournirDonnees><page.Composant /></FournirDonnees>); return userEvent.setup() }

test('le contrôle du SIREN repère les fautes de frappe', () => {
  expect(sirenValide('732829320')).toBe(true)
  expect(sirenValide('732829321')).toBe(false)
  expect(sirenValide('73282932')).toBe(false)
  expect(chargerDonnees().fournisseurs.every((f) => sirenValide(f.siren))).toBe(true)
})

test('le numéro de TVA est calculé à partir du SIREN', () => {
  expect(numeroTva('732829320')).toBe('FR44732829320')
})

test('on filtre par catégorie et on change un statut', async () => {
  const u = ouvrir()
  await u.selectOptions(screen.getByLabelText('Catégorie'), 'panneaux')
  expect(screen.getByRole('table', { name: '3 fournisseurs' })).toBeTruthy()
  await u.selectOptions(screen.getByLabelText('Changer le statut de Bois et Dérivés Service'), 'écarté')
  await u.selectOptions(screen.getByLabelText('Statut'), 'écarté')
  expect(screen.getByRole('rowheader', { name: /Bois et Dérivés Service/ })).toBeTruthy()
})

test('on ajoute un fournisseur, mais pas deux fois le même ni avec un SIREN faux', async () => {
  const u = ouvrir()
  await u.click(screen.getByRole('button', { name: 'Ajouter un fournisseur' }))
  const form = within(screen.getByRole('form', { name: 'Nouveau fournisseur' }))
  for (const [champ, valeur] of [['Raison sociale', 'Bois Test'], ['SIREN', '732829321'], ['Code postal', '93100'], ['Ville', 'Montreuil'], ['E-mail professionnel', 'a@test.example'], ['Délai de livraison (jours)', '4']] as const) {
    await u.type(form.getByLabelText(champ), valeur)
  }
  const siren = form.getByLabelText('SIREN')
  await u.click(form.getByRole('button', { name: 'Enregistrer' }))
  expect(screen.getByRole('alert').textContent).toMatch(/SIREN est faux/)
  await u.clear(siren); await u.type(siren, '000001172')
  await u.click(form.getByRole('button', { name: 'Enregistrer' }))
  expect(screen.getByRole('alert').textContent).toMatch(/Panneaux du Canal/)
  await u.clear(siren); await u.type(siren, '732 829 320')
  await u.click(form.getByRole('button', { name: 'Enregistrer' }))
  expect(screen.getByRole('status').textContent).toBe('Bois Test est ajouté.')
  expect(screen.getByText('FR44732829320')).toBeTruthy()
})

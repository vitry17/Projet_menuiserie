import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { chargerDonnees } from '../../donnees/charger.ts'
import { FournirDonnees } from '../../donnees/magasin.tsx'
import { dossiers, etatDe, messageRelance } from './documents.ts'
import { page } from './page.tsx'

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-24T10:00:00Z') }) })
afterEach(() => { cleanup(); vi.useRealTimers() })
const { fournisseurs, documents } = chargerDonnees()

test('l\'état dépend de la date du jour', () => {
  expect(etatDe(undefined, '2026-12-24')).toBe('manquant')
  expect(etatDe('2026-12-23', '2026-12-24')).toBe('expiré')
  expect(etatDe('2026-12-24', '2026-12-24')).toBe('à renouveler')
  expect(etatDe('2027-01-23', '2026-12-24')).toBe('à renouveler')
  expect(etatDe('2027-01-24', '2026-12-24')).toBe('à jour')
})

test('seuls les fournisseurs retenus sont suivis, le plus urgent en premier', () => {
  const pieces = dossiers(fournisseurs, documents, '2026-12-24')
  expect(new Set(pieces.map((p) => p.fournisseur.id))).toEqual(new Set(['fou_001', 'fou_003']))
  expect(pieces[0]).toMatchObject({ type: 'urssaf', etat: 'expiré', fournisseur: { id: 'fou_003' } })
  expect(pieces.some((p) => p.fournisseur.id === 'fou_003' && p.type === 'formaldehyde')).toBe(false)
})

test('le message regroupe toutes les pièces d\'un fournisseur', () => {
  const pieces = dossiers(fournisseurs, documents, '2026-12-24').filter((p) => p.fournisseur.id === 'fou_003' && p.etat !== 'à jour')
  const texte = messageRelance(pieces, 'Menuiserie Boisvelle', (d) => d)
  expect(texte).toContain('- Attestation Urssaf (dernière version reçue valable jusqu\'au 2026-12-15)')
  expect(texte).toContain('- Kbis (dernière version reçue valable jusqu\'au 2027-01-20)')
})

test('un document reçu fait disparaître la relance', async () => {
  const u = userEvent.setup()
  render(<FournirDonnees><page.Composant /></FournirDonnees>)
  expect((screen.getByLabelText('Message pour Quincaillerie Marceau Pro') as HTMLTextAreaElement).value).toContain('Urssaf')
  const form = within(screen.getByRole('form', { name: 'Document reçu' }))
  const envoyer = async (type: string, emission: string, expiration: string) => {
    await u.selectOptions(form.getByLabelText('Fournisseur'), 'Quincaillerie Marceau Pro')
    await u.selectOptions(form.getByLabelText('Document'), type)
    fireEvent.change(form.getByLabelText('Date du document'), { target: { value: emission } })
    fireEvent.change(form.getByLabelText('Expire le'), { target: { value: expiration } })
    await u.click(form.getByRole('button'))
  }
  await envoyer('Attestation Urssaf', '2026-12-20', '2026-12-01')
  expect(screen.getByRole('alert').textContent).toMatch(/après la date du document/)
  await envoyer('Attestation Urssaf', '2026-12-20', '2027-06-20')
  await envoyer('Kbis', '2026-12-20', '2027-03-20')
  expect(screen.queryByLabelText('Message pour Quincaillerie Marceau Pro')).toBeNull()
})

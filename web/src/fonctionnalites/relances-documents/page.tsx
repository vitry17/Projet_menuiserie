import { type FormEvent, useState } from 'react'
import { aujourdhui, jour } from '../../composants/format.ts'
import { Champ, Choix, Erreur, Etiquette, Tableau } from '../../composants/interface.tsx'
import { ENTREPRISE } from '../../config.ts'
import { useDonnees } from '../../donnees/magasin.tsx'
import type { TypeDocument } from '../../donnees/types.ts'
import type { Page } from '../../pages.ts'
import { DOCUMENTS, dossiers, JOURS_AVANT, messageRelance } from './documents.ts'

const TON = { manquant: 'alerte', expiré: 'alerte', 'à renouveler': 'attention', 'à jour': 'bon' } as const

function Relances() {
  const { donnees, modifier } = useDonnees()
  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')
  const pieces = dossiers(donnees.fournisseurs, donnees.documents, aujourdhui())
  const suivis = [...new Set(pieces.map((p) => p.fournisseur))]
  const aRelancer = suivis.map((f) => ({ f, pieces: pieces.filter((p) => p.fournisseur === f && p.etat !== 'à jour') })).filter((r) => r.pieces.length > 0)

  function ajouter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const v = new FormData(e.currentTarget)
    const lire = (nom: string) => String(v.get(nom))
    if (lire('expiration') <= lire('emission')) return setErreur('La date d\'expiration doit être après la date du document.')
    setErreur('')
    const type = lire('type') as TypeDocument
    modifier((d) => ({ ...d, documents: [...d.documents, { id: `doc_${crypto.randomUUID()}`, fournisseur_id: lire('fournisseur'), type, date_emission: lire('emission'), date_expiration: lire('expiration') }] }))
    setMessage(`${DOCUMENTS[type]} enregistré pour ${suivis.find((f) => f.id === lire('fournisseur'))!.raison_sociale}.`)
    e.currentTarget.reset()
  }

  return (
    <>
      <h1>Documents des fournisseurs</h1>
      <p>Les pièces à garder à jour pour les fournisseurs retenus. On les redemande {JOURS_AVANT} jours avant leur expiration.</p>

      <Tableau titre={`${pieces.filter((p) => p.etat !== 'à jour').length} pièces à demander sur ${pieces.length}`} colonnes={['Fournisseur', 'Document', 'État', 'Expiration']}>
        {pieces.map((p) => (
          <tr key={`${p.fournisseur.id} ${p.type}`}>
            <th scope="row">{p.fournisseur.raison_sociale}</th>
            <td>{DOCUMENTS[p.type]}</td>
            <td><Etiquette ton={TON[p.etat]}>{p.etat}</Etiquette></td>
            <td>{p.expiration ? jour(p.expiration) : 'jamais reçu'}</td>
          </tr>
        ))}
      </Tableau>

      <h2>Relances à envoyer</h2>
      {aRelancer.length === 0 && <p>Tous les dossiers sont à jour.</p>}
      {aRelancer.map(({ f, pieces: demandees }) => {
        const texte = messageRelance(demandees, ENTREPRISE, jour)
        return (
          <div key={f.id} className="champ" style={{ margin: '0 0 1.5rem', maxWidth: '45rem' }}>
            <label htmlFor={`relance-${f.id}`}>Message pour {f.raison_sociale}</label>
            <textarea id={`relance-${f.id}`} readOnly rows={texte.split('\n').length + 1} value={texte} />
            <a href={`mailto:${f.email}?subject=${encodeURIComponent('Vos documents à mettre à jour')}&body=${encodeURIComponent(texte)}`}>Ouvrir dans ma messagerie</a>
          </div>
        )
      })}

      <h2>Enregistrer un document reçu</h2>
      <form onSubmit={ajouter} aria-label="Document reçu">
        <Choix libelle="Fournisseur" name="fournisseur">{suivis.map((f) => <option key={f.id} value={f.id}>{f.raison_sociale}</option>)}</Choix>
        <Choix libelle="Document" name="type">{Object.entries(DOCUMENTS).map(([cle, nom]) => <option key={cle} value={cle}>{nom}</option>)}</Choix>
        <Champ libelle="Date du document" name="emission" type="date" required max={aujourdhui()} />
        <Champ libelle="Expire le" name="expiration" type="date" required />
        <Erreur>{erreur}</Erreur>
        <button type="submit">Enregistrer</button>
      </form>
      <p role="status" className="info">{message}</p>
    </>
  )
}

export const page: Page = {
  chemin: 'documents', titre: 'Documents', ordre: 60, Composant: Relances,
  description: 'Les Kbis, attestations et assurances à redemander avant leur expiration.',
}

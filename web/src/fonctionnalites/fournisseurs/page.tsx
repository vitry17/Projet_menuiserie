import { type FormEvent, useState } from 'react'
import { Champ, Choix, Erreur, Etiquette, Tableau } from '../../composants/interface.tsx'
import { useDonnees } from '../../donnees/magasin.tsx'
import { FAMILLES, type Famille, type Fournisseur, type StatutFournisseur, STATUTS_FOURNISSEUR } from '../../donnees/types.ts'
import type { Page } from '../../pages.ts'
import { numeroTva, sirenValide } from './identifiants.ts'

const TON = { identifié: 'neutre', consulté: 'attention', retenu: 'bon', écarté: 'alerte' } as const

function Fournisseurs() {
  const { donnees, modifier } = useDonnees()
  const [famille, setFamille] = useState('')
  const [statut, setStatut] = useState('')
  const [ajout, setAjout] = useState(false)
  const [message, setMessage] = useState('')

  const liste = donnees.fournisseurs.filter((f) => (!famille || f.categorie === famille) && (!statut || f.statut === statut))

  const changerStatut = (id: string, nouveau: StatutFournisseur) =>
    modifier((d) => ({ ...d, fournisseurs: d.fournisseurs.map((f) => (f.id === id ? { ...f, statut: nouveau } : f)) }))

  function ajouter(f: Fournisseur) {
    modifier((d) => ({ ...d, fournisseurs: [...d.fournisseurs, f] }))
    setAjout(false)
    setMessage(`${f.raison_sociale} est ajouté.`)
  }

  return (
    <>
      <h1>Fournisseurs</h1>
      <p>Le SIREN est contrôlé contre les fautes de frappe. Ce contrôle ne dit rien de la santé financière de l'entreprise.</p>
      {!ajout && <button type="button" onClick={() => { setAjout(true); setMessage('') }}>Ajouter un fournisseur</button>}
      <p role="status" className="info">{message}</p>
      {ajout && <Formulaire existants={donnees.fournisseurs} surAjout={ajouter} surAnnulation={() => setAjout(false)} />}

      <div className="filtres">
        <Choix libelle="Catégorie" value={famille} onChange={(e) => setFamille(e.target.value)}>
          <option value="">Toutes</option>
          {Object.entries(FAMILLES).map(([cle, nom]) => <option key={cle} value={cle}>{nom}</option>)}
        </Choix>
        <Choix libelle="Statut" value={statut} onChange={(e) => setStatut(e.target.value)}>
          <option value="">Tous</option>
          {STATUTS_FOURNISSEUR.map((s) => <option key={s}>{s}</option>)}
        </Choix>
      </div>

      <Tableau titre={`${liste.length} fournisseur${liste.length > 1 ? 's' : ''}`} colonnes={['Fournisseur', 'Statut', 'Catégorie', 'SIREN et TVA', 'Contact', 'Livraison', 'Paiement']}>
        {liste.map((f) => (
          <tr key={f.id}>
            <th scope="row">{f.raison_sociale}<br /><small>{f.code_postal} {f.ville}</small></th>
            <td>
              <Etiquette ton={TON[f.statut]}>{f.statut}</Etiquette>
              <select aria-label={`Changer le statut de ${f.raison_sociale}`} value={f.statut} onChange={(e) => changerStatut(f.id, e.target.value as StatutFournisseur)} style={{ marginTop: '.4rem', minWidth: '8rem' }}>
                {STATUTS_FOURNISSEUR.map((s) => <option key={s}>{s}</option>)}
              </select>
            </td>
            <td>{FAMILLES[f.categorie]}</td>
            <td>{f.siren}<br /><small>{numeroTva(f.siren)}</small></td>
            <td><a href={`mailto:${f.email}`}>{f.email}</a><br /><small>{f.telephone}</small></td>
            <td>{f.delai_livraison_jours} jours<br /><small>{f.frequence_livraison}</small></td>
            <td>{f.delai_paiement_jours} jours</td>
          </tr>
        ))}
      </Tableau>
      {liste.length === 0 && <p>Aucun fournisseur avec ces filtres.</p>}
    </>
  )
}

function Formulaire({ existants, surAjout, surAnnulation }: { existants: Fournisseur[]; surAjout: (f: Fournisseur) => void; surAnnulation: () => void }) {
  const [erreur, setErreur] = useState('')

  function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const v = new FormData(e.currentTarget)
    const texte = (nom: string) => String(v.get(nom) ?? '').trim()
    const siren = texte('siren').replace(/\s/g, '')
    if (!sirenValide(siren)) return setErreur('Ce SIREN est faux. Il a 9 chiffres, vérifiez qu\'il n\'y a pas de faute de frappe.')
    const doublon = existants.find((f) => f.siren === siren)
    if (doublon) return setErreur(`Ce SIREN est déjà celui de ${doublon.raison_sociale}.`)
    surAjout({
      id: `fou_${crypto.randomUUID()}`, siren, statut: 'identifié', raison_sociale: texte('raison_sociale'), categorie: texte('categorie') as Famille,
      ville: texte('ville'), code_postal: texte('code_postal'), email: texte('email'), telephone: texte('telephone'),
      delai_livraison_jours: Number(texte('delai')), frequence_livraison: texte('frequence'), delai_paiement_jours: Number(texte('paiement')),
    })
  }

  return (
    <form onSubmit={envoyer} aria-label="Nouveau fournisseur">
      <Champ libelle="Raison sociale" name="raison_sociale" required pattern=".*\S.*" />
      <Champ libelle="SIREN" name="siren" required inputMode="numeric" aide="9 chiffres. Le numéro de TVA est calculé avec." />
      <Choix libelle="Catégorie" name="categorie">
        {Object.entries(FAMILLES).map(([cle, nom]) => <option key={cle} value={cle}>{nom}</option>)}
      </Choix>
      <Champ libelle="Code postal" name="code_postal" required pattern="\d{5}" inputMode="numeric" />
      <Champ libelle="Ville" name="ville" required />
      <Champ libelle="E-mail professionnel" name="email" type="email" required />
      <Champ libelle="Téléphone" name="telephone" type="tel" />
      <Champ libelle="Délai de livraison (jours)" name="delai" type="number" min={1} max={365} required />
      <Choix libelle="Fréquence de livraison" name="frequence">
        {['hebdomadaire', 'bimensuelle', 'mensuelle'].map((x) => <option key={x}>{x}</option>)}
      </Choix>
      <Champ libelle="Délai de paiement (jours)" name="paiement" type="number" min={0} max={60} defaultValue={30} required aide="60 jours au maximum, c'est la loi." />
      <Erreur>{erreur}</Erreur>
      <p style={{ display: 'flex', gap: '.75rem' }}>
        <button type="submit">Enregistrer</button>
        <button type="button" className="second" onClick={surAnnulation}>Annuler</button>
      </p>
    </form>
  )
}

export const page: Page = {
  chemin: 'fournisseurs', titre: 'Fournisseurs', ordre: 10, Composant: Fournisseurs,
  description: 'La liste des fournisseurs, leur statut et leurs conditions.',
}

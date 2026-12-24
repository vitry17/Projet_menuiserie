import { type FormEvent, useState } from 'react'
import { aujourdhui, eurosRonds, jour, pourcent } from '../../composants/format.ts'
import { Champ, Choix, Erreur, Tableau } from '../../composants/interface.tsx'
import { useDonnees } from '../../donnees/magasin.tsx'
import type { AppelOffres, Offre } from '../../donnees/types.ts'
import type { Page } from '../../pages.ts'
import { FormulaireOffre } from '../appels-offres/FormulaireOffre.tsx'
import { Grille } from '../appels-offres/Grille.tsx'
import { dernieresOffres, estComplete, montantOffre, noter } from '../appels-offres/notation.ts'
import { attribuer, simuler, toursDe } from './negociation.ts'

function Negociation() {
  const { donnees, modifier } = useDonnees()
  const [aoId, setAoId] = useState('')
  const [message, setMessage] = useState('')
  const enCours = donnees.appelsOffres.filter((a) => a.statut === 'ouvert' && dernieresOffres(a, donnees.offres).length > 0)
  const ao = enCours.find((a) => a.id === aoId) ?? enCours[0]

  function decider(fournisseurId: string, motif: string) {
    // Lève une erreur, affichée par le formulaire, si la décision n'est pas possible.
    const apres = attribuer(donnees, ao!.id, fournisseurId, motif, aujourdhui())
    modifier(() => apres)
    const nom = donnees.fournisseurs.find((f) => f.id === fournisseurId)!.raison_sociale
    setMessage(`${ao!.titre} est attribué à ${nom}. Les prix négociés seront actifs quand le contrat sera signé.`)
  }

  return (
    <>
      <h1>Négociation</h1>
      <p>On relance les fournisseurs tour par tour, on mesure ce que chaque baisse rapporte, puis on choisit.</p>
      <p role="status" className="info">{message}</p>
      {ao ? (
        <>
          <div className="filtres">
            <Choix libelle="Appel d'offres en cours" value={ao.id} onChange={(e) => { setAoId(e.target.value); setMessage('') }}>
              {enCours.map((a) => <option key={a.id} value={a.id}>{a.titre}</option>)}
            </Choix>
          </div>
          <Dossier key={ao.id} ao={ao} surOffre={(o) => modifier((d) => ({ ...d, offres: [...d.offres, o] }))} surDecision={decider} />
        </>
      ) : <p>Aucun appel d'offres en cours avec des réponses.</p>}
    </>
  )
}

function Dossier({ ao, surOffre, surDecision }: { ao: AppelOffres; surOffre: (o: Offre) => void; surDecision: (fournisseurId: string, motif: string) => void }) {
  const { donnees } = useDonnees()
  const consultes = donnees.fournisseurs.filter((f) => toursDe(donnees.offres, ao.id, f.id).length > 0)
  const [choisi, setChoisi] = useState(consultes[0]!.id)
  const [remise, setRemise] = useState(3)
  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')
  const fournisseur = consultes.find((f) => f.id === choisi)!
  const precedente = toursDe(donnees.offres, ao.id, choisi).at(-1)!
  const simulation = simuler(ao, donnees.offres, choisi, remise)
  const classement = noter(ao, donnees.offres)

  function valider(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const v = new FormData(e.currentTarget)
    try { surDecision(String(v.get('retenu')), String(v.get('motif'))) } catch (probleme) { setErreur((probleme as Error).message) }
  }

  return (
    <>
      <h2>Où on en est</h2>
      <Grille ao={ao} />
      <Tableau titre="Tous les tours" colonnes={['Fournisseur', 'Tour', 'Date', 'Montant HT', 'Par rapport au tour d\'avant']}>
        {consultes.flatMap((f) => toursDe(donnees.offres, ao.id, f.id).map((o, i, tours) => {
          const complete = estComplete(ao, o)
          const avant = tours[i - 1]
          return (
            <tr key={`${f.id} ${o.tour}`}>
              <th scope="row">{f.raison_sociale}</th>
              <td>{o.tour}</td>
              <td>{jour(o.date)}</td>
              <td>{complete ? eurosRonds(montantOffre(ao, o)) : 'incomplet'}</td>
              <td>{!avant ? 'première offre' : complete && estComplete(ao, avant) ? pourcent(montantOffre(ao, o) / montantOffre(ao, avant) - 1) : 'pas comparable'}</td>
            </tr>
          )
        }))}
      </Tableau>

      <h2>Négocier avec un fournisseur</h2>
      <div className="filtres">
        <Choix libelle="Fournisseur à négocier" value={choisi} onChange={(e) => { setChoisi(e.target.value); setMessage('') }}>
          {consultes.map((f) => <option key={f.id} value={f.id}>{f.raison_sociale}</option>)}
        </Choix>
        <Champ libelle="Baisse à demander (%)" type="number" min={0} max={50} step={0.5} value={remise} onChange={(e) => setRemise(Math.min(50, Math.max(0, Number(e.target.value))))} />
      </div>
      <p aria-live="polite">
        {simulation
          ? <>Avec {remise.toLocaleString('fr-FR')} % de moins, {fournisseur.raison_sociale} serait à <strong>{eurosRonds(simulation.montant)}</strong> HT, {simulation.economie >= 0 ? `soit ${eurosRonds(simulation.economie)} d'économie par an` : `soit ${eurosRonds(-simulation.economie)} de plus par an`} par rapport à aujourd'hui. Il serait n° {simulation.rang} avec {simulation.note.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} sur 100.</>
          : 'Il manque des prix dans la dernière offre, la simulation n\'est pas possible.'}
      </p>

      <h2>Noter une nouvelle offre</h2>
      <p>Le formulaire reprend la dernière offre de {fournisseur.raison_sociale}, vous changez ce qui a bougé.</p>
      <FormulaireOffre key={`${choisi} ${precedente.tour}`} ao={ao} fournisseurs={[fournisseur]} precedente={precedente} titre="Nouvelle offre"
        surEnvoi={(o) => { surOffre(o); setMessage(`Le tour ${o.tour} de ${fournisseur.raison_sociale} est enregistré.`) }} />
      <p role="status" className="info">{message}</p>

      <h2>Choisir</h2>
      {classement.length === 0 ? <p>Il faut au moins une offre complète.</p> : (
        <form onSubmit={valider} aria-label="Attribution">
          <Choix libelle="Fournisseur retenu" name="retenu">
            {classement.map((n) => <option key={n.offre.fournisseur_id} value={n.offre.fournisseur_id}>{consultes.find((f) => f.id === n.offre.fournisseur_id)!.raison_sociale}</option>)}
          </Choix>
          <Champ libelle="Motif" name="motif" aide="Obligatoire si ce n'est pas le mieux noté." />
          <Erreur>{erreur}</Erreur>
          <button type="submit">Attribuer</button>
        </form>
      )}
    </>
  )
}

export const page: Page = {
  chemin: 'negociation', titre: 'Négociation', ordre: 30, Composant: Negociation,
  description: 'Les tours de négociation, la simulation d\'une baisse et le choix final.',
}

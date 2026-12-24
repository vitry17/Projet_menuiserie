import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { aujourdhui, euros, nombre } from '../../composants/format.ts'
import { Champ, Choix, Erreur } from '../../composants/interface.tsx'
import { useDonnees } from '../../donnees/magasin.tsx'
import { type Critere, CRITERES, FAMILLES, type Famille } from '../../donnees/types.ts'

const DEPART: Record<Critere, number> = { prix: 50, delai_livraison: 20, delai_paiement: 15, minimum_commande: 15 }
const cles = Object.keys(CRITERES) as Critere[]

export function Nouveau() {
  const { donnees, modifier } = useDonnees()
  const aller = useNavigate()
  const [famille, setFamille] = useState<Famille>('bois_massif')
  const [poids, setPoids] = useState(DEPART)
  const [erreur, setErreur] = useState('')
  const total = cles.reduce((s, c) => s + poids[c], 0)

  function creer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const v = new FormData(e.currentTarget)
    if (total !== 100) return setErreur(`Les poids font ${total}, il faut 100.`)
    const lignes = donnees.articles.filter((a) => v.has(`choix-${a.id}`)).map((a) => ({ article_id: a.id, volume: Number(v.get(`volume-${a.id}`)), prix_reference_ht: a.prix_actuel_ht }))
    if (lignes.length === 0) return setErreur('Choisissez au moins une référence.')
    if (lignes.some((l) => !Number.isInteger(l.volume) || l.volume < 1)) return setErreur('Le volume de chaque référence choisie doit être un nombre entier, à partir de 1.')
    const id = `ao_${crypto.randomUUID()}`
    const titre = String(v.get('titre')).trim()
    modifier((d) => ({
      ...d,
      appelsOffres: [...d.appelsOffres, {
        id, titre, famille, statut: 'ouvert', poids, date_ouverture: aujourdhui(), date_limite: String(v.get('limite')),
        exigences: String(v.get('exigences')).trim(), lots: [{ nom: titre, lignes }],
      }],
    }))
    aller(`/appels-offres/${id}`)
  }

  return (
    <>
      <p><Link to="/appels-offres">Tous les appels d'offres</Link></p>
      <h1>Nouvel appel d'offres</h1>
      <form onSubmit={creer} aria-label="Nouvel appel d'offres">
        <Champ libelle="Titre" name="titre" required pattern=".*\S.*" />
        <Champ libelle="Date limite de réponse" name="limite" type="date" required min={aujourdhui()} />
        <div className="champ large">
          <label htmlFor="exigences">Ce qu'on demande</label>
          <textarea id="exigences" name="exigences" rows={3} defaultValue="Livraison à l'atelier, attestation Urssaf" />
        </div>
        <Choix libelle="Catégorie" value={famille} onChange={(e) => setFamille(e.target.value as Famille)}>
          {Object.entries(FAMILLES).map(([cle, nom]) => <option key={cle} value={cle}>{nom}</option>)}
        </Choix>
        <fieldset key={famille}>
          <legend>Références et volumes par an</legend>
          <p><small>Le volume proposé est la consommation des 12 derniers mois.</small></p>
          {donnees.articles.filter((a) => a.famille === famille).map((a) => (
            <div key={a.id}>
              <label style={{ display: 'flex', gap: '.5rem', marginBottom: '.4rem' }}>
                <input type="checkbox" name={`choix-${a.id}`} defaultChecked /> <span>{a.libelle}<br /><small>{euros(a.prix_actuel_ht)}, {nombre(a.volume_annuel)} par an</small></span>
              </label>
              <input type="number" name={`volume-${a.id}`} min={1} defaultValue={a.volume_annuel} aria-label={`Volume de ${a.libelle}`} />
            </div>
          ))}
        </fieldset>
        <fieldset>
          <legend>Poids des critères, total {total} sur 100</legend>
          {cles.map((c) => <Champ key={c} libelle={CRITERES[c]} type="number" min={0} max={100} required value={poids[c]} onChange={(e) => setPoids({ ...poids, [c]: Number(e.target.value) })} />)}
        </fieldset>
        <Erreur>{erreur}</Erreur>
        <button type="submit">Créer l'appel d'offres</button>
      </form>
    </>
  )
}

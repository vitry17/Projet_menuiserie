// Ce que les deux mocks ont en commun : filtres, pages et erreurs.
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'

export const charger = (nom) => JSON.parse(readFileSync(new URL(`./donnees/${nom}.json`, import.meta.url), 'utf8'))

const erreur = (statut, code, message) => ({ statut, corps: { erreur: { code, message } } })

// Les filtres possibles. "valide" dit si la valeur est bien écrite, "garder" choisit les lignes.
const jour = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))
const instant = (v) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(v) && !Number.isNaN(Date.parse(v))
export const egal = (champ) => ({ valide: () => true, garder: (ligne, v) => ligne[champ] === v })
export const jourMin = (champ) => ({ valide: jour, exemple: '2026-11-01', garder: (ligne, v) => ligne[champ] >= v })
export const jourMax = (champ) => ({ valide: jour, exemple: '2026-11-30', garder: (ligne, v) => ligne[champ] <= v })
export const depuis = (champ) => ({ valide: instant, exemple: '2026-12-01T09:00:00Z', garder: (ligne, v) => Date.parse(ligne[champ]) > Date.parse(v) })

function entier(texte, defaut, max) {
  if (texte === null) return defaut
  const n = Number(texte)
  return Number.isInteger(n) && n >= 1 && n <= max ? n : null
}

function repondre(routes, methode, adresse) {
  const url = new URL(adresse, 'http://localhost')
  const route = Object.hasOwn(routes, url.pathname) ? routes[url.pathname] : null
  if (!route) return erreur(404, 'adresse_inconnue', `${url.pathname} n'existe pas. Adresses disponibles : ${Object.keys(routes).join(', ')}`)
  if (methode !== 'GET') return erreur(405, 'methode_refusee', 'Cette API se lit seulement, avec GET')

  const page = entier(url.searchParams.get('page'), 1, Number.MAX_SAFE_INTEGER)
  const parPage = entier(url.searchParams.get('par_page'), 50, 100)
  if (page === null) return erreur(400, 'parametre_invalide', 'page doit être un entier à partir de 1')
  if (parPage === null) return erreur(400, 'parametre_invalide', 'par_page doit être un entier entre 1 et 100')

  let lignes = route.donnees
  for (const [nom, valeur] of url.searchParams) {
    if (nom === 'page' || nom === 'par_page') continue
    const filtre = Object.hasOwn(route.filtres, nom) ? route.filtres[nom] : null
    if (!filtre) return erreur(400, 'parametre_invalide', `${nom} n'est pas un filtre de ${url.pathname}`)
    if (!filtre.valide(valeur)) return erreur(400, 'parametre_invalide', `${nom} doit être une date comme ${filtre.exemple}`)
    lignes = lignes.filter((ligne) => filtre.garder(ligne, valeur))
  }

  const debut = (page - 1) * parPage
  return {
    statut: 200,
    corps: {
      // modifie_le sert au filtre modifie_depuis. Il n'est pas dans le contrat, donc on ne le renvoie pas.
      donnees: lignes.slice(debut, debut + parPage).map(({ modifie_le, ...ligne }) => ligne),
      pagination: { page, par_page: parPage, total: lignes.length },
    },
  }
}

export const creerServeur = (routes) =>
  createServer((requete, reponse) => {
    const { statut, corps } = repondre(routes, requete.method, requete.url)
    reponse.writeHead(statut, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' })
    reponse.end(JSON.stringify(corps))
  })

// Démarre seulement quand on lance le fichier, pas quand les tests l'importent.
export function demarrerSiLance(adresseFichier, serveur, nom, port) {
  if (adresseFichier !== pathToFileURL(process.argv[1]).href) return
  serveur.listen(port, '127.0.0.1', () => console.log(`${nom} prêt sur http://localhost:${port}`))
}

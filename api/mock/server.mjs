// Fausse API de l'équipe Tech Lead. Elle renvoie les champs du contrat d'API avec des données fictives.
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'

const charger = (nom) => JSON.parse(readFileSync(new URL(`./donnees/${nom}.json`, import.meta.url), 'utf8'))

const DATE = /^\d{4}-\d{2}-\d{2}$/

// Pour chaque adresse : ses données, et les filtres acceptés dans l'URL.
const ROUTES = {
  '/stocks': {
    donnees: charger('stocks'),
    filtres: { article_id: (ligne, valeur) => ligne.article_id === valeur },
  },
  '/consommation': {
    donnees: charger('consommation'),
    filtres: {
      article_id: (ligne, valeur) => ligne.article_id === valeur,
      periode_debut: (ligne, valeur) => ligne.periode_debut >= valeur,
      periode_fin: (ligne, valeur) => ligne.periode_fin <= valeur,
    },
  },
}

const erreur = (statut, code, message) => ({ statut, corps: { erreur: { code, message } } })

function entier(texte, defaut, max) {
  if (texte === null) return defaut
  const n = Number(texte)
  return Number.isInteger(n) && n >= 1 && n <= max ? n : null
}

export function repondre(methode, adresse) {
  const url = new URL(adresse, 'http://localhost')
  const route = Object.hasOwn(ROUTES, url.pathname) ? ROUTES[url.pathname] : null
  if (!route) return erreur(404, 'adresse_inconnue', `${url.pathname} n'existe pas. Adresses disponibles : ${Object.keys(ROUTES).join(', ')}`)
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
    if (nom.startsWith('periode') && !DATE.test(valeur)) return erreur(400, 'parametre_invalide', `${nom} doit être une date comme 2026-11-01`)
    lignes = lignes.filter((ligne) => filtre(ligne, valeur))
  }

  const debut = (page - 1) * parPage
  return {
    statut: 200,
    corps: { donnees: lignes.slice(debut, debut + parPage), pagination: { page, par_page: parPage, total: lignes.length } },
  }
}

export const serveur = createServer((requete, reponse) => {
  const { statut, corps } = repondre(requete.method, requete.url)
  reponse.writeHead(statut, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' })
  reponse.end(JSON.stringify(corps))
})

// Démarre seulement quand on lance ce fichier, pas quand les tests l'importent.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 4010)
  serveur.listen(port, '127.0.0.1', () => console.log(`Mock Tech Lead prêt sur http://localhost:${port}`))
}

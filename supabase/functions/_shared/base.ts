// Appels à la base Supabase depuis le serveur, avec la clé secrète du projet.

function variable(nom: string): string {
  const valeur = Deno.env.get(nom)
  if (!valeur) throw new Error(`La variable ${nom} manque`)
  return valeur
}

export const lireVariable = variable
export const cleSecrete = (): string => JSON.parse(variable('SUPABASE_SECRET_KEYS')).default

export async function appelerBase(chemin: string, corps: unknown, prefer = ''): Promise<unknown> {
  const reponse = await fetch(`${variable('SUPABASE_URL')}/rest/v1/${chemin}`, {
    method: 'POST',
    headers: { apikey: cleSecrete(), 'Content-Type': 'application/json', ...(prefer && { Prefer: prefer }) },
    body: JSON.stringify(corps),
    signal: AbortSignal.timeout(10_000),
  })
  if (!reponse.ok) throw new Error(`Base : ${reponse.status} ${await reponse.text()}`)
  return reponse.json()
}

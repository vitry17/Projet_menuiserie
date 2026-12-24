// Lit un CSV simple : une ligne par enregistrement, guillemets autour des textes avec virgule.
export function lireCsv(texte: string): Record<string, string>[] {
  const [entete = [], ...lignes] = texte.trim().split(/\r?\n/).map((ligne) =>
    [...ligne.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => m[1]?.replaceAll('""', '"') ?? m[2] ?? ''),
  )
  return lignes.map((valeurs) => Object.fromEntries(entete.map((champ, i) => [champ, valeurs[i] ?? ''])))
}

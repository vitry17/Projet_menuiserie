// Contrôles faits sur le SIREN. Ils repèrent une faute de frappe, ils ne prouvent pas que l'entreprise existe.

export function sirenValide(siren: string): boolean {
  if (!/^\d{9}$/.test(siren)) return false
  // Formule de Luhn : on double un chiffre sur deux, et la somme doit être un multiple de 10.
  const somme = [...siren].reduce((total, chiffre, i) => {
    const n = Number(chiffre) * (i % 2 ? 2 : 1)
    return total + (n > 9 ? n - 9 : n)
  }, 0)
  return somme % 10 === 0
}

// Le numéro de TVA français se calcule à partir du SIREN.
export function numeroTva(siren: string): string {
  const cle = (12 + 3 * (Number(siren) % 97)) % 97
  return `FR${String(cle).padStart(2, '0')}${siren}`
}

// Garde les données pendant la visite et les partage entre les pages. Tout revient au départ si on recharge.
import { createContext, type ReactNode, useContext, useState } from 'react'
import { chargerDonnees } from './charger.ts'
import type { Donnees } from './types.ts'

type Magasin = { donnees: Donnees; modifier: (changement: (avant: Donnees) => Donnees) => void }
const Contexte = createContext<Magasin | null>(null)

export function FournirDonnees({ children }: { children: ReactNode }) {
  const [donnees, modifier] = useState(chargerDonnees)
  return <Contexte value={{ donnees, modifier }}>{children}</Contexte>
}

export function useDonnees(): Magasin {
  const magasin = useContext(Contexte)
  if (!magasin) throw new Error('useDonnees doit être utilisé dans FournirDonnees')
  return magasin
}

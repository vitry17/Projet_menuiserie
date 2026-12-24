import { type ComponentProps, type ReactNode, useId } from 'react'

type Ton = 'neutre' | 'bon' | 'attention' | 'alerte'
export const Etiquette = ({ ton = 'neutre', children }: { ton?: Ton; children: ReactNode }) => <span className={`etiquette ${ton}`}>{children}</span>

// Un tableau avec son titre, qui défile sur le côté quand l'écran est petit.
export function Tableau({ titre, colonnes, children }: { titre: string; colonnes: string[]; children: ReactNode }) {
  return (
    <div className="defile" tabIndex={0} role="region" aria-label={titre}>
      <table>
        <caption>{titre}</caption>
        <thead><tr>{colonnes.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

export function Champ({ libelle, aide, ...props }: { libelle: string; aide?: string } & ComponentProps<'input'>) {
  const id = useId()
  return (
    <div className="champ">
      <label htmlFor={id}>{libelle}</label>
      <input id={id} aria-describedby={aide ? `${id}-aide` : undefined} {...props} />
      {aide && <small id={`${id}-aide`}>{aide}</small>}
    </div>
  )
}

export function Choix({ libelle, children, ...props }: { libelle: string } & ComponentProps<'select'>) {
  const id = useId()
  return (
    <div className="champ">
      <label htmlFor={id}>{libelle}</label>
      <select id={id} {...props}>{children}</select>
    </div>
  )
}

export const Erreur = ({ children }: { children: ReactNode }) => (children ? <p role="alert" className="erreur">{children}</p> : null)

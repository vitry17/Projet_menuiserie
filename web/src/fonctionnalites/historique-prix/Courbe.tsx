import { euros, jour } from '../../composants/format.ts'
import type { Prix } from '../../donnees/types.ts'

const L = 640, H = 220, GAUCHE = 64, DROITE = 16, HAUT = 16, BAS = 32

// Courbe en escalier : un prix reste le même jusqu'au suivant. Le tableau à côté donne les mêmes chiffres.
export function Courbe({ prix, fin }: { prix: Prix[]; fin: string }) {
  const premier = prix[0]
  if (!premier) return null
  const temps = (iso: string) => Date.parse(iso)
  const debut = temps(premier.date_effet)
  const duree = Math.max(temps(fin) - debut, 1)
  const valeurs = prix.map((p) => p.prix_ht)
  const marge = Math.max((Math.max(...valeurs) - Math.min(...valeurs)) * 0.15, valeurs[0]! * 0.02)
  const bas = Math.min(...valeurs) - marge
  const haut = Math.max(...valeurs) + marge
  const x = (iso: string) => GAUCHE + ((temps(iso) - debut) / duree) * (L - GAUCHE - DROITE)
  const y = (v: number) => HAUT + ((haut - v) / (haut - bas)) * (H - HAUT - BAS)
  const trace = prix.map((p, i) => (i ? `H${x(p.date_effet)}V${y(p.prix_ht)}` : `M${x(p.date_effet)} ${y(p.prix_ht)}`)).join('') + `H${L - DROITE}`

  return (
    <svg viewBox={`0 0 ${L} ${H}`} role="img" aria-label={`Prix de ${euros(valeurs[0]!)} à ${euros(valeurs.at(-1)!)} depuis le ${jour(premier.date_effet)}`} style={{ width: '100%', maxWidth: '48rem', background: 'var(--carte)', border: '1px solid var(--trait)', borderRadius: 6 }}>
      {[Math.min(...valeurs), Math.max(...valeurs)].map((v) => (
        <g key={v}>
          <line x1={GAUCHE} x2={L - DROITE} y1={y(v)} y2={y(v)} stroke="var(--trait)" />
          <text x={GAUCHE - 8} y={y(v) + 4} textAnchor="end" fontSize="13" fill="var(--doux)">{euros(v)}</text>
        </g>
      ))}
      <path d={trace} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
      {prix.map((p) => (p.type === 'negocie'
        ? <rect key={p.date_effet + p.type} x={x(p.date_effet) - 6} y={y(p.prix_ht) - 6} width="12" height="12" fill="var(--accent)" />
        : <circle key={p.date_effet + p.type} cx={x(p.date_effet)} cy={y(p.prix_ht)} r="5" fill="var(--carte)" stroke="var(--accent)" strokeWidth="2.5" />))}
      <text x={GAUCHE} y={H - 10} fontSize="13" fill="var(--doux)">{jour(premier.date_effet)}</text>
      <text x={L - DROITE} y={H - 10} textAnchor="end" fontSize="13" fill="var(--doux)">{jour(fin)}</text>
    </svg>
  )
}

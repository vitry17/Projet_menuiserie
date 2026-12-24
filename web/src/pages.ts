// Trouve toutes les pages du dossier fonctionnalites. Pour ajouter une fonctionnalité,
// on crée son dossier avec un fichier page.tsx, sans toucher au reste du portail.
import type { ComponentType } from 'react'

export type Page = {
  chemin: string // adresse, avec /* à la fin si la page a des sous-pages
  titre: string
  description: string
  ordre: number // place dans le menu
  Composant: ComponentType
}

export const pages = Object.values(import.meta.glob<{ page: Page }>('./fonctionnalites/*/page.tsx', { eager: true }))
  .map((module) => module.page)
  .sort((a, b) => a.ordre - b.ordre)

export const lien = (page: Page) => `/${page.chemin.replace('/*', '')}`

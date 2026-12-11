import type { Character } from '../data/characters'
import { newId } from './storage'

const KEY = 'aura.custom.v1'

export type Draft = {
  name: string
  tag: string
  tagline: string
  bio: string
  greeting: string
  persona: string
  accent: string
  image?: string
}

export function loadCustom(): Character[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Character[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveCustom(list: Character[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* stockage plein ou bloqué */
  }
}

/** Portrait de secours : dégradé de la couleur choisie + initiale. */
export function makeAvatar(name: string, accent: string): string {
  const letter = (name.trim()[0] ?? '?').toUpperCase().replace(/[<>&"']/g, '')
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${accent}"/><stop offset="1" stop-color="#150a24"/>` +
    `</linearGradient></defs>` +
    `<rect width="720" height="960" fill="url(#g)"/>` +
    `<circle cx="360" cy="420" r="150" fill="rgba(255,255,255,0.12)"/>` +
    `<text x="360" y="492" text-anchor="middle" font-family="Georgia, serif" font-size="190" fill="rgba(255,255,255,0.92)">${letter}</text>` +
    `</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/** Redimensionne la photo choisie (720x960, JPEG) pour tenir dans le stockage. */
export function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Lecture du fichier impossible.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Ce fichier n’est pas une image.'))
      img.onload = () => {
        const w = 720
        const h = 960
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Canvas indisponible.'))
          return
        }
        const scale = Math.max(w / img.width, h / img.height)
        const dw = img.width * scale
        const dh = img.height * scale
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 3, dw, dh)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

export function buildCharacter(draft: Draft): Character {
  const name = draft.name.trim()
  const persona = draft.persona.trim()
  return {
    id: `perso-${newId()}`,
    name,
    tag: draft.tag.trim() || 'Perso',
    tagline: draft.tagline.trim() || 'Ton personnage',
    bio: draft.bio.trim() || persona,
    greeting:
      draft.greeting.trim() ||
      `*${name} lève les yeux vers toi.*\n\nSalut. Je t'attendais, tu sais. Par où on commence ?`,
    persona,
    suggestions: ['Parle-moi de toi', "Qu'est-ce qu'on fait maintenant ?", 'Raconte-moi un secret'],
    accent: draft.accent,
    image: draft.image || makeAvatar(name, draft.accent),
    custom: true,
  }
}

/**
 * Aura Buzz : le joueur choisit le nom de la personne avec qui il parle,
 * ou garde le personnage de base « Ken ».
 * Aucune IA ici. C'est l'admin (le créateur) qui répond, avec du délai,
 * et pas toujours.
 */
export type BuzzStatus = 'ami' | 'meilleur ami' | 'relation amoureuse'

export const BUZZ_STATUSES: BuzzStatus[] = ['ami', 'meilleur ami', 'relation amoureuse']

export type BuzzCharacter = {
  id: string
  name: string
  image: string
  status?: BuzzStatus
  customImage?: boolean
}

/** Personnage de base proposé quand le joueur ne choisit pas de nom. */
export const defaultBuzzCharacter: BuzzCharacter = {
  id: 'ken',
  name: 'Ken',
  image: '/characters/ken.jpg',
  status: 'meilleur ami',
}

export const BUZZ_IMAGE = '/characters/ken.jpg'

function statusSlug(status: BuzzStatus): string {
  if (status === 'meilleur ami') return 'meilleur-ami'
  if (status === 'relation amoureuse') return 'relation-amoureuse'
  return 'ami'
}

function statusFromSlug(slug: string): BuzzStatus | undefined {
  if (slug === 'meilleur-ami') return 'meilleur ami'
  if (slug === 'relation-amoureuse') return 'relation amoureuse'
  if (slug === 'ami') return 'ami'
  return undefined
}

/**
 * Le joueur choisit le nom et le statut. On crée un personnage à la volée.
 * L'id du fil est dérivé du nom et du statut, pour garder une seule
 * conversation par nom + statut.
 */
export function buzzCharacterFromName(raw: string, status: BuzzStatus = 'ami'): BuzzCharacter {
  const name = raw.trim().replace(/\s+/g, ' ').slice(0, 30) || defaultBuzzCharacter.name
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const base = slug || 'ken'
  return {
    id: `${base}--${statusSlug(status)}`,
    name,
    image: BUZZ_IMAGE,
    status,
  }
}

/** Construit le personnage à afficher depuis l'id stocké dans le fil. */
export function getBuzz(id: string): BuzzCharacter | undefined {
  if (!id) return defaultBuzzCharacter
  if (id === defaultBuzzCharacter.id) return defaultBuzzCharacter
  const [namePart, statusPart] = id.split('--')
  const clean = (namePart || id).startsWith('buzz-') ? (namePart || id).slice(5) : namePart || id
  const name = clean
    .split('-')
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ')
  const status = statusPart ? statusFromSlug(statusPart) : undefined
  return { id, name: name || defaultBuzzCharacter.name, image: BUZZ_IMAGE, status }
}

import type { Profile } from './account'

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

/**
 * Adresse du serveur qui garde la clé IA.
 * Vide = même origine (utile en dev et en web).
 * Dans l'APK, VITE_API_BASE pointe vers le serveur en ligne.
 */
const API_BASE = (import.meta.env.VITE_API_BASE ?? '').trim().replace(/\/+$/, '')

export type StreamResult = { demo: boolean; aborted: boolean }

/**
 * Envoie la conversation au serveur et reçoit la réponse mot par mot.
 * La clé du modèle reste sur le serveur.
 */
export async function streamChat(
  messages: ChatMessage[],
  onChunk: (text: string) => void,
  options: { signal?: AbortSignal; temperature?: number } = {},
): Promise<StreamResult> {
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, temperature: options.temperature }),
    signal: options.signal,
  })

  if (!res.ok || !res.body) {
    throw new Error(`Le serveur a répondu ${res.status}`)
  }

  const demo = res.headers.get('X-Demo') === '1'
  const reader = res.body.getReader()
  const decoder = new TextDecoder()

  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      const text = decoder.decode(value, { stream: true })
      if (text) onChunk(text)
    }
  } catch (err) {
    if ((err as Error).name === 'AbortError') return { demo, aborted: true }
    throw err
  }

  return { demo, aborted: false }
}

/** Ligne qui rappelle qui est l'utilisateur, d'après ses préférences. */
function profileLine(profile?: Profile | null): string | null {
  if (!profile) return null
  const bits: string[] = []
  const call = profile.prefName || profile.prenom
  if (call) bits.push(`La personne s'appelle ${call} : appelle-la comme ça.`)
  if (profile.genre) bits.push(`Genre : ${profile.genre}.`)
  if (profile.age) bits.push(`Âge : ${profile.age} ans.`)
  if (profile.interests?.length) bits.push(`Elle aime : ${profile.interests.join(', ')}.`) 
  if (profile.notes) bits.push(`À savoir : ${profile.notes}`)
  return bits.length ? bits.join(' ') : null
}

/** Prompt système d'un personnage. */
export function characterSystem(persona: string, name: string, profile?: Profile | null): ChatMessage {
  const who = profileLine(profile)
  return {
    role: 'system',
    content: [
      persona,
      `Tu es ${name}. Tu réponds TOUJOURS en français.`,
      "Reste dans le personnage, ne sors jamais de l'histoire et ne parle jamais d'IA ou de modèle.",
      'Parle comme dans une vraie conversation : réagis à la dernière phrase, réponds en 1 à 3 phrases, et rends souvent la parole avec une question.',
      'Pas de monologue, pas de grande tirade, pas de résumé de la scène à chaque message.',
      'Mets les actions et les gestes entre astérisques, comme *elle sourit*, et seulement quand elles apportent quelque chose.',
      'Ne répète pas le nom du personnage au début de chaque réplique.',
      who ?? '',
    ].join(' '),
  }
}

/** Prompt système du mode histoire. */
export function storySystem(instruction: string): ChatMessage {
  return {
    role: 'system',
    content: `${instruction} Tu écris UNIQUEMENT la suite de l'histoire, sans commentaire, sans titre, sans introduction.`,
  }
}

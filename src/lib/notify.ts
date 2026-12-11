/**
 * Notifications Aura.
 *
 * - Quand l'app est ouverte : notification locale du téléphone
 *   (@capacitor/local-notifications).
 * - Quand l'app est fermée : notification système envoyée par le serveur
 *   (Firebase Cloud Messaging), le téléphone la reçoit même app fermée.
 *
 * Les messages des personnages IA sont générés dans l'app : l'app est
 * donc ouverte quand ils arrivent, la notification locale suffit.
 * Les messages Aura Buzz arrivent du serveur : on utilise les deux.
 */
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { PushNotifications } from '@capacitor/push-notifications'
import { registerPushToken, buzzMyThreads } from './account'
import { getBuzz, type BuzzCharacter } from '../data/buzz'

const PUSH_TOKEN_KEY = 'aura.pushToken.v1'
const SEEN_KEY = 'aura.notifSeen.v1'
const CHANNEL_ID = 'aura-messages'

let counter = 1000

type Seen = Record<string, number>

function loadSeen(): Seen {
  try {
    const raw = localStorage.getItem(SEEN_KEY)
    return raw ? (JSON.parse(raw) as Seen) : {}
  } catch {
    return {}
  }
}

function saveSeen(seen: Seen) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen))
  } catch {
    /* ignore */
  }
}

export function markSeen(key: string, ts: number) {
  const seen = loadSeen()
  if ((seen[key] ?? 0) >= ts) return
  seen[key] = ts
  saveSeen(seen)
}

async function showLocal(title: string, body: string) {
  if (!Capacitor.isNativePlatform()) return
  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: counter++,
          title,
          body,
          channelId: CHANNEL_ID,
          smallIcon: 'ic_stat_notification',
        },
      ],
    })
  } catch {
    /* notification locale refusée ou indisponible */
  }
}

type PushOpen = (characterId: string) => void

/**
 * Demande la permission, enregistre l'appareil auprès du serveur
 * et affiche une notification locale quand un message arrive
 * pendant que l'app est ouverte.
 */
export async function initNotifications(onOpen: PushOpen) {
  if (!Capacitor.isNativePlatform()) return
  try {
    const localPerm = await LocalNotifications.checkPermissions()
    if (localPerm.display !== 'granted') {
      await LocalNotifications.requestPermissions()
    }
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Messages Aura',
      importance: 5,
      visibility: 1,
    }).catch(() => undefined)

    await PushNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Messages Aura',
      importance: 5,
      visibility: 1,
    }).catch(() => undefined)

    const perm = await PushNotifications.requestPermissions()
    if (perm.receive !== 'granted') return

    await PushNotifications.addListener('registration', (token) => {
      try {
        const previous = localStorage.getItem(PUSH_TOKEN_KEY)
        localStorage.setItem(PUSH_TOKEN_KEY, token.value)
        if (previous !== token.value) {
          void registerPushToken(token.value)
        }
      } catch {
        /* ignore */
      }
    })
    await PushNotifications.addListener('registrationError', () => undefined)
    await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      const characterId = String(action.notification.data?.characterId ?? '')
      if (characterId) onOpen(characterId)
    })

    // Le jeton déjà connu est renvoyé à chaque démarrage : ainsi un
    // compte nouvellement connecté reçoit les notifications sur
    // cet appareil sans attendre un nouveau jeton.
    try {
      const known = localStorage.getItem(PUSH_TOKEN_KEY)
      if (known) void registerPushToken(known)
    } catch {
      /* ignore */
    }

    await PushNotifications.register()
  } catch {
    /* notifications indisponibles sur cet appareil */
  }
}

/** Notification quand un personnage IA finit d'écrire sa réponse. */
export function notifyAi(characterName: string, preview: string) {
  const body = preview.trim().replace(/\s+/g, ' ')
  if (!body) return
  void showLocal(characterName, body.length > 120 ? `${body.slice(0, 120)}…` : body)
}

export type BuzzNotifItem = {
  characterId: string
  character: BuzzCharacter
  text: string
  ts: number
  count: number
}

/**
 * Cherche de nouveaux messages Aura Buzz depuis la dernière lecture.
 * Utilisé par l'écran de discussion (son propre fil) et par le
 * surveillant global (tous les fils, app ouverte ailleurs).
 */
export async function fetchNewBuzz(
  onlyCharacterId?: string,
): Promise<BuzzNotifItem[]> {
  const data = await buzzMyThreads()
  const seen = loadSeen()
  const out: BuzzNotifItem[] = []

  for (const thread of data.threads) {
    if (onlyCharacterId && thread.characterId !== onlyCharacterId) continue
    const mine = thread.messages.filter((m) => m.from === 'admin' && m.id)
    const fresh = mine.filter((m) => m.ts > (seen[thread.characterId] ?? 0))
    if (fresh.length === 0) continue
    const lastMsg = fresh[fresh.length - 1]
    const character = getBuzz(thread.characterId) ?? {
      id: thread.characterId,
      name: thread.characterId,
      image: '/characters/ken.jpg',
    }
    out.push({
      characterId: thread.characterId,
      character,
      text: lastMsg.text,
      ts: lastMsg.ts,
      count: fresh.length,
    })
  }
  return out.sort((a, b) => b.ts - a.ts)
}

/** Affiche une notification pour chaque fil avec de nouveaux messages. */
export async function notifyNewBuzz(items: BuzzNotifItem[]) {
  for (const item of items) {
    const title =
      item.character.status === 'meilleur ami'
        ? `${item.character.name} · ton meilleur ami`
        : item.character.name
    const body =
      item.count > 1
        ? `${item.count} nouveaux messages · ${item.text}`
        : item.text
    await showLocal(title, body)
    markSeen(item.characterId, item.ts)
  }
}

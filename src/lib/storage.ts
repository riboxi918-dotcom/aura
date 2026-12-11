export type Message = {
  id: string
  role: 'user' | 'assistant'
  content: string
  ts: number
}

export type ChatMap = Record<string, Message[]>

const CHATS_KEY = 'aura.chats.v1'
const STORIES_KEY = 'aura.stories.v1'

export function newId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

export function loadChats(): ChatMap {
  try {
    const raw = localStorage.getItem(CHATS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as ChatMap
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveChats(chats: ChatMap) {
  try {
    localStorage.setItem(CHATS_KEY, JSON.stringify(chats))
  } catch {
    /* stockage plein ou bloqué */
  }
}

export type StoryMap = Record<string, { parts: string[]; updated: number }>

export function loadStories(): StoryMap {
  try {
    const raw = localStorage.getItem(STORIES_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as StoryMap
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveStories(map: StoryMap) {
  try {
    localStorage.setItem(STORIES_KEY, JSON.stringify(map))
  } catch {
    /* stockage plein ou bloqué */
  }
}

export function clearAll() {
  try {
    localStorage.removeItem(CHATS_KEY)
    localStorage.removeItem(STORIES_KEY)
  } catch {
    /* ignore */
  }
}

export function messageCount(chats: ChatMap): number {
  return Object.values(chats).reduce((sum, list) => sum + list.length, 0)
}

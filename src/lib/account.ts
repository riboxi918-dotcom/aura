/** Comptes Aura : e-mail, préférences, et messages Aura Buzz. */

const API_BASE = (import.meta.env.VITE_API_BASE ?? '').trim().replace(/\/+$/, '')
const TOKEN_KEY = 'aura.token.v1'
const ACCOUNT_KEY = 'aura.account.v1'

export type Profile = {
  prenom: string
  prefName: string
  genre: string
  age: number | null
  interests: string[]
  notes: string
}

export type Account = {
  id: string
  email: string
  prenom: string
  isAdmin: boolean
  profile: Profile | null
}

export type BuzzMessage = {
  id: string
  from: 'user' | 'admin'
  text: string
  ts: number
}

export type AdminThread = {
  userId: string
  characterId: string
  image?: string
  email: string
  prenom: string
  profile: Profile | null
  last: string
  lastFrom: 'user' | 'admin'
  lastTs: number
  unread: number
}

export type AdminUser = {
  id: string
  email: string
  prenom: string
  profile: Profile | null
  createdAt: number
  aiChats: number
  aiMessages: number
  buzzConversations: number
  buzzMessages: number
  isAdmin: boolean
}

export type AdminAiMessage = {
  role: 'user' | 'assistant'
  content: string
  ts: number
}

export type AdminAiChat = {
  characterId: string
  meta: { name: string; image: string; tagline: string }
  messages: AdminAiMessage[]
  lastTs: number
}

export type AiMeta = { name: string; image: string; tagline: string }

export function syncChat(characterId: string, messages: { role: string; content: string; ts: number }[], meta: AiMeta): Promise<{ ok: boolean }> {
  if (!getToken()) return Promise.resolve({ ok: false })
  return request<{ ok: boolean }>('/api/chats/sync', { method: 'POST', body: { characterId, messages, meta } }).catch(() => ({ ok: false }))
}

export function fetchMyChats(): Promise<{ chats: Record<string, unknown> }> {
  return request('/api/chats/all')
}

export function clearSyncedChats(characterId?: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>('/api/chats/clear', { method: 'POST', body: characterId ? { characterId } : {} }).catch(() => ({ ok: false }))
}

function getToken(): string {
  try { return localStorage.getItem(TOKEN_KEY) || '' } catch { return '' }
}

function setToken(token: string) {
  try { localStorage.setItem(TOKEN_KEY, token) } catch {}
}

export function clearAccount() {
  try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(ACCOUNT_KEY) } catch {}
}

export function cachedAccount(): Account | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY)
    return raw ? (JSON.parse(raw) as Account) : null
  } catch { return null }
}

function remember(account: Account) {
  try { localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account)) } catch {}
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${API_BASE}${path}`, { method: options.method || 'GET', headers, body: options.body === undefined ? undefined : JSON.stringify(options.body) })
  const text = await res.text()
  let data: unknown = null
  try { data = text ? JSON.parse(text) : null } catch { data = null }
  if (!res.ok) {
    const message = (data as { error?: string } | null)?.error || `Le serveur a répondu ${res.status}.`
    throw new Error(message)
  }
  return data as T
}

export async function register(email: string, password: string, adminCode?: string): Promise<Account> {
  const data = await request<{ token: string; user: Account }>('/api/auth/register', { method: 'POST', body: { email, password, adminCode } })
  setToken(data.token); remember(data.user); void refreshPushToken(); return data.user
}

export async function login(email: string, password: string): Promise<Account> {
  const data = await request<{ token: string; user: Account }>('/api/auth/login', { method: 'POST', body: { email, password } })
  setToken(data.token); remember(data.user); void refreshPushToken(); return data.user
}

export async function me(): Promise<Account | null> {
  if (!getToken()) return null
  try { const data = await request<{ user: Account }>('/api/auth/me'); remember(data.user); return data.user } catch { return null }
}

export async function logout() {
  try { await request('/api/auth/logout', { method: 'POST' }) } catch {}
  clearAccount()
}

export async function saveProfile(profile: Profile): Promise<Account> {
  const data = await request<{ user: Account }>('/api/auth/profile', { method: 'PUT', body: profile })
  remember(data.user); return data.user
}

export function isLoggedIn(): boolean { return Boolean(getToken()) }

export function buzzThread(characterId: string): Promise<{ messages: BuzzMessage[]; image?: string }> {
  return request(`/api/buzz/thread?characterId=${encodeURIComponent(characterId)}`)
}

export function buzzSend(characterId: string, text: string, image?: string): Promise<{ message: BuzzMessage }> {
  return request('/api/buzz/send', { method: 'POST', body: image ? { characterId, text, image } : { characterId, text } })
}

export function buzzSetImage(characterId: string, image: string): Promise<{ ok: boolean; image: string }> {
  return request('/api/buzz/image', { method: 'POST', body: { characterId, image } })
}

export type MyBuzzThread = { characterId: string; messages: BuzzMessage[]; lastTs: number; image?: string }

export function buzzMyThreads(): Promise<{ threads: MyBuzzThread[] }> { return request('/api/buzz/threads') }

export function registerPushToken(token: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>('/api/push/register', { method: 'POST', body: { token } }).catch(() => ({ ok: false }))
}

export async function refreshPushToken(): Promise<void> {
  try {
    const token = localStorage.getItem('aura.pushToken.v1')
    if (token && getToken()) void registerPushToken(token)
  } catch {}
}

export function adminUsers(): Promise<{ users: AdminUser[] }> { return request('/api/admin/users') }
export function adminChats(userId: string): Promise<{ chats: AdminAiChat[] }> { return request(`/api/admin/chats?userId=${encodeURIComponent(userId)}`) }
export function adminThreads(): Promise<{ threads: AdminThread[] }> { return request('/api/admin/threads') }
export function adminThread(userId: string, characterId: string): Promise<{ messages: BuzzMessage[]; image?: string; user: { email: string; prenom: string; profile: Profile | null } }> {
  return request(`/api/admin/thread?userId=${encodeURIComponent(userId)}&characterId=${encodeURIComponent(characterId)}`)
}
export function adminSend(userId: string, characterId: string, text: string): Promise<{ message: BuzzMessage }> {
  return request('/api/admin/send', { method: 'POST', body: { userId, characterId, text } })
}

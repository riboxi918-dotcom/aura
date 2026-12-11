// Comptes, préférences et messages "Aura Buzz".
// Aura Buzz n'utilise aucune IA : c'est une personne (l'admin) qui répond.
// Données dans server/data/store.json. Mots de passe hachés (PBKDF2).
import { pbkdf2Sync, randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const DATA_DIR = join(here, 'data')
const FILE = join(DATA_DIR, 'store.json')
const ADMIN_CODE = (process.env.ADMIN_CODE || '').trim()
const FCM_PROJECT_ID = (process.env.FCM_PROJECT_ID || '').trim()
const FCM_CLIENT_EMAIL = (process.env.FCM_CLIENT_EMAIL || '').trim()
const FCM_PRIVATE_KEY = normalizeKey((process.env.FCM_PRIVATE_KEY || '').trim())
const FCM_RSA_PUBLIC_KEY = normalizeKey((process.env.FCM_RSA_PUBLIC_KEY || '').trim())

function normalizeKey(value) {
  if (!value) return ''
  // Dans les secrets, les sauts de ligne peuvent être écrits \n.
  return value.includes('\\n') ? value.split('\\n').join('\n') : value
}

function empty() {
  return { users: [], tokens: {}, threads: {}, aiChats: {}, metas: {}, pushTokens: {} }
}

function cleanChat(list) {
  if (!Array.isArray(list)) return []
  return list
    .filter((m) => m && typeof m.content === 'string')
    .map((m) => ({
      content: String(m.content).slice(0, 5000),
      role: m.role === 'assistant' ? 'assistant' : 'user',
      ts: Number.isFinite(Number(m.ts)) ? Number(m.ts) : Date.now(),
    }))
    .slice(-300)
}

function cleanMeta(meta) {
  const m = meta && typeof meta === 'object' ? meta : {}
  const image = String(m.image || '')
  return {
    name: String(m.name || 'Personnage').slice(0, 60),
    image: image.startsWith('data:') && image.length > 4000 ? '' : image.slice(0, 4000),
    tagline: String(m.tagline || '').slice(0, 120),
  }
}

function load() {
  try {
    const parsed = JSON.parse(readFileSync(FILE, 'utf8'))
    return { ...empty(), ...parsed }
  } catch {
    return empty()
  }
}

let db = load()
let mtime = 0

// Deux serveurs (dev et prod) peuvent partager le même fichier :
// on relit dès que le fichier change sur le disque.
function refresh() {
  try {
    const info = statSync(FILE)
    if (info.mtimeMs !== mtime) {
      mtime = info.mtimeMs
      db = load()
    }
  } catch {
    /* pas encore de fichier */
  }
}

function persist() {
  mkdirSync(DATA_DIR, { recursive: true })
  const tmp = `${FILE}.tmp`
  writeFileSync(tmp, JSON.stringify(db, null, 2))
  renameSync(tmp, FILE)
  try {
    mtime = statSync(FILE).mtimeMs
  } catch {
    /* ignore */
  }
}

function hash(password, salt) {
  return pbkdf2Sync(password, salt, 120_000, 32, 'sha256').toString('hex')
}

function newId() {
  return randomBytes(9).toString('hex')
}

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS')
}

function json(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(data))
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => {
      data += chunk
      if (data.length > 200_000) {
        reject(new Error('Body too large'))
        req.destroy()
      }
    })
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {})
      } catch {
        reject(new Error('Invalid JSON'))
      }
    })
    req.on('error', reject)
  })
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    prenom: user.prenom || '',
    isAdmin: Boolean(user.isAdmin),
    profile: user.profile || null,
  }
}

function userFromToken(req) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (!token) return null
  const userId = db.tokens[token]
  if (!userId) return null
  return db.users.find((u) => u.id === userId) || null
}

function threadSeenAt(thread) {
  return Number.isFinite(Number(thread?.adminSeenAt)) ? Number(thread.adminSeenAt) : 0
}

// ---------- Notifications push (Firebase Cloud Messaging) ----------

let fcmTokenCache = null
let fcmTokenPromise = null

function b64url(input) {
  return Buffer.from(input).toString('base64url')
}

async function getFcmAccessToken() {
  if (fcmTokenCache && fcmTokenCache.expiresAt > Date.now() + 60_000) return fcmTokenCache.token
  if (fcmTokenPromise) return fcmTokenPromise
  fcmTokenPromise = (async () => {
    const header = { alg: 'RS256', typ: 'JWT' }
    const now = Math.floor(Date.now() / 1000)
    const claims = {
      iss: FCM_CLIENT_EMAIL,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    }
    const signingInput = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(claims))}`
    const crypto = await import('node:crypto')
    const sign = crypto.createSign('RSA-SHA256')
    sign.update(signingInput)
    sign.end()
    const signature = sign.sign(FCM_PRIVATE_KEY).toString('base64url')
    const jwt = `${signingInput}.${signature}`
    const form = new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    })
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data.access_token) throw new Error('FCM: jeton OAuth refusé')
    fcmTokenCache = { token: data.access_token, expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000 }
    return fcmTokenCache.token
  })().finally(() => {
    fcmTokenPromise = null
  })
  return fcmTokenPromise
}

async function verifyFcmPublicKey() {
  if (!FCM_RSA_PUBLIC_KEY) return
  try {
    const crypto = await import('node:crypto')
    const material = [
      '-----BEGIN RSA PUBLIC KEY-----',
      ...FCM_RSA_PUBLIC_KEY.replace(/-----BEGIN RSA PUBLIC KEY-----|-----END RSA PUBLIC KEY-----/g, '')
        .split(/\s+/)
        .filter(Boolean),
      '-----END RSA PUBLIC KEY-----',
    ].join('\n')
    const message = Buffer.from('aura-fcm-key-check')
    const sign = crypto.createSign('RSA-SHA256')
    sign.update(message)
    const signature = sign.end().sign(FCM_PRIVATE_KEY)
    const verify = crypto.createVerify('RSA-SHA256')
    verify.update(message)
    const ok = verify.end().verify(material, signature)
    if (!ok) console.log('FCM: la clé publique RSA ne correspond pas à la clé privée.')
  } catch (err) {
    console.log('FCM: vérification de la clé publique impossible:', err?.message || err)
  }
}

async function sendFcmPush(token, title, body, characterId) {
  const accessToken = await getFcmAccessToken()
  const payload = {
    message: {
      token,
      notification: { title, body },
      data: { characterId: String(characterId || '') },
      android: {
        priority: 'HIGH',
        notification: { channel_id: 'aura-messages', icon: 'ic_stat_notification', color: '#1d4ed8' },
      },
    },
  }
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${FCM_PROJECT_ID}/messages:send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
  const text = await res.text().catch(() => '')
  if (!res.ok) {
    const deadTokens = new Set(['UNREGISTERED', 'INVALID_ARGUMENT'])
    const dead = [...deadTokens].some((code) => text.includes(code))
    console.log(`FCM envoi échoué (${res.status}):`, text.slice(0, 300))
    if (dead) removePushToken(token)
  }
}

function fcmConfigured() {
  return Boolean(FCM_PROJECT_ID && FCM_CLIENT_EMAIL && FCM_PRIVATE_KEY)
}

function removePushToken(token) {
  let changed = false
  for (const [userId, list] of Object.entries(db.pushTokens)) {
    const next = (list || []).filter((t) => t !== token)
    if (next.length !== (list || []).length) changed = true
    if (next.length === 0) delete db.pushTokens[userId]
    else db.pushTokens[userId] = next
  }
  if (changed) persist()
}

function notifyUser(userId, title, body, characterId) {
  if (!fcmConfigured()) return
  const list = db.pushTokens[userId] || []
  for (const token of list) {
    void sendFcmPush(token, title, body, characterId).catch((err) => {
      console.log('FCM:', err?.message || err)
    })
  }
}

function cleanBuzzImage(value) {
  const image = String(value || '')
  if (!image.startsWith('data:image/') || image.length > 220_000) return ''
  if (!image.startsWith('data:image/jpeg') && !image.startsWith('data:image/png') && !image.startsWith('data:image/webp')) return ''
  return image
}

function threadOf(userId, characterId) {
  const all = db.threads[userId] || (db.threads[userId] = {})
  if (!all[characterId]) {
    all[characterId] = { messages: [], adminSeenAt: 0 }
  }
  return all[characterId]
}

function pushMessage(userId, characterId, from, text) {
  const thread = threadOf(userId, characterId)
  const message = { id: newId(), from, text, ts: Date.now() }
  thread.messages.push(message)
  if (thread.messages.length > 500) thread.messages.splice(0, thread.messages.length - 500)
  persist()
  return message
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export async function handleApi(req, res) {
  const url = new URL(req.url || '/', 'http://local')
  const path = url.pathname
  if (!path.startsWith('/api/') || path === '/api/chat') return false

  refresh()
  cors(res)
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return true
  }

  try {
    // ---------- Comptes ----------
    if (path === '/api/auth/register' && req.method === 'POST') {
      const body = await readBody(req)
      const email = String(body.email || '').trim().toLowerCase()
      const password = String(body.password || '')
      if (!EMAIL_RE.test(email)) return json(res, 400, { error: 'Adresse e-mail invalide.' }), true
      if (password.length < 6) return json(res, 400, { error: 'Mot de passe trop court (6 caractères minimum).' }), true
      if (db.users.some((u) => u.email === email)) return json(res, 409, { error: 'Ce compte existe déjà. Connecte-toi.' }), true

      let isAdmin = false
      const code = String(body.adminCode || '').trim()
      if (code) {
        if (!ADMIN_CODE) return json(res, 400, { error: "L'accès admin n'est pas configuré sur le serveur (secret ADMIN_CODE)." }), true
        if (code !== ADMIN_CODE) return json(res, 403, { error: "Code admin incorrect." }), true
        isAdmin = true
      }

      const salt = randomBytes(16).toString('hex')
      const user = {
        id: newId(),
        email,
        salt,
        pass: hash(password, salt),
        prenom: String(body.prenom || '').trim().slice(0, 40),
        isAdmin,
        profile: null,
        createdAt: Date.now(),
      }
      db.users.push(user)
      const token = randomBytes(24).toString('hex')
      db.tokens[token] = user.id
      persist()
      return json(res, 200, { token, user: publicUser(user) }), true
    }

    if (path === '/api/auth/login' && req.method === 'POST') {
      const body = await readBody(req)
      const email = String(body.email || '').trim().toLowerCase()
      const password = String(body.password || '')
      const user = db.users.find((u) => u.email === email)
      if (!user || hash(password, user.salt) !== user.pass) {
        return json(res, 401, { error: 'E-mail ou mot de passe incorrect.' }), true
      }
      const token = randomBytes(24).toString('hex')
      db.tokens[token] = user.id
      persist()
      return json(res, 200, { token, user: publicUser(user) }), true
    }

    if (path === '/api/auth/me' && req.method === 'GET') {
      const user = userFromToken(req)
      if (!user) return json(res, 401, { error: 'Non connecté.' }), true
      return json(res, 200, { user: publicUser(user) }), true
    }

    if (path === '/api/auth/logout' && req.method === 'POST') {
      const header = req.headers.authorization || ''
      const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
      if (token && db.tokens[token]) {
        delete db.tokens[token]
        persist()
      }
      return json(res, 200, { ok: true }), true
    }

    if (path === '/api/auth/profile' && (req.method === 'PUT' || req.method === 'POST')) {
      const user = userFromToken(req)
      if (!user) return json(res, 401, { error: 'Non connecté.' }), true
      const body = await readBody(req)
      const ageNum = Number(body.age)
      user.profile = {
        prenom: String(body.prenom || '').trim().slice(0, 40),
        prefName: String(body.prefName || '').trim().slice(0, 40),
        genre: String(body.genre || '').trim().slice(0, 30),
        age: Number.isFinite(ageNum) && ageNum >= 13 && ageNum <= 110 ? Math.round(ageNum) : null,
        interests: Array.isArray(body.interests) ? body.interests.map((i) => String(i).slice(0, 30)).slice(0, 12) : [],
        notes: String(body.notes || '').trim().slice(0, 300),
      }
      if (user.profile.prenom) user.prenom = user.profile.prenom
      persist()
      return json(res, 200, { user: publicUser(user) }), true
    }

    // ---------- Discussions IA (copie pour l'admin) ----------
    if (path === '/api/chats/sync' && req.method === 'POST') {
      const user = userFromToken(req)
      if (!user) return json(res, 401, { error: 'Non connecté.' }), true
      const body = await readBody(req)
      const characterId = String(body.characterId || '').slice(0, 80)
      const messages = cleanChat(body.messages)
      if (!characterId || messages.length === 0) {
        return json(res, 400, { error: 'Discussion vide.' }), true
      }
      if (!db.aiChats[user.id]) db.aiChats[user.id] = {}
      if (!db.metas[user.id]) db.metas[user.id] = {}
      db.aiChats[user.id][characterId] = messages
      db.metas[user.id][characterId] = cleanMeta(body.meta)
      persist()
      return json(res, 200, { ok: true }), true
    }

    if (path === '/api/chats/all' && req.method === 'GET') {
      const user = userFromToken(req)
      if (!user) return json(res, 401, { error: 'Non connecté.' }), true
      return json(res, 200, { chats: db.aiChats[user.id] || {} }), true
    }

    if (path === '/api/chats/clear' && req.method === 'POST') {
      const user = userFromToken(req)
      if (!user) return json(res, 401, { error: 'Non connecté.' }), true
      const body = await readBody(req).catch(() => ({}))
      const characterId = String(body?.characterId || '').slice(0, 80)
      if (characterId) {
        if (db.aiChats[user.id]) delete db.aiChats[user.id][characterId]
        if (db.metas[user.id]) delete db.metas[user.id][characterId]
      } else {
        delete db.aiChats[user.id]
        delete db.metas[user.id]
      }
      persist()
      return json(res, 200, { ok: true }), true
    }

    // ---------- Aura Buzz (côté utilisateur) ----------
    if (path === '/api/buzz/send' && req.method === 'POST') {
      const user = userFromToken(req)
      if (!user) return json(res, 401, { error: 'Crée un compte pour écrire à Aura Buzz.' }), true
      const body = await readBody(req)
      const text = String(body.text || '').trim().slice(0, 2000)
      const characterId = String(body.characterId || '').slice(0, 40)
      if (!text || !characterId) return json(res, 400, { error: 'Message vide.' }), true
      const thread = threadOf(user.id, characterId)
      const image = cleanBuzzImage(body.image)
      if (image) thread.image = image
      const message = pushMessage(user.id, characterId, 'user', text)
      return json(res, 200, { message }), true
    }

    if (path === '/api/buzz/thread' && req.method === 'GET') {
      const user = userFromToken(req)
      if (!user) return json(res, 401, { error: 'Non connecté.' }), true
      const characterId = (url.searchParams.get('characterId') || '').slice(0, 40)
      const thread = threadOf(user.id, characterId)
      return json(res, 200, { messages: thread.messages, image: thread.image || '' }), true
    }

    if (path === '/api/buzz/image' && req.method === 'POST') {
      const user = userFromToken(req)
      if (!user) return json(res, 401, { error: 'Non connecté.' }), true
      const body = await readBody(req)
      const characterId = String(body.characterId || '').slice(0, 40)
      const image = cleanBuzzImage(body.image)
      if (!characterId || !image) return json(res, 400, { error: 'Image invalide.' }), true
      const thread = threadOf(user.id, characterId)
      thread.image = image
      persist()
      return json(res, 200, { ok: true, image }), true
    }

// ---------- Buzz : fils du compte connecté ----------
    if (path === '/api/buzz/threads' && req.method === 'GET') {
      const user = userFromToken(req)
      if (!user) return json(res, 401, { error: 'Non connecté.' }), true
      const threads = Object.entries(db.threads[user.id] || {}).map(([characterId, thread]) => ({
        characterId,
        messages: thread.messages,
        image: thread.image || '',
        lastTs: thread.messages.length ? thread.messages[thread.messages.length - 1].ts : 0,
      }))
      return json(res, 200, { threads }), true
    }

    // ---------- Push : appareil du compte connecté ----------
    if (path === '/api/push/register' && req.method === 'POST') {
      const user = userFromToken(req)
      if (!user) return json(res, 401, { error: 'Non connecté.' }), true
      const body = await readBody(req)
      const token = String(body.token || '').trim()
      if (!token || token.length > 500) return json(res, 400, { error: 'Jeton invalide.' }), true
      // Un appareil ne peut pas être lié à deux comptes à la fois.
      removePushToken(token)
      if (!db.pushTokens[user.id]) db.pushTokens[user.id] = []
      if (!db.pushTokens[user.id].includes(token)) db.pushTokens[user.id].push(token)
      persist()
      return json(res, 200, { ok: true }), true
    }

    // ---------- Admin : comptes et discussions ----------
    if (path === '/api/admin/users' && req.method === 'GET') {
      const user = userFromToken(req)
      if (!user || !user.isAdmin) return json(res, 403, { error: 'Accès admin seulement.' }), true
      const users = db.users
        .map((u) => {
          const chats = db.aiChats[u.id] || {}
          const buzzCount = Object.values(db.threads[u.id] || {}).reduce(
            (n, t) => n + (t.messages?.length || 0),
            0,
          )
          return {
            id: u.id,
            email: u.email,
            prenom: u.prenom || '',
            profile: u.profile || null,
            createdAt: u.createdAt,
            aiChats: Object.keys(chats).length,
            aiMessages: Object.values(chats).reduce((n, list) => n + list.length, 0),
            buzzConversations: Object.keys(db.threads[u.id] || {}).length,
            buzzMessages: buzzCount,
            isAdmin: Boolean(u.isAdmin),
          }
        })
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      return json(res, 200, { users }), true
    }

    if (path === '/api/admin/chats' && req.method === 'GET') {
      const user = userFromToken(req)
      if (!user || !user.isAdmin) return json(res, 403, { error: 'Accès admin seulement.' }), true
      const targetId = url.searchParams.get('userId') || ''
      const target = db.users.find((u) => u.id === targetId)
      if (!target) return json(res, 404, { error: 'Utilisateur introuvable.' }), true
      const metas = db.metas[targetId] || {}
      const rows = Object.entries(db.aiChats[targetId] || {}).map(([characterId, messages]) => ({
          characterId,
          meta: metas[characterId] || { name: characterId, image: '', tagline: '' },
          messages: Array.isArray(messages) ? messages : [],
          lastTs: (Array.isArray(messages) && messages.length ? messages[messages.length - 1].ts : 0) || 0,
        }))
        .filter((r) => r.messages.length > 0)
        .sort((a, b) => b.lastTs - a.lastTs)
      return json(res, 200, { chats: rows }), true
    }

    // ---------- Admin ----------
    if (path === '/api/admin/threads' && req.method === 'GET') {
      const user = userFromToken(req)
      if (!user || !user.isAdmin) return json(res, 403, { error: 'Accès admin seulement.' }), true
      const rows = []
      for (const [userId, threads] of Object.entries(db.threads)) {
        const owner = db.users.find((u) => u.id === userId)
        if (!owner) continue
        for (const [characterId, thread] of Object.entries(threads)) {
          const last = thread.messages[thread.messages.length - 1]
          if (!last) continue
          rows.push({
            userId,
            characterId,
            image: thread.image || '',
            email: owner.email,
            prenom: owner.prenom || '',
            profile: owner.profile || null,
            last: last.text.slice(0, 80),
            lastFrom: last.from,
            lastTs: last.ts,
            unread: thread.messages.filter((m) => m.from === 'user' && m.ts > threadSeenAt(thread)).length,
          })
        }
      }
      rows.sort((a, b) => b.lastTs - a.lastTs)
      return json(res, 200, { threads: rows }), true
    }

    if (path === '/api/admin/thread' && req.method === 'GET') {
      const user = userFromToken(req)
      if (!user || !user.isAdmin) return json(res, 403, { error: 'Accès admin seulement.' }), true
      const userId = url.searchParams.get('userId') || ''
      const characterId = url.searchParams.get('characterId') || ''
      const owner = db.users.find((u) => u.id === userId)
      if (!owner) return json(res, 404, { error: 'Utilisateur introuvable.' }), true
      const thread = threadOf(userId, characterId)
      thread.adminSeenAt = Date.now()
      persist()
      return json(res, 200, {
        messages: thread.messages,
        image: thread.image || '',
        user: { email: owner.email, prenom: owner.prenom || '', profile: owner.profile || null },
      }), true
    }

    if (path === '/api/admin/send' && req.method === 'POST') {
      const user = userFromToken(req)
      if (!user || !user.isAdmin) return json(res, 403, { error: 'Accès admin seulement.' }), true
      const body = await readBody(req)
      const userId = String(body.userId || '')
      const characterId = String(body.characterId || '').slice(0, 40)
      const text = String(body.text || '').trim().slice(0, 2000)
      if (!userId || !characterId || !text) return json(res, 400, { error: 'Message vide.' }), true
      if (!db.users.some((u) => u.id === userId)) return json(res, 404, { error: 'Utilisateur introuvable.' }), true
      const message = pushMessage(userId, characterId, 'admin', text)
      notifyUser(userId, 'Nouveau message Aura Buzz', text, characterId)
      return json(res, 200, { message }), true
    }

    return json(res, 404, { error: 'Route inconnue.' }), true
  } catch (err) {
    return json(res, 400, { error: err?.message || 'Requête invalide.' }), true
  }
}

// Passerelle vers un modele de langage compatible OpenAI.
// La cle reste sur le serveur : jamais dans l'application Android.
//
// Variables d'environnement :
//   AI_API_KEY   (obligatoire pour de vraies reponses)
//   AI_BASE_URL  (defaut : https://inference.baseten.co/v1)
//   AI_MODEL     (defaut : deepseek-ai/DeepSeek-V3-0324)

const BASE_URL = (process.env.AI_BASE_URL || 'https://inference.baseten.co/v1').replace(/\/+$/, '')
const API_KEY = process.env.AI_API_KEY || process.env.BASETEN_API_KEY || ''
const MODEL = process.env.AI_MODEL || process.env.BASETEN_MODEL_ID || 'deepseek-ai/DeepSeek-V3-0324'

const MAX_MESSAGES = 30
const MAX_CHARS = 8000

const DEMO_TEXT =
  "Je suis là, mais ma voix n'est pas encore branchée. Ajoute une clé AI_API_KEY sur le serveur pour que je puisse te répondre vraiment."

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => {
      data += chunk
      if (data.length > 400_000) {
        reject(new Error('Body too large'))
        req.destroy()
      }
    })
    req.on('end', () => resolve(data))
    req.on('error', reject)
  })
}

function clean(messages) {
  if (!Array.isArray(messages)) return []
  return messages
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant' || m.role === 'system'))
    .map((m) => ({ role: m.role, content: String(m.content ?? '').slice(0, MAX_CHARS) }))
    .filter((m) => m.content.length > 0)
}

export async function handleChat(req, res) {
  cors(res)

  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }

  if (req.method !== 'POST') {
    res.statusCode = 405
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ error: 'Method not allowed' }))
    return
  }

  let body
  try {
    body = JSON.parse(await readBody(req))
  } catch {
    res.statusCode = 400
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ error: 'Invalid JSON body' }))
    return
  }

  const messages = clean(body?.messages).slice(-MAX_MESSAGES)

  res.statusCode = 200
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('X-Accel-Buffering', 'no')

  if (!API_KEY) {
    res.setHeader('X-Demo', '1')
    res.end(DEMO_TEXT)
    return
  }

  if (messages.length === 0) {
    res.end("Dis-moi quelque chose et je te réponds.")
    return
  }

  let upstream
  try {
    upstream = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        stream: true,
        temperature: typeof body?.temperature === 'number' ? body.temperature : 0.9,
        max_tokens: 400,
      }),
    })
  } catch (err) {
    res.end(`Connexion au modèle impossible : ${err.message}`)
    return
  }

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => '')
    res.statusCode = 200
    res.end(`Le modèle a renvoyé une erreur (${upstream.status}). ${detail.slice(0, 300)}`)
    return
  }

  // Le fournisseur parle en SSE, l'application attend du texte brut.
  const reader = upstream.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let closed = false

  const onClose = () => {
    closed = true
    reader.cancel().catch(() => {})
  }
  req.on('close', onClose)

  try {
    while (!closed) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      let index
      while ((index = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, index).trim()
        buffer = buffer.slice(index + 1)
        if (!line.startsWith('data:')) continue
        const payload = line.slice(5).trim()
        if (payload === '[DONE]') continue
        try {
          const json = JSON.parse(payload)
          const delta = json?.choices?.[0]?.delta?.content
          if (delta) res.write(delta)
        } catch {
          /* morceau incomplet, on attend la suite */
        }
      }
    }
  } catch {
    /* flux interrompu */
  } finally {
    req.off('close', onClose)
    res.end()
  }
}

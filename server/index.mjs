// Serveur de production : sert l'application construite (dist/) et l'API de chat.
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleChat } from './ai.mjs'
import { handleApi } from './db.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const root = join(here, '..', 'dist')
const PORT = Number(process.env.PORT || 3000)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
}

async function sendFile(res, path) {
  const body = await readFile(path)
  res.statusCode = 200
  res.setHeader('Content-Type', MIME[extname(path)] || 'application/octet-stream')
  // Aucun cache : quand le site est mis à jour, l'app installée
  // recharge la nouvelle version dès sa prochaine ouverture,
  // sans réinstaller l'APK.
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate')
  res.end(body)
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)

  if (url.pathname === '/api/chat') {
    await handleChat(req, res)
    return
  }

  if (url.pathname === '/api/health') {
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ ok: true }))
    return
  }

  if (url.pathname.startsWith('/api/')) {
    const handled = await handleApi(req, res)
    if (handled) return
  }

  const safe = normalize(url.pathname).replace(/^(\.\.[/\\])+/, '')
  const file = join(root, safe)

  try {
    const info = await stat(file)
    if (info.isFile()) {
      await sendFile(res, file)
      return
    }
  } catch {
    /* fichier absent : on retombe sur l'application */
  }

  try {
    await sendFile(res, join(root, 'index.html'))
  } catch {
    res.statusCode = 404
    res.end('Application non construite. Lance "npm run build" d abord.')
  }
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Aura sur http://localhost:${PORT}`)
  if (!process.env.AI_API_KEY && !process.env.BASETEN_API_KEY) {
    console.log('AI_API_KEY absent : les réponses sont en mode démo.')
  }
})

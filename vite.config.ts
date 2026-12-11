import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// L'API tourne aussi en dev, dans le serveur Vite :
// une seule commande (`npm run dev`) suffit.
// /api/chat  -> le modèle de langage (clé côté serveur)
// /api/...   -> comptes, préférences et messages Aura Buzz
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'aura-api',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const path = (req.url || '').split('?')[0]
          if (!path.startsWith('/api/')) return next()

          if (path === '/api/chat') {
            // @ts-ignore - module ESM sans types
            const { handleChat } = await import('./server/ai.mjs')
            await handleChat(req, res)
            return
          }

          // @ts-ignore - module ESM sans types
          const { handleApi } = await import('./server/db.mjs')
          const handled = await handleApi(req, res)
          if (!handled) next()
        })
      },
    },
  ],
  build: {
    outDir: 'dist',
    target: 'es2020',
  },
})

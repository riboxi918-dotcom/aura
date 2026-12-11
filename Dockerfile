# Image légère pour Aura (Node 20)
FROM node:20-slim

WORKDIR /app

# Dépendances d'abord (cache)
# Vite est en devDependencies, donc on installe tout pour le build.
COPY package.json package-lock.json* ./
RUN npm ci 2>/dev/null || npm install

# Code + build
COPY . .
RUN npm run build && npm prune --omit=dev

# Dossier de données (sera remplacé par le volume Fly.io)
RUN mkdir -p /app/server/data

ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server/index.mjs"]

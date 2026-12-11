/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL du serveur Aura (ex. https://aura-api.exemple.com). Vide = même origine. */
  readonly VITE_API_BASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

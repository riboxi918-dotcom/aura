import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.aura.chat',
  appName: 'Aura',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
  // L'APK charge l'application depuis le serveur en ligne :
  // les mises à jour du site arrivent directement sur l'app déjà
  // installée, sans réinstaller l'APK à chaque fois.
  server: {
    androidScheme: 'https',
    url: 'https://aura-buzz.fly.dev',
    cleartext: false,
  },
}

export default config

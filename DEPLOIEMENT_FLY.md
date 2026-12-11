# Déployer Aura sur Fly.io depuis un téléphone Android

Tous les secrets restent sur ton téléphone et chez Fly.io.
Ne mets jamais `AI_API_KEY` ni `ADMIN_CODE` dans les fichiers du projet.

## 1. Préparer Termux (une seule fois)

1. Installe **Termux** (depuis F-Droid, l'application du Play Store est ancienne).
2. Ouvre Termux et colle ces commandes, une par une :

```
pkg update -y && pkg install -y nodejs git curl zip
```

```
curl -L https://fly.io/install.sh | sh
```

```
export PATH="$HOME/.fly/bin:$PATH"
```

```
mkdir -p ~/aura && cd ~/aura
```

## 2. Mettre le projet dans Termux

**Option A — si tu as le dossier `aura.zip` :**

```
unzip ~/storage/shared/Download/aura.zip -d ~/aura
cd ~/aura
```

Pour que Termux voie tes téléchargements, autorise-le d’abord :

```
termux-setup-storage
```

puis réponds « oui » quand il le demande.

**Option B — si tu n’as pas le zip :**
télécharge-le depuis Freebuff (bouton de téléchargement du projet), puis colle-le dans `Download`, et fais la même commande que ci-dessus.

## 3. Se connecter à Fly.io

```
fly auth signup
```

Utilise `fly auth signup` — ou `fly auth login` si tu as déjà un compte.
Une page web s’ouvre dans le navigateur. Crée ton compte, puis reviens dans Termux.

## 4. Créer l’application et le volume

```
fly apps create aura-buzz
```

Si le nom est déjà pris, Fly.io propose un autre nom. Dans ce cas, modifie la ligne
`app = "..."` dans `fly.toml` :

```
sed -i 's/app = "aura-buzz"/app = "ton-nouveau-nom"/' fly.toml
```

Crée ensuite le disque qui garde les comptes et les messages :

```
fly volumes create aura_data --region cdg --size 1
```

## 5. Ajouter les secrets (ne les écris pas dans un fichier)

```
fly secrets set AI_API_KEY="ta_cle_groq" AI_BASE_URL="https://api.groq.com/openai/v1" AI_MODEL="openai/gpt-oss-120b" ADMIN_CODE="ton_code_admin"
```

## 6. Déployer

```
fly deploy
```

Attends la fin. Note l’URL affichée, du type `https://aura-buzz.fly.dev`.

Vérifie :

```
fly status
curl https://aura-buzz.fly.dev/api/health
```

Tu dois voir `{"ok":true}`.

## 7. Faire l’APK dans Termux (sans GitHub)

Installe les outils Android dans Termux :

```
pkg install -y openjdk-17
```

Télécharge les outils Android (command line tools) :

```
cd ~
mkdir -p android-sdk/cmdline-tools
curl -o tools.zip https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip
unzip -q tools.zip -d android-sdk/cmdline-tools
mv android-sdk/cmdline-tools/cmdline-tools android-sdk/cmdline-tools/latest
export ANDROID_HOME="$HOME/android-sdk"
```

Accepte les licences et installe le SDK :

```
yes | $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager --licenses
$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager "platforms;android-34" "build-tools;34.0.0" "platform-tools"
```

Construis l’application web avec `VITE_API_BASE` :

```
cd ~/aura
npm ci
VITE_API_BASE="https://aura-buzz.fly.dev" npm run build
npx cap sync android
```

Construis l’APK :

```
cd ~/aura/android
chmod +x gradlew
./gradlew assembleDebug
```

Le fichier est ici :

```
~/aura/android/app/build/outputs/apk/debug/app-debug.apk
```

Copie-le dans tes téléchargements et installe-le :

```
cp app/build/outputs/apk/debug/app-debug.apk ~/storage/shared/Download/
```

Si Termux ne voit pas `/storage`, lance d’abord `termux-setup-storage`.

## Dépannage

- **« fly: command not found »** : ajoute `export PATH="$HOME/.fly/bin:$PATH"` puis relance.
- **« App already exists »** : change le nom dans `fly.toml` (voir l’étape 4).
- **Java absent** : `pkg install -y openjdk-17`.
- **GRADLE échoue** : vérifie que `ANDROID_HOME` est défini, puis relance `./gradlew assembleDebug`.

import { useState } from 'react'
import { register, login, saveProfile, type Account, type Profile } from '../lib/account'
import { ArrowLeftIcon } from '../components/Icons'

type Props = {
  /** Compte existant : on modifie seulement les préférences. */
  edit?: Account | null
  onDone: (account: Account) => void
  onCancel: () => void
}

const GENRES = ['Femme', 'Homme', 'Non-binaire', 'Je préfère ne pas dire']
const INTERESTS = [
  'Amitié',
  'Romance',
  'Aventure',
  'Détente',
  'Soutien',
  'Rires',
  'Musique',
  'Films',
  'Sport',
  'Jeux',
  'Lecture',
  'Voyage',
]

const emptyProfile: Profile = {
  prenom: '',
  prefName: '',
  genre: '',
  age: null,
  interests: [],
  notes: '',
}

export default function Auth({ edit, onDone, onCancel }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>(edit ? 'login' : 'register')
  const [step, setStep] = useState(edit ? 0 : 0)
  const [email, setEmail] = useState(edit?.email ?? '')
  const [password, setPassword] = useState('')
  const [adminCode, setAdminCode] = useState('')
  const [account, setAccount] = useState<Account | null>(edit ?? null)
  const [profile, setProfile] = useState<Profile>(edit?.profile ?? emptyProfile)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Compte existant : on saute directement aux préférences.
  const editing = Boolean(edit)
  const stage: 'auth' | 'steps' = editing || account ? 'steps' : 'auth'

  function set<K extends keyof Profile>(key: K, value: Profile[K]) {
    setProfile((prev) => ({ ...prev, [key]: value }))
  }

  function toggleInterest(item: string) {
    setProfile((prev) => ({
      ...prev,
      interests: prev.interests.includes(item)
        ? prev.interests.filter((i) => i !== item)
        : [...prev.interests, item],
    }))
  }

  async function submitAuth() {
    setBusy(true)
    setError(null)
    try {
      const user = mode === 'register' ? await register(email, password, adminCode) : await login(email, password)
      setAccount(user)
      setProfile(user.profile ?? emptyProfile)
      setStep(0)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function finish() {
    if (!account) return
    setBusy(true)
    setError(null)
    try {
      const user = await saveProfile(profile)
      onDone(user)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page auth-page">
      <div className="topbar">
        <button className="icon-btn" onClick={onCancel} aria-label="Retour">
          <ArrowLeftIcon />
        </button>
        <div className="brand">{stage === 'auth' ? 'Créer un compte' : 'Tes préférences'}</div>
      </div>

      {stage === 'auth' ? (
        <div className="auth-card">
          <p className="auth-lede">
            Un compte sert à retrouver tes préférences et à écrire à Aura Buzz. Aucune publicité.
          </p>

          <div className="seg">
            <button className={mode === 'register' ? 'on' : ''} onClick={() => setMode('register')}>
              Créer
            </button>
            <button className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>
              Se connecter
            </button>
          </div>

          <label className="field-block">
            <span>Adresse e-mail</span>
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="toi@exemple.com"
            />
          </label>

          <label className="field-block">
            <span>Mot de passe</span>
            <input
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="6 caractères minimum"
            />
          </label>

          {mode === 'register' && (
            <label className="field-block">
              <span>Code admin (seulement si tu es l'admin)</span>
              <input
                type="password"
                value={adminCode}
                onChange={(e) => setAdminCode(e.target.value)}
                placeholder="Laisse vide si tu n'es pas admin"
              />
            </label>
          )}

          {error && <div className="demo-note" role="alert">{error}</div>}

          <button
            className="btn"
            style={{ width: '100%' }}
            onClick={submitAuth}
            disabled={busy || !email.trim() || password.length < 6}
          >
            {busy ? 'Un instant…' : mode === 'register' ? 'Créer mon compte' : 'Me connecter'}
          </button>
        </div>
      ) : (
        <div className="auth-card">
          <div className="steps-dots">
            {[0, 1, 2].map((i) => (
              <i key={i} className={i <= step ? 'on' : ''} />
            ))}
          </div>

          {step === 0 && (
            <>
              <h2 className="auth-title">Comment tu t'appelles ?</h2>
              <label className="field-block">
                <span>Ton prénom</span>
                <input
                  value={profile.prenom}
                  onChange={(e) => set('prenom', e.target.value)}
                  placeholder="Ton prénom"
                />
              </label>
              <div className="field-block">
                <span>Tu es…</span>
                <div className="chips inline">
                  {GENRES.map((g) => (
                    <button
                      key={g}
                      className={`chip ${profile.genre === g ? 'active' : ''}`}
                      onClick={() => set('genre', g)}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2 className="auth-title">Deux détails</h2>
              <label className="field-block">
                <span>Ton âge</span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={profile.age ?? ''}
                  onChange={(e) => set('age', e.target.value ? Number(e.target.value) : null)}
                  placeholder="18"
                />
              </label>
              <label className="field-block">
                <span>Comment les personnages doivent t'appeler</span>
                <input
                  value={profile.prefName}
                  onChange={(e) => set('prefName', e.target.value)}
                  placeholder="Ton prénom, un surnom…"
                />
              </label>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="auth-title">Tu préfères quoi ?</h2>
              <div className="field-block">
                <span>Choisis ce que tu aimes</span>
                <div className="chips inline">
                  {INTERESTS.map((item) => (
                    <button
                      key={item}
                      className={`chip ${profile.interests.includes(item) ? 'active' : ''}`}
                      onClick={() => toggleInterest(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
              <label className="field-block">
                <span>Autre chose ? (optionnel)</span>
                <textarea
                  rows={3}
                  value={profile.notes}
                  onChange={(e) => set('notes', e.target.value)}
                  placeholder="Ce que tu aimes, ce que tu veux éviter…"
                />
              </label>
            </>
          )}

          {error && <div className="demo-note" role="alert">{error}</div>}

          <div className="auth-actions">
            {step > 0 && (
              <button className="btn ghost" onClick={() => setStep(step - 1)} disabled={busy}>
                Retour
              </button>
            )}
            {step < 2 ? (
              <button className="btn" onClick={() => setStep(step + 1)} disabled={busy}>
                Continuer
              </button>
            ) : (
              <button className="btn" onClick={finish} disabled={busy}>
                {busy ? 'Un instant…' : 'Terminer'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

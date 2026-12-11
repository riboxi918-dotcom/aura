import { useEffect, useRef, useState } from 'react'
import { defaultBuzzCharacter, buzzCharacterFromName, BUZZ_STATUSES, type BuzzCharacter, type BuzzStatus } from '../data/buzz'
import type { Account } from '../lib/account'
import { buzzSetImage, buzzMyThreads } from '../lib/account'
import { SparkIcon } from '../components/Icons'

type Props = {
  account: Account | null
  onOpen: (character: BuzzCharacter) => void
  onNeedAccount: () => void
}

export default function Buzz({ account, onOpen, onNeedAccount }: Props) {
  const [name, setName] = useState('')
  const [status, setStatus] = useState<BuzzStatus>('ami')
  const [photo, setPhoto] = useState('')
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [existingImages, setExistingImages] = useState<Record<string, string>>({})
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!account) return
    let cancelled = false
    void buzzMyThreads()
      .then((data) => {
        if (cancelled) return
        const map: Record<string, string> = {}
        for (const t of data.threads) if (t.image && t.image.startsWith('data:image/')) map[t.characterId] = t.image
        setExistingImages(map)
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [account])

  function pickPhoto(file: File | undefined) {
    if (!file) return
    setPhotoError(null)
    if (!file.type.startsWith('image/')) { setPhotoError('Choisis une image.'); return }
    const reader = new FileReader()
    reader.onload = () => {
      const url = String(reader.result || '')
      if (!url.startsWith('data:image/')) return
      const img = new Image()
      img.onload = () => {
        const max = 512
        const scale = Math.min(1, max / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        const small = canvas.toDataURL('image/jpeg', 0.82)
        if (small.length > 180_000) { setPhotoError('Image trop lourde. Choisis une image plus petite.'); return }
        setPhoto(small)
      }
      img.onerror = () => setPhotoError('Image illisible. Choisis une autre image.')
      img.src = url
    }
    reader.readAsDataURL(file)
  }

  function start() {
    if (!account) {
      onNeedAccount()
      return
    }
    const character = buzzCharacterFromName(name, status)
    if (photo) character.image = photo
    if (photo) character.customImage = true
    onOpen(character)
    if (photo) {
      void buzzSetImage(character.id, photo).catch(() => {})
    } else if (existingImages[character.id]) {
      character.image = existingImages[character.id]
      character.customImage = true
    }
  }

  return (
    <div className="page">
      <div className="topbar">
        <div className="brand">Aura Buzz</div>
        <span className="buzz-live">
          <i /> en ligne
        </span>
      </div>

      <div className="buzz-hero">
        <div className="buzz-badge">
          <SparkIcon size={14} /> Choisis ton interlocuteur
        </div>
        <h1>Des personnages encore plus réalistes !</h1>
        <ul>
          <li>Ils répondent avec du délai, et pas toujours.</li>
          <li>Des dialogues plus humains, comme si tu parlais à un ami.</li>
          <li>Aucune pensée écrite, pas de parenthèses, pas d'astérisques.</li>
        </ul>
      </div>

      {!account && (
        <div className="buzz-cta">
          <span>Crée un compte pour écrire et garder tes conversations.</span>
          <button className="btn sm" onClick={onNeedAccount}>
            Créer un compte
          </button>
        </div>
      )}

      <div className="section-head" style={{ paddingTop: 14 }}>
        <h3>Donne un nom à ton personnage et un statut</h3>
      </div>

      <div className="buzz-choice">
        <div className="field-block">
          <span>Nom du personnage</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') start()
            }}
            placeholder="Ex. Mia, ou un autre nom…"
            maxLength={30}
          />
        </div>

        <div className="field-block">
          <span>Photo du personnage <em>(optionnel)</em></span>
          <div className="buzz-photo-row">
            {photo ? (
              <img className="buzz-photo-preview" src={photo} alt="" />
            ) : (
              <span className="buzz-photo-empty">{name.trim().slice(0, 1).toUpperCase() || '?'}</span>
            )}
            <div className="buzz-photo-actions">
              <button className="btn sm ghost" type="button" onClick={() => fileRef.current?.click()}>Choisir dans la galerie</button>
              {photo && <button className="btn sm danger" type="button" onClick={() => setPhoto('')}>Retirer</button>}
              <small>{photo ? 'La photo sera la photo du personnage.' : 'Sans photo, on garde l’image habituelle.'}</small>
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { pickPhoto(e.target.files?.[0]); e.currentTarget.value = '' }} />
          {photoError && <small role="alert">{photoError}</small>}
        </div>

        <div className="field-block">
          <span>Statut</span>
          <div className="seg">
            {BUZZ_STATUSES.map((s) => (
              <button key={s} type="button" className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <button className="btn" onClick={start} style={{ width: '100%' }}>
          Commencer à discuter
        </button>

        <button className="row buzz-ken" onClick={() => (account ? onOpen(defaultBuzzCharacter) : onNeedAccount())}>
          <img src={defaultBuzzCharacter.image} alt={defaultBuzzCharacter.name} />
          <span className="info">
            <b>{defaultBuzzCharacter.name}</b>
            <span>ton meilleur ami</span>
          </span>
          <span className="tag">meilleur ami</span>
        </button>
      </div>

      <div className="buzz-foot">Aura Buzz · sans pub</div>
    </div>
  )
}

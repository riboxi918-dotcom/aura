import { useRef, useState } from 'react'
import { tags as builtinTags } from '../data/characters'
import { makeAvatar, readImage, type Draft } from '../lib/custom'
import { PlusIcon, SparkIcon } from '../components/Icons'

type Props = {
  onCreate: (draft: Draft) => void
}

const ACCENTS = ['#a855f7', '#ec4899', '#60a5fa', '#f59e0b', '#22c55e', '#f43f5e', '#06b6d4']
const TAGS = builtinTags.filter((t) => t !== 'Tous')

export default function Create({ onCreate }: Props) {
  const [name, setName] = useState('')
  const [tag, setTag] = useState(TAGS[0] ?? 'Perso')
  const [tagline, setTagline] = useState('')
  const [bio, setBio] = useState('')
  const [greeting, setGreeting] = useState('')
  const [persona, setPersona] = useState('')
  const [accent, setAccent] = useState(ACCENTS[0])
  const [photo, setPhoto] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const preview = photo ?? makeAvatar(name || '?', accent)
  const ready = name.trim().length > 1 && persona.trim().length > 10

  async function pickPhoto(file: File | undefined) {
    if (!file) return
    setError(null)
    try {
      setPhoto(await readImage(file))
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div className="page">
      <div className="topbar">
        <div className="brand">
          <span className="spark">
            <SparkIcon size={16} stroke={2.4} />
          </span>
          Créer
        </div>
      </div>
      <div className="tab-title">
        <p>Invente un personnage. Il te répondra dans son style, sans pub.</p>
      </div>

      <div className="create-preview">
        <img src={preview} alt="" />
        <span className="shade" />
        <span className="card-body">
          <span className="name">{name.trim() || 'Ton personnage'}</span>
          <span className="tagline">{tagline.trim() || tag}</span>
        </span>
      </div>

      <div className="create-form">
        <button className="btn ghost" type="button" onClick={() => fileRef.current?.click()}>
          <PlusIcon />
          {photo ? 'Changer la photo' : 'Ajouter une photo'}
        </button>
        {photo && (
          <button className="btn ghost sm" type="button" onClick={() => setPhoto(null)}>
            Retirer la photo
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            void pickPhoto(e.target.files?.[0])
            e.target.value = ''
          }}
        />

        <label className="field-block">
          <span>Nom</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex : Maëlle" maxLength={30} />
        </label>

        <div className="field-block">
          <span>Univers</span>
          <div className="chips inline">
            {TAGS.map((t) => (
              <button key={t} type="button" className={`chip${tag === t ? ' active' : ''}`} onClick={() => setTag(t)}>
                {t}
              </button>
            ))}
          </div>
        </div>

        <label className="field-block">
          <span>Une phrase pour le décrire</span>
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Ex : la gardienne des rêves perdus"
            maxLength={60}
          />
        </label>

        <label className="field-block">
          <span>Son histoire</span>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Qui est-il ? Où vit-il ? Pourquoi te parle-t-il ?"
            maxLength={600}
          />
        </label>

        <label className="field-block">
          <span>Sa première phrase</span>
          <textarea
            value={greeting}
            onChange={(e) => setGreeting(e.target.value)}
            placeholder="Ex : *Elle referme son livre.* Tu es en avance. Assieds-toi."
            maxLength={600}
          />
        </label>

        <label className="field-block">
          <span>Sa façon de parler</span>
          <textarea
            value={persona}
            onChange={(e) => setPersona(e.target.value)}
            placeholder="Ex : tu es douce, ironique, tu tutoies et tu parles des étoiles."
            maxLength={1000}
          />
        </label>

        <div className="field-block">
          <span>Couleur</span>
          <div className="swatches">
            {ACCENTS.map((c) => (
              <button
                key={c}
                type="button"
                className={`swatch${accent === c ? ' active' : ''}`}
                style={{ background: c }}
                onClick={() => setAccent(c)}
                aria-label={`Couleur ${c}`}
              />
            ))}
          </div>
        </div>

        {error && <div className="demo-note">{error}</div>}

        <button
          className="btn"
          style={{ width: '100%' }}
          disabled={!ready}
          onClick={() =>
            onCreate({ name, tag, tagline, bio, greeting, persona, accent, image: photo ?? undefined })
          }
        >
          Créer et discuter
        </button>
        {!ready && (
          <p className="hint">
            Il faut un nom et au moins une phrase sur sa façon de parler (« sa façon de parler »).
          </p>
        )}
      </div>
    </div>
  )
}

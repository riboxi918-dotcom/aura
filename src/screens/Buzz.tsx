import { useState } from 'react'
import { defaultBuzzCharacter, buzzCharacterFromName, BUZZ_STATUSES, type BuzzCharacter, type BuzzStatus } from '../data/buzz'
import type { Account } from '../lib/account'
import { SparkIcon } from '../components/Icons'

type Props = {
  account: Account | null
  onOpen: (character: BuzzCharacter) => void
  onNeedAccount: () => void
}

export default function Buzz({ account, onOpen, onNeedAccount }: Props) {
  const [name, setName] = useState('')
  const [status, setStatus] = useState<BuzzStatus>('ami')

  function start() {
    if (!account) {
      onNeedAccount()
      return
    }
    onOpen(buzzCharacterFromName(name, status))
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

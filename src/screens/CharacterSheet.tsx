import type { Character } from '../data/characters'
import { ArrowLeftIcon, ChatIcon } from '../components/Icons'

type Props = {
  character: Character
  hasChat: boolean
  onBack: () => void
  onStart: () => void
}

export default function CharacterSheet({ character, hasChat, onBack, onStart }: Props) {
  return (
    <div className="page">
      <div className="sheet-hero">
        <img src={character.image} alt={character.name} />
        <span className="shade" />
        <div className="sheet-top">
          <button className="icon-btn" onClick={onBack} aria-label="Retour">
            <ArrowLeftIcon />
          </button>
        </div>
      </div>

      <div className="sheet-info">
        <h1>{character.name}</h1>
        <div className="sheet-meta">
          <span className="pill" style={{ color: character.accent, borderColor: `${character.accent}55` }}>
            {character.tag}
          </span>
          <span className="pill">{character.tagline}</span>
        </div>

        <p className="bio">{character.bio}</p>

        <div className="sheet-actions">
          <button className="btn" onClick={onStart}>
            <ChatIcon size={17} />
            {hasChat ? 'Reprendre' : 'Discuter'}
          </button>
        </div>

        <div className="quote">{character.greeting}</div>
      </div>
    </div>
  )
}

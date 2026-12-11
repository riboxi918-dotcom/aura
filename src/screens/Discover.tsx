import { useMemo, useState } from 'react'
import type { Character } from '../data/characters'
import type { ChatMap } from '../lib/storage'
import { SearchIcon, SparkIcon, ChatIcon, PlusIcon } from '../components/Icons'

type Props = {
  characters: Character[]
  chats: ChatMap
  onOpenCharacter: (id: string) => void
  onOpenChat: (id: string) => void
  onCreate: () => void
}

export default function Discover({ characters, chats, onOpenCharacter, onOpenChat, onCreate }: Props) {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('Tous')

  const tags = useMemo(
    () => ['Tous', ...Array.from(new Set(characters.map((c) => c.tag)))],
    [characters],
  )
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return characters.filter((c) => {
      const byTag = tag === 'Tous' || c.tag === tag
      const byText =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.tagline.toLowerCase().includes(q) ||
        c.tag.toLowerCase().includes(q)
      return byTag && byText
    })
  }, [characters, query, tag])

  const featured = characters.find((c) => !c.custom) ?? characters[0]
  const recent = Object.keys(chats)
    .map((id) => ({ character: characters.find((c) => c.id === id), list: chats[id] }))
    .filter((item) => item.character && item.list && item.list.length > 1)
    .sort((a, b) => (b.list.at(-1)?.ts ?? 0) - (a.list.at(-1)?.ts ?? 0))
    .slice(0, 4)

  return (
    <div className="page">
      <div className="topbar">
        <div className="brand">
          <span className="spark">
            <SparkIcon size={16} stroke={2.4} />
          </span>
          Aura
          <span className="no-ads">sans pub</span>
        </div>
        <button className="icon-btn" onClick={onCreate} aria-label="Créer un personnage">
          <PlusIcon size={18} />
        </button>
      </div>

      <div className="search">
        <SearchIcon />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cherche un personnage, un univers…"
          inputMode="search"
          enterKeyHint="search"
        />
      </div>

      {!query && (
        <>
          <button className="hero" onClick={() => onOpenCharacter(featured.id)}>
            <img src={featured.image} alt={featured.name} />
            <span className="shade" />
            <span className="hero-body">
              <span className="badge-row">
                <span className="pill">À la une</span>
                <span className="pill">{featured.tag}</span>
              </span>
              <h2>{featured.name}</h2>
              <p>{featured.bio}</p>
              <span className="btn sm">Commencer la discussion</span>
            </span>
          </button>

          {recent.length > 0 && (
            <>
              <div className="section-head" style={{ paddingTop: 18 }}>
                <h3>Reprendre</h3>
                <span>{recent.length} discussion(s)</span>
              </div>
              <div className="row-list">
                {recent.map(({ character, list }) => (
                  <button key={character!.id} className="row" onClick={() => onOpenChat(character!.id)}>
                    <img src={character!.image} alt="" />
                    <span className="info">
                      <b>{character!.name}</b>
                      <span>{list.at(-1)?.content.replace(/\*/g, '').slice(0, 70)}</span>
                    </span>
                    <ChatIcon />
                  </button>
                ))}
              </div>
              <div className="section-head" style={{ paddingTop: 18 }}>
                <h3>Découvrir</h3>
                <span>{filtered.length} personnages</span>
              </div>
            </>
          )}
        </>
      )}

      <div className="chips">
        {tags.map((t) => (
          <button key={t} className={`chip${tag === t ? ' active' : ''}`} onClick={() => setTag(t)}>
            {t}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty">
          Aucun personnage pour « {query} ».
          <br />
          Essaie un autre nom ou un autre univers.
        </div>
      ) : (
        <div className="grid">
          {filtered.map((c) => (
            <button key={c.id} className="card" onClick={() => onOpenCharacter(c.id)}>
              <img src={c.image} alt={c.name} loading="lazy" />
              <span className="shade" />
              <span className="tag">{c.tag}</span>
              <span className="card-body">
                <span className="name">{c.name}</span>
                <span className="tagline">{c.tagline}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

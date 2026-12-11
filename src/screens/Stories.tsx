import { stories } from '../data/stories'
import type { StoryMap } from '../lib/storage'

type Props = {
  progress: StoryMap
  onOpen: (id: string) => void
}

export default function Stories({ progress, onOpen }: Props) {
  return (
    <div className="page">
      <div className="topbar">
        <div className="brand">Histoires</div>
      </div>
      <div className="tab-title">
        <p>Tu choisis la direction. L'IA écrit la suite, partie après partie.</p>
      </div>

      <div className="story-list">
        {stories.map((s) => {
          const done = progress[s.id]?.parts.length ?? 0
          return (
            <button key={s.id} className="story-card" onClick={() => onOpen(s.id)}>
              <img src={s.cover} alt="" loading="lazy" />
              <span className="shade" />
              <span className="inner">
                <span className="genre" style={{ color: s.accent }}>
                  {s.genre}
                </span>
                <h4>{s.title}</h4>
                <p>{s.synopsis}</p>
                <span className="btn sm">{done > 0 ? `Reprendre · ${done + 1} parties` : 'Lire'}</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="section-head">
        <h3>Comment ça marche</h3>
      </div>
      <div className="empty" style={{ textAlign: 'left', paddingTop: 8 }}>
        1. Tu lis le début.
        <br />
        2. Tu indiques ce que tu veux faire.
        <br />
        3. L'IA écrit la suite et l'histoire avance avec toi.
      </div>
    </div>
  )
}

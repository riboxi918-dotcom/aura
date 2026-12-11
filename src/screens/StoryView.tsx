import { useEffect, useRef, useState } from 'react'
import type { Story } from '../data/stories'
import { streamChat, storySystem } from '../lib/api'
import { ArrowLeftIcon, SendIcon } from '../components/Icons'

type Props = {
  story: Story
  parts: string[]
  setParts: (updater: (prev: string[]) => string[]) => void
  onBack: () => void
}

export default function StoryView({ story, parts, setParts, onBack }: Props) {
  const [direction, setDirection] = useState('')
  const [busy, setBusy] = useState(false)
  const [demo, setDemo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [parts])

  useEffect(() => () => abortRef.current?.abort(), [])

  async function next(instruction: string, label: string) {
    if (busy) return
    setBusy(true)
    setError(null)
    setDirection('')

    const context = [story.opening, ...parts].join('\n\n').slice(-6000)
    const prompt =
      `${context}\n\n---\n` +
      (label ? `CE QUE FAIT LE LECTEUR : ${label}\n\n` : '') +
      (instruction ? `CONSIGNE : ${instruction}\n\n` : '') +
      "Écris la suite de l'histoire."

    setParts((prev) => [...prev, ''])
    const controller = new AbortController()
    abortRef.current = controller
    let acc = ''

    try {
      const result = await streamChat(
        [storySystem(story.instruction), { role: 'user', content: prompt }],
        (chunk) => {
          acc += chunk
          setParts((prev) => [...prev.slice(0, -1), acc])
        },
        { signal: controller.signal, temperature: 1 },
      )
      setDemo(result.demo)
      if (!acc.trim()) setParts((prev) => prev.slice(0, -1))
    } catch (err) {
      setParts((prev) => prev.slice(0, -1))
      setError((err as Error).message || 'La connexion a échoué.')
    } finally {
      setBusy(false)
      abortRef.current = null
    }
  }

  return (
    <div className="page">
      <div className="sheet-top" style={{ position: 'static', padding: '6px 14px 0' }}>
        <button className="icon-btn" onClick={onBack} aria-label="Retour">
          <ArrowLeftIcon />
        </button>
      </div>

      <div className="story-read" ref={scroller}>
        <span className="genre" style={{ color: story.accent }}>
          {story.genre}
        </span>
        <h1>{story.title}</h1>

        <div className="story-text">{story.opening}</div>

        {parts.map((part, i) => (
          <div className="story-text" key={i}>
            {part || <span className="typing"><i /><i /><i /></span>}
          </div>
        ))}

        {error && <div className="demo-note" style={{ marginTop: 18 }}>{error}</div>}
        {demo && (
          <div className="demo-note" style={{ marginTop: 18 }}>
            Mode démo : le serveur n'a pas de clé IA. Ajoute AI_API_KEY pour générer la suite.
          </div>
        )}

        <div className="divider" />

        {parts.length === 0 && !busy ? (
          <>
            <div className="section-head" style={{ padding: 0 }}>
              <h3>Que fais-tu ?</h3>
            </div>
            <div className="row-list" style={{ padding: '10px 0 0' }}>
              {story.choices.map((choice) => (
                <button key={choice} className="row" onClick={() => next('', choice)}>
                  <span className="info">
                    <b>{choice}</b>
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="section-head" style={{ padding: 0 }}>
              <h3>Que fais-tu ensuite ?</h3>
            </div>
            <div className="suggestions" style={{ padding: '10px 0' }}>
              {story.choices.map((choice) => (
                <button key={choice} disabled={busy} onClick={() => next('', choice)}>
                  {choice}
                </button>
              ))}
            </div>
          </>
        )}

        <div className="composer" style={{ padding: '4px 0 0', background: 'none', border: 'none' }}>
          <div className="field">
            <input
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  next(direction, '')
                }
              }}
              placeholder={parts.length ? "Écris la suite toi-même…" : 'Décris ce que tu fais…'}
            />
          </div>
          <button
            className="send"
            onClick={() => next(direction, '')}
            disabled={busy || (!direction.trim() && parts.length === 0)}
            aria-label="Continuer"
          >
            <SendIcon />
          </button>
        </div>
      </div>
    </div>
  )
}

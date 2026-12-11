import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { Character } from '../data/characters'
import { characterSystem, streamChat } from '../lib/api'
import { cachedAccount } from '../lib/account'
import { newId, type Message } from '../lib/storage'
import { ArrowLeftIcon, RefreshIcon, SendIcon } from '../components/Icons'

type Props = {
  character: Character
  messages: Message[]
  setMessages: (updater: (prev: Message[]) => Message[]) => void
  onBack: () => void
}

/** Met les *actions* en italique. */
function rich(text: string): ReactNode[] {
  const parts = text.split(/(\*[^*\n]+\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>
    }
    return <span key={i}>{part}</span>
  })
}

export default function ChatView({ character, messages, setMessages, onBack }: Props) {
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [demo, setDemo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const taRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  useEffect(() => () => abortRef.current?.abort(), [])

  async function run(history: Message[]) {
    setBusy(true)
    setError(null)

    const botId = newId()
    setMessages((prev) => [...prev, { id: botId, role: 'assistant', content: '', ts: Date.now() }])

    const controller = new AbortController()
    abortRef.current = controller
    let acc = ''

    try {
      const payload = [
        characterSystem(character.persona, character.name, cachedAccount()?.profile),
        ...history.map((m) => ({ role: m.role, content: m.content })),
      ]
      const result = await streamChat(
        payload,
        (chunk) => {
          acc += chunk
          setMessages((prev) => prev.map((m) => (m.id === botId ? { ...m, content: acc } : m)))
        },
        { signal: controller.signal },
      )
      setDemo(result.demo)
      if (!acc.trim()) {
        setMessages((prev) => prev.filter((m) => m.id !== botId))
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== botId))
      setError((err as Error).message || 'La connexion a échoué.')
    } finally {
      setBusy(false)
      abortRef.current = null
    }
  }

  function send(text: string) {
    const content = text.trim()
    if (!content || busy) return
    setInput('')
    if (taRef.current) taRef.current.style.height = 'auto'

    const userMessage: Message = { id: newId(), role: 'user', content, ts: Date.now() }
    const history = [...messages, userMessage]
    setMessages(() => [...history])
    void run(history)
  }

  function regenerate() {
    if (busy) return
    let lastUser = -1
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUser = i
        break
      }
    }
    if (lastUser === -1) return
    const history = messages.slice(0, lastUser + 1)
    setMessages((prev) => prev.slice(0, lastUser + 1))
    void run(history)
  }

  const hasUserMessage = messages.some((m) => m.role === 'user')

  return (
    <div className="chat">
        <div className="chat-head">
          <button className="icon-btn" onClick={onBack} aria-label="Retour">
            <ArrowLeftIcon />
          </button>
          <img className="avatar" src={character.image} alt="" />
          <div className="who">
            <b>{character.name}</b>
            <span>
              <i className="dot" /> {busy ? 'écrit…' : character.tag}
            </span>
          </div>
          <button className="icon-btn" onClick={regenerate} disabled={!hasUserMessage || busy} aria-label="Relancer">
            <RefreshIcon />
          </button>
        </div>

        <div className="msgs" ref={scroller}>
          {messages.map((m) => (
            <div key={m.id} className={`msg ${m.role}`}>
              {m.role === 'assistant' && <img className="mini" src={character.image} alt="" />}
              <div className="bubble">
                {m.content ? rich(m.content) : null}
                {m.role === 'assistant' && busy && m === messages.at(-1) ? (
                  m.content ? (
                    <span className="caret" />
                  ) : (
                    <span className="typing">
                      <i />
                      <i />
                      <i />
                    </span>
                  )
                ) : null}
              </div>
            </div>
          ))}
          {error && (
            <div className="demo-note" role="alert">
              {error}
            </div>
          )}
          {demo && (
            <div className="demo-note">
              Mode démo : le serveur n'a pas de clé IA. Ajoute AI_API_KEY pour des réponses réelles.
            </div>
          )}
        </div>

        {!hasUserMessage && !busy && (
          <div className="suggestions">
            {character.suggestions.map((s) => (
              <button key={s} onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
        )}

        <div className="composer">
          <div className="field">
            <textarea
              ref={taRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                e.target.style.height = 'auto'
                e.target.style.height = `${Math.min(e.target.scrollHeight, 110)}px`
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send(input)
                }
              }}
              placeholder={`Écris à ${character.name}…`}
            />
          </div>
          <button className="send" onClick={() => send(input)} disabled={!input.trim() || busy} aria-label="Envoyer">
            <SendIcon />
          </button>
      </div>
    </div>
  )
}

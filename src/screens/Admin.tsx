import { useEffect, useRef, useState } from 'react'
import { getBuzz } from '../data/buzz'
import { adminSend, adminThread, adminThreads, type AdminThread, type BuzzMessage } from '../lib/account'
import { ArrowLeftIcon, CorrectIcon, SendIcon } from '../components/Icons'

const FIXES: Array<[RegExp, string]> = [
  [/\bjsui\b/gi, "je suis"],
  [/\bjesui\b/gi, "je suis"],
  [/\bcsa\b/gi, "comme ça"],
  [/\bça va\b/gi, "ça va"],
  [/\btkt\b/gi, "t'inquiète"],
  [/\btes\b/gi, "tu es"],
  [/\bta\b(?=\s+(?:triste|fatigué|fatiguée|content|contente|prêt|prête|occupé|occupée))/gi, "tu es"],
  [/\bjai\b/gi, "j'ai"],
  [/\bjest\b/gi, "juste"],
  [/\bdeja\b/gi, "déjà"],
  [/\bavant\b/gi, "avant"],
  [/\bapres\b/gi, "après"],
  [/\bdesole\b/gi, "désolé"],
  [/\bmerci\b/gi, "merci"],
  [/\bslt\b/gi, "salut"],
  [/\bbjr\b/gi, "bonjour"],
  [/\bcava\b/gi, "ça va"],
  [/\bca va\b/gi, "ça va"],
  [/\bcmt\b/gi, "comment"],
  [/\bkoman\b/gi, "comment"],
  [/\bkel\b/gi, "quelle"],
  [/\bki\b/gi, "qui"],
  [/\bkoi\b/gi, "quoi"],
  [/\bke\b/gi, "que"],
]

function fixText(raw: string): string {
  let text = raw
  for (const [re, replacement] of FIXES) {
    text = text.replace(re, (match) => {
      if (match[0] === match[0].toUpperCase() && match[0] !== match[0].toLowerCase()) {
        return replacement[0].toUpperCase() + replacement.slice(1)
      }
      return replacement
    })
  }
  text = text
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .replace(/^(.)/, (m) => m.toUpperCase())
  if (text && !/[.!?…]$/.test(text)) text += '.'
  return text
}

type Open = { userId: string; characterId: string; email: string }

export default function Admin({ onBack }: { onBack: () => void }) {
  const [threads, setThreads] = useState<AdminThread[]>([])
  const [open, setOpen] = useState<Open | null>(null)
  const [messages, setMessages] = useState<BuzzMessage[]>([])
  const [info, setInfo] = useState<{ prenom: string; profile: AdminThread['profile'] } | null>(null)
  const [input, setInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const scroller = useRef<HTMLDivElement>(null)

  async function loadList() {
    try {
      const data = await adminThreads()
      setThreads(data.threads)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function loadThread(target: Open) {
    try {
      const data = await adminThread(target.userId, target.characterId)
      setMessages(data.messages)
      setInfo({ prenom: data.user.prenom, profile: data.user.profile })
    } catch (err) {
      setError((err as Error).message)
    }
  }

  useEffect(() => {
    void loadList()
    const timer = setInterval(loadList, 8000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!open) return
    void loadThread(open)
    const timer = setInterval(() => void loadThread(open), 5000)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  async function send(autoCorrect = false) {
    if (!open) return
    const corrected = autoCorrect ? fixText(input) : input.trim()
    if (!corrected) return
    setInput('')
    try {
      await adminSend(open.userId, open.characterId, corrected)
      await loadThread(open)
    } catch (err) {
      setError((err as Error).message)
      setInput(corrected)
    }
  }

  function applyCorrection() {
    if (!input.trim()) return
    setInput(fixText(input))
  }

  if (!open) {
    return (
      <div className="page">
        <div className="topbar">
          <button className="icon-btn" onClick={onBack} aria-label="Retour">
            <ArrowLeftIcon />
          </button>
          <div className="brand">Admin · Aura Buzz</div>
        </div>

        {error && <div className="demo-note" role="alert">{error}</div>}

        {threads.length === 0 ? (
          <div className="empty">Aucune conversation pour le moment.</div>
        ) : (
          <div className="row-list">
            {threads.map((t) => {
              const character = getBuzz(t.characterId)
              return (
                <button
                  key={`${t.userId}-${t.characterId}`}
                  className="row"
                  onClick={() => setOpen({ userId: t.userId, characterId: t.characterId, email: t.email })}
                >
                  <img src={character?.image ?? '/characters/luna.jpg'} alt="" />
                  <span className="info">
                    <b>
                      {t.prenom || t.email} → {character?.name ?? t.characterId}
                    </b>
                    <span>{t.last}</span>
                  </span>
                  {t.unread > 0 && <span className="badge">{t.unread}</span>}
                </button>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  const character = getBuzz(open.characterId)

  return (
    <div className="chat">
      <div className="chat-head">
        <button className="icon-btn" onClick={() => setOpen(null)} aria-label="Retour">
          <ArrowLeftIcon />
        </button>
        <img className="avatar" src={character?.image ?? '/characters/luna.jpg'} alt="" />
        <div className="who">
          <b>{open.email}</b>
          <span>
            {character?.name ? `${character.name} · ` : ''}
            {character?.status ? `${character.status} · ` : ''}
            {info?.profile?.prenom ? `${info.profile.prenom}` : 'membre'} ·{' '}
            {info?.profile?.age ? `${info.profile.age} ans` : 'âge inconnu'} ·{' '}
            {info?.profile?.genre || 'genre inconnu'}
          </span>
        </div>
      </div>

      <div className="msgs" ref={scroller}>
        {info?.profile?.interests?.length ? (
          <div className="buzz-intro">
            Préférences : {info.profile.interests.join(', ')}
            {info.profile.notes ? ` · ${info.profile.notes}` : ''}
            {info.profile.prefName ? ` · à appeler « ${info.profile.prefName} »` : ''}
          </div>
        ) : null}

        {messages.map((m) => (
          <div key={m.id} className={`msg ${m.from === 'admin' ? 'user' : 'assistant'}`}>
            <div className="bubble">{m.text}</div>
          </div>
        ))}

        {error && <div className="demo-note" role="alert">{error}</div>}
      </div>

      <div className="composer">
        <div className="field">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void send(true)
              }
            }}
            autoCorrect="on"
            placeholder="Ta réponse…"
          />
        </div>
        <button className="send" onClick={() => applyCorrection()} disabled={!input.trim()} aria-label="Corriger" title="Corriger">
          <CorrectIcon />
        </button>
        <button className="send" onClick={() => void send(true)} disabled={!input.trim()} aria-label="Envoyer corrigé" title="Envoyer corrigé">
          <SendIcon />
        </button>
      </div>
    </div>
  )
}

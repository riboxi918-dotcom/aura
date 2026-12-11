import { useEffect, useRef, useState } from 'react'
import type { BuzzCharacter } from '../data/buzz'
import { buzzSend, buzzThread, type BuzzMessage } from '../lib/account'
import { notifyNewBuzz, fetchNewBuzz, markSeen } from '../lib/notify'
import { useAutoScroll } from '../lib/scroll'
import { ArrowLeftIcon, SendIcon } from '../components/Icons'

type Props = { character: BuzzCharacter; onBack: () => void }
function clock(ts: number): string { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

export default function BuzzChat({ character, onBack }: Props) {
  const [messages, setMessages] = useState<BuzzMessage[]>([])
  const [serverImage, setServerImage] = useState('')
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scroller = useAutoScroll([messages])
  const seenIds = useRef<Set<string>>(new Set())
  const firstLoad = useRef(true)

  async function refresh() {
    try {
      const data = await buzzThread(character.id)
      if (data.image && data.image.startsWith('data:image/')) setServerImage(data.image)
      const fresh = data.messages.filter((m) => !seenIds.current.has(m.id))
      setMessages(data.messages)
      if (firstLoad.current) {
        firstLoad.current = false
        const lastMsg = data.messages[data.messages.length - 1]
        if (lastMsg) markSeen(character.id, lastMsg.ts)
      } else if (fresh.length > 0) {
        const items = await fetchNewBuzz(character.id)
        await notifyNewBuzz(items)
      }
      for (const m of data.messages) seenIds.current.add(m.id)
    } catch (err) { setError((err as Error).message) }
  }

  useEffect(() => { void refresh(); const timer = setInterval(refresh, 5000); return () => clearInterval(timer) }, [character.id])

  async function send() {
    const text = input.trim()
    if (!text || busy) return
    setBusy(true); setError(null); setInput('')
    try { await buzzSend(character.id, text, character.customImage && character.image.startsWith('data:image/') ? character.image : undefined); await refresh() } catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }

  const displayImage = serverImage || character.image
  const last = messages[messages.length - 1]
  const waiting = last?.from === 'user'
  return (
    <div className="chat">
      <div className="chat-head">
        <button className="icon-btn" onClick={onBack} aria-label="Retour"><ArrowLeftIcon /></button>
        <img className="avatar" src={displayImage} alt="" />
        <div className="who"><b>{character.name}</b><span>{character.status ? `${character.status} · ` : ''}{waiting ? (<><i className="dot waiting" /> en attente de réponse</>) : (<><i className="dot" /> en ligne</>)}</span></div>
      </div>
      <div className="msgs" ref={scroller}>
        {messages.length === 0 && <div className="buzz-intro">Écris ton premier message à {character.name}. La réponse peut prendre du temps.</div>}
        {messages.map((m) => (<div key={m.id} className={`msg ${m.from === 'admin' ? 'assistant' : 'user'}`}>        {m.from === 'admin' && <img className="mini" src={displayImage} alt="" />}<div className="bubble">{m.text}</div></div>))}
        {messages.length > 0 && <div className="msg-time">{last ? clock(last.ts) : ''}</div>}
        {error && <div className="demo-note" role="alert">{error}</div>}
      </div>
      <div className="composer">
        <div className="field"><textarea rows={1} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }} placeholder={`Écris à ${character.name}…`} /></div>
        <button className="send" onClick={() => void send()} disabled={!input.trim() || busy} aria-label="Envoyer"><SendIcon /></button>
      </div>
    </div>
  )
}
